// ============================================================================
// js/profile.js - Hiển thị thông tin cá nhân, yêu thích, đánh giá & bình luận
// ============================================================================

import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { collection, query, where, getDocs } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { auth, db, isFirebaseConfigured } from "./firebase-config.js";
import { logoutCurrentUser } from "./auth.js";
import { SAMPLE_ANIME_2026 } from "./home.js";

function renderFavorites(favorites = []) {
  const container = document.getElementById("favoriteAnimeList");
  if (!container) return;

  if (!favorites.length) {
    container.innerHTML = `<p class="sample-notice" style="margin-top:0;">Chưa có anime yêu thích nào được lưu.</p>`;
    return;
  }

  container.innerHTML = favorites
    .map(
      (fav) => `
        <div class="activity-item">
          <strong>${fav.title || fav.animeId}</strong>
          <a href="anime-detail.html?id=${encodeURIComponent(fav.animeId)}" class="btn btn--outline btn--sm">Xem</a>
        </div>
      `
    )
    .join("");
}

function renderLocalRatings(uid) {
  const container = document.getElementById("ratingHistoryList");
  if (!container) return;

  const items = [];
  SAMPLE_ANIME_2026.forEach((anime) => {
    const raw = localStorage.getItem(`aa26_ratings_${anime.id}`);
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw);
      const score = parsed.userScores?.[uid];
      if (score) {
        items.push({ animeId: anime.id, title: anime.title, score });
      }
    } catch {
      // Bỏ qua lỗi đọc localStorage
    }
  });

  if (!items.length) {
    container.innerHTML = `<p class="sample-notice" style="margin-top:0;">Bạn chưa chấm điểm bộ anime nào.</p>`;
    return;
  }

  container.innerHTML = items
    .map(
      (item) => `
        <div class="activity-item">
          <span><strong>${item.title}</strong></span>
          <span style="color: var(--accent-cyan); font-weight: 700;">★ ${item.score} / 10</span>
        </div>
      `
    )
    .join("");
}

function renderLocalComments(uid) {
  const container = document.getElementById("commentHistoryList");
  if (!container) return;

  const items = [];
  SAMPLE_ANIME_2026.forEach((anime) => {
    const raw = localStorage.getItem(`aa26_comments_${anime.id}`);
    if (!raw) return;
    try {
      const comments = JSON.parse(raw);
      comments
        .filter((c) => c.authorId === uid)
        .forEach((c) => {
          items.push({ animeTitle: anime.title, content: c.content, timeText: c.timeText });
        });
    } catch {
      // Bỏ qua lỗi đọc localStorage
    }
  });

  if (!items.length) {
    container.innerHTML = `<p class="sample-notice" style="margin-top:0;">Bạn chưa có bình luận nào.</p>`;
    return;
  }

  container.innerHTML = items
    .map(
      (c) => `
        <div class="activity-item">
          <div>
            <div style="font-size: 0.8rem; color: var(--accent-cyan);">${c.animeTitle} • ${c.timeText}</div>
            <div style="margin-top: 4px;">${c.content}</div>
          </div>
        </div>
      `
    )
    .join("");
}

async function loadFirestoreFavoritesIfConfigured(uid) {
  if (!uid || !isFirebaseConfigured()) return [];
  try {
    const q = query(collection(db, "favorites"), where("userId", "==", uid));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch {
    return [];
  }
}

async function updateProfileView(user) {
  const avatarEl = document.getElementById("profileAvatar");
  const nameEl = document.getElementById("profileUsername");
  const emailEl = document.getElementById("profileEmail");
  const verifyEl = document.getElementById("profileVerifyBadge");
  const loginLink = document.getElementById("profileLoginLink");
  const logoutBtn = document.getElementById("profileLogoutBtn");

  if (!user) {
    if (nameEl) nameEl.textContent = "Chưa đăng nhập";
    if (emailEl) emailEl.textContent = "Vui lòng đăng nhập để xem đầy đủ hồ sơ.";
    if (verifyEl) verifyEl.textContent = "";
    if (loginLink) loginLink.style.display = "inline-flex";
    if (logoutBtn) logoutBtn.style.display = "none";

    const guestId = localStorage.getItem("aa26_guest_uid") || "";
    renderFavorites([]);
    renderLocalRatings(guestId);
    renderLocalComments(guestId);
    return;
  }

  if (avatarEl && user.photoURL) avatarEl.src = user.photoURL;
  if (nameEl) nameEl.textContent = user.displayName || user.email || "Thành viên";
  if (emailEl) emailEl.textContent = user.email || "";
  if (verifyEl) {
    verifyEl.textContent = user.emailVerified
      ? "✓ Email đã xác minh"
      : "⚠ Email chưa xác minh (hãy kiểm tra hộp thư)";
  }
  if (loginLink) loginLink.style.display = "none";
  if (logoutBtn) logoutBtn.style.display = "inline-flex";

  const firestoreFavs = await loadFirestoreFavoritesIfConfigured(user.uid);
  renderFavorites(firestoreFavs);
  renderLocalRatings(user.uid);
  renderLocalComments(user.uid);
}

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("profileLogoutBtn")?.addEventListener("click", async () => {
    await logoutCurrentUser();
    updateProfileView(null);
  });

  if (isFirebaseConfigured()) {
    onAuthStateChanged(auth, (user) => {
      updateProfileView(user);
    });
  } else {
    const cached = JSON.parse(localStorage.getItem("aa26_temp_user") || "null");
    updateProfileView(cached);
  }
});