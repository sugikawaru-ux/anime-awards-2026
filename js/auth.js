// ============================================================================
// js/auth.js - Nghiệp vụ Firebase Authentication & đồng bộ Firestore collection "users"
// ============================================================================

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  sendEmailVerification,
  sendPasswordResetEmail,
  signOut,
  updateProfile,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  doc,
  getDoc,
  setDoc,
  addDoc,
  collection,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { auth, googleProvider, db, isFirebaseConfigured } from "./firebase-config.js";
import { showToast, renderNavbarAuth } from "./navigation.js";

/**
 * Lưu thông tin hiển thị tối thiểu vào localStorage để thanh điều hướng đọc nhanh.
 * Lưu ý: Quyền truy cập thực tế và vai trò ADMIN phải kiểm tra ở Firestore + Security Rules.
 */
function cacheSessionUser(user, role = "USER") {
  if (!user) {
    localStorage.removeItem("aa26_temp_user");
    renderNavbarAuth(null);
    return;
  }

  const payload = {
    uid: user.uid,
    displayName: user.displayName || user.email?.split("@")[0] || "Thành viên",
    email: user.email || "",
    photoURL: user.photoURL || "",
    emailVerified: Boolean(user.emailVerified),
    role
  };

  localStorage.setItem("aa26_temp_user", JSON.stringify(payload));
  renderNavbarAuth(payload);
}

/**
 * Tạo hoặc cập nhật hồ sơ người dùng trong collection "users" trên Firestore.
 * Không ghi đè role nếu tài liệu đã tồn tại (ngăn người dùng tự nâng quyền từ client).
 */
