"""TAB 4 – Lộ trình ĐRL Tối ưu (NetworkX DAG) + Lượng hóa chi phí & dự đoán.

Nâng cấp theo góp ý giảng viên:
  • Hiển thị rõ bài toán tối ưu (tên, biến, hàm mục tiêu, ràng buộc, giải thuật).
  • Thông số chi phí (thời gian, khoảng cách, độ khó) hiển thị & chỉnh được.
  • Bảng phân tích chi phí từng hoạt động + so sánh "cực đại điểm" vs "tối ưu chi phí".
  • Mô hình dự đoán điểm cho hoạt động MỚI / chưa công bố.
  • Cỡ chữ lớn, dễ đọc trên máy chiếu.
"""
from __future__ import annotations

import pandas as pd
import streamlit as st

from . import config, database
from . import ui_common as ui
from . import optimization_problem as op
from . import score_estimate
from . import pathway
from .ai_engine import explain_route_with_ai

import networkx as nx


def _rng(lo, hi) -> str:
    lo_f, hi_f = float(lo or 0), float(hi or 0)
    if abs(lo_f - hi_f) < 0.01:
        return f"{lo_f:g}đ"
    return f"{lo_f:g}–{hi_f:g}đ"


def _activity_card_html(idx: int, act: dict, is_net: bool = False) -> str:
    """Thẻ một bước lộ trình (gross hoặc net) – hiển thị cả chi phí."""
    verified = (act.get("relevance_label") == config.LABEL_VERIFIED
                or act.get("verification_status") in (config.VERIFY_ADMIN_APPROVED,
                                                      config.VERIFY_RULE_CITED))
    cls = "sdrs-route-step"if verified else "sdrs-route-step potential"
    tag = ("ĐÃ XÁC MINH – cộng vào điểm Verified"if verified
           else "TIỀM NĂNG – chỉ cộng vào cột Potential")
    travel = act.get("travel_note") or ""
    cost_pts = act.get("cost_points")
    net_val = act.get("net_value")
    diff = act.get("difficulty")
    time_cost = act.get("time_cost")

    # Tên trường có thể là expected_score_min hoặc _score_min (tuỳ nguồn)
    s_min = act.get("expected_score_min") or act.get("_score_min")
    s_max = act.get("expected_score_max") or act.get("_score_max")
    s_mid = act.get("expected_score") or act.get("_score")

    cost_line = ""
    if cost_pts is not None and net_val is not None:
        nv_cls = "sdrs-pos"if net_val >= 0 else "sdrs-neg"
        cost_line = (
            f'<br/> Chi phí đánh đổi: <b>{cost_pts:g}đ</b> '
            f'(thời gian {time_cost:g} phút · độ khó {diff}/5) '
            f'→ <span class="{nv_cls}"><b>giá trị ròng {net_val:g}đ</b></span>'
        )

    parts = [
        f'<div class="{cls}">',
        f'<div class="ttl">{idx}. {act.get("title")}</div>',
        '<div class="meta">',
        f'<b>{act.get("start_time")}</b> → <b>{act.get("end_time")}</b>',
        f'&nbsp;·&nbsp; {act.get("location") or "chưa rõ địa điểm"}',
        f'({config.CAMPUS_LABELS.get(act.get("campus"), "chưa rõ cơ sở")})<br/>',
        f'Tiêu chí <b>{act.get("criterion_code") or "—"}</b>',
        (f'&nbsp;·&nbsp; <b>~{_rng(s_min, s_max)}</b>'
         f' (ước lượng) &nbsp;·&nbsp; {tag}'),
        cost_line,
    ]
    deadline = act.get("registration_deadline")
    if deadline:
        parts.append(f'<br/> Hạn đăng ký: <b>{deadline}</b>')
    if travel:
        parts.append(f'<br/> {travel}')
    parts.append('</div></div>')
    return "".join(parts)


