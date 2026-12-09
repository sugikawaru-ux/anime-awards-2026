// ============================================================================
// js/admin.js - Xác thực quyền ADMIN & nghiệp vụ quản trị Firestore
// ============================================================================

import {
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { auth, db, isFirebaseConfigured } from "./firebase-config.js";

const STANDARD_GENRES = [
  "Action", "Adventure", "Comedy", "Drama", "Fantasy",
  "Romance", "Horror", "Isekai", "Sports", "Sci-Fi",
  "Mystery", "Slice of Life", "Music"
];

const STANDARD_STUDIOS = [
  "MAPPA", "ufotable", "Madhouse", "Wit Studio", "Kyoto Animation",
  "CloverWorks", "A-1 Pictures", "Bones", "Trigger", "TOHO animation", "Aniplex"
];

let adminInitialized = false;

function adminToast(message, type = "info") {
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

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = String(text ?? "");
  return div.innerHTML;
}

function normalizeGenres(input) {
  const list = Array.isArray(input) ? input : String(input || "").split(/[,;|]+/);
  const seen = new Set();
  const result = [];

  for (const raw of list) {
    const cleaned = String(raw || "").trim();
    if (!cleaned) continue;
    const matched = STANDARD_GENRES.find((g) => g.toLowerCase() === cleaned.toLowerCase());
    const finalGenre = matched || cleaned;
    const key = finalGenre.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(finalGenre);
    }
  }
  return result;
}

function formatFirestoreTime(ts) {
  if (!ts) return "—";
  if (typeof ts.toDate === "function") return ts.toDate().toLocaleString("vi-VN");
  return String(ts);
}

function denyAdminAccess(reason) {
  const shell = document.getElementById("adminShell");
  if (!shell) return;
  shell.innerHTML = `
    <div class="info-card admin-gate-box">
      <span class="pill">ACCESS DENIED</span>
      <h1 style="margin-top: 12px; font-size: 1.4rem;">Không Có Quyền Truy Cập Quản Trị</h1>
      <p style="color: var(--text-secondary); margin: 12px 0 20px;">${escapeHtml(reason)}</p>
      <div style="display:flex; gap:10px; justify-content:center; flex-wrap:wrap;">
        <a href="../index.html" class="btn btn--outline">← Về Trang chủ</a>
        <a href="../login.html" class="btn btn--primary">Đăng nhập tài khoản Admin</a>
      </div>
    </div>
  `;
}

async function getUserRoleSafe(uid) {
  const snap = await getDoc(doc(db, "users", uid));
  if (!snap.exists()) return "USER";
  const data = snap.data() || {};
  if (data.isAdmin === true) return "ADMIN";
  return String(data.role || "USER").trim().toUpperCase();
}

function verifyAdminAndInit() {
  const shell = document.getElementById("adminShell");
  if (!shell) return;

  if (!isFirebaseConfigured()) {
    denyAdminAccess("Bạn chưa cấu hình Firebase trong js/firebase-config.js.");
    return;
  }

  onAuthStateChanged(auth, async (user) => {
    if (!user) {
      sessionStorage.removeItem("aa26_current_user_role");
      localStorage.removeItem("aa26_temp_user");
      denyAdminAccess("Vui lòng đăng nhập bằng tài khoản có vai trò ADMIN.");
      return;
    }

    try {
      const role = await getUserRoleSafe(user.uid);
      if (role !== "ADMIN") {
        sessionStorage.setItem("aa26_current_user_role", role);
        denyAdminAccess(`Tài khoản (${user.email}) hiện có vai trò "${role}", không có quyền ADMIN.`);
        return;
      }

      sessionStorage.setItem("aa26_current_user_role", "ADMIN");

      const badge = document.getElementById("adminIdentityBadge");
      if (badge) {
        badge.textContent = `ADMIN: ${user.email}`;
      }

      if (adminInitialized) return;
      adminInitialized = true;

      const modules = [
        initDashboardStats,
        initManageAnimePage,
        initManageUsersPage,
        initManageCommentsPage,
        initManageSupportPage,
        initManageContentPage
      ];

      for (const fn of modules) {
        try {
          await fn();
        } catch (moduleErr) {
          console.error(`Lỗi tại ${fn.name}:`, moduleErr);
        }
      }
    } catch (err) {
      console.error("Lỗi xác thực ADMIN:", err);
      denyAdminAccess("Không thể xác minh quyền quản trị: " + (err.message || "Lỗi Firestore"));
    }
  });
}

