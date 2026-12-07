"""Reference transcribed from the user-supplied 2020 regulation + 2023 amendment.
Rules are reference/forecast inputs, never proof of school approval.
TC_1..TC_5 are application GROUP codes, not the document's 13 criterion numbers.
"""
SOURCE_URL = 'https://hcmus.edu.vn/wp-content/uploads/2026/06/QD-1028-2739-QC-DRL-2020_2023.pdf'
VERSION = 'HCMUS-1028-2020+2739-2023'
GROUP_SPECS = [
 ('TC_1','Học tập và nghiên cứu khoa học',30,'Tiêu chí 1–3'),
 ('TC_2','Chấp hành nội quy, quy chế của Nhà trường',20,'Tiêu chí 4'),
 ('TC_3','Hoạt động chính trị, xã hội, văn hóa và thể thao',25,'Tiêu chí 5–7'),
 ('TC_4','Xây dựng và phát triển cộng đồng',25,'Tiêu chí 8–10'),
 ('TC_5','Các nội dung khuyến khích cộng thêm',30,'Tiêu chí 11–13'),
]
GROUPS = [dict(code=code,name=name,category=f'{i}. {name}',max_score=cap,mandatory=False,
 evidence_required='Minh chứng và xác nhận của đơn vị có thẩm quyền theo từng mục; không tự công nhận chỉ bằng khai báo.',
 rule_reference=f'Nhóm {i}, {criteria}; QĐ 1028 ngày 04/09/2020, sửa đổi QĐ 2739 ngày 12/12/2023.',is_demo=0)
 for i,(code,name,cap,criteria) in enumerate(GROUP_SPECS,1)]

def rule(code, title, points, note='', amended=False):
 return dict(code=code,title=title,points=points,note=note,amended_2023=amended)

