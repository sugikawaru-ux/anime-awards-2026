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
  updateProfile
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

const ROLE_SESSION_KEY = "aa26_current_user_role";
const TEMP_USER_KEY = "aa26_temp_user";

function normalizeRole(rawRole, isAdminFlag = false) {
  if (isAdminFlag === true) return "ADMIN";
  const normalized = String(rawRole || "USER").trim().toUpperCase();
  return normalized || "USER";
}

function cacheSessionUser(user, role = "USER") {
  if (!user) {
    localStorage.removeItem(TEMP_USER_KEY);
    sessionStorage.removeItem(ROLE_SESSION_KEY);
    renderNavbarAuth(null);
    return;
  }

  const finalRole = normalizeRole(role);
  const payload = {
    uid: user.uid,
    displayName: user.displayName || user.email?.split("@")[0] || "Thành viên",
    email: user.email || "",
    photoURL: user.photoURL || "",
    emailVerified: Boolean(user.emailVerified),
    role: finalRole
  };

  localStorage.setItem(TEMP_USER_KEY, JSON.stringify(payload));
  sessionStorage.setItem(ROLE_SESSION_KEY, finalRole);
  renderNavbarAuth(payload);
}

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
      role: "USER",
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

  return normalizeRole(existingData.role, existingData.isAdmin);
}

export async function fetchUserRole(uid) {
  if (!uid || !isFirebaseConfigured()) {
    return normalizeRole(sessionStorage.getItem(ROLE_SESSION_KEY));
  }
  try {
    const snap = await getDoc(doc(db, "users", uid));
    if (snap.exists()) {
      const data = snap.data() || {};
      return normalizeRole(data.role, data.isAdmin);
    }
  } catch (error) {
    console.warn("Không thể đọc vai trò người dùng từ Firestore:", error);
    if (sessionStorage.getItem(ROLE_SESSION_KEY) === "ADMIN") return "ADMIN";
  }
  return "USER";
}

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

export async function logoutCurrentUser() {
  if (isFirebaseConfigured()) {
    await signOut(auth);
  }
  cacheSessionUser(null);
  showToast("Đã đăng xuất tài khoản.", "info");
}

export function redirectByRole(role) {
  const normalizedRole = normalizeRole(role);
  if (normalizedRole === "ADMIN") {
    window.location.href = "admin/dashboard.html";
  } else {
    window.location.href = "index.html";
  }
}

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
      setBanner("Đăng ký thành công! Vui lòng kiểm tra hộp thư và xác minh email.");
      showToast("Đăng ký thành công!", "success");
      form.reset();
    } catch (err) {
      setBanner(err.message || "Không thể đăng ký tài khoản.", true);
      showToast("Đăng ký thất bại.", "error");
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
      showToast("Đăng nhập Google thất bại.", "error");
    }
  });
}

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
      showToast("Đăng nhập Google thất bại.", "error");
    }
  });
}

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
      setBanner("Đã gửi email đặt lại mật khẩu (nếu email tồn tại trên hệ thống).");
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