export async function ensureUserProfileInFirestore(user, customUsername = "") {
  if (!user || !isFirebaseConfigured()) return "USER";

  const userRef = doc(db, "users", user.uid);
  const snap = await getDoc(userRef);
  const resolvedName =
    (customUsername && customUsername.trim()) ||
    user.displayName ||
    user.email?.split("@")[0] ||
    "Thành viên";

  if (!snap.exists()) {
    await setDoc(userRef, {
      uid: user.uid,
      username: resolvedName,
      email: user.email || "",
      photoURL: user.photoURL || "",
      role: "USER", // Vai trò mặc định khi đăng ký mới
      emailVerified: Boolean(user.emailVerified),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    return "USER";
  }

  const existingData = snap.data() || {};
  await setDoc(
    userRef,
    {
      username: existingData.username || resolvedName,
      photoURL: user.photoURL || existingData.photoURL || "",
      emailVerified: Boolean(user.emailVerified),
      updatedAt: serverTimestamp()
    },
    { merge: true }
  );

  return existingData.role || "USER";
}

/**
 * Lấy vai trò (role) của người dùng từ Firestore collection "users".
 */
export async function fetchUserRole(uid) {
  if (!uid || !isFirebaseConfigured()) return "USER";
  try {
    const snap = await getDoc(doc(db, "users", uid));
    if (snap.exists()) {
      return snap.data().role || "USER";
    }
  } catch (error) {
    console.warn("Không thể đọc vai trò người dùng từ Firestore:", error);
  }
  return "USER";
}

/**
 * Đăng ký bằng Email & Mật khẩu + gửi email xác minh.
 */
export async function registerWithEmail({ username, email, password }) {
  if (!isFirebaseConfigured()) {
    throw new Error("Bạn chưa cấu hình Firebase trong js/firebase-config.js.");
  }

  const credential = await createUserWithEmailAndPassword(auth, email, password);
  const user = credential.user;

  await updateProfile(user, { displayName: username });
  await sendEmailVerification(user);
  await ensureUserProfileInFirestore(user, username);
  cacheSessionUser(user, "USER");

  return user;
}

/**
 * Đăng nhập / Đăng ký bằng tài khoản Google.
 */
export async function signInWithGoogleAccount() {
  if (!isFirebaseConfigured()) {
    throw new Error("Bạn chưa cấu hình Firebase trong js/firebase-config.js.");
  }

  const credential = await signInWithPopup(auth, googleProvider);
  const user = credential.user;
  const role = await ensureUserProfileInFirestore(user);
  cacheSessionUser(user, role);

  return { user, role };
}

/**
 * Đăng nhập bằng Email & Mật khẩu.
 */
export async function loginWithEmail({ email, password }) {
  if (!isFirebaseConfigured()) {
    throw new Error("Bạn chưa cấu hình Firebase trong js/firebase-config.js.");
  }

  const credential = await signInWithEmailAndPassword(auth, email, password);
  const user = credential.user;
  const role = await ensureUserProfileInFirestore(user);
  cacheSessionUser(user, role);

  return { user, role };
}

/**
 * Gửi email đặt lại mật khẩu qua Firebase Auth và tùy chọn ghi nhận yêu cầu hỗ trợ
 * vào collection "support_requests" (CHỈ lưu email, thời gian gửi, trạng thái — KHÔNG lưu mật khẩu/link/mã).
 */
export async function requestPasswordReset({ email, createSupportTicket = true }) {
  if (!isFirebaseConfigured()) {
    throw new Error("Bạn chưa cấu hình Firebase trong js/firebase-config.js.");
  }

  await sendPasswordResetEmail(auth, email);

  if (createSupportTicket) {
    await addDoc(collection(db, "support_requests"), {
      email: email.trim().toLowerCase(),
      type: "PASSWORD_RESET",
      status: "PENDING",
      createdAt: serverTimestamp()
    });
  }
}

/**
 * Đăng xuất người dùng hiện tại.
 */
export async function logoutCurrentUser() {
  if (isFirebaseConfigured()) {
    await signOut(auth);
  }
  cacheSessionUser(null);
  showToast("Đã đăng xuất tài khoản.", "info");
}

/**
 * Chuyển hướng sau đăng nhập: ADMIN -> admin/dashboard.html, USER -> index.html.
 */
export function redirectByRole(role) {
  const normalizedRole = String(role || "USER").toUpperCase();
  if (normalizedRole === "ADMIN") {
    window.location.href = "admin/dashboard.html";
  } else {
    window.location.href = "index.html";
  }
}

// Lắng nghe thay đổi phiên đăng nhập Firebase để đồng bộ thanh điều hướng toàn hệ thống
if (isFirebaseConfigured()) {
  onAuthStateChanged(auth, async (user) => {
    if (!user) {
      cacheSessionUser(null);
      return;
    }
    const role = await fetchUserRole(user.uid);
    cacheSessionUser(user, role);
  });
}

// Gắn sự kiện cho form trên register.html nếu có
function initRegisterPage() {
  const form = document.getElementById("registerForm");
  const googleBtn = document.getElementById("googleRegisterBtn");
  const banner = document.getElementById("authStatusBanner");
  if (!form) return;

  const setBanner = (msg, isError = false) => {
    if (!banner) return;
    banner.textContent = msg;
    banner.classList.toggle("is-visible", Boolean(msg));
    banner.classList.toggle("status-banner--error", isError);
  };

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const username = document.getElementById("regUsername")?.value.trim() || "";
    const email = document.getElementById("regEmail")?.value.trim() || "";
    const password = document.getElementById("regPassword")?.value || "";
    const confirmPassword = document.getElementById("regConfirmPassword")?.value || "";

    if (username.length < 2) {
      setBanner("Tên người dùng phải có ít nhất 2 ký tự.", true);
      return;
    }
    if (password.length < 6) {
      setBanner("Mật khẩu phải có ít nhất 6 ký tự.", true);
      return;
    }
    if (password !== confirmPassword) {
      setBanner("Mật khẩu nhập lại không khớp.", true);
      return;
    }

    try {
      setBanner("Đang tạo tài khoản và gửi email xác minh...");
      await registerWithEmail({ username, email, password });
      setBanner(
        "Đăng ký thành công! Vui lòng kiểm tra hộp thư và xác minh email trước khi đánh giá hoặc bình luận."
      );
      showToast("Đăng ký thành công. Hãy kiểm tra email xác minh!", "success");
      form.reset();
    } catch (err) {
      setBanner(err.message || "Không thể đăng ký tài khoản.", true);
      showToast(err.message || "Đăng ký thất bại.", "error");
    }
  });

  googleBtn?.addEventListener("click", async () => {
    try {
      setBanner("Đang kết nối tài khoản Google...");
      const { role } = await signInWithGoogleAccount();
      showToast("Đăng nhập Google thành công!", "success");
      redirectByRole(role);
    } catch (err) {
      setBanner(err.message || "Đăng nhập Google thất bại.", true);
      showToast(err.message || "Đăng nhập Google thất bại.", "error");
    }
  });
}