def _cost_param_controls() -> dict:
    """Thanh điều khiển thông số chi phí – hiển thị & chỉnh được trọng số."""
    with st.expander("Thông số chi phí & trọng số tối ưu (điều chỉnh được)",
                     expanded=False):
        st.caption("Các trọng số quy đổi chi phí thành **điểm ĐRL bị đánh đổi**trong "
                   "hàm mục tiêu. Tăng lên nếu bạn là sinh viên bận / ở xa cơ sở.")
        c1, c2 = st.columns(2)
        params: dict = dict(config.COST_PARAMS_DEFAULT)
        with c1:
            lt, ld, lk = st.columns(3)
            lo, hi, stp = config.COST_PARAM_BOUNDS["lambda_time"]
            params["lambda_time"] = lt.slider("λ thời gian (điểm/phút)", lo, hi,
                                              config.COST_PARAMS_DEFAULT["lambda_time"], stp,
                                              format="%.3f")
            lo, hi, stp = config.COST_PARAM_BOUNDS["lambda_distance"]
            params["lambda_distance"] = ld.slider("λ khoảng cách (điểm/phút)", lo, hi,
                                                 config.COST_PARAMS_DEFAULT["lambda_distance"], stp,
                                                 format="%.3f")
            lo, hi, stp = config.COST_PARAM_BOUNDS["lambda_difficulty"]
            params["lambda_difficulty"] = lk.slider("λ độ khó (điểm/đơn vị)", lo, hi,
                                                    config.COST_PARAMS_DEFAULT["lambda_difficulty"], stp,
                                                    format="%.2f")
            params["home_campus"] = st.selectbox(
                "Cơ sở xuất phát (tính chi phí di chuyển)", config.CAMPUS_KEYS,
                index=config.CAMPUS_KEYS.index(config.COST_PARAMS_DEFAULT["home_campus"]))
        with c2:
            lo, hi, stp = config.COST_PARAM_BOUNDS["buffer_minutes"]
            params["buffer_minutes"] = st.slider("Thời gian đệm (phút)", lo, hi,
                                                 config.COST_PARAMS_DEFAULT["buffer_minutes"], stp)
            lo, hi, stp = config.COST_PARAM_BOUNDS["time_budget_minutes"]
            params["time_budget_minutes"] = st.slider("Ngân sách thời gian (phút/kỳ)", lo, hi,
                                                      config.COST_PARAMS_DEFAULT["time_budget_minutes"], stp)
            lo, hi, stp = config.COST_PARAM_BOUNDS["effort_budget"]
            params["effort_budget"] = st.slider("Ngân sách công sức (tổng độ khó)", lo, hi,
                                               config.COST_PARAMS_DEFAULT["effort_budget"], stp)
        # Hiển thị tóm tắt các thông số đang áp dụng
        for k in ("lambda_time", "lambda_distance", "lambda_difficulty",
                  "buffer_minutes", "time_budget_minutes", "effort_budget"):
            ui.param_card(config.COST_PARAM_LABELS.get(k, k), params[k])
    return params


def _prediction_demo() -> None:
    """Demo dự đoán điểm cho hoạt động MỚI / chưa công bố."""
    st.subheader("Dự đoán điểm cho HOẠT ĐỘNG MỚI / chưa công bố")
    st.caption("Mô hình tuyến tính minh bạch theo đặc trưng (loại hình, đơn vị tổ chức, "
               "thời lượng, có đăng ký). Hệ số công khai trong `score_estimate.PREDICT_COEF`.")
    c1, c2, c3 = st.columns([2, 1.3, 1])
    title = c1.text_input("Tên hoạt động mới", value="Cuộc thi Ý tưởng khởi nghiệp sinh viên",
                          key="pred_title")
    org = c2.text_input("Đơn vị tổ chức", value="Đoàn trường HCMUS", key="pred_org")
    dur = c3.number_input("Thời lượng (phút)", 30, 600, 180, 15, key="pred_dur")
    if st.button("Dự đoán khoảng điểm", key="pred_btn", type="primary"):
        pred = score_estimate.predict_new_activity({
            "title": title, "organizer": org,
            "duration_minutes": dur, "registration_deadline": "2027-01-15",
        })
        col_a, col_b, col_c, col_d = st.columns(4)
        with col_a:
            ui.cost_card("Điểm kỳ vọng (trung vị)", pred["mid"], "đ",
                         f"khoảng {pred['min']:g}–{pred['max']:g}đ")
        with col_b:
            ui.cost_card("Loại hình nhận diện", pred["activity_type"])
        with col_c:
            ui.cost_card("Độ khó ước lượng", f"{pred['difficulty']}/5")
        with col_d:
            ui.cost_card("Nguồn", "Mô hình dự đoán")
        st.caption(f"Đặc trưng dùng: {pred['features']}")