RULES = [
 rule('1.1','Không vi phạm quy chế đào tạo, quy định trách nhiệm cán bộ/người học trong kỳ thi','+15 điểm/học kỳ',amended=True),
 rule('1.2','Điểm trung bình tích lũy trong học kỳ','5,0–<6,5: +5; 6,5–<8,0: +7; 8,0–<9,0: +10; 9,0–10: +15'),
 rule('1.3','Giữ xếp loại Xuất sắc so với học kỳ trước','+5 điểm'),
 rule('1.4','Tăng điểm trung bình tích lũy so với học kỳ trước','0,1–<0,2: +2; 0,2–<0,4: +4; 0,4–<0,6: +6; 0,6–<0,8: +8; từ 0,8: +10'),
 rule('1.5','Tác giả đề tài nghiên cứu khoa học theo phạm vi quy định','+15 điểm/đề tài','Gồm khóa luận, tiểu luận tốt nghiệp hoặc chương trình/cuộc thi NCKH từ cấp Khoa.'),
 rule('1.6','Thi học thuật từ cấp Khoa, hoàn tất vòng đầu tiên','+5 điểm/cuộc thi'),
 rule('1.7','Tổ chức cuộc thi học thuật từ cấp Khoa','BTC: +10; cộng tác viên: +5 điểm/hoạt động','Có xác nhận của Thường trực BTC.'),
 rule('1.8','Sinh hoạt thường xuyên tại CLB học thuật, phòng thí nghiệm, thư viện','+5 điểm/học kỳ','Ít nhất 3 lần/tháng và có xác nhận.'),
 rule('1.9','Tham gia/tổ chức sinh hoạt, hội thảo học thuật, kỹ năng, NCKH, tư vấn hướng nghiệp','+5 điểm/hoạt động'),
 rule('2.1','Không vi phạm nội quy, quy chế, quy định Nhà trường','+15 điểm','Không gồm nội dung mục 1.1.'),
 rule('2.2','Đánh giá trên 50% số môn đăng ký; sinh viên năm cuối đánh giá khóa học','+5 điểm'),
 rule('2.3','Tham gia khảo sát, điều tra xã hội','+5 điểm/đợt','Không trùng nội dung 2.2.',True),
 rule('3.1','Hoàn tất vòng đầu cuộc thi chính trị, lịch sử, văn hóa, văn nghệ, thể thao','Cấp trường trở lên: +10; cấp Khoa: +5 điểm/cuộc thi'),
 rule('3.2','Chứng nhận danh hiệu sức khỏe thể chất theo quy định','+5 điểm'),
 rule('3.3','Tham gia đợt huy động lực lượng cấp Trường/Khoa','+5 điểm/hoạt động'),
 rule('3.4','Thành viên tích cực, sinh hoạt thường xuyên CLB sở thích hoặc đội/nhóm theo quy định','+5 điểm','Có xác nhận của đơn vị quản lý.'),
 rule('3.5','Tham gia hoạt động cấp lớp','+5 điểm/hoạt động','Có xác nhận của Ban cán sự lớp hoặc BCH Chi đoàn/Chi hội.'),
 rule('3.6','Thành viên đội tuyển cấp trường trở lên','+15 điểm','Cuộc thi/chương trình có từ 4 đội tuyển tham dự.'),
 rule('3.7','Không vi phạm hoặc che giấu các tệ nạn xã hội','+10 điểm'),
 rule('3.8','Tư vấn tuyển sinh, Ngày hội việc làm từ cấp Khoa','+5 điểm/đợt',amended=True),
 rule('3.9','Tìm hiểu lịch sử Nhà trường, tổ chức đoàn thể, ĐHQG-HCM','+5 điểm/hoạt động'),
 rule('3.10','Góp ý văn bản, chương trình đối thoại xây dựng Nhà trường/ĐHQG-HCM','+5 điểm/đợt'),
 rule('3.11','Tác giả/đồng tác giả dự án truyền thông giới thiệu Nhà trường/ĐHQG-HCM','+15 điểm/dự án','Đăng tải/chia sẻ trên kênh thông tin chính thống của Nhà trường.'),
 rule('3.12','Đại biểu chính thức do Trường/ĐHQG-HCM tuyển chọn giao lưu khu vực/quốc tế','+15 điểm/hoạt động'),
 rule('3.13','Tự ứng tuyển chương trình giao lưu, trao đổi, hội thảo quốc tế','+10 điểm/hoạt động'),
 rule('3.14','BTC/cộng tác viên hoạt động mục 3.1–3.13','BTC cấp trường trở lên: +10; CTV cấp trường trở lên: +5; BTC lớp/Khoa: +5; CTV Khoa: +3 điểm/hoạt động','Có xác nhận của Thường trực BTC.'),
 rule('4.1','Không vi phạm pháp luật','+10 điểm'),
 rule('4.2','Hiến máu tình nguyện','+10 điểm','Có giấy chứng nhận.'),
 rule('4.3','Tình nguyện vì cộng đồng, tính thời gian thực tế phục vụ','Dưới 24 giờ: +5; từ 24 giờ đến dưới 1 tuần: +10; từ 1 tuần: +15 điểm/hoạt động','Trong trường từ cấp lớp; ngoài trường do đơn vị có tư cách pháp nhân tổ chức hợp pháp.'),
 rule('4.4','BTC/cộng tác viên hoạt động tình nguyện','BTC cấp trường trở lên: +10; CTV cấp trường trở lên: +5; BTC lớp/Khoa: +5; CTV Khoa: +3 điểm/hoạt động'),
 rule('4.5','Tham gia quyên góp do tổ chức, đơn vị trong hoặc ngoài trường phát động','+3 điểm/đợt',amended=True),
 rule('4.6','Tuyên truyền Hiến pháp, pháp luật, phòng chống tệ nạn/dịch bệnh theo quy định','+10 điểm/hoạt động'),
 rule('4.7','Thành viên Ban cán sự lớp được đánh giá hoàn thành tốt nhiệm vụ trở lên','+10 điểm tại học kỳ đánh giá','Không phải chỉ giữ chức vụ là được cộng; cần kết quả đánh giá trong năm học và đúng học kỳ đánh giá.'),
 rule('4.8','Đoàn viên hoàn thành xuất sắc nhiệm vụ hoặc Đảng viên hoàn thành tốt nhiệm vụ','+10 điểm tại học kỳ đánh giá','Phân loại do đơn vị có thẩm quyền; không suy ra từ chức vụ cán bộ Đoàn/Hội.'),
 rule('5.1','Khen thưởng thành tích đặc biệt theo quy định','Olympic/học thuật/NCKH quốc tế: +20; quốc gia: +15; bằng khen Giám đốc ĐHQG/Chủ tịch UBND tỉnh-thành: +15; bằng khen đoàn thể: +10; giấy khen Hiệu trưởng: +10; giấy khen đoàn thể/chính quyền từ cấp xã: +5 điểm/lần','Cùng một nội dung chỉ tính hình thức khen thưởng cao nhất.'),
 rule('5.2','Giải thưởng cuộc thi, sân chơi từ cấp Khoa','Vô địch/Đặc biệt/Nhất: +5; các giải còn lại quy định ở mục 5.2: +3 điểm/lần','Chỉ tính giải cao nhất; không áp dụng lại trường hợp đã tính ở mục 5.1. Đối chiếu PDF gốc về tên giải.'),
 rule('5.3','Đội tuyển Olympic/học thuật hoặc giải học thuật, nghiên cứu, sáng tạo, khởi nghiệp từ cấp thành','+15 điểm'),
 rule('5.4','Tác giả/đồng tác giả bài báo tạp chí quốc tế uy tín hoặc hội thảo khoa học quốc tế','+25 điểm/bài tại học kỳ đăng bài',amended=True),
 rule('5.5','Tác giả/đồng tác giả bài báo tạp chí trong nước uy tín hoặc hội thảo khoa học quốc gia','+15 điểm/bài tại học kỳ đăng bài',amended=True),
 rule('5.6','Giải thưởng từ tổ chức chính phủ, phi chính phủ, đa quốc gia được phép hoạt động tại Việt Nam','+10 điểm/giải'),
 rule('5.7','Học bổng vượt khó hoặc được Hội đồng cấp Khoa thống nhất đề xuất theo quy định','+10 điểm/học kỳ được trao học bổng'),
 rule('5.8','Mồ côi cả cha lẫn mẹ','+20 điểm/học kỳ'),
 rule('5.9','Sinh viên khuyết tật, khó khăn đi lại và sinh hoạt','+10 điểm/học kỳ'),
 rule('5.10','Hộ nghèo/cận nghèo được hưởng chính sách theo quy định','+10 điểm/học kỳ'),
 rule('5.11','Miễn giảm học phí, không trùng 3 trường hợp mục 5.8–5.10','+10 điểm/học kỳ'),
 rule('6.1','Không tham gia/cung cấp sai khai báo, điều tra do Nhà trường yêu cầu','−5 điểm/đợt'),
 rule('6.2','Không khai báo, xác nhận ngoại trú','−15 điểm/học kỳ'),
 rule('6.3','Không hoàn thành nhiệm vụ Ban cán sự lớp hoặc cán bộ Đoàn/Hội','−5 điểm/lần'),
 rule('6.4','Không hoàn thành tuần sinh hoạt công dân','Thiếu nội dung: −20 điểm/đợt; đủ nội dung nhưng thiếu/không đạt bài thu hoạch: −10 điểm/đợt'),
 rule('6.5','Kỷ luật Khiển trách','−10 điểm trong học kỳ nhận quyết định'),
 rule('6.6','Kỷ luật Cảnh cáo trở lên','−20 điểm trong học kỳ nhận quyết định',amended=True),
 rule('6.7','Đoàn viên xếp loại Không hoàn thành nhiệm vụ','−5 điểm/lần',amended=True),
]


