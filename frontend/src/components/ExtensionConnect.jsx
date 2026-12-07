import { useState } from "react";
import { Download, Puzzle, Link2, ArrowRight, CheckCircle2, Loader2, ChevronDown } from "lucide-react";
import { api } from "../services/api.js";

export default function ExtensionConnect({ compact = false }) {
  const [downloading, setDownloading] = useState(false);
  const [feedUrl, setFeedUrl] = useState("");
  const [loadingFeed, setLoadingFeed] = useState(false);
  const [downloadError, setDownloadError] = useState("");
  const [feedError, setFeedError] = useState("");
  const [result, setResult] = useState(null);
  const [downloaded, setDownloaded] = useState(false);
  const download = async () => {
    if (downloading) return;
    setDownloading(true); setDownloadError("");
    try {
      const response = await fetch("/api/extension/download", { credentials: "same-origin" });
      if (!response.ok || !response.headers.get("content-type")?.includes("application/zip")) throw new Error("Chưa tải được gói extension. Vui lòng thử lại.");
      const blob = await response.blob();
      const href = URL.createObjectURL(blob), link = document.createElement("a");
      link.href = href; link.download = "smart-drl-extension.zip";
      document.body.appendChild(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(href), 10000);
      setDownloaded(true);
    } catch (e) { setDownloadError(e.message); }
    finally { setDownloading(false); }
  };
  const readFeed = async e => {
    e.preventDefault();
    if (loadingFeed) return;
    setLoadingFeed(true); setFeedError(""); setResult(null);
    try {
      const url = new URL(feedUrl.trim());
      if (!["http:", "https:"].includes(url.protocol)) throw new Error("Dùng đường dẫn RSS / Atom HTTP(S) công khai.");
      const response = await api.post("/extension/feed", { url: url.href });
      setResult(response);
      window.dispatchEvent(new Event("activities:changed"));
    } catch (e) { setFeedError(e.message || "Không tải được feed."); }
    finally { setLoadingFeed(false); }
  };
  const instructions = <>
    <ol className="extension-install">{[["Tải & giải nén", "Giữ nguyên tất cả file trong cùng một thư mục."], ["Bật Developer mode", <>Mở <code>chrome://extensions</code> trong Chrome.</>], ["Chọn Load unpacked", "Chọn thư mục chứa manifest.json vừa giải nén."]].map(([title, text], index) => <li key={title}><span>{index + 1}</span><div><strong>{title}</strong><p>{text}</p></div></li>)}</ol>
    <p className="extension-privacy">Mở popup extension và cấp quyền kết nối tới Web này khi được hỏi. Gói tải tại đây đã điền sẵn URL hiện tại; nếu đổi link Web, cập nhật lại URL trong popup. Chỉ quét sau khi bạn yêu cầu, không đọc mật khẩu hoặc cookie.</p>
    <form className="extension-feed" onSubmit={readFeed}>
      <label htmlFor="extension-feed-url"><Link2 size={16} aria-hidden="true" />Hoặc nhập link RSS / Atom trực tiếp</label>
      <p>Nhập feed .xml hoặc /feed. Ảnh trong RSS sẽ được giữ; nhập lại để bổ sung ảnh cho bài cũ, không nhân đôi hoạt động.</p>
      <div className="extension-feed-row"><input id="extension-feed-url" className="input" type="url" required value={feedUrl} onChange={e => setFeedUrl(e.target.value)} placeholder="https://example.edu.vn/feed.xml" disabled={loadingFeed} /><button className="btn btn-ghost" type="submit" disabled={loadingFeed || !feedUrl.trim()}>{loadingFeed ? "Đang đọc…" : "Đọc & lưu feed"}<ArrowRight size={15} /></button></div>
      {feedError && <p className="extension-error" role="alert">{feedError}</p>}
      {result && <p className={result.errors?.length ? "extension-error" : "extension-success"} role="status">Đã thêm {result.inserted} bài · {result.duplicates} trùng · {result.activities} hoạt động · bổ sung ảnh cho {result.media_updated || 0} bài đã có.{result.errors?.length ? " Một số bài chưa phân tích được, hãy kiểm tra trong kho." : ""}</p>}
    </form>
  </>;
  return <section className={`card extension-connect ${compact ? "is-compact" : ""}`} aria-label="Smart DRL Extension 3-trong-1">
    <div className="extension-heading"><span className="extension-icon" aria-hidden="true"><Puzzle size={23} /></span><div><span className="extension-eyebrow">THU THẬP TỪ TRÌNH DUYỆT</span><h2>Smart DRL Extension</h2><p>3-trong-1: Portal + Web ĐRL + Facebook</p></div><span className="workspace-chip">Chrome · MV3</span></div>
    {!compact && <p className="extension-description">Đồng bộ TKB, điểm/tiêu chí ĐRL và quét bài từ Fanpage hoặc Group bạn có quyền xem. Không cần Facebook Worker hay Hugging Face Spaces.</p>}
    <button className="btn btn-primary extension-download" onClick={download} disabled={downloading}>{downloading ? <Loader2 className="extension-spin" size={17} /> : <Download size={17} />}{downloading ? "Đang tạo gói cài đặt…" : "Tải Smart DRL Extension (.zip)"}</button>
    {downloadError && <p className="extension-error" role="alert">{downloadError}</p>}
    {downloaded && <p className="extension-success" role="status"><CheckCircle2 size={15} />Đã tạo gói tải xuống. Giải nén trước khi cài, không chọn trực tiếp file ZIP.</p>}
    {compact ? <details className="extension-guide"><summary>Xem hướng dẫn cài đặt <ChevronDown size={15} aria-hidden="true" /></summary>{instructions}</details> : instructions}
  </section>;
}