def render() -> None:
    ui.hero(
        "Lộ trình tối ưu",
        "Gợi ý lịch tham gia tối đa điểm, có tính chi phí.",
    )

    profile = database.latest_profile()
    if not profile:
        ui.note_box("Chưa có hồ sơ sinh viên – hãy **đồng bộ hcmus_sync.json**ở Tab 1 để "
                    "app biết bạn đã đạt những tiêu chí nào.")
        return

    # ---- Định nghĩa bài toán (hiển thị rõ ràng) ----
    with st.expander("Bài toán tối ưu đang giải (định nghĩa & giải thuật)", expanded=False):
        st.markdown(op.format_problem_statement_markdown(), unsafe_allow_html=True)

    # ---- Điều khiển ----
    ctrl1, ctrl2, ctrl3, ctrl4 = st.columns([1.2, 1, 1, 1])
    with ctrl1:
        buffer_minutes = st.slider("Thời gian đệm giữa 2 hoạt động (phút)", 0, 60, 0, 5,
                                   help="Đệm an toàn cộng thêm ngoài thời gian di chuyển.")
        include_past = st.checkbox("Cho phép hoạt động đã kết thúc (kiểm thử)", value=False)
    with ctrl2:
        prefer_verified = st.checkbox("Ưu tiên hoạt động đã xác minh", value=True)
    with ctrl3:
        _raw = profile.get("current_total_score")
        _missing = _raw is None or str(_raw).strip() == ""
        st.metric("Điểm hiện tại", "chưa đồng bộ"if _missing else f"{float(_raw):g}",
                  help=("Chưa đồng bộ = gói JSON không kèm tổng điểm ĐRL (khác với 0 điểm)."
                        if _missing else None))
    with ctrl4:
        st.metric("Mục tiêu", f"{float(profile.get('target_score') or 0):g}")

    params = _cost_param_controls()
    net_mode = st.checkbox("Hiển thị phương án TỐI ƯU CHI PHÍ (tham lam giá trị ròng) "
                           "thay cho lộ trình cực đại điểm", value=False)

    with st.spinner("Đang dựng đồ thị, lượng hóa chi phí & tối ưu lộ trình…"):
        result = op.solve_optimization(
            student_id=profile["student_id"], semester=profile.get("semester"),
            params=params, include_past=include_past)

    if "error"in result:
        st.error(result["error"])
        return

    route = result["route_activities"]
    cost_summary = result["cost_summary"]
    comparison = result["comparison"]
    net_sel = result["net_selection"]
    current = cost_summary["current"]
    target = cost_summary["target"]
    projected = cost_summary["projected_total"]

    n_demo = sum(1 for a in route if ui.to_int(a.get("is_demo")))
    if n_demo:
        ui.warn_box(
            f"Lộ trình này dựa trên **{n_demo}/{len(route)} hoạt động mẫu còn sót**"
            "(dữ liệu mẫu, **không phải hoạt động thật**). Số liệu chỉ minh hoạ cách tính. "
            "Hãy thu thập bài đăng thật ở **Tab 2**.")

    # ---- Chỉ số tổng quan ----
    cs_total = cost_summary["gross_total_score"]
    cs_min = cost_summary["gross_total_score_min"]
    cs_max = cost_summary["gross_total_score_max"]
    m1, m2, m3, m4, m5 = st.columns(5)
    m1.metric("Tổng điểm ƯỚC LƯỢNG lộ trình", f"+{_rng(cs_min, cs_max)}",
              help="Điểm mỗi hoạt động là ước lượng 3–5đ (bài đăng trường không công bố điểm).")
    m2.metric("Giá trị ròng (điểm − chi phí)", f"{cost_summary['gross_net_value']:g}đ",
              help="Tổng điểm trừ đi chi phí đánh đổi (thời gian + khoảng cách + độ khó).")
    m3.metric("Tổng chi phí đánh đổi", f"{cost_summary['gross_cost_points']:g}đ",
              help="Quy đổi thời gian/di chuyển/độ khó thành điểm ĐRL bị đánh đổi.")
    m4.metric("Dự phóng tổng ĐRL", f"~{projected:g}/100",
              delta=f"so mục tiêu {target:g}", delta_color="off")
    m5.metric("Thiếu so mục tiêu", f"{max(0.0, target - projected):g}",
              delta_color="inverse"if target - projected > 0 else "normal")

    ui.note_box(config.SCORE_ESTIMATE_NOTE)

    st.divider()
    st.subheader("Hoạt động trong lộ trình & chi phí từng bước")
    display = net_sel["activities"] if net_mode else route
    if not display:
        ui.warn_box("Không có hoạt động nào đủ điều kiện vào lộ trình (thiếu thời gian/địa "
                    "điểm/điểm, nhãn chưa đạt, hoặc trùng giờ học).")
    from . import progress_predict as pp
    done_ids = pp.completed_ids()
    for idx, act in enumerate(display, start=1):
        st.markdown(_activity_card_html(idx, act, is_net=net_mode), unsafe_allow_html=True)
        aid = int(act.get("id") or 0)
        if aid in done_ids:
            st.caption("Bạn đã đánh dấu hoàn thành – dự đoán đã cộng vào Tab Tổng quan.")
        elif aid and st.button(f"Tôi đã tham gia (#{aid})", key=f"route_done_{aid}",
                               width="stretch"):
            database.mark_activity_done(aid, student_id=profile["student_id"])
            st.toast(f"Đã cộng dự đoán 3–5đ của hoạt động #{aid} vào tiến độ.")
            st.rerun()

    # ---- Bảng phân tích chi phí ----
    st.subheader("Bảng phân tích chi phí & giá trị ròng")
    rows = []
    for a in route:
        rows.append({
            "Hoạt động": (a.get("title") or "")[:48],
            "Tiêu chí": a.get("criterion_code") or "—",
            "Điểm KV": a.get("expected_score") or 0,
            "Thời lượng (phút)": a.get("duration_minutes") or 0,
            "Cơ sở": config.CAMPUS_LABELS.get(a.get("campus"), a.get("campus") or "—"),
            "Di chuyển từ nhà (phút)": a.get("travel_from_home") or 0,
            "Thời gian (phút)": a.get("time_cost") or 0,
            "Độ khó": f"{a.get('difficulty')}/5",
            "Chi phí (điểm)": a.get("cost_points") or 0,
            "Giá trị ròng": a.get("net_value") or 0,
        })
    if rows:
        df = pd.DataFrame(rows)
        st.dataframe(df, width="stretch", hide_index=True,
                     column_config={"Giá trị ròng": st.column_config.NumberColumn(
                         "Giá trị ròng", help="Điểm − chi phí; âm = tốn kém hơn điểm nhận được.")})

    # ---- So sánh điểm-thuần vs chi-phí ----
    st.subheader("So sánh: Cực đại điểm (gross) vs Tối ưu chi phí (net)")
    cg, cn = st.columns(2)
    with cg:
        ui.cost_card("Lộ trình cực đại điểm", comparison["gross"]["score"], "đ",
                     f"{comparison['gross']['n_activities']} hoạt động · "
                     f"chi phí {comparison['gross']['cost_points']:g}đ · "
                     f"giá trị ròng {comparison['gross']['net_value']:g}đ")
    with cn:
        ui.cost_card("Lựa chọn tối ưu chi phí", comparison["net"]["score"], "đ",
                     f"{comparison['net']['n_activities']} hoạt động · "
                     f"chi phí {comparison['net']['cost_points']:g}đ · "
                     f"giá trị ròng {comparison['net']['net_value']:g}đ")
    if net_sel["rejected_due_to_cost"]:
        with st.expander(f"{len(net_sel['rejected_due_to_cost'])} hoạt động bị loại khi tối ưu chi phí"):
            st.dataframe(pd.DataFrame([{
                "Hoạt động": r["title"], "Giá trị ròng": r["net_value"],
                "Lý do": "; ".join(r["reasons"])} for r in net_sel["rejected_due_to_cost"]]),
                width="stretch", hide_index=True)

    # ---- Dự đoán hoạt động mới ----
    st.divider()
    _prediction_demo()

    # ---- Giải thích lộ trình (AI) ----
    st.divider()
    st.subheader("Giải thích lộ trình (Route Explanation)")
    provider, api_key, model = ui.ai_settings_from_session()
    if st.button("Sinh lời giải thích lộ trình", key="explain_route", type="primary"):
        with st.spinner("Đang sinh giải thích…"):
            text, source = explain_route_with_ai(
                result.get("route_full") or {"activities": route},
                profile, ui.criteria_records(),
                provider=provider, api_key=api_key, model=model)
        st.session_state["route_explanation"] = (text, source)
    if st.session_state.get("route_explanation"):
        text, source = st.session_state["route_explanation"]
        st.markdown(text)
        st.caption(f"Nguồn: {source} – chỉ diễn giải số liệu thật của lộ trình.")

    st.divider()
    left, right = st.columns([1.25, 1])
    with left:
        st.subheader("Đồ thị hoạt động (NetworkX DiGraph)")
        chosen_ids = [a["id"] for a in route]
        graph = result.get("graph") or nx.DiGraph()
        try:
            fig = pathway.draw_graph(graph, chosen_ids)
            st.pyplot(fig, width="stretch")
        except Exception as exc: # noqa: BLE001
            st.warning(f"Không vẽ được đồ thị: {exc}")
        st.caption(f"Đỉnh: **{graph.number_of_nodes()}**"
                   f"· Cạnh: **{graph.number_of_edges()}**tương thích thời gian.")
        with st.expander("So sánh 2 phương pháp tối ưu trên cùng đồ thị"):
            plain = result.get("plain_longest_path", {})
            st.write(f"**(a) `nx.dag_longest_path` (trọng số điểm, KHÔNG xét trần):**"
                     f"tổng {plain.get('total_expected_score', 0):g}đ, {len(plain.get('nodes', []))} hoạt động.")
            st.write(f"**(b) Quy hoạch động trên DAG tôn trọng trần tiêu chí (kết quả chính):**"
                     f"tổng {result.get('dp', {}).get('total_expected_score', 0):g}đ.")
            # Điểm theo tiêu chí từ bảng phân tích
            if rows:
                by_crit = {}
                for r in rows:
                    by_crit[r["Tiêu chí"]] = by_crit.get(r["Tiêu chí"], 0) + r["Điểm KV"]
                if by_crit:
                    st.write("**Điểm theo tiêu chí trong lộ trình:**")
                    st.dataframe(pd.DataFrame([{"Tiêu chí": k, "Điểm": round(v, 2)}
                                              for k, v in by_crit.items()]),
                                 width="stretch", hide_index=True)
    with right:
        st.subheader("Hoạt động bị loại")
        exc = result
        if exc.get("excluded_conflicts"):
            st.markdown("**Trùng giờ học chính khóa CTĐB:**")
            st.dataframe(pd.DataFrame(exc["excluded_conflicts"])[
                ["title", "activity_time", "lesson"]].rename(columns={
                    "title": "Hoạt động", "activity_time": "Thời gian",
                    "lesson": "Tiết học bị trùng"}), width="stretch", hide_index=True, height=170)
        else:
            st.caption("Không có hoạt động trùng giờ học.")
        st.markdown("**Bị loại vì dữ liệu/nhãn:**")
        if exc.get("excluded_missing"):
            st.dataframe(pd.DataFrame(exc["excluded_missing"])[["title", "reason"]].rename(
                columns={"title": "Hoạt động", "reason": "Lý do"}), width="stretch",
                hide_index=True, height=260)
        else:
            st.caption("Không có.")

    st.divider()
    st.subheader("Hoạt động khám phá (chưa đủ điều kiện)")
    discover = database.get_activities()
    discover = discover[discover["relevance_label"].isin(
        [config.LABEL_EVENT_CANDIDATE, config.LABEL_INSUFFICIENT])]
    if discover.empty:
        st.caption("Không có hoạt động nào trong diện khám phá.")
    else:
        st.caption("Chưa rõ quyền lợi ĐRL hoặc thiếu thông tin – bổ sung/xác minh ở Tab 3.")
        cols = [c for c in ("id", "title", "start_time", "location", "relevance_label",
                            "is_missing_time", "is_missing_location")
                if c in discover.columns]
        st.dataframe(discover[cols].rename(columns={
            "id": "ID", "title": "Hoạt động", "start_time": "Bắt đầu", "location": "Địa điểm",
            "relevance_label": "Nhãn", "is_missing_time": "Thiếu TG",
            "is_missing_location": "Thiếu ĐĐ"}), width="stretch", hide_index=True, height=220)
