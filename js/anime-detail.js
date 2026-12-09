// ============================================================================
// js/anime-detail.js - Đọc ID từ URL, hiển thị chi tiết, đánh giá 1-10 & bình luận
// ============================================================================

import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { auth, db, isFirebaseConfigured } from "./firebase-config.js";
import { SAMPLE_ANIME_2026 } from "./home.js";
import { showToast } from "./navigation.js";

const EXTRA_DETAILS = [
  {
    id: "anime007",
    title: "Frostbound Symphony",
    season: "Winter 2026",
    genres: ["Music", "Drama"],
    ratingAvg: 8.8,
    ratingCount: 6540,
    votesCount: 6540,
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
    votesCount: 7120,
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
    votesCount: 9380,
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
    votesCount: 12150,
    poster: "images/anime/anime010.jpg",
    synopsis: "Cuốn sổ tay giả kim thuật cổ xưa mở ra bí mật về các vì sao rơi xuống vùng cao nguyên.",
    studio: "Celestial Frame",
    releaseInfo: "Phát sóng Fall 2026 • 12 tập",
    watchUrl: "https://www.netflix.com/"
  }
];

const FALLBACK_ANIME_MAP = new Map(
  [
    ...SAMPLE_ANIME_2026.map((item, idx) => ({
      ...item,
      studio: idx % 2 === 0 ? "Aether Works Studio" : "Kurogane Animation",
      releaseInfo: `Phát sóng ${item.season} • 12 tập • Phụ đề đa ngôn ngữ`,
      ratingCount: item.votesCount ?? 0,
      watchUrl: `https://www.crunchyroll.com/search?q=${encodeURIComponent(item.title)}`
    })),
    ...EXTRA_DETAILS
  ].map((item) => [item.id, item])
);

function getAnimeIdFromUrl() {
  const params = new URLSearchParams(window.location.search);
  return (params.get("id") || "").trim();
}

function getGuestOrCachedUser() {
  try {
    const cached = JSON.parse(localStorage.getItem("aa26_temp_user") || "null");
    if (cached && cached.uid) {
      return {
        uid: cached.uid,
        name: cached.displayName || cached.email || "Thành viên",
        isAuthenticated: true
      };
    }
  } catch {
    // Bỏ qua lỗi parse
  }

  let guestId = localStorage.getItem("aa26_guest_uid");
  if (!guestId) {
    guestId = "guest_" + Math.random().toString(36).slice(2, 9);
    localStorage.setItem("aa26_guest_uid", guestId);
  }
  return { uid: guestId, name: "Khách (Chưa đăng nhập)", isAuthenticated: false };
}

function normalizeAnimeRecord(id, raw = {}, fallbackItem = null) {
  const base = fallbackItem || {};
  const genres = Array.isArray(raw.genres)
    ? raw.genres
    : typeof raw.genres === "string"
      ? raw.genres.split(",").map((g) => g.trim()).filter(Boolean)
      : base.genres || [];

  const title = raw.title || base.title || "Tác phẩm Anime";
  const season = raw.season || base.season || "Winter 2026";
  const studio = raw.studio || base.studio || "Đang cập nhật";
  const releaseInfo = raw.releaseInfo || base.releaseInfo || `Phát sóng ${season} • Cập nhật 2026`;
  const ratingCount = Number(raw.ratingCount ?? raw.votesCount ?? base.ratingCount ?? base.votesCount ?? 0) || 0;
  const votesCount = Number(raw.votesCount ?? raw.ratingCount ?? ratingCount) || 0;
  const ratingAvg = Number(raw.ratingAvg ?? raw.score ?? base.ratingAvg ?? 0) || 0;

  return {
    id,
    fromFirestore: Boolean(raw && Object.keys(raw).length > 0),
    title,
    season,
    genres,
    studio,
    releaseInfo,
    ratingAvg,
    ratingCount,
    votesCount,
    poster: raw.poster || raw.image || base.poster || `images/anime/${id}.jpg`,
    synopsis: raw.synopsis || raw.description || base.synopsis || "Đang cập nhật nội dung giới thiệu.",
    watchUrl: raw.watchUrl || base.watchUrl || `https://www.crunchyroll.com/search?q=${encodeURIComponent(title)}`
  };
}