// 1. Thống kê tổng quan Dashboard
async function initDashboardStats() {
  if (!document.getElementById("statUsers")) return;

  const collectionsMap = [
    ["users", "statUsers"],
    ["anime", "statAnime"],
    ["comments", "statComments"],
    ["ratings", "statRatings"],
    ["support_requests", "statSupport"],
    ["contact_messages", "statContacts"]
  ];

  await Promise.all(
    collectionsMap.map(async ([colName, elId]) => {
      try {
        const snap = await getDocs(collection(db, colName));
        const el = document.getElementById(elId);
        if (el) el.textContent = String(snap.size);
      } catch (e) {
        console.warn(`Không đọc được collection ${colName}:`, e);
      }
    })
  );
}

// Bộ chọn Thể loại chuẩn + Nhà sản xuất / Studio chuẩn
function setupAnimeCatalogControls(selectedGenres = [], currentStudio = "") {
  const genreBox = document.getElementById("animeGenresPicker");
  const genresInput = document.getElementById("animeGenresInput");
  const normalizedSelected = normalizeGenres(selectedGenres).map((g) => g.toLowerCase());

  if (genreBox) {
    genreBox.innerHTML = STANDARD_GENRES.map((genre) => {
      const checked = normalizedSelected.includes(genre.toLowerCase()) ? "checked" : "";
      return `
        <label class="genre-chip" style="display:inline-flex; align-items:center; gap:6px; padding:6px 10px; border-radius:8px; border:1px solid var(--border-subtle); cursor:pointer; font-size:0.84rem;">
          <input type="checkbox" class="js-genre-checkbox" value="${escapeHtml(genre)}" ${checked} />
          <span>${escapeHtml(genre)}</span>
        </label>
      `;
    }).join("");

    const syncInputFromCheckboxes = () => {
      if (!genresInput) return;
      const checkedVals = [...genreBox.querySelectorAll(".js-genre-checkbox:checked")].map((cb) => cb.value);
      const extraVals = normalizeGenres(genresInput.value).filter(
        (g) => !STANDARD_GENRES.some((sg) => sg.toLowerCase() === g.toLowerCase())
      );
      genresInput.value = [...new Set([...checkedVals, ...extraVals])].join(", ");
    };

    genreBox.querySelectorAll(".js-genre-checkbox").forEach((cb) => {
      cb.addEventListener("change", syncInputFromCheckboxes);
    });
  }

  const studioSelect = document.getElementById("animeStudioSelect");
  const studioInput = document.getElementById("animeStudioInput");
  const cleanStudio = String(currentStudio || "").trim();

  if (studioSelect) {
    studioSelect.innerHTML = `
      <option value="">-- Chọn nhà sản xuất / Studio --</option>
      ${STANDARD_STUDIOS.map((st) => `<option value="${escapeHtml(st)}">${escapeHtml(st)}</option>`).join("")}
      <option value="__CUSTOM__">Khác (nhập tay bên dưới)...</option>
    `;

    const matchedStudio = STANDARD_STUDIOS.find((st) => st.toLowerCase() === cleanStudio.toLowerCase());
    if (matchedStudio) {
      studioSelect.value = matchedStudio;
      if (studioInput && !studioInput.value) studioInput.value = matchedStudio;
    } else if (cleanStudio) {
      studioSelect.value = "__CUSTOM__";
      if (studioInput) studioInput.value = cleanStudio;
    } else {
      studioSelect.value = "";
    }

    studioSelect.onchange = () => {
      if (!studioInput) return;
      if (studioSelect.value === "__CUSTOM__") {
        studioInput.focus();
      } else if (studioSelect.value) {
        studioInput.value = studioSelect.value;
      }
    };
  }
}

