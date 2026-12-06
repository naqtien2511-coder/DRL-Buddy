import test from 'node:test';
import assert from 'node:assert/strict';
import {friendlyError,validationMessage} from '../frontend/src/services/friendlyError.mjs';
import {api} from '../frontend/src/services/api.js';

test('screenshot validation explains exactly which fields are missing, not Pydantic internals',()=>{
 const detail=['student_id','semester'].map(field=>({loc:['body',field],type:'string_too_short',msg:'String should have at least 1 character',ctx:{min_length:1},input:''}));
 assert.equal(friendlyError({detail},422),'Bạn điền thêm mã số sinh viên và học kỳ giúp Sóng nhé.');
 assert.equal(friendlyError('student_id: String should have at least 1 character · semester: String should have at least 1 character'),friendlyError({detail},422));
 assert.equal(validationMessage([{type:'value_error',loc:['body','semester'],msg:'Value error, không được để trống'}]),'Bạn điền thêm học kỳ giúp Sóng nhé.');
});
test('known fields have actionable length, numeric, range and selection guidance',()=>{
 for(const [error,expected] of [
  [{loc:['body','password'],type:'string_too_short',ctx:{min_length:6}},/mật khẩu từ 6 ký tự/],
  [{loc:['body','student_id'],type:'string_too_long',ctx:{max_length:32}},/mã số sinh viên.*32 ký tự/],
  [{loc:['body','target_score'],type:'less_than_equal',ctx:{le:100}},/mục tiêu ĐRL.*0–100/],
  [{loc:['body','current_total_score'],type:'float_parsing'},/điểm hiện tại.*con số/],
  [{loc:['body','score_type'],type:'enum'},/loại điểm.*lựa chọn/],
  [{loc:['body','payload','student_profile','student_id'],type:'missing'},/mã số sinh viên/],
 ])assert.match(validationMessage([error]),expected);
});
test('unknown/malformed errors never expose field internals, submitted values, traces or objects',()=>{
 for(const value of [null,{}, {detail:{}}, {detail:[null,{},'bad',{type:'unknown',loc:['body','secret_field'],input:'SECRET',msg:'SECRET'}]},'Traceback secret=SECRET','TypeError: SECRET','<html>SECRET</html>','Error: SECRET','Failed to fetch',new Error('Fixture action failed')]){
  const output=friendlyError(value,422);assert.equal(typeof output,'string');assert.doesNotMatch(output,/SECRET|secret_field|Traceback|TypeError|\[object Object\]|Field required|Fixture/);assert.match(output,/Sóng|nhé/);
 }
});
test('network/auth/timeout/server/rate limits explain cause and next step without pretending success',()=>{
 for(const [value,status,expected] of [['Failed to fetch',0,/kiểm tra mạng/],['timeout',504,/hơi lâu/],['Invalid credentials',401,/mật khẩu chưa khớp/],[null,401,/đăng nhập lại/],[null,403,/chưa có quyền/],[null,404,/chưa tìm thấy/],[null,413,/File hơi lớn/],[null,429,/chờ một lát/],['SQLITE error SECRET',500,/Máy chủ đang gặp trục trặc/]])assert.match(friendlyError(value,status),expected);
 assert.equal(friendlyError('Mỗi lần chỉ thả một file JSON nhé.'),'Mỗi lần chỉ thả một file JSON nhé.');
 assert.match(friendlyError('Không tìm thấy hoạt động',404),/Không tìm thấy hoạt động/);
 assert.match(friendlyError('Thiếu trường dữ liệu: student_profile'),/File JSON đang thiếu hồ sơ sinh viên\./);
 assert.doesNotMatch(friendlyError('Thiếu trường dữ liệu: student_profile'),/student_profile|JSON.*JSON.*JSON/);
 assert.match(friendlyError('Unexpected token in JSON'),/JSON chưa đúng định dạng/);
});
test('API translates validation and transport failures, keeps raw diagnostics out of message',async()=>{
 const original=globalThis.fetch;
 try{
  globalThis.fetch=async()=>({ok:false,status:422,text:async()=>JSON.stringify({detail:[{loc:['body','semester'],type:'missing',msg:'Field required',input:'SECRET'}]})});
  await assert.rejects(api.put('/profile',{}),error=>error.status===422&&error.message==='Bạn điền thêm học kỳ giúp Sóng nhé.'&&!error.message.includes('SECRET'));
  globalThis.fetch=async()=>{throw new TypeError('Failed to fetch');};
  await assert.rejects(api.get('/dashboard'),/kiểm tra mạng rồi thử lại nhé/);
 }finally{globalThis.fetch=original;}
});
