// ============================================================================
// js/anime-detail.js - Đọc ID từ URL, hiển thị chi tiết, đánh giá 1-10 & bình luận
// ============================================================================

import { SAMPLE_ANIME_2026 } from "./home.js";
import { showToast } from "./navigation.js";

// Mở rộng dữ liệu chi tiết mẫu cho các ID anime
const ANIME_DETAILS_CATALOG = SAMPLE_ANIME_2026.map((item, idx) => ({
  ...item,
  studio: idx % 2 === 0 ? "Aether Works Studio" : "Kurogane Animation",
  releaseInfo: `Phát sóng ${item.season} • 12 tập • Phụ đề đa ngôn ngữ`,
  ratingCount: item.votesCount,
  watchUrl: `https://www.crunchyroll.com/search?q=${encodeURIComponent(item.title)}`
}));

// Thêm anime007..anime010 để khớp với seasons.html & explore.html
const EXTRA_DETAILS = [
  {
    id: "anime007",
    title: "Frostbound Symphony",
    season: "Winter 2026",
    genres: ["Music", "Drama"],
    ratingAvg: 8.8,
    ratingCount: 6540,
    poster: "images/anime/anime007.jpg",
    synopsis: "Hai nghệ sĩ trẻ tìm lại tiếng nói âm nhạc giữa mùa đông băng giá ở miền Bắc.",
    studio: "Lumina Sound Pictures",
    releaseInfo: "Phát sóng Winter 2026 • 12 tập",
    watchUrl: "https://www.crunchyroll.com/"
  },
  {
    id: "anime008",
    title: "Blossom Courier Guild",
    season: "Spring 2026",
    genres: ["Adventure", "Comedy", "Fantasy"],
    ratingAvg: 8.6,
    ratingCount: 7120,
    poster: "images/anime/anime008.jpg",
    synopsis: "Nhóm chuyển phát bằng thú cưỡi vượt qua các vùng đất kỳ ảo để giao những lá thư đặc biệt.",
    studio: "Springwind Studio",
    releaseInfo: "Phát sóng Spring 2026 • 13 tập",
    watchUrl: "https://www.youtube.com/@MuseAsia"
  },
  {
    id: "anime009",
    title: "Solar Flare Striker",
    season: "Summer 2026",
    genres: ["Sports", "Action"],
    ratingAvg: 8.9,
    ratingCount: 9380,
    poster: "images/anime/anime009.jpg",
    synopsis: "Những cú sút tốc độ cao và tinh thần đồng đội bùng nổ trên sân cỏ mùa hè.",
    studio: "Vortex Sports Lab",
    releaseInfo: "Phát sóng Summer 2026 • 24 tập",
    watchUrl: "https://www.youtube.com/@AniOneAsia"
  },
  {
    id: "anime010",
    title: "Starlight Alchemist Notes",
    season: "Fall 2026",
    genres: ["Fantasy", "Mystery"],
    ratingAvg: 9.1,
    ratingCount: 12150,
    poster: "images/anime/anime010.jpg",
    synopsis: "Cuốn sổ tay giả kim thuật cổ xưa mở ra bí mật về các vì sao rơi xuống vùng cao nguyên.",
    studio: "Celestial Frame",
    releaseInfo: "Phát sóng Fall 2026 • 12 tập",
    watchUrl: "https://www.netflix.com/"
  }
];

const ALL_ANIME_DETAILS = [...ANIME_DETAILS_CATALOG, ...EXTRA_DETAILS];

// Lấy ID từ URL query string (?id=anime001)
function getAnimeIdFromUrl() {
  const params = new URLSearchParams(window.location.search);
  return params.get("id") || "anime001";
}

// Xác định người dùng hiện tại (sẽ đồng bộ với Firebase Auth ở Giai đoạn 4)
function getCurrentUser() {
  try {
    const cached = JSON.parse(localStorage.getItem("aa26_temp_user") || "null");
    if (cached && cached.uid) {
      return {
        uid: cached.uid,
        name: cached.displayName || cached.email || "Thành viên"
      };
    }
  } catch {
    // Bỏ qua lỗi parse
  }

  // Tạo ID khách tạm thời trên trình duyệt để sinh viên có thể test sửa/xóa bình luận của mình ngay
  let guestId = localStorage.getItem("aa26_guest_uid");
  if (!guestId) {
    guestId = "guest_" + Math.random().toString(36).slice(2, 9);
    localStorage.setItem("aa26_guest_uid", guestId);
  }
  return { uid: guestId, name: "Khách (Chưa đăng nhập)" };
}

