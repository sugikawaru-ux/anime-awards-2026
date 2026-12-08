// ============================================================================
// js/admin.js - Xác thực quyền ADMIN & nghiệp vụ quản trị Firestore
// ============================================================================

import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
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
import { showToast } from "./navigation.js";

function denyAdminAccess(reason) {
  const shell = document.getElementById("adminShell");
  if (!shell) return;
  shell.innerHTML = `
    <div class="info-card admin-gate-box">
      <span class="pill">ACCESS DENIED</span>
      <h1 style="margin-top: 12px; font-size: 1.4rem;">Không Có Quyền Truy Cập Quản Trị</h1>
      <p style="color: var(--text-secondary); margin: 12px 0 20px;">${reason}</p>
      <a href="../login.html" class="btn btn--primary">Đăng nhập tài khoản Admin</a>
    </div>
  `;
}

function formatFirestoreTime(ts) {
  if (!ts) return "—";
  if (typeof ts.toDate === "function") {
    return ts.toDate().toLocaleString("vi-VN");
  }
  return String(ts);
}

async function verifyAdminAndInit() {
  if (!isFirebaseConfigured()) {
    denyAdminAccess("Bạn chưa cấu hình Firebase trong js/firebase-config.js.");
    return;
  }

  onAuthStateChanged(auth, async (user) => {
    if (!user) {
      denyAdminAccess("Vui lòng đăng nhập bằng tài khoản có vai trò ADMIN.");
      return;
    }

    try {
      const userSnap = await getDoc(doc(db, "users", user.uid));
      const userData = userSnap.exists() ? userSnap.data() : null;

      if (!userData || String(userData.role || "").toUpperCase() !== "ADMIN") {
        denyAdminAccess("Tài khoản hiện tại không có quyền ADMIN trong Firestore.");
        return;
      }

      const badge = document.getElementById("adminIdentityBadge");
      if (badge) {
        badge.textContent = `ADMIN: ${userData.username || user.email}`;
      }

      // Khởi chạy các chức năng tương ứng với trang admin đang mở
      await Promise.all([
        initDashboardStats(),
        initManageAnimePage(),
        initManageUsersPage(),
        initManageCommentsPage(),
        initManageSupportPage(),
        initManageContentPage()
      ]);
    } catch (err) {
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
      const snap = await getDocs(collection(db, colName));
      const el = document.getElementById(elId);
      if (el) el.textContent = String(snap.size);
    })
  );
}

