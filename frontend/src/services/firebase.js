/**
 * Firebase Auth (email/password), đăng ký/đăng nhập qua Firebase.
 * Cấu hình do chủ site nhập1 lần (Settings → Firebase); token gửi về
 * backend /api/v1/auth/firebase để tạo phiên (cookie HttpOnly).
 */
import { initializeApp, getApps } from "firebase/app";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  updateProfile,
} from "firebase/auth";

let auth = null;

export function fbInit(cfg) {
  if (auth) return auth;
  if (!cfg?.api_key || !cfg?.auth_domain) return null;
  try {
    const app = getApps().length
      ? getApps()[0]
      : initializeApp({
          apiKey: cfg.api_key,
          authDomain: cfg.auth_domain,
          projectId: cfg.project_id || undefined,
        });
    auth = getAuth(app);
  } catch {
    auth = null;
  }
  return auth;
}

export async function fbRegister(email, password, displayName) {
  if (!auth) throw new Error("Firebase chưa được cấu hình");
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  if (displayName) {
    try {
      await updateProfile(cred.user, { displayName });
    } catch {
      /* tên hiển thị phụ, không chặn đăng ký */
    }
  }
  return await cred.user.getIdToken();
}

export async function fbLogin(email, password) {
  if (!auth) throw new Error("Firebase chưa được cấu hình");
  const cred = await signInWithEmailAndPassword(auth, email, password);
  return await cred.user.getIdToken();
}

/** Đăng nhập Google qua Firebase (popup). KHÔNG cần Google Client ID riêng:
 *  Firebase dùng sẵn OAuth client của dự án khi bật provider Google. */
export async function fbGoogle() {
  if (!auth) throw new Error("Firebase chưa được cấu hình");
  const cred = await signInWithPopup(auth, new GoogleAuthProvider());
  return await cred.user.getIdToken();
}

export { FB_MSG } from "./fbMsg.js";
