/** Display-only categorization by literal title; no inferred eligibility/points. */
export function activityKind(title=''){
 const t=title.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[đĐ]/g,'d').toLowerCase();
 if(/thu vien|scopus|tim kiem.*tai lieu/.test(t))return {id:'academic',label:'Tri thức & thư viện',format:'Chuyên đề / Thư viện',icon:'academic'};
 if(/seminar|hoc thuat|hoi thao/.test(t))return {id:'academic',label:'Góc học thuật',format:'Seminar / Hội thảo',icon:'academic'};
 if(/tham quan|doanh nghiep|cong ty/.test(t))return {id:'career',label:'Kết nối nghề nghiệp',format:'Trải nghiệm / Doanh nghiệp',icon:'career'};
 if(/tap huan|workshop|ky nang|chuyen de/.test(t))return {id:'skills',label:'Trạm kỹ năng',format:'Workshop / Tập huấn',icon:'skills'};
 if(/tinh nguyen|cong dong|hien mau/.test(t))return {id:'community',label:'Vì cộng đồng',format:'Hoạt động cộng đồng',icon:'community'};
 return {id:'event',label:'Khám phá cùng Buddy',format:'Thông tin hoạt động',icon:'event'};
}
export function activityWhen(value){
 if(!value)return 'Chưa cập nhật thời gian';
 const raw=String(value),d=new Date(raw.replace(' ','T'));
 if(Number.isNaN(d.getTime()))return raw;
 const date=d.toLocaleDateString('vi-VN');
 return date+(/(?:T|\s)\d{2}:\d{2}/.test(raw)&&!/(?:T|\s)00:00/.test(raw)?` · ${d.toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'})}`:'');
}