// 2. Quản lý Anime, Mùa, Thể loại, Nhà sản xuất & Liên kết xem
async function initManageAnimePage() {
  const form = document.getElementById("adminAnimeForm");
  const tbody = document.getElementById("adminAnimeTableBody");
  if (!form || !tbody) return;

  setupAnimeCatalogControls([], "");

  async function loadAnimeTable() {
    const snap = await getDocs(collection(db, "anime"));
    if (snap.empty) {
      tbody.innerHTML = `<tr><td colspan="5">Chưa có anime nào trong Firestore. Hãy thêm mới ở biểu mẫu bên trái.</td></tr>`;
      return;
    }

    tbody.innerHTML = snap.docs
      .map((d) => {
        const item = d.data();
        const genres = normalizeGenres(item.genres).join(", ");
        const studio = item.studio || item.producer || "—";
        return `
          <tr>
            <td><strong>${escapeHtml(item.title || d.id)}</strong></td>
            <td>${escapeHtml(item.season || "")}</td>
            <td>${escapeHtml(genres)}</td>
            <td>${escapeHtml(studio)}</td>
            <td style="display:flex; gap:6px; flex-wrap:wrap;">
              <button type="button" class="btn btn--outline btn--sm js-edit-anime" data-id="${escapeHtml(d.id)}">Sửa</button>
              <button type="button" class="btn btn--outline btn--sm js-del-anime" data-id="${escapeHtml(d.id)}">Xóa</button>
            </td>
          </tr>
        `;
      })
      .join("");

    tbody.querySelectorAll(".js-edit-anime").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const docSnap = await getDoc(doc(db, "anime", btn.dataset.id));
        if (!docSnap.exists()) return;
        const data = docSnap.data();
        const genresArr = normalizeGenres(data.genres);
        const studioVal = data.studio || data.producer || "";

        document.getElementById("animeDocId").value = docSnap.id;
        document.getElementById("animeTitleInput").value = data.title || "";
        document.getElementById("animeSeasonInput").value = data.season || "Winter 2026";
        document.getElementById("animeGenresInput").value = genresArr.join(", ");
        document.getElementById("animeStudioInput").value = studioVal;
        document.getElementById("animePosterInput").value = data.poster || "";
        document.getElementById("animeWatchUrlInput").value = data.watchUrl || "";
        document.getElementById("animeSynopsisInput").value = data.synopsis || "";
        document.getElementById("animeFormHeading").textContent = "Đang Sửa Anime: " + (data.title || docSnap.id);

        setupAnimeCatalogControls(genresArr, studioVal);
      });
    });

    tbody.querySelectorAll(".js-del-anime").forEach((btn) => {
      btn.addEventListener("click", async () => {
        await deleteDoc(doc(db, "anime", btn.dataset.id));
        adminToast("Đã xóa anime khỏi Firestore.", "info");
        await loadAnimeTable();
      });
    });
  }

  document.getElementById("resetAnimeFormBtn")?.addEventListener("click", () => {
    form.reset();
    document.getElementById("animeDocId").value = "";
    document.getElementById("animeFormHeading").textContent = "Thêm / Cập Nhật Anime";
    setupAnimeCatalogControls([], "");
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const docId = document.getElementById("animeDocId").value.trim();
    const title = document.getElementById("animeTitleInput").value.trim();
    const season = document.getElementById("animeSeasonInput").value;

    const checkedGenres = [...form.querySelectorAll(".js-genre-checkbox:checked")].map((cb) => cb.value);
    const typedGenres = normalizeGenres(document.getElementById("animeGenresInput").value);
    const genres = normalizeGenres([...checkedGenres, ...typedGenres]);

    const studioSelectVal = document.getElementById("animeStudioSelect")?.value || "";
    const studioTypedVal = document.getElementById("animeStudioInput")?.value.trim() || "";
    const studio =
      studioSelectVal && studioSelectVal !== "__CUSTOM__"
        ? studioTypedVal || studioSelectVal
        : studioTypedVal;

    const poster = document.getElementById("animePosterInput").value.trim();
    const watchUrl = document.getElementById("animeWatchUrlInput").value.trim();
    const synopsis = document.getElementById("animeSynopsisInput").value.trim();

    if (!title) {
      adminToast("Tên anime không được để trống.", "error");
      return;
    }

    const payload = {
      title,
      season,
      genres,
      studio,
      producer: studio,
      poster,
      watchUrl,
      synopsis,
      updatedAt: serverTimestamp()
    };

    if (docId) {
      await setDoc(doc(db, "anime", docId), payload, { merge: true });
      adminToast("Đã cập nhật anime!", "success");
    } else {
      await addDoc(collection(db, "anime"), {
        ...payload,
        ratingAvg: 0,
        ratingCount: 0,
        votesCount: 0,
        createdAt: serverTimestamp()
      });
      adminToast("Đã thêm anime mới!", "success");
    }

    form.reset();
    document.getElementById("animeDocId").value = "";
    document.getElementById("animeFormHeading").textContent = "Thêm / Cập Nhật Anime";
    setupAnimeCatalogControls([], "");
    await loadAnimeTable();
  });

  await loadAnimeTable();
}