function getFallbackPoster(title) {
  return `https://placehold.co/450x600/131324/00f5d4?text=${encodeURIComponent(title.slice(0, 22))}`;
}

// Quản lý state đánh giá 1-10 theo từng anime & user
function loadRatingState(anime) {
  const key = `aa26_ratings_${anime.id}`;
  const saved = JSON.parse(localStorage.getItem(key) || "null");
  if (saved) return saved;

  return {
    baseAvg: anime.ratingAvg,
    baseCount: anime.ratingCount,
    userScores: {} // { [uid]: score (1..10) }
  };
}

function saveRatingState(animeId, state) {
  localStorage.setItem(`aa26_ratings_${animeId}`, JSON.stringify(state));
}

function computeDisplayScore(state) {
  const entries = Object.values(state.userScores || {});
  const extraCount = entries.length;
  const extraSum = entries.reduce((acc, val) => acc + Number(val), 0);

  const totalCount = state.baseCount + extraCount;
  const totalSum = state.baseAvg * state.baseCount + extraSum;
  const avg = totalCount > 0 ? totalSum / totalCount : 0;

  return { avg, totalCount };
}

// Quản lý bình luận theo từng anime
function loadComments(animeId) {
  try {
    return JSON.parse(localStorage.getItem(`aa26_comments_${animeId}`) || "[]");
  } catch {
    return [];
  }
}

function saveComments(animeId, comments) {
  localStorage.setItem(`aa26_comments_${animeId}`, JSON.stringify(comments));
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function renderAnimeDetail(anime, ratingState) {
  document.title = `${anime.title} | ANIME AWARDS 2026`;
  const pill = document.getElementById("detailSeasonPill");
  const titleEl = document.getElementById("detailTitle");
  const genresEl = document.getElementById("detailGenresText");
  const container = document.getElementById("animeDetailContainer");

  if (pill) pill.textContent = anime.season;
  if (titleEl) titleEl.textContent = anime.title;
  if (genresEl) genresEl.textContent = `Thể loại: ${anime.genres.join(" • ")}`;
  if (!container) return;

  const { avg, totalCount } = computeDisplayScore(ratingState);
  const fallback = getFallbackPoster(anime.title);

  container.innerHTML = `
    <div class="detail-poster-card">
      <img
        src="${anime.poster}"
        alt="Poster ${anime.title}"
        onerror="this.onerror=null; this.src='${fallback}';"
      />
      <a
        href="${anime.watchUrl}"
        target="_blank"
        rel="noopener noreferrer"
        class="btn btn--primary"
        style="width: 100%;"
      >
        ▶ XEM ANIME
      </a>
    </div>

    <div class="info-card">
      <span class="section__tag">THÔNG TIN TÁC PHẨM</span>
      <h2 class="section__title" style="margin-bottom: 10px;">Nội Dung Phim</h2>
      <p style="color: var(--text-secondary);">${anime.synopsis}</p>

      <div class="detail-meta-grid">
        <div class="info-item">
          <span class="info-item__label">Thể loại</span>
          <span class="info-item__value">${anime.genres.join(", ")}</span>
        </div>
        <div class="info-item">
          <span class="info-item__label">Mùa phát hành</span>
          <span class="info-item__value">${anime.season}</span>
        </div>
        <div class="info-item">
          <span class="info-item__label">Studio sản xuất</span>
          <span class="info-item__value">${anime.studio}</span>
        </div>
        <div class="info-item">
          <span class="info-item__label">Thông tin phát hành</span>
          <span class="info-item__value">${anime.releaseInfo}</span>
        </div>
      </div>

      <div class="score-box">
        <div>
          <span class="info-item__label">Điểm đánh giá trung bình</span>
          <div class="score-number" id="displayAvgScore">★ ${avg.toFixed(1)} / 10</div>
        </div>
        <div style="text-align: right;">
          <span class="info-item__label">Tổng số lượt đánh giá</span>
          <div style="font-size: 1.25rem; font-weight: 800;" id="displayRatingCount">
            ${totalCount.toLocaleString("vi-VN")} lượt
          </div>
        </div>
      </div>
    </div>
  `;
}

function initRatingControls(anime, ratingState, currentUser) {
  const group = document.getElementById("scoreButtonsGroup");
  const hint = document.getElementById("selectedScoreHint");
  const statusLabel = document.getElementById("userRatingStatus");
  const submitBtn = document.getElementById("submitRatingBtn");
  if (!group || !submitBtn) return;

  let chosenScore = ratingState.userScores[currentUser.uid] || 0;

  if (chosenScore > 0 && statusLabel) {
    statusLabel.textContent = `Bạn đã đánh giá ${chosenScore}/10 điểm (có thể chọn lại để cập nhật):`;
  }

  function refreshScoreButtons() {
    group.innerHTML = "";
    for (let s = 1; s <= 10; s += 1) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `score-btn ${chosenScore === s ? "is-selected" : ""}`;
      btn.textContent = String(s);
      btn.addEventListener("click", () => {
        chosenScore = s;
        if (hint) hint.textContent = `Điểm đang chọn: ${s} / 10`;
        refreshScoreButtons();
      });
      group.appendChild(btn);
    }
    if (hint && chosenScore > 0) {
      hint.textContent = `Điểm đang chọn: ${chosenScore} / 10`;
    }
  }

  refreshScoreButtons();

  submitBtn.addEventListener("click", () => {
    if (chosenScore < 1 || chosenScore > 10) {
      showToast("Vui lòng chọn điểm từ 1 đến 10 trước khi gửi.", "error");
      return;
    }

    // Mỗi người dùng chỉ được đánh giá 1 lần trên mỗi anime; gửi lại sẽ cập nhật điểm cũ
    ratingState.userScores[currentUser.uid] = chosenScore;
    saveRatingState(anime.id, ratingState);

    const { avg, totalCount } = computeDisplayScore(ratingState);
    const avgEl = document.getElementById("displayAvgScore");
    const countEl = document.getElementById("displayRatingCount");
    if (avgEl) avgEl.textContent = `★ ${avg.toFixed(1)} / 10`;
    if (countEl) countEl.textContent = `${totalCount.toLocaleString("vi-VN")} lượt`;
    if (statusLabel) {
      statusLabel.textContent = `Bạn đã đánh giá ${chosenScore}/10 điểm (có thể chọn lại để cập nhật):`;
    }

    showToast(`Đã lưu điểm đánh giá ${chosenScore}/10 cho ${anime.title}.`, "success");
  });
}