// Gắn sự kiện cho form trên login.html nếu có
function initLoginPage() {
  const form = document.getElementById("loginForm");
  const googleBtn = document.getElementById("googleLoginBtn");
  const banner = document.getElementById("authStatusBanner");
  if (!form) return;

  const setBanner = (msg, isError = false) => {
    if (!banner) return;
    banner.textContent = msg;
    banner.classList.toggle("is-visible", Boolean(msg));
    banner.classList.toggle("status-banner--error", isError);
  };

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("loginEmail")?.value.trim() || "";
    const password = document.getElementById("loginPassword")?.value || "";

    if (!email || !password) {
      setBanner("Vui lòng nhập đầy đủ email và mật khẩu.", true);
      return;
    }

    try {
      setBanner("Đang xác thực đăng nhập...");
      const { role } = await loginWithEmail({ email, password });
      showToast("Đăng nhập thành công!", "success");
      redirectByRole(role);
    } catch (err) {
      setBanner(err.message || "Email hoặc mật khẩu không chính xác.", true);
      showToast("Đăng nhập thất bại.", "error");
    }
  });

  googleBtn?.addEventListener("click", async () => {
    try {
      setBanner("Đang đăng nhập bằng Google...");
      const { role } = await signInWithGoogleAccount();
      showToast("Đăng nhập Google thành công!", "success");
      redirectByRole(role);
    } catch (err) {
      setBanner(err.message || "Đăng nhập Google thất bại.", true);
      showToast(err.message || "Đăng nhập Google thất bại.", "error");
    }
  });
}

// Gắn sự kiện cho form trên forgot-password.html nếu có
function initForgotPasswordPage() {
  const form = document.getElementById("forgotPasswordForm");
  const banner = document.getElementById("authStatusBanner");
  if (!form) return;

  const setBanner = (msg, isError = false) => {
    if (!banner) return;
    banner.textContent = msg;
    banner.classList.toggle("is-visible", Boolean(msg));
    banner.classList.toggle("status-banner--error", isError);
  };

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("resetEmail")?.value.trim() || "";
    const createSupportTicket = Boolean(document.getElementById("createSupportCheckbox")?.checked);

    if (!email) {
      setBanner("Vui lòng nhập địa chỉ email của tài khoản.", true);
      return;
    }

    try {
      setBanner("Đang gửi email đặt lại mật khẩu...");
      await requestPasswordReset({ email, createSupportTicket });
      setBanner(
        "Đã gửi email đặt lại mật khẩu (nếu email tồn tại trên hệ thống). Hệ thống không lưu mật khẩu hay liên kết đặt lại mật khẩu."
      );
      showToast("Đã gửi yêu cầu đặt lại mật khẩu.", "success");
      form.reset();
    } catch (err) {
      setBanner(err.message || "Không thể gửi yêu cầu đặt lại mật khẩu.", true);
      showToast("Gửi yêu cầu thất bại.", "error");
    }
  });
}

document.addEventListener("DOMContentLoaded", () => {
  initRegisterPage();
  initLoginPage();
  initForgotPasswordPage();
});