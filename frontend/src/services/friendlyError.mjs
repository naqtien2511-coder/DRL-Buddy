/** User-facing errors only: never echo validation inputs, stack traces or unknown backend prose. */
const FIELDS = {
  student_id:'mã số sinh viên', semester:'học kỳ', full_name:'họ và tên', faculty:'khoa',
  current_total_score:'điểm hiện tại', target_score:'mục tiêu ĐRL', score_type:'loại điểm',
  username:'tên đăng nhập', password:'mật khẩu', old_password:'mật khẩu hiện tại', new_password:'mật khẩu mới', email:'email', display_name:'tên hiển thị',
  course_name:'tên môn học / hoạt động', course_code:'mã môn học', day_of_week:'ngày trong tuần',
  start_time:'giờ bắt đầu', end_time:'giờ kết thúc', room:'phòng học', campus:'cơ sở',
  title:'tên hoạt động', text:'nội dung', content:'nội dung', note:'ghi chú',
  sync_source:'nguồn đồng bộ', student_profile:'hồ sơ sinh viên trong file JSON',
  drl_progress:'tiến độ ĐRL trong file JSON', timetable:'thời khóa biểu trong file JSON',
  criterion_code:'mã tiêu chí', payload:'nội dung file JSON', file:'file đã chọn',
};
const FALLBACK='Sóng chưa thực hiện được thao tác này. Bạn thử lại một chút nhé; nếu vẫn lỗi, hãy báo cho người quản trị.';
const joinNames=names=>names.length<2?names[0]:`${names.slice(0,-1).join(', ')} và ${names.at(-1)}`;
const fieldOf=error=>(Array.isArray(error?.loc)?[...error.loc].reverse():[]).find(key=>Object.hasOwn(FIELDS,key));
const isMissing=error=>error?.type==='missing'||error?.type==='value_error.missing'||(error?.type==='string_too_short'&&error?.ctx?.min_length===1)||/không được để trống|field required/i.test(error?.msg||'');
export function validationMessage(errors) {
  if(!Array.isArray(errors)||!errors.length)return 'Có thông tin chưa hợp lệ rồi. Bạn kiểm tra lại các mục vừa nhập giúp Sóng nhé.';
  const missing=[],notes=[];
  for(const error of errors){
    const key=fieldOf(error),name=FIELDS[key];
    if(!name){notes.push('Một mục dữ liệu chưa đúng định dạng. Bạn kiểm tra lại thông tin hoặc file JSON giúp Sóng nhé.');continue;}
    if(isMissing(error)){missing.push(name);continue;}
    const type=error?.type||'',ctx=error?.ctx||{};
    const limit=value=>typeof value==='number'&&Number.isFinite(value)?value:null;
    if(type==='string_too_short'&&limit(ctx.min_length)!==null)notes.push(`Bạn nhập ${name} từ ${ctx.min_length} ký tự giúp Sóng nhé.`);
    else if(type==='string_too_long'&&limit(ctx.max_length)!==null)notes.push(`Mục ${name} hơi dài rồi; bạn rút gọn còn tối đa ${ctx.max_length} ký tự nhé.`);
    else if(['current_total_score','target_score'].includes(key)&&/less_than|greater_than/.test(type))notes.push(`Bạn nhập ${name} trong khoảng 0–100 điểm nhé.`);
    else if(/greater_than|less_than/.test(type)){
      const bounds={greater_than_equal:['ít nhất',ctx.ge],greater_than:['lớn hơn',ctx.gt],less_than_equal:['không quá',ctx.le],less_than:['nhỏ hơn',ctx.lt]};
      const bound=bounds[type];notes.push(bound&&limit(bound[1])!==null?`Bạn nhập ${name} ${bound[0]} ${bound[1]} nhé.`:`Bạn kiểm tra lại giá trị của ${name} giúp Sóng nhé.`);
    }else if(/float|int|decimal/.test(type))notes.push(`Mục ${name} cần là một con số. Bạn kiểm tra lại nhé.`);
    else if(/enum|literal/.test(type))notes.push(`Bạn chọn lại ${name} trong các lựa chọn có sẵn nhé.`);
    else notes.push(`Mục ${name} chưa đúng định dạng. Bạn kiểm tra lại giúp Sóng nhé.`);
  }
  return [...new Set([...(missing.length?[`Bạn điền thêm ${joinNames([...new Set(missing)])} giúp Sóng nhé.`]:[]),...notes])].join(' ');
}

