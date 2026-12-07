"""Conservative PDF matching for participant activities, not school approval.
Legacy DEFAULT_RANGE/POST_MENTION/PREDICTED_MODEL numbers are deliberately ignored.
Unresolved activities remain in the warehouse but contribute no invented points.
"""
import math
import re
import unicodedata
from .regulation import RULES, VERSION, SOURCE_URL, rule_context

RULE_MAP={r['code']:r for r in RULES}

def norm(value):
    text=unicodedata.normalize('NFD',str(value or '')).lower().replace('đ','d')
    return ''.join(c for c in text if unicodedata.category(c)!='Mn')

def finite(value):
    try:
        value=float(value)
        return value if math.isfinite(value) else None
    except (ValueError,TypeError): return None


def evaluate(activity):
    a=activity or {}
    result=dict(min=None,max=None,mid=None,source='REGULATION_UNRESOLVED',label='Chưa đủ căn cứ',
                known=False,official=False,rule_code=None,criterion_code=a.get('criterion_code') or '',
                conditions=[],reason='Chưa xác định được mục quy chế và điều kiện áp dụng.',
                version=VERSION,source_url=SOURCE_URL,role='Người tham gia',conditional=True)
    def matched(code,lo,hi=None,extra=None):
        hi=lo if hi is None else hi
        rule=RULE_MAP[code]
        return {**result,**rule_context(code),'min':float(lo),'max':float(hi),'mid':round((lo+hi)/2,2),
                'source':'REGULATION_CONDITIONAL','label':'Theo quy chế · có điều kiện','known':True,
                'rule_code':code,'criterion_code':'TC_'+code.split('.')[0],
                'conditions':[rule['title'],*([rule['note']] if rule['note'] else []),
                              *(extra or []),'Có minh chứng tham gia và được đơn vị có thẩm quyền công nhận.'],
                'reason':rule['points']}
    # Explicit human overrides stay visibly separate from PDF-derived points.
    if a.get('score_estimate_source')=='ADMIN_SET':
        lo,hi=finite(a.get('expected_score_min')),finite(a.get('expected_score_max'))
        if lo is None: lo=finite(a.get('expected_score'))
        if hi is None: hi=lo
        if lo is not None and hi is not None and min(lo,hi)>=0:
            lo,hi=sorted((lo,hi))
            return {**result,'min':lo,'max':hi,'mid':(lo+hi)/2,'source':'ADMIN_SET','known':True,
                    'label':'Nhập tay · chưa đối chiếu PDF','conditional':False,'reason':'Điểm do người quản lý nhập, không phải quy đổi tự động theo PDF.',
                    'conditions':['Cần kiểm tra mục quy chế và minh chứng trước khi công nhận.']}
    title=norm(a.get('title'))
    body=norm(next((a.get(key) for key in ('raw_text','description') if isinstance(a.get(key),str) and a.get(key).strip()),''))
    primary=title if len(title.strip())>12 and title.strip() not in ('thong bao hoat dong','thong bao su kien') else title+' '+body[:500]
    primary=primary.replace('truong dai hoc khoa hoc tu nhien','').replace('dai hoc khoa hoc tu nhien','')
    if str(a.get('relevance_label') or '').upper()=='NOT_RELEVANT' or re.search(r'khong (?:duoc )?cong (?:diem )?(?:drl|diem ren luyen)',body+' '+title):
        return {**result,'reason':'Nội dung không phù hợp hoặc thông báo không cộng ĐRL.'}
    if re.search(r'tuyen.{0,30}(?:cong tac vien|tinh nguyen vien|ban to chuc)|tuyen (?:ctv|btc)|danh cho (?:btc|cong tac vien)',primary):
        return {**result,'reason':'Cần xác định vai trò BTC/cộng tác viên và cấp tổ chức; không áp điểm người tham gia.'}
    # Specific community/legal campaigns precede generic academic/contest cues.
    campaign=any(k in primary for k in ('cuoc thi','hoi thi','chuong trinh','tuyen truyen'))
    if campaign and (re.search(r'\b(?:hiv|aids)\b',primary) or any(k in primary for k in ('phong chong dich','phong chong ma tuy','tuyen truyen phap luat','tim hieu phap luat','hien phap'))):
        return matched('4.6',10,extra=['Hoạt động tuyên truyền pháp luật/phòng chống tệ nạn, dịch bệnh theo mục4.6; cần xác nhận tham gia hợp lệ.'])
    political=any(k in primary for k in ('khoa hoc chinh tri','mac-lenin','mac lenin','tu tuong ho chi minh'))
    sports=any(k in primary for k in ('bong da','bong ro','bong chuyen','cau long','the duc','the thao'))
    def contest31():
        level=title+' '+norm(a.get('organizer'))
        rate=10 if re.search(r'cap truong|doan truong|toan truong',level) else 5 if re.search(r'cap khoa|doan khoa',level) else None
        return matched('3.1',rate or 5,rate or 10,extra=['Phải hoàn tất vòng đầu tiên; cấp Khoa5đ, cấp Trường trở lên10đ. Cần xác nhận cấp tổ chức.'])
    if (political and any(k in primary for k in ('cuoc thi','hoi thi','olympic'))) or (sports and 'hoi thao' in primary):
        return contest31()
    academic=any(k in primary for k in ('hoc thuat','khoa hoc','ky nang','huong nghiep','nghien cuu','lap trinh','cong nghe','tri tue nhan tao','so cap cuu','ngoai ngu','tieng anh','toan hoc','xac suat','thong ke','dai so','giai tich','hinh hoc','vat ly','hoa hoc','sinh hoc','logistic regression','machine learning','mathematics','aben','topo','to hop','phuong trinh','dinh ly','ly thuyet so','algebra','statistics','probability')) or bool(re.search(r'\bAI\b',str(a.get('title') or '')))
    seminar=any(k in primary for k in ('hoi thao','workshop','seminar','toa dam','chuyen de','tap huan','talkshow','talk show'))
    if seminar and not academic:
        academic=any(k in body[:4000] for k in ('hoc thuat','ky nang','nghien cuu','huong nghiep','toan hoc','xac suat','thong ke','tri tue nhan tao','bao cao vien'))
    # Specific international-delegate status is not ordinary seminar attendance.
    if seminar and 'quoc te' in primary and 'tu ung tuyen' in body+' '+title:
        return matched('3.13',10,extra=['Cần tư cách đại biểu; không chỉ đăng ký dự thính.'])
    if seminar and academic: return matched('1.9',5)
    if 'hien mau' in primary: return matched('4.2',10,extra=['Cần giấy chứng nhận hiến máu; không áp cho chỉ đăng ký hoặc hỗ trợ tổ chức.'])
    if any(k in primary for k in ('quyen gop','quyen tang','ung ho dong bao','dong gop tu thien')):
        return matched('4.5',3,extra=['Tính theo đợt; tổ chức phát động phải phù hợp quy chế.'])
    if any(k in primary for k in ('tinh nguyen','mua he xanh','xuan tinh nguyen','chu nhat xanh')):
        # Calendar span is NOT actual service time. Only explicitly stated service is used.
        m=re.search(r'(?:thoi gian (?:thuc te )?(?:phuc vu|tinh nguyen)|phuc vu thuc te|thoi luong tinh nguyen)\s*[:=]?\s*(\d+(?:[.,]\d+)?)\s*(gio|ngay|tuan)',body+' '+title)
        if m:
            duration=float(m[1].replace(',','.'))*{'gio':1,'ngay':24,'tuan':168}[m[2]]
            if duration>0: return matched('4.3',5 if duration<24 else 10 if duration<168 else 15,
                                         extra=['Thời gian khai trong bài phải là thời gian thực tế phục vụ, có xác nhận.'])
        return {**result,**rule_context('4.3'),'rule_code':'4.3','criterion_code':'TC_4','reason':'Chưa có thời gian thực tế phục vụ; không suy từ lịch bắt đầu/kết thúc.',
                'conditions':['Mục 4.3: dưới24h +5;24h–dưới1 tuần +10; từ1 tuần +15.','Cần xác nhận thời gian thực tế và đơn vị tổ chức hợp lệ.']}
    if 'danh gia mon hoc' in primary or 'danh gia khoa hoc' in primary:
        return matched('2.2',5,extra=['Phải đánh giá trên50% môn đăng ký; năm cuối còn có đánh giá khóa học. Không cộng mỗi môn5đ.'])
    if any(k in primary for k in ('khao sat','dieu tra xa hoi')):
        return matched('2.3',5,extra=['Không trùng nội dung mục2.2; phải thuộc đợt khảo sát được công nhận.'])
    if any(k in primary for k in ('tu van tuyen sinh','ngay hoi viec lam')):
        return matched('3.8',5,extra=['Hoạt động từ cấp Khoa trở lên, tính theo đợt.'])
    if 'doi thoai' in primary and any(k in primary for k in ('sinh vien','nha truong','hieu truong')):
        return matched('3.10',5)
    if any(k in primary for k in ('tim hieu lich su truong','tim hieu lich su nha truong','tim hieu lich su dhqg')): return matched('3.9',5)
    competition=any(k in primary for k in ('cuoc thi','hoi thi','olympic','hackathon','giai bong','giai the thao','hoi thao the thao'))
    if competition:
        if academic or any(k in primary for k in ('olympic','hackathon')):
            return matched('1.6',5,extra=['Cuộc thi từ cấp Khoa; phải hoàn tất vòng đầu tiên, không chỉ đăng ký.'])
        if any(k in primary for k in ('bong da','bong ro','bong chuyen','cau long','van nghe','van hoa','the thao','chinh tri','lich su')):
            return contest31()
    return result