# PDF hierarchy: TC_1..TC_5 remain storage GROUP ids, never criterion numbers.
CRITERION_TITLES = {
 1:'Chấp hành các quy chế, quy định liên quan học vụ và khảo thí',
 2:'Có kết quả học tập tốt và sự tiến bộ của mỗi học kỳ',
 3:'Sự chủ động tham gia nghiên cứu khoa học và các hoạt động học thuật ngoại khóa',
 4:'Chấp hành nội quy, quy chế và các quy định được áp dụng trong Nhà trường',
 5:'Chủ động tham gia các hoạt động chính trị - xã hội, văn hóa - văn nghệ, thể dục - thể thao',
 6:'Tham gia phòng chống tội phạm và các tệ nạn xã hội trong nhà trường và nơi lưu trú',
 7:'Chủ động tham gia xây dựng, đóng góp, quảng bá hình ảnh của Nhà trường và ĐHQG-HCM',
 8:'Chấp hành pháp luật và các văn bản quy phạm pháp luật',
 9:'Sự chủ động tham gia các hoạt động tình nguyện, hành động giải quyết vấn đề xã hội, các hoạt động chung của lớp, khoa và Nhà trường',
 10:'Tham gia tuyên truyền các chủ trương của Đảng, chính sách, pháp luật của Nhà nước trong cộng đồng',
 11:'Thành tích xuất sắc trong các kỳ thi, cuộc thi, học tập và rèn luyện',
 12:'Có tinh thần vượt khó, phấn đấu vươn lên trong học tập và cuộc sống',
 13:'Các trường hợp có hoàn cảnh đặc biệt',
}
PART_TITLES = {
 1:'Tham gia học tập và nghiên cứu khoa học',
 2:'Chấp hành nội quy, quy chế và các quy định được áp dụng trong Nhà trường',
 3:'Tham gia các hoạt động chính trị - xã hội, văn hóa - văn nghệ, thể dục - thể thao; phòng chống tội phạm và các tệ nạn xã hội',
 4:'Hành động hướng đến xây dựng và phát triển cộng đồng',
 5:'Các nội dung khuyến khích cộng thêm',6:'Điểm trừ',
}

