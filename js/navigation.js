// ============================================================================
// js/navigation.js - Điều khiển menu mobile, trạng thái đăng nhập & thông báo
// ============================================================================

/**
 * Hiển thị thông báo nổi (Toast) ở góc dưới bên phải màn hình.
 * @param {string} message - Nội dung thông báo
 * @param {"info"|"success"|"error"} type - Loại thông báo
 */
export function showToast(message, type = "info") {
  const container = document.getElementById("toastContainer");
  if (!container) return;

  const toast = document.createElement("div");
  toast.className = "toast";
  toast.textContent = message;

  if (type === "error") {
    toast.style.borderColor = "#ff2a85";
  } else if (type === "success") {
    toast.style.borderColor = "#00f5d4";
  }

  container.appendChild(toast);

  // Tự động xóa thông báo sau 3.2 giây
  setTimeout(() => {
    toast.remove();
  }, 3200);
}

/**
 * Thiết lập nút bật/tắt menu trên thiết bị di động.
 */
function initMobileMenu() {
  const toggleBtn = document.getElementById("navToggle");
  const navMenu = document.getElementById("navMenu");
  if (!toggleBtn || !navMenu) return;

  toggleBtn.addEventListener("click", () => {
    const isOpen = navMenu.classList.toggle("is-open");
    toggleBtn.setAttribute("aria-expanded", String(isOpen));
  });

  // Đóng menu khi người dùng bấm vào một liên kết điều hướng
  navMenu.querySelectorAll(".nav-link").forEach((link) => {
    link.addEventListener("click", () => {
      navMenu.classList.remove("is-open");
      toggleBtn.setAttribute("aria-expanded", "false");
    });
  });
}

/**
 * Đánh dấu tự động liên kết đang mở dựa trên tên file hiện tại.
 */
function highlightActiveNavLink() {
  const currentPage = window.location.pathname.split("/").pop() || "index.html";
  document.querySelectorAll(".nav-link").forEach((link) => {
    const href = link.getAttribute("href");
    link.classList.toggle("active", href === currentPage);
  });
}

/**
 * Render khu vực tài khoản bên phải thanh điều hướng.
 * Ở Giai đoạn 4, hàm này sẽ được đồng bộ với Firebase Auth.
 * Hiện tại kiểm tra session tạm thời trong localStorage (nếu có) để giữ tính liên kết.
 */
export function renderNavbarAuth(user = null) {
  const authArea = document.getElementById("navAuthArea");
  if (!authArea) return;

  if (!user) {
    authArea.innerHTML = `<a href="login.html" class="btn btn--neon" id="loginNavBtn">Đăng nhập</a>`;
    return;
  }

  const displayName = user.displayName || user.email || "Thành viên";
  const avatarUrl = user.photoURL || "images/avatars/default-avatar.png";

  authArea.innerHTML = `
    <a href="profile.html" class="user-chip" title="Xem hồ sơ cá nhân">
      <img
        src="${avatarUrl}"
        alt="${displayName}"
        class="user-chip__avatar"
        onerror="this.src='https://placehold.co/40x40/131324/00f5d4?text=AA'"
      />
      <span>${displayName}</span>
    </a>
  `;
}

// Khởi chạy khi DOM sẵn sàng
document.addEventListener("DOMContentLoaded", () => {
  initMobileMenu();
  highlightActiveNavLink();

  try {
    const cachedUser = JSON.parse(localStorage.getItem("aa26_temp_user") || "null");
    renderNavbarAuth(cachedUser);
  } catch {
    renderNavbarAuth(null);
  }
});