// 2. Quản lý Anime, Mùa, Thể loại & Liên kết xem phim
async function initManageAnimePage() {
  const form = document.getElementById("adminAnimeForm");
  const tbody = document.getElementById("adminAnimeTableBody");
  if (!form || !tbody) return;

  async function loadAnimeTable() {
    const snap = await getDocs(collection(db, "anime"));
    if (snap.empty) {
      tbody.innerHTML = `<tr><td colspan="4">Chưa có anime nào trong Firestore. Hãy thêm mới ở biểu mẫu bên trái.</td></tr>`;
      return;
    }

    tbody.innerHTML = snap.docs
      .map((d) => {
        const item = d.data();
        const genres = Array.isArray(item.genres) ? item.genres.join(", ") : "";
        return `
          <tr>
            <td><strong>${item.title || d.id}</strong></td>
            <td>${item.season || ""}</td>
            <td>${genres}</td>
            <td style="display:flex; gap:6px; flex-wrap:wrap;">
              <button type="button" class="btn btn--outline btn--sm js-edit-anime" data-id="${d.id}">Sửa</button>
              <button type="button" class="btn btn--outline btn--sm js-del-anime" data-id="${d.id}">Xóa</button>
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
        document.getElementById("animeDocId").value = docSnap.id;
        document.getElementById("animeTitleInput").value = data.title || "";
        document.getElementById("animeSeasonInput").value = data.season || "Winter 2026";
        document.getElementById("animeGenresInput").value = (data.genres || []).join(", ");
        document.getElementById("animeStudioInput").value = data.studio || "";
        document.getElementById("animePosterInput").value = data.poster || "";
        document.getElementById("animeWatchUrlInput").value = data.watchUrl || "";
        document.getElementById("animeSynopsisInput").value = data.synopsis || "";
        document.getElementById("animeFormHeading").textContent = "Đang Sửa Anime: " + (data.title || docSnap.id);
      });
    });

    tbody.querySelectorAll(".js-del-anime").forEach((btn) => {
      btn.addEventListener("click", async () => {
        await deleteDoc(doc(db, "anime", btn.dataset.id));
        showToast("Đã xóa anime khỏi Firestore.", "info");
        await loadAnimeTable();
      });
    });
  }

  document.getElementById("resetAnimeFormBtn")?.addEventListener("click", () => {
    form.reset();
    document.getElementById("animeDocId").value = "";
    document.getElementById("animeFormHeading").textContent = "Thêm / Cập Nhật Anime";
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const docId = document.getElementById("animeDocId").value.trim();
    const title = document.getElementById("animeTitleInput").value.trim();
    const season = document.getElementById("animeSeasonInput").value;
    const genres = document
      .getElementById("animeGenresInput")
      .value.split(",")
      .map((g) => g.trim())
      .filter(Boolean);
    const studio = document.getElementById("animeStudioInput").value.trim();
    const poster = document.getElementById("animePosterInput").value.trim();
    const watchUrl = document.getElementById("animeWatchUrlInput").value.trim();
    const synopsis = document.getElementById("animeSynopsisInput").value.trim();

    if (!title) {
      showToast("Tên anime không được để trống.", "error");
      return;
    }

    const payload = {
      title,
      season,
      genres,
      studio,
      poster,
      watchUrl,
      synopsis,
      updatedAt: serverTimestamp()
    };

    if (docId) {
      await setDoc(doc(db, "anime", docId), payload, { merge: true });
      showToast("Đã cập nhật anime!", "success");
    } else {
      await addDoc(collection(db, "anime"), {
        ...payload,
        ratingAvg: 0,
        ratingCount: 0,
        votesCount: 0,
        createdAt: serverTimestamp()
      });
      showToast("Đã thêm anime mới!", "success");
    }

    form.reset();
    document.getElementById("animeDocId").value = "";
    document.getElementById("animeFormHeading").textContent = "Thêm / Cập Nhật Anime";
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
            <td><strong>${u.username || "—"}</strong></td>
            <td>${u.email || "—"}</td>
            <td><span class="badge-status">${u.role || "USER"}</span></td>
            <td>${isDisabled ? "Đã khóa" : "Hoạt động"}</td>
            <td>
              <button type="button" class="btn btn--outline btn--sm js-toggle-user" data-id="${d.id}" data-disabled="${isDisabled}">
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
        showToast("Đã cập nhật trạng thái tài khoản.", "success");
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
                <td>${c.animeId || "—"}</td>
                <td>${c.authorName || c.userId || "—"}</td>
                <td>${c.content || ""}</td>
                <td>${c.reported ? '<span class="badge-status badge-status--warn">Bị báo cáo</span>' : "Bình thường"}</td>
                <td>
                  <button type="button" class="btn btn--outline btn--sm js-del-cmt" data-id="${d.id}">Xóa</button>
                </td>
              </tr>
            `;
          })
          .join("");

    cmtBody.querySelectorAll(".js-del-cmt").forEach((btn) => {
      btn.addEventListener("click", async () => {
        await deleteDoc(doc(db, "comments", btn.dataset.id));
        showToast("Đã xóa bình luận.", "info");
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
                <td>${r.animeId || "—"}</td>
                <td>${r.userId || "—"}</td>
                <td>★ ${r.score || 0} / 10</td>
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
                <td>${s.email || "—"}</td>
                <td>${formatFirestoreTime(s.createdAt)}</td>
                <td><span class="badge-status">${s.status || "PENDING"}</span></td>
                <td>
                  <button type="button" class="btn btn--outline btn--sm js-resolve-support" data-id="${d.id}">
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
        showToast("Đã cập nhật trạng thái hỗ trợ.", "success");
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
                <td><strong>${m.fullName || "—"}</strong><br/><small>${m.email || ""}</small></td>
                <td><strong>${m.subject || ""}</strong><br/><small>${m.message || ""}</small></td>
                <td><span class="badge-status">${m.status || "NEW"}</span></td>
                <td>
                  <button type="button" class="btn btn--outline btn--sm js-resolve-contact" data-id="${d.id}">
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
        showToast("Đã đánh dấu tin nhắn đã phản hồi.", "success");
        await loadInbox();
      });
    });
  }

  await loadInbox();
}

// 6. Chỉnh sửa nội dung About Me & About School (lưu vào collection site_content)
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
    showToast("Đã lưu nội dung giới thiệu bản thân!", "success");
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
    showToast("Đã lưu nội dung giới thiệu trường học!", "success");
  });
}

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("adminLogoutBtn")?.addEventListener("click", async () => {
    if (isFirebaseConfigured()) {
      await signOut(auth);
    }
    localStorage.removeItem("aa26_temp_user");
    window.location.href = "../login.html";
  });

  verifyAdminAndInit();
});