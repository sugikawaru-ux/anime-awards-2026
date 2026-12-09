// ============================================================================
// js/firebase-config.js - Cấu hình & khởi tạo Firebase Authentication + Firestore
// Sử dụng Firebase Web SDK v10 qua ES Modules (không dùng framework)
// ============================================================================

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, GoogleAuthProvider } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

/**
 * Thay thế các giá trị dưới đây bằng cấu hình dự án của bạn từ:
 * Firebase Console -> Project settings -> Your apps -> Web app
 */
const firebaseConfig = {
  apiKey: "AIzaSyDmGhN7elaUTolMTJq4oTWQA3M6noe37TI",
  authDomain: "duanma-f7340.firebaseapp.com",
  projectId: "duanma-f7340",
  storageBucket: "duanma-f7340.firebasestorage.app",
  messagingSenderId: "646165885907",
  appId: "1:646165885907:web:823f3547e527be1db3b526"
};

// Kiểm tra xem sinh viên đã điền cấu hình thật hay chưa
export function isFirebaseConfigured() {
  return Boolean(
    firebaseConfig.apiKey &&
      !firebaseConfig.apiKey.startsWith("REPLACE_WITH_") &&
      firebaseConfig.projectId &&
      !firebaseConfig.projectId.startsWith("REPLACE_WITH_")
  );
}

// Khởi tạo Firebase App, Auth, Google Provider và Firestore
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });
export const db = getFirestore(app);