async function fetchAnimeDetailById(animeId) {
  const fallbackItem =
    (animeId && FALLBACK_ANIME_MAP.get(animeId)) ||
    (!animeId ? FALLBACK_ANIME_MAP.get("anime001") : null);

  if (isFirebaseConfigured() && animeId) {
    try {
      const snap = await getDoc(doc(db, "anime", animeId));
      if (snap.exists()) {
        return normalizeAnimeRecord(snap.id, snap.data(), fallbackItem);
      }
    } catch (err) {
      console.warn("Lỗi tải chi tiết anime từ Firestore:", err);
    }
  }

  if (fallbackItem) {
    return normalizeAnimeRecord(fallbackItem.id, fallbackItem, fallbackItem);
  }

  // Nếu ID không tồn tại, lấy bản ghi đầu tiên trên Firestore nếu có
  if (isFirebaseConfigured()) {
    try {
      const allSnap = await getDocs(collection(db, "anime"));
      if (!allSnap.empty) {
        const firstDoc = allSnap.docs[0];
        return normalizeAnimeRecord(firstDoc.id, firstDoc.data(), null);
      }
    } catch (err) {
      console.warn("Lỗi tải danh sách dự phòng từ Firestore:", err);
    }
  }

  const firstFallback = FALLBACK_ANIME_MAP.get("anime001");
  return normalizeAnimeRecord(firstFallback.id, firstFallback, firstFallback);
}

function getFallbackPoster(title) {
  return `https://placehold.co/450x600/131324/00f5d4?text=${encodeURIComponent(String(title || "Anime").slice(0, 22))}`;
}

function loadLocalRatingState(anime) {
  const key = `aa26_ratings_${anime.id}`;
  try {
    const saved = JSON.parse(localStorage.getItem(key) || "null");
    if (saved) return saved;
  } catch {
    // Bỏ qua lỗi parse
  }

  return {
    baseAvg: anime.ratingAvg,
    baseCount: anime.ratingCount,
    userScores: {}
  };
}

function saveLocalRatingState(animeId, state) {
  localStorage.setItem(`aa26_ratings_${animeId}`, JSON.stringify(state));
}

function computeDisplayScore(state) {
  const entries = Object.values(state.userScores || {});
  const extraCount = entries.length;
  const extraSum = entries.reduce((acc, val) => acc + Number(val || 0), 0);

  const totalCount = (Number(state.baseCount) || 0) + extraCount;
  const totalSum = (Number(state.baseAvg) || 0) * (Number(state.baseCount) || 0) + extraSum;
  const avg = totalCount > 0 ? totalSum / totalCount : 0;

  return { avg, totalCount };
}

function loadLocalComments(animeId) {
  try {
    return JSON.parse(localStorage.getItem(`aa26_comments_${animeId}`) || "[]");
  } catch {
    return [];
  }
}

function saveLocalComments(animeId, comments) {
  localStorage.setItem(`aa26_comments_${animeId}`, JSON.stringify(comments));
}

function formatTimeValue(val) {
  if (!val) return new Date().toLocaleString("vi-VN");
  if (typeof val.toDate === "function") return val.toDate().toLocaleString("vi-VN");
  return String(val);
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = String(text ?? "");
  return div.innerHTML;
}

