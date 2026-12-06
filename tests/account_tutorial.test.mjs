import test from 'node:test';
import assert from 'node:assert/strict';
import { accountTutorialSteps } from '../frontend/src/components/accountTutorialSteps.mjs';

test('guest tutorial distinguishes alternative sign-ins and no-config fallback', () => {
  const configured = accountTutorialSteps({googleStatus:'true'});
  assert.equal(configured.length,4);
  assert.equal(configured[1].target,'.google-btn');
  assert.match(configured[3].body,/không phải bước bắt buộc/);
  assert.match(configured[2].body,/không nhập mật khẩu cổng HCMUS/);
  const missing = accountTutorialSteps({googleStatus:'false'});
  assert.equal(missing[1].target,'[data-tutorial="local-form"]');
  assert.match(missing[1].body,/chưa được cấu hình/);
  assert.match(accountTutorialSteps()[1].body,/Đang kiểm tra/);
});
test('signed-in tutorial never requests reauthentication and explains per-account data', () => {
  const steps = accountTutorialSteps({signedIn:true});
  assert.equal(steps.length,7);
  assert.match(steps[1].body,/không cần đăng xuất/);
  assert.match(steps[2].body,/dữ liệu học tập.*lưu riêng theo tài khoản/);
  assert.match(steps[3].body,/không nhập mật khẩu HCMUS/);
  assert.equal(steps[3].target,'.sync-dropzone');
  assert.match(steps[3].body,/Dán JSON thủ công/);
  assert.deepEqual(steps.slice(4).map(s=>s.page),['crawler','warehouse','pathway']);
  assert.match(steps[4].body,/RSS/);
});