export function friendlyError(value, status) {
  if(Array.isArray(value))return validationMessage(value);
  if(value&&typeof value==='object'){
    if('detail' in value)return friendlyError(value.detail,status);
    if(Array.isArray(value.errors))return value.errors.some(e=>e&&typeof e==='object')?validationMessage(value.errors):friendlyError(value.errors.join(' · '),status);
    if(typeof value.message==='string')return friendlyError(value.message,status);
  }
  const text=typeof value==='string'?value.trim():'';
  if(/Thiếu trường dữ liệu|Thiếu khoá bắt buộc|không được rỗng/.test(text)){
    const keys=Object.keys(FIELDS).filter(key=>new RegExp(`\\b${key}\\b`).test(text));
    if(keys.length)return `File JSON đang thiếu ${joinNames(keys.map(key=>FIELDS[key].replace(" trong file JSON","")))}. Bạn xuất lại file từ HCMUS rồi thử lại giúp Sóng nhé.`;
  }
  if(/unexpected token|unexpected end of json|not valid json|json.*parse/i.test(text))return 'Nội dung JSON chưa đúng định dạng rồi. Bạn chọn lại file đã xuất từ HCMUS hoặc kiểm tra nội dung vừa dán nhé.';
  // Compatibility with old clients which already flattened Pydantic details.
  if(/String should have at least 1 character|Field required|không được để trống/i.test(text)){
    const keys=Object.keys(FIELDS).filter(key=>new RegExp(`\\b${key}\\b`).test(text));
    if(keys.length)return validationMessage(keys.map(key=>({loc:['body',key],type:'missing'})));
  }
  if(/failed to fetch|networkerror|network request failed|load failed|không kết nối được|mất kết nối|server có đang chạy/i.test(text)||status===0)return 'Sóng chưa kết nối được máy chủ. Bạn kiểm tra mạng rồi thử lại nhé.';
  if(/timeout|timed out|aborterror|hết thời gian/i.test(text)||status===408||status===504)return 'Máy chủ phản hồi hơi lâu rồi. Bạn đợi một chút rồi thử lại giúp Sóng nhé.';
  if(/invalid credentials|incorrect password|sai mật khẩu|sai tên đăng nhập|sai tài khoản|mật khẩu không đúng/i.test(text))return 'Tên đăng nhập hoặc mật khẩu chưa khớp rồi. Bạn kiểm tra lại giúp Sóng nhé.';
  if(status===401||/unauthorized|not authenticated/i.test(text))return 'Phiên đăng nhập chưa sẵn sàng hoặc đã hết hạn. Bạn đăng nhập lại giúp Sóng nhé.';
  if(status===403||/forbidden/i.test(text))return 'Tài khoản hiện chưa có quyền thực hiện thao tác này. Bạn kiểm tra tài khoản đang dùng nhé.';
  if(status===429||/too many requests/i.test(text))return 'Có hơi nhiều yêu cầu cùng lúc rồi. Bạn chờ một lát rồi thử lại nhé.';
  if(status===413)return 'File hơi lớn rồi. Bạn chọn file nhỏ hơn rồi thử lại nhé.';
  if(status>=500)return 'Máy chủ đang gặp trục trặc nên chưa xử lý được yêu cầu. Bạn thử lại sau một chút giúp Sóng nhé.';
  // Existing Vietnamese guidance can retain its useful context; technical payloads cannot.
  const technical=/Traceback|TypeError|SyntaxError|ReferenceError|ValueError|ValidationError|Exception|SQLITE|SELECT\s|INSERT\s|\b(?:Error|failed|undefined|null)\b|String should|Input should|Field required|\[object Object\]|<\/?(?:html|body|script)|\bat\s+\S+\s*\([^)]*:\d+/i;
  const vietnamese=/[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;
  if(text&&text.length<=650&&vietnamese.test(text)&&!technical.test(text))return /nhé|nha|Sóng/.test(text)?text:`${text.replace(/[.!\s]+$/,'')}. Bạn kiểm tra lại giúp Sóng nhé.`;
  if(status===404)return 'Sóng chưa tìm thấy nội dung này. Bạn tải lại trang hoặc chọn mục khác nhé.';
  if(status===409)return 'Thông tin đang bị trùng hoặc vừa thay đổi rồi. Bạn tải lại dữ liệu và kiểm tra giúp Sóng nhé.';
  if(status===422||status===400)return 'Có thông tin chưa hợp lệ rồi. Bạn kiểm tra lại các mục vừa nhập giúp Sóng nhé.';
  return FALLBACK;
}