function renderAnimeDetail(anime, displayAvg, displayCount) {
  document.title = `${anime.title} | ANIME AWARDS 2026`;
  const pill = document.getElementById("detailSeasonPill");
  const titleEl = document.getElementById("detailTitle");
  const genresEl = document.getElementById("detailGenresText");
  const container = document.getElementById("animeDetailContainer");

  if (pill) pill.textContent = anime.season;
  if (titleEl) titleEl.textContent = anime.title;
  if (genresEl) {
    genresEl.textContent = `Thể loại: ${anime.genres.length ? anime.genres.join(" • ") : "Đang cập nhật"}`;
  }
  if (!container) return;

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
      <p style="color: var(--text-secondary);">${escapeHtml(anime.synopsis)}</p>

      <div class="detail-meta-grid">
        <div class="info-item">
          <span class="info-item__label">Thể loại</span>
          <span class="info-item__value">${escapeHtml(anime.genres.join(", ") || "Đang cập nhật")}</span>
        </div>
        <div class="info-item">
          <span class="info-item__label">Mùa phát hành</span>
          <span class="info-item__value">${escapeHtml(anime.season)}</span>
        </div>
        <div class="info-item">
          <span class="info-item__label">Studio sản xuất</span>
          <span class="info-item__value">${escapeHtml(anime.studio)}</span>
        </div>
        <div class="info-item">
          <span class="info-item__label">Thông tin phát hành</span>
          <span class="info-item__value">${escapeHtml(anime.releaseInfo)}</span>
        </div>
      </div>

      <div class="score-box">
        <div>
          <span class="info-item__label">Điểm đánh giá trung bình</span>
          <div class="score-number" id="displayAvgScore">★ ${Number(displayAvg || 0).toFixed(1)} / 10</div>
        </div>
        <div style="text-align: right;">
          <span class="info-item__label">Tổng số lượt đánh giá</span>
          <div style="font-size: 1.25rem; font-weight: 800;" id="displayRatingCount">
            ${Number(displayCount || 0).toLocaleString("vi-VN")} lượt
          </div>
        </div>
      </div>
    </div>
  `;
}

async function fetchRatingsForAnime(anime) {
  const localState = loadLocalRatingState(anime);

  if (!isFirebaseConfigured() || !anime.fromFirestore) {
    const computed = computeDisplayScore(localState);
    return {
      avg: computed.avg,
      totalCount: computed.totalCount,
      userScore: localState.userScores[getGuestOrCachedUser().uid] || 0,
      useFirestore: false
    };
  }

  try {
    const q = query(collection(db, "ratings"), where("animeId", "==", anime.id));
    const snap = await getDocs(q);
    const currentUid = auth.currentUser?.uid || getGuestOrCachedUser().uid;

    let sum = 0;
    let count = 0;
    let userScore = 0;

    snap.forEach((d) => {
      const r = d.data();
      const scoreVal = Number(r.score || 0);
      if (scoreVal >= 1 && scoreVal <= 10) {
        sum += scoreVal;
        count += 1;
        if (r.userId === currentUid) {
          userScore = scoreVal;
        }
      }
    });

    if (count > 0) {
      return {
        avg: Number((sum / count).toFixed(2)),
        totalCount: count,
        userScore,
        useFirestore: true
      };
    }

    return {
      avg: anime.ratingAvg,
      totalCount: anime.ratingCount,
      userScore,
      useFirestore: true
    };
  } catch (err) {
    console.warn("Lỗi tải đánh giá từ Firestore, dùng bộ nhớ cục bộ:", err);
    const computed = computeDisplayScore(localState);
    return {
      avg: computed.avg,
      totalCount: computed.totalCount,
      userScore: localState.userScores[getGuestOrCachedUser().uid] || 0,
      useFirestore: false
    };
  }
}

function initRatingControls(anime, initialRatingData, activeUser) {
  const group = document.getElementById("scoreButtonsGroup");
  const hint = document.getElementById("selectedScoreHint");
  const statusLabel = document.getElementById("userRatingStatus");
  const submitBtn = document.getElementById("submitRatingBtn");
  if (!group || !submitBtn) return;

  let chosenScore = initialRatingData.userScore || 0;

  if (chosenScore > 0 && statusLabel) {
    statusLabel.textContent = `Bạn đã đánh giá ${chosenScore}/10 điểm (có thể chọn lại để cập nhật):`;
  } else if (statusLabel) {
    statusLabel.textContent = "Chọn điểm từ 1 đến 10 để bình chọn cho tác phẩm này:";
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

  // Tránh gắn trùng event listener khi reload lại trang chi tiết
  const freshSubmitBtn = submitBtn.cloneNode(true);
  submitBtn.parentNode.replaceChild(freshSubmitBtn, submitBtn);

  freshSubmitBtn.addEventListener("click", async () => {
    if (chosenScore < 1 || chosenScore > 10) {
      showToast("Vui lòng chọn điểm từ 1 đến 10 trước khi gửi.", "error");
      return;
    }

    const uid = auth.currentUser?.uid || activeUser.uid;
    const isLoggedIn = Boolean(auth.currentUser || activeUser.isAuthenticated);

    if (isFirebaseConfigured() && anime.fromFirestore && isLoggedIn) {
      try {
        const ratingDocId = `${anime.id}_${uid}`;
        await setDoc(
          doc(db, "ratings", ratingDocId),
          {
            animeId: anime.id,
            userId: uid,
            score: chosenScore,
            updatedAt: serverTimestamp()
          },
          { merge: true }
        );

        const q = query(collection(db, "ratings"), where("animeId", "==", anime.id));
        const snap = await getDocs(q);
        let sum = 0;
        let count = 0;
        snap.forEach((d) => {
          const val = Number(d.data().score || 0);
          if (val >= 1 && val <= 10) {
            sum += val;
            count += 1;
          }
        });

        const newAvg = count > 0 ? Number((sum / count).toFixed(2)) : chosenScore;
        const newCount = count > 0 ? count : 1;

        await updateDoc(doc(db, "anime", anime.id), {
          ratingAvg: newAvg,
          ratingCount: newCount,
          votesCount: newCount,
          updatedAt: serverTimestamp()
        });

        const avgEl = document.getElementById("displayAvgScore");
        const countEl = document.getElementById("displayRatingCount");
        if (avgEl) avgEl.textContent = `★ ${newAvg.toFixed(1)} / 10`;
        if (countEl) countEl.textContent = `${newCount.toLocaleString("vi-VN")} lượt`;
        if (statusLabel) {
          statusLabel.textContent = `Bạn đã đánh giá ${chosenScore}/10 điểm (có thể chọn lại để cập nhật):`;
        }

        showToast(`Đã lưu điểm ${chosenScore}/10 lên Firestore cho ${anime.title}.`, "success");
        return;
      } catch (err) {
        console.warn("Lỗi lưu đánh giá lên Firestore, lưu tạm cục bộ:", err);
      }
    }

    const localState = loadLocalRatingState(anime);
    localState.userScores[uid] = chosenScore;
    saveLocalRatingState(anime.id, localState);

    const { avg, totalCount } = computeDisplayScore(localState);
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

async function initCommentSystem(anime, activeUser) {
  const form = document.getElementById("commentForm");
  const authorInput = document.getElementById("commentAuthorInput");
  const textarea = document.getElementById("commentTextarea");
  const submitBtn = document.getElementById("commentSubmitBtn");
  const cancelEditBtn = document.getElementById("cancelEditCommentBtn");
  const listEl = document.getElementById("commentList");
  if (!form || !textarea || !listEl) return;

  const currentUid = auth.currentUser?.uid || activeUser.uid;
  const currentName =
    auth.currentUser?.displayName || auth.currentUser?.email || activeUser.name;

  if (authorInput && !authorInput.value) {
    authorInput.value = currentName;
  }

  let editingCommentId = null;
  const useFirestore = Boolean(isFirebaseConfigured() && anime.fromFirestore);

  async function fetchCommentsList() {
    if (!useFirestore) {
      return loadLocalComments(anime.id);
    }
    try {
      const q = query(collection(db, "comments"), where("animeId", "==", anime.id));
      const snap = await getDocs(q);
      const items = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          authorId: data.authorId || data.userId || "",
          authorName: data.authorName || "Thành viên",
          content: data.content || "",
          timeText: formatTimeValue(data.updatedAt || data.createdAt),
          edited: Boolean(data.edited),
          replies: Array.isArray(data.replies) ? data.replies : []
        };
      });
      return items;
    } catch (err) {
      console.warn("Lỗi tải bình luận từ Firestore, dùng bộ nhớ cục bộ:", err);
      return loadLocalComments(anime.id);
    }
  }

  async function renderComments() {
    const comments = await fetchCommentsList();
    if (comments.length === 0) {
      listEl.innerHTML = `<div class="empty-state">Chưa có bình luận nào. Hãy là người đầu tiên chia sẻ cảm nhận!</div>`;
      return;
    }

    listEl.innerHTML = comments
      .map((cmt) => {
        const isOwner = cmt.authorId === currentUid;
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

    listEl.querySelectorAll(".comment-item").forEach((card) => {
      const commentId = card.dataset.commentId;

      card.querySelector(".js-toggle-reply")?.addEventListener("click", () => {
        const replyForm = card.querySelector(".reply-form");
        if (!replyForm) return;
        const isHidden = replyForm.style.display === "none";
        replyForm.style.display = isHidden ? "flex" : "none";
        if (isHidden) replyForm.querySelector(".js-reply-input")?.focus();
      });

      card.querySelector(".js-send-reply")?.addEventListener("click", async () => {
        const input = card.querySelector(".js-reply-input");
        const replyText = (input?.value || "").trim();
        if (!replyText) {
          showToast("Vui lòng nhập nội dung trả lời.", "error");
          return;
        }

        const replyAuthor = (authorInput?.value || "").trim() || currentName;
        const replyObj = {
          id: "rep_" + Date.now(),
          authorId: currentUid,
          authorName: replyAuthor,
          content: replyText,
          timeText: new Date().toLocaleString("vi-VN")
        };

        if (useFirestore) {
          try {
            const snap = await getDoc(doc(db, "comments", commentId));
            if (snap.exists()) {
              const existingReplies = Array.isArray(snap.data().replies) ? snap.data().replies : [];
              await updateDoc(doc(db, "comments", commentId), {
                replies: [...existingReplies, replyObj],
                updatedAt: serverTimestamp()
              });
            }
            await renderComments();
            showToast("Đã gửi câu trả lời.", "success");
            return;
          } catch (err) {
            console.warn("Lỗi lưu phản hồi lên Firestore:", err);
          }
        }

        const updated = loadLocalComments(anime.id).map((item) => {
          if (item.id !== commentId) return item;
          return { ...item, replies: [...(item.replies || []), replyObj] };
        });
        saveLocalComments(anime.id, updated);
        await renderComments();
        showToast("Đã gửi câu trả lời.", "success");
      });

      card.querySelector(".js-edit-comment")?.addEventListener("click", async () => {
        const currentList = await fetchCommentsList();
        const target = currentList.find(
          (item) => item.id === commentId && item.authorId === currentUid
        );
        if (!target) return;
        editingCommentId = commentId;
        textarea.value = target.content;
        textarea.focus();
        submitBtn.textContent = "Lưu chỉnh sửa";
        if (cancelEditBtn) cancelEditBtn.style.display = "inline-flex";
      });

      card.querySelector(".js-delete-comment")?.addEventListener("click", async () => {
        if (useFirestore) {
          try {
            await deleteDoc(doc(db, "comments", commentId));
            if (editingCommentId === commentId) {
              editingCommentId = null;
              textarea.value = "";
              submitBtn.textContent = "Đăng bình luận";
              if (cancelEditBtn) cancelEditBtn.style.display = "none";
            }
            await renderComments();
            showToast("Đã xóa bình luận của bạn.", "info");
            return;
          } catch (err) {
            console.warn("Lỗi xóa bình luận trên Firestore:", err);
          }
        }

        const filtered = loadLocalComments(anime.id).filter(
          (item) => !(item.id === commentId && item.authorId === currentUid)
        );
        saveLocalComments(anime.id, filtered);
        if (editingCommentId === commentId) {
          editingCommentId = null;
          textarea.value = "";
          submitBtn.textContent = "Đăng bình luận";
          if (cancelEditBtn) cancelEditBtn.style.display = "none";
        }
        await renderComments();
        showToast("Đã xóa bình luận của bạn.", "info");
      });
    });
  }

  const freshCancelBtn = cancelEditBtn?.cloneNode(true);
  if (cancelEditBtn && freshCancelBtn) {
    cancelEditBtn.parentNode.replaceChild(freshCancelBtn, cancelEditBtn);
    freshCancelBtn.addEventListener("click", () => {
      editingCommentId = null;
      textarea.value = "";
      submitBtn.textContent = "Đăng bình luận";
      freshCancelBtn.style.display = "none";
    });
  }

  const freshForm = form.cloneNode(true);
  form.parentNode.replaceChild(freshForm, form);

  const freshAuthorInput = freshForm.querySelector("#commentAuthorInput");
  const freshTextarea = freshForm.querySelector("#commentTextarea");
  const freshSubmitBtn = freshForm.querySelector("#commentSubmitBtn");
  const activeCancelBtn = document.getElementById("cancelEditCommentBtn");

  if (freshAuthorInput && !freshAuthorInput.value) {
    freshAuthorInput.value = currentName;
  }

  freshForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const content = (freshTextarea?.value || "").trim();
    const authorName = (freshAuthorInput?.value || "").trim() || currentName;

    if (!content) {
      showToast("Nội dung bình luận không được để trống.", "error");
      return;
    }

    const nowText = new Date().toLocaleString("vi-VN");

    if (useFirestore) {
      try {
        if (editingCommentId) {
          await updateDoc(doc(db, "comments", editingCommentId), {
            authorName,
            content,
            edited: true,
            updatedAt: serverTimestamp()
          });
          editingCommentId = null;
          if (freshSubmitBtn) freshSubmitBtn.textContent = "Đăng bình luận";
          if (activeCancelBtn) activeCancelBtn.style.display = "none";
          showToast("Đã cập nhật bình luận.", "success");
        } else {
          await addDoc(collection(db, "comments"), {
            animeId: anime.id,
            authorId: currentUid,
            userId: currentUid,
            authorName,
            content,
            reported: false,
            edited: false,
            replies: [],
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
          });
          showToast("Đã đăng bình luận mới.", "success");
        }

        if (freshTextarea) freshTextarea.value = "";
        await renderComments();
        return;
      } catch (err) {
        console.warn("Lỗi lưu bình luận lên Firestore, lưu tạm cục bộ:", err);
      }
    }

    const comments = loadLocalComments(anime.id);
    if (editingCommentId) {
      const updated = comments.map((item) => {
        if (item.id === editingCommentId && item.authorId === currentUid) {
          return { ...item, authorName, content, edited: true, timeText: nowText };
        }
        return item;
      });
      saveLocalComments(anime.id, updated);
      editingCommentId = null;
      if (freshSubmitBtn) freshSubmitBtn.textContent = "Đăng bình luận";
      if (activeCancelBtn) activeCancelBtn.style.display = "none";
      showToast("Đã cập nhật bình luận.", "success");
    } else {
      comments.unshift({
        id: "cmt_" + Date.now(),
        authorId: currentUid,
        authorName,
        content,
        timeText: nowText,
        edited: false,
        replies: []
      });
      saveLocalComments(anime.id, comments);
      showToast("Đã đăng bình luận mới.", "success");
    }

    if (freshTextarea) freshTextarea.value = "";
    await renderComments();
  });

  await renderComments();
}

async function mountAnimeDetailPage(firebaseUser = null) {
  const animeId = getAnimeIdFromUrl();
  const anime = await fetchAnimeDetailById(animeId);
  const baseUser = getGuestOrCachedUser();
  const activeUser = firebaseUser
    ? {
        uid: firebaseUser.uid,
        name: firebaseUser.displayName || firebaseUser.email || baseUser.name,
        isAuthenticated: true
      }
    : baseUser;

  const ratingData = await fetchRatingsForAnime(anime);
  renderAnimeDetail(anime, ratingData.avg, ratingData.totalCount);
  initRatingControls(anime, ratingData, activeUser);
  await initCommentSystem(anime, activeUser);
}

document.addEventListener("DOMContentLoaded", async () => {
  await mountAnimeDetailPage(auth.currentUser || null);

  if (isFirebaseConfigured()) {
    onAuthStateChanged(auth, async (user) => {
      await mountAnimeDetailPage(user || null);
    });
  }
});