// 3. Quản lý Tài khoản
async function initManageUsersPage() {
  const tbody = document.getElementById("adminUsersTableBody");
  if (!tbody) return;

  async function loadUsers() {
    const snap = await getDocs(collection(db, "users"));
    tbody.innerHTML = snap.docs
      .map((d) => {
        const u = d.data();
        const isDisabled = Boolean(u.disabled);
        return `
          <tr>
            <td><strong>${escapeHtml(u.username || "—")}</strong></td>
            <td>${escapeHtml(u.email || "—")}</td>
            <td><span class="badge-status">${escapeHtml(u.role || "USER")}</span></td>
            <td>${isDisabled ? "Đã khóa" : "Hoạt động"}</td>
            <td>
              <button type="button" class="btn btn--outline btn--sm js-toggle-user" data-id="${escapeHtml(d.id)}" data-disabled="${isDisabled}">
                ${isDisabled ? "Mở khóa" : "Khóa tài khoản"}
              </button>
            </td>
          </tr>
        `;
      })
      .join("");

    tbody.querySelectorAll(".js-toggle-user").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const currentlyDisabled = btn.dataset.disabled === "true";
        await updateDoc(doc(db, "users", btn.dataset.id), {
          disabled: !currentlyDisabled,
          updatedAt: serverTimestamp()
        });
        adminToast("Đã cập nhật trạng thái tài khoản.", "success");
        await loadUsers();
      });
    });
  }

  await loadUsers();
}

// 4. Quản lý Bình luận & Theo dõi Đánh giá
async function initManageCommentsPage() {
  const cmtBody = document.getElementById("adminCommentsTableBody");
  const rateBody = document.getElementById("adminRatingsTableBody");
  if (!cmtBody || !rateBody) return;

  async function loadCommentsAndRatings() {
    const cmtSnap = await getDocs(collection(db, "comments"));
    cmtBody.innerHTML = cmtSnap.empty
      ? `<tr><td colspan="5">Chưa có bình luận nào trong Firestore.</td></tr>`
      : cmtSnap.docs
          .map((d) => {
            const c = d.data();
            return `
              <tr>
                <td>${escapeHtml(c.animeId || "—")}</td>
                <td>${escapeHtml(c.authorName || c.userId || "—")}</td>
                <td>${escapeHtml(c.content || "")}</td>
                <td>${c.reported ? '<span class="badge-status badge-status--warn">Bị báo cáo</span>' : "Bình thường"}</td>
                <td>
                  <button type="button" class="btn btn--outline btn--sm js-del-cmt" data-id="${escapeHtml(d.id)}">Xóa</button>
                </td>
              </tr>
            `;
          })
          .join("");

    cmtBody.querySelectorAll(".js-del-cmt").forEach((btn) => {
      btn.addEventListener("click", async () => {
        await deleteDoc(doc(db, "comments", btn.dataset.id));
        adminToast("Đã xóa bình luận.", "info");
        await loadCommentsAndRatings();
      });
    });

    const rateSnap = await getDocs(collection(db, "ratings"));
    rateBody.innerHTML = rateSnap.empty
      ? `<tr><td colspan="3">Chưa có lượt đánh giá nào trong Firestore.</td></tr>`
      : rateSnap.docs
          .map((d) => {
            const r = d.data();
            return `
              <tr>
                <td>${escapeHtml(r.animeId || "—")}</td>
                <td>${escapeHtml(r.userId || "—")}</td>
                <td>★ ${escapeHtml(r.score || 0)} / 10</td>
              </tr>
            `;
          })
          .join("");
  }

  await loadCommentsAndRatings();
}

