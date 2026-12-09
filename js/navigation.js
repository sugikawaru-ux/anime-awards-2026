// ============================================================================
// js/navigation.js - Điều hướng chung & giữ quyền/nút Quản trị xuyên suốt các trang
// ============================================================================

import {
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  doc,
  getDoc,
  setDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { auth, db, isFirebaseConfigured } from "./firebase-config.js";

const ROLE_CACHE_KEY = "aa26_current_user_role";
const TEMP_USER_KEY = "aa26_temp_user";

function isInsideAdminFolder() {
  const path = window.location.pathname.replace(/\\/g, "/");
  return /\/admin(\/|$)/i.test(path);
}

function resolveHref(targetPath) {
  const clean = targetPath.replace(/^\/+/, "");
  return isInsideAdminFolder() ? `../${clean}` : clean;
}

export function showToast(message, type = "info") {
  const container = document.getElementById("toastContainer");
  if (!container) return;

  const toast = document.createElement("div");
  toast.className = `toast toast--${type}`;
  toast.textContent = message;
  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add("is-hiding");
    setTimeout(() => toast.remove(), 250);
  }, 3000);
}

function renderAdminQuickReturnBanner(isAdmin) {
  if (isInsideAdminFolder()) return;

  let banner = document.getElementById("adminQuickReturnBanner");
  if (!isAdmin) {
    if (banner) banner.remove();
    return;
  }

  if (!banner) {
    banner = document.createElement("div");
    banner.id = "adminQuickReturnBanner";
    banner.style.cssText = [
      "position: fixed",
      "right: 18px",
      "bottom: 18px",
      "z-index: 999",
      "display: flex",
      "align-items: center",
      "gap: 10px",
      "padding: 10px 14px",
      "border-radius: 999px",
      "background: rgba(19, 19, 36, 0.95)",
      "border: 1px solid var(--border-neon, #00f5d4)",
      "box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45)",
      "backdrop-filter: blur(8px)"
    ].join(";");
    document.body.appendChild(banner);
  }

  const adminHref = resolveHref("admin/dashboard.html");
  banner.innerHTML = `
    <span style="font-size: 0.82rem; color: var(--accent-cyan, #00f5d4); font-weight: 700;">
      ADMIN MODE
    </span>
    <a href="${adminHref}" class="btn btn--primary btn--sm" id="returnToAdminBtn">
      Về Trang Quản Trị
    </a>
  `;
}

// Hàm này được export để js/auth.js có thể gọi cập nhật giao diện ngay lập tức
export function renderNavbarAuth(userPayload) {
  const authArea = document.getElementById("navAuthArea");
  if (!authArea) return;

  if (!userPayload) {
    authArea.innerHTML = `
      <a href="${resolveHref("login.html")}" class="btn btn--neon" id="loginNavBtn">Đăng nhập</a>
    `;
    renderAdminQuickReturnBanner(false);
    return;
  }

  const isAdmin = String(userPayload.role || "").trim().toUpperCase() === "ADMIN";
  const displayName = userPayload.displayName || userPayload.email?.split("@")[0] || "Tài khoản";
  const adminBtnHtml = isAdmin
    ? `<a href="${resolveHref("admin/dashboard.html")}" class="btn btn--primary btn--sm" id="adminNavBtn">Quản trị</a>`
    : "";

  authArea.innerHTML = `
    <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
      <a href="${resolveHref("profile.html")}" style="font-size: 0.85rem; color: var(--text-secondary); text-decoration: none;">
        ${displayName}${isAdmin ? ' <strong style="color: var(--accent-cyan, #00f5d4);">[ADMIN]</strong>' : ""}
      </a>
      ${adminBtnHtml}
      <button type="button" class="btn btn--outline btn--sm" id="logoutNavBtn">Đăng xuất</button>
    </div>
  `;

  renderAdminQuickReturnBanner(isAdmin);

  document.getElementById("logoutNavBtn")?.addEventListener("click", async () => {
    try {
      sessionStorage.removeItem(ROLE_CACHE_KEY);
      localStorage.removeItem(TEMP_USER_KEY);
      if (auth && isFirebaseConfigured()) {
        await signOut(auth);
      }
      showToast("Đã đăng xuất tài khoản.", "info");
      window.location.href = resolveHref("index.html");
    } catch (err) {
      console.error("Lỗi đăng xuất:", err);
      showToast("Không thể đăng xuất lúc này.", "error");
    }
  });
}

async function resolveUserRole(user) {
  if (!user) {
    sessionStorage.removeItem(ROLE_CACHE_KEY);
    localStorage.removeItem(TEMP_USER_KEY);
    return null;
  }

  if (!isFirebaseConfigured()) {
    return sessionStorage.getItem(ROLE_CACHE_KEY) || "USER";
  }

  try {
    const userRef = doc(db, "users", user.uid);
    const snap = await getDoc(userRef);

    if (snap.exists()) {
      const data = snap.data() || {};
      const role = data.isAdmin === true ? "ADMIN" : String(data.role || "USER").trim().toUpperCase();
      sessionStorage.setItem(ROLE_CACHE_KEY, role);
      return role;
    }

    await setDoc(
      userRef,
      {
        uid: user.uid,
        username: user.displayName || (user.email ? user.email.split("@")[0] : "Người dùng"),
        email: user.email || "",
        role: "USER",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      },
      { merge: true }
    );
    sessionStorage.setItem(ROLE_CACHE_KEY, "USER");
    return "USER";
  } catch (err) {
    console.warn("Lỗi đọc role từ Firestore, dùng cache tạm:", err);
    return sessionStorage.getItem(ROLE_CACHE_KEY) || "USER";
  }
}

function initMobileMenu() {
  const toggle = document.getElementById("navToggle");
  const menu = document.getElementById("navMenu");
  if (!toggle || !menu) return;

  toggle.addEventListener("click", () => {
    const expanded = toggle.getAttribute("aria-expanded") === "true";
    toggle.setAttribute("aria-expanded", String(!expanded));
    menu.classList.toggle("is-open", !expanded);
  });
}

document.addEventListener("DOMContentLoaded", () => {
  initMobileMenu();

  // Render tức thì từ localStorage để không bị giật/mất nút khi chuyển trang
  try {
    const cachedRaw = localStorage.getItem(TEMP_USER_KEY);
    if (cachedRaw) {
      const parsed = JSON.parse(cachedRaw);
      renderNavbarAuth(parsed);
    }
  } catch (_) {}

  if (!auth || !isFirebaseConfigured()) return;

  onAuthStateChanged(auth, async (user) => {
    if (!user) {
      renderNavbarAuth(null);
      return;
    }
    const role = await resolveUserRole(user);
    const payload = {
      uid: user.uid,
      displayName: user.displayName || user.email?.split("@")[0] || "Thành viên",
      email: user.email || "",
      photoURL: user.photoURL || "",
      emailVerified: Boolean(user.emailVerified),
      role: role || "USER"
    };
    localStorage.setItem(TEMP_USER_KEY, JSON.stringify(payload));
    renderNavbarAuth(payload);
  });
});