function initCommentSystem(animeId, currentUser) {
  const form = document.getElementById("commentForm");
  const authorInput = document.getElementById("commentAuthorInput");
  const textarea = document.getElementById("commentTextarea");
  const submitBtn = document.getElementById("commentSubmitBtn");
  const cancelEditBtn = document.getElementById("cancelEditCommentBtn");
  const listEl = document.getElementById("commentList");
  if (!form || !textarea || !listEl) return;

  if (authorInput && !authorInput.value) {
    authorInput.value = currentUser.name;
  }

  let editingCommentId = null;

  function renderComments() {
    const comments = loadComments(animeId);
    if (comments.length === 0) {
      listEl.innerHTML = `<div class="empty-state">Chưa có bình luận nào. Hãy là người đầu tiên chia sẻ cảm nhận!</div>`;
      return;
    }

    listEl.innerHTML = comments
      .map((cmt) => {
        const isOwner = cmt.authorId === currentUser.uid;
        const repliesHTML = (cmt.replies || [])
          .map(
            (rep) => `
              <div class="reply-item">
                <div class="comment-item__head">
                  <span class="comment-item__author">↳ ${escapeHtml(rep.authorName)}</span>
                  <span class="comment-item__time">${escapeHtml(rep.timeText)}</span>
                </div>
                <p class="comment-item__body">${escapeHtml(rep.content)}</p>
              </div>
            `
          )
          .join("");

        return `
          <article class="comment-item" data-comment-id="${escapeHtml(cmt.id)}">
            <div class="comment-item__head">
              <span class="comment-item__author">${escapeHtml(cmt.authorName)}</span>
              <span class="comment-item__time">
                ${escapeHtml(cmt.timeText)}${cmt.edited ? " • đã chỉnh sửa" : ""}
              </span>
            </div>
            <p class="comment-item__body">${escapeHtml(cmt.content)}</p>

            <div class="comment-item__actions">
              <button type="button" class="btn btn--outline btn--sm js-toggle-reply">Trả lời</button>
              ${
                isOwner
                  ? `
                    <button type="button" class="btn btn--outline btn--sm js-edit-comment">Chỉnh sửa</button>
                    <button type="button" class="btn btn--outline btn--sm js-delete-comment">Xóa</button>
                  `
                  : ""
              }
            </div>

            <div class="reply-form" style="display: none;">
              <input
                type="text"
                class="input-control js-reply-input"
                placeholder="Viết câu trả lời..."
                maxlength="400"
              />
              <button type="button" class="btn btn--neon btn--sm js-send-reply">Gửi</button>
            </div>

            ${repliesHTML ? `<div class="reply-list">${repliesHTML}</div>` : ""}
          </article>
        `;
      })
      .join("");

    // Gắn sự kiện Trả lời, Sửa, Xóa cho từng bình luận
    listEl.querySelectorAll(".comment-item").forEach((card) => {
      const commentId = card.dataset.commentId;

      card.querySelector(".js-toggle-reply")?.addEventListener("click", () => {
        const replyForm = card.querySelector(".reply-form");
        if (!replyForm) return;
        const isHidden = replyForm.style.display === "none";
        replyForm.style.display = isHidden ? "flex" : "none";
        if (isHidden) replyForm.querySelector(".js-reply-input")?.focus();
      });

      card.querySelector(".js-send-reply")?.addEventListener("click", () => {
        const input = card.querySelector(".js-reply-input");
        const replyText = (input?.value || "").trim();
        if (!replyText) {
          showToast("Vui lòng nhập nội dung trả lời.", "error");
          return;
        }
        const updated = loadComments(animeId).map((item) => {
          if (item.id !== commentId) return item;
          const replies = item.replies || [];
          replies.push({
            id: "rep_" + Date.now(),
            authorId: currentUser.uid,
            authorName: (authorInput?.value || "").trim() || currentUser.name,
            content: replyText,
            timeText: new Date().toLocaleString("vi-VN")
          });
          return { ...item, replies };
        });
        saveComments(animeId, updated);
        renderComments();
        showToast("Đã gửi câu trả lời.", "success");
      });

      card.querySelector(".js-edit-comment")?.addEventListener("click", () => {
        const target = loadComments(animeId).find(
          (item) => item.id === commentId && item.authorId === currentUser.uid
        );
        if (!target) return;
        editingCommentId = commentId;
        textarea.value = target.content;
        textarea.focus();
        submitBtn.textContent = "Lưu chỉnh sửa";
        cancelEditBtn.style.display = "inline-flex";
      });

      card.querySelector(".js-delete-comment")?.addEventListener("click", () => {
        const currentList = loadComments(animeId);
        const filtered = currentList.filter(
          (item) => !(item.id === commentId && item.authorId === currentUser.uid)
        );
        saveComments(animeId, filtered);
        if (editingCommentId === commentId) {
          editingCommentId = null;
          textarea.value = "";
          submitBtn.textContent = "Đăng bình luận";
          cancelEditBtn.style.display = "none";
        }
        renderComments();
        showToast("Đã xóa bình luận của bạn.", "info");
      });
    });
  }

  cancelEditBtn?.addEventListener("click", () => {
    editingCommentId = null;
    textarea.value = "";
    submitBtn.textContent = "Đăng bình luận";
    cancelEditBtn.style.display = "none";
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const content = textarea.value.trim();
    const authorName = (authorInput?.value || "").trim() || currentUser.name;

    if (!content) {
      showToast("Nội dung bình luận không được để trống.", "error");
      return;
    }

    const comments = loadComments(animeId);
    const nowText = new Date().toLocaleString("vi-VN");

    if (editingCommentId) {
      const updated = comments.map((item) => {
        if (item.id === editingCommentId && item.authorId === currentUser.uid) {
          return { ...item, authorName, content, edited: true, timeText: nowText };
        }
        return item;
      });
      saveComments(animeId, updated);
      editingCommentId = null;
      submitBtn.textContent = "Đăng bình luận";
      cancelEditBtn.style.display = "none";
      showToast("Đã cập nhật bình luận.", "success");
    } else {
      comments.unshift({
        id: "cmt_" + Date.now(),
        authorId: currentUser.uid,
        authorName,
        content,
        timeText: nowText,
        edited: false,
        replies: []
      });
      saveComments(animeId, comments);
      showToast("Đã đăng bình luận mới.", "success");
    }

    textarea.value = "";
    renderComments();
  });

  renderComments();
}

document.addEventListener("DOMContentLoaded", () => {
  const animeId = getAnimeIdFromUrl();
  const anime = ALL_ANIME_DETAILS.find((item) => item.id === animeId) || ALL_ANIME_DETAILS[0];
  const currentUser = getCurrentUser();
  const ratingState = loadRatingState(anime);

  renderAnimeDetail(anime, ratingState);
  initRatingControls(anime, ratingState, currentUser);
  initCommentSystem(anime.id, currentUser);
});