// 5. Xử lý Yêu cầu hỗ trợ & Tin nhắn liên hệ
async function initManageSupportPage() {
  const supportBody = document.getElementById("adminSupportTableBody");
  const contactBody = document.getElementById("adminContactTableBody");
  if (!supportBody || !contactBody) return;

  async function loadInbox() {
    const supSnap = await getDocs(collection(db, "support_requests"));
    supportBody.innerHTML = supSnap.empty
      ? `<tr><td colspan="4">Chưa có yêu cầu hỗ trợ nào.</td></tr>`
      : supSnap.docs
          .map((d) => {
            const s = d.data();
            return `
              <tr>
                <td>${escapeHtml(s.email || "—")}</td>
                <td>${escapeHtml(formatFirestoreTime(s.createdAt))}</td>
                <td><span class="badge-status">${escapeHtml(s.status || "PENDING")}</span></td>
                <td>
                  <button type="button" class="btn btn--outline btn--sm js-resolve-support" data-id="${escapeHtml(d.id)}">
                    Đánh dấu đã xử lý
                  </button>
                </td>
              </tr>
            `;
          })
          .join("");

    supportBody.querySelectorAll(".js-resolve-support").forEach((btn) => {
      btn.addEventListener("click", async () => {
        await updateDoc(doc(db, "support_requests", btn.dataset.id), {
          status: "RESOLVED",
          updatedAt: serverTimestamp()
        });
        adminToast("Đã cập nhật trạng thái hỗ trợ.", "success");
        await loadInbox();
      });
    });

    const msgSnap = await getDocs(collection(db, "contact_messages"));
    contactBody.innerHTML = msgSnap.empty
      ? `<tr><td colspan="4">Chưa có tin nhắn liên hệ nào.</td></tr>`
      : msgSnap.docs
          .map((d) => {
            const m = d.data();
            return `
              <tr>
                <td><strong>${escapeHtml(m.fullName || "—")}</strong><br/><small>${escapeHtml(m.email || "")}</small></td>
                <td><strong>${escapeHtml(m.subject || "")}</strong><br/><small>${escapeHtml(m.message || "")}</small></td>
                <td><span class="badge-status">${escapeHtml(m.status || "NEW")}</span></td>
                <td>
                  <button type="button" class="btn btn--outline btn--sm js-resolve-contact" data-id="${escapeHtml(d.id)}">
                    Đã phản hồi
                  </button>
                </td>
              </tr>
            `;
          })
          .join("");

    contactBody.querySelectorAll(".js-resolve-contact").forEach((btn) => {
      btn.addEventListener("click", async () => {
        await updateDoc(doc(db, "contact_messages", btn.dataset.id), {
          status: "REPLIED",
          updatedAt: serverTimestamp()
        });
        adminToast("Đã đánh dấu tin nhắn đã phản hồi.", "success");
        await loadInbox();
      });
    });
  }

  await loadInbox();
}

// 6. Chỉnh sửa nội dung About Me & About School
async function initManageContentPage() {
  const meForm = document.getElementById("adminAboutMeForm");
  const schoolForm = document.getElementById("adminAboutSchoolForm");
  if (!meForm || !schoolForm) return;

  const meSnap = await getDoc(doc(db, "site_content", "about_me"));
  if (meSnap.exists()) {
    const d = meSnap.data();
    document.getElementById("meFullName").value = d.fullName || "";
    document.getElementById("meStudentId").value = d.studentId || "";
    document.getElementById("meClass").value = d.classAndMajor || "";
    document.getElementById("meReason").value = d.reason || "";
  }

  const schoolSnap = await getDoc(doc(db, "site_content", "about_school"));
  if (schoolSnap.exists()) {
    const d = schoolSnap.data();
    document.getElementById("schoolNameInput").value = d.schoolName || "";
    document.getElementById("schoolAddressInput").value = d.address || "";
    document.getElementById("schoolMajorsInput").value = d.majors || "";
    document.getElementById("schoolOverviewInput").value = d.overview || "";
  }

  meForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    await setDoc(
      doc(db, "site_content", "about_me"),
      {
        fullName: document.getElementById("meFullName").value.trim(),
        studentId: document.getElementById("meStudentId").value.trim(),
        classAndMajor: document.getElementById("meClass").value.trim(),
        reason: document.getElementById("meReason").value.trim(),
        updatedAt: serverTimestamp()
      },
      { merge: true }
    );
    adminToast("Đã lưu nội dung giới thiệu bản thân!", "success");
  });

  schoolForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    await setDoc(
      doc(db, "site_content", "about_school"),
      {
        schoolName: document.getElementById("schoolNameInput").value.trim(),
        address: document.getElementById("schoolAddressInput").value.trim(),
        majors: document.getElementById("schoolMajorsInput").value.trim(),
        overview: document.getElementById("schoolOverviewInput").value.trim(),
        updatedAt: serverTimestamp()
      },
      { merge: true }
    );
    adminToast("Đã lưu nội dung giới thiệu trường học!", "success");
  });
}

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("adminLogoutBtn")?.addEventListener("click", async () => {
    sessionStorage.removeItem("aa26_current_user_role");
    localStorage.removeItem("aa26_temp_user");
    if (isFirebaseConfigured()) {
      await signOut(auth);
    }
    window.location.href = "../login.html";
  });

  verifyAdminAndInit();
});