def rule_context(code):
 """Reference hierarchy, not evidence that a person satisfies a rule.
 The PDF shares a heading for criteria5/6; do not invent a unique parent
 for the mixed security/club and mobilization content.3.14 spans5–7.
 """
 try: part,item=map(int,code.split('.'))
 except (ValueError,AttributeError): return {}
 if not any(r['code']==code for r in RULES): return {}
 numbers=[]
 if part==1: numbers=[1 if item==1 else 2 if item<=4 else 3]
 elif part==2: numbers=[4]
 elif part==3:
  numbers=([7] if 8<=item<=13 else [5,6,7] if item==14 else
           [6] if item==7 else [5,6] if item in (3,4) else [5])
 elif part==4: numbers=[8 if item==1 else 9 if item<=5 else 10]
 elif part==5: numbers=[11 if item<=6 else 12 if item==7 else 13]
 return dict(part_number=part,part_title=PART_TITLES[part],group_code=f'TC_{part}' if part<6 else None,
             criterion_number=numbers[0] if len(numbers)==1 else None,criterion_numbers=numbers,
             criterion_title=CRITERION_TITLES[numbers[0]] if len(numbers)==1 else '',
             criterion_titles=[CRITERION_TITLES[n] for n in numbers],
             source_url=SOURCE_URL+('#page=10' if code=='1.9' else '#page=9' if part==1 else ''),
             amended_2023=next(r['amended_2023'] for r in RULES if r['code']==code))


def reference():
 return dict(version=VERSION,source_url=SOURCE_URL,total_cap=100,group_caps_total=130,
  groups=[{**g,'rules':[{**r,**rule_context(r['code'])} for r in RULES if r['code'].startswith(str(i)+'.')]} for i,g in enumerate(GROUPS,1)],
  deduction_options=DEDUCTION_SPECS,
  deductions=[r for r in RULES if r['code'].startswith('6.')],
  classifications=[{'min':90,'label':'Xuất sắc'},{'min':80,'label':'Tốt'},{'min':65,'label':'Khá'}, {'min':50,'label':'Trung bình'},{'min':35,'label':'Yếu'},{'min':None,'label':'Kém'}],
  notes=['5 nhóm nội dung, 13 tiêu chí chi tiết; TC_1…TC_5 trong app là mã nhóm, không phải số tiêu chí trong PDF.',
   'Cộng theo trần từng nhóm 30/20/25/25/30 rồi giới hạn tổng ở 100. Điểm trừ không giới hạn theo quy chế.',
   'Không tự cộng điểm tuân thủ, thành tích hoặc hoàn cảnh khi chưa có thông tin/minh chứng. Điểm dự kiến không phải điểm được trường công nhận.',
   'Khiển trách: xếp loại không quá Khá; Cảnh cáo: không quá Trung bình; đình chỉ/buộc thôi học xử lý theo Điều 8, không suy ra chỉ từ tổng điểm.',
   'Sửa đổi 2023: nghỉ học tạm thời/không đăng ký học phần trong thời gian đào tạo: Trung bình (50 điểm) theo Điều 8.5.',
   'Điểm năm/toàn khóa là trung bình các học kỳ chính có đánh giá. Chương trình theo đề án có 3 học kỳ/năm theo sửa đổi 2023.',
   'Cộng toàn khóa +10 cho thủ khoa đầu ra; +5 cho giải quốc gia trở lên khi đủ điều kiện kỷ luật theo Điều 8.10–11; không cộng thành điểm một học kỳ.'])


def officer_bonus(profile):
 p=profile or {}
 eligible=p.get('officer_role')=='class_committee' and p.get('officer_assessment') in ('completed_well','completed_excellent')
 status=p.get('officer_score_status','unknown')
 points=10 if eligible and status=='not_included' else 0
 return dict(criterion_code='TC_4',rule_code='4.7',eligible_points=10 if eligible else 0,applied_points=points,
  score_status=status,source='SELF_DECLARED',official=False,
  note=('Dự kiến +10 vào nhóm 4 theo khai báo, chưa được trường xác nhận.' if points else
        'Không cộng lại: bạn khai điểm này đã có trong điểm hiện tại/đồng bộ.' if eligible and status=='included' else
        'Chưa cộng: cần xác nhận điểm 4.7 chưa có trong dữ liệu hiện tại.' if eligible else
        'Chỉ Ban cán sự lớp được đánh giá hoàn thành tốt trở lên mới đủ điều kiện mục 4.7.'))

# Numeric, auditable forecast rules; amounts are never accepted from the client.
DEDUCTION_SPECS = [
 dict(code='6.1',title='Thiếu / sai khảo sát bắt buộc',points=5,unit='đợt',max_count=1000),
 dict(code='6.2',title='Chưa khai báo ngoại trú',points=15,unit='học kỳ',max_count=1),
 dict(code='6.3',title='Không hoàn thành công tác cán bộ',points=5,unit='lần',max_count=1000),
 dict(code='6.4',title='Chưa hoàn thành sinh hoạt công dân',points=20,unit='đợt',max_count=1000,
      variants=[dict(value='absent',label='Thiếu nội dung',points=20),dict(value='report',label='Thiếu / chưa đạt bài thu hoạch',points=10)]),
 dict(code='6.5',title='Kỷ luật khiển trách',points=10,unit='học kỳ quyết định',max_count=1),
 dict(code='6.6',title='Kỷ luật cảnh cáo trở lên',points=20,unit='học kỳ quyết định',max_count=1),
 dict(code='6.7',title='Đoàn viên không hoàn thành nhiệm vụ',points=5,unit='lần',max_count=1000),
]


def deduction_forecast(profile):
 p=profile or {}
 entries=p.get('deduction_entries') or []
 if isinstance(entries,str):
  import json
  try: entries=json.loads(entries)
  except (ValueError,TypeError): entries=[]
 specs={s['code']:s for s in DEDUCTION_SPECS}
 rows=[];seen=set()
 for entry in entries if isinstance(entries,list) else []:
  if not isinstance(entry,dict): continue
  code=entry.get('code');spec=specs.get(code)
  if not spec or code in seen: continue
  count=entry.get('count',1)
  if isinstance(count,bool) or not isinstance(count,int) or not 1<=count<=spec['max_count']: continue
  rate=spec['points'];variant=entry.get('variant','absent')
  if code=='6.4':
   choices={v['value']:v['points'] for v in spec['variants']}
   if variant not in choices: continue
   rate=choices[variant]
  seen.add(code)
  rows.append(dict(code=code,title=spec['title'],count=count,rate=rate,points=rate*count,variant=variant if code=='6.4' else None))
 total=sum(row['points'] for row in rows)
 status=p.get('deduction_score_status','unknown')
 return dict(entries=rows,declared_points=total,applied_points=total if status=='not_included' else 0,
             score_status=status,source='SELF_DECLARED',official=False,
             discipline_note=('Khiển trách: xếp loại không quá Khá.' if '6.5' in seen else '')+
                (' Cảnh cáo: không quá Trung bình; đình chỉ/buộc thôi học: không đánh giá, cần đối chiếu quyết định.' if '6.6' in seen else ''))


def profile_goal_forecast(profile, group4_current=None):
 """Scenario on top of the saved total, never a write to the school score.
 No completed-activity forecast is added here (it may already be in the total).
 """
 p=profile or {};base=p.get('current_total_score')
 officer=officer_bonus(p);deductions=deduction_forecast(p)
 bonus=officer['applied_points']
 if group4_current is not None: bonus=min(bonus,max(0,25-float(group4_current)))
 value=None if base is None else round(min(100,float(base)+bonus-deductions['applied_points']),2)
 return dict(base_score=base,score=value,officer_bonus=bonus,deductions=deductions['applied_points'],
             group4_current=group4_current,group4_cap_known=group4_current is not None,
             is_projected=bool(officer['applied_points'] or deductions['applied_points']),
             officer_capped=bool(officer['applied_points'] and bonus<officer['applied_points']),official=False)
