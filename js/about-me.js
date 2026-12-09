// ============================================================================
// js/about-me.js - Đồng bộ thông tin sinh viên từ Firestore (site_content/about_me)
// ============================================================================

import { doc, getDoc } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { db, isFirebaseConfigured } from "./firebase-config.js";

const DEFAULT_STUDENT_PROFILE = {
  fullName: "Nguyễn Minh Khoa",
  studentId: "SV20260148",
  className: "D23CNTT-02",
  major: "Công nghệ thông tin / Phát triển ứng dụng web",
  avatar: "images/avatars/student-avatar.jpg",
  hobbies: [
    "Xem anime theo mùa",
    "Lập trình Frontend thuần",
    "Chỉnh sửa ảnh & thiết kế poster",
    "Theo dõi giải đấu Esports"
  ],
  bio: "Tôi là sinh viên đang theo học chuyên ngành lập trình web, yêu thích việc xây dựng các giao diện tương tác trực quan bằng HTML5, CSS3 và Vanilla JavaScript kết hợp cơ sở dữ liệu đám mây Firebase.",
  reasonForTopic:
    "Anime theo từng năm luôn có số lượng tác phẩm lớn và đa dạng thể loại. Tôi chọn đề tài ANIME AWARDS 2026 để thực hành trọn vẹn quy trình xây dựng website: tổ chức dữ liệu theo mùa, tìm kiếm/lọc đa tiêu chí, xác thực người dùng, bình chọn - bình luận thời gian thực và quản trị nội dung."
};

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = String(text ?? "");
  return div.innerHTML;
}

function mergeProfileWithFirestore(docData = {}) {
  const classAndMajorRaw = String(docData.classAndMajor || "").trim();
  let className = DEFAULT_STUDENT_PROFILE.className;
  let major = DEFAULT_STUDENT_PROFILE.major;

  if (classAndMajorRaw) {
    if (classAndMajorRaw.includes(" - ")) {
      const parts = classAndMajorRaw.split(" - ");
      className = parts[0].trim() || className;
      major = parts.slice(1).join(" - ").trim() || major;
    } else if (classAndMajorRaw.includes("/")) {
      const parts = classAndMajorRaw.split("/");
      className = parts[0].trim() || className;
      major = parts.slice(1).join("/").trim() || major;
    } else {
      className = classAndMajorRaw;
    }
  }

  return {
    fullName: docData.fullName || DEFAULT_STUDENT_PROFILE.fullName,
    studentId: docData.studentId || DEFAULT_STUDENT_PROFILE.studentId,
    className: docData.className || className,
    major: docData.major || major,
    avatar: docData.avatar || DEFAULT_STUDENT_PROFILE.avatar,
    hobbies: Array.isArray(docData.hobbies) && docData.hobbies.length
      ? docData.hobbies
      : DEFAULT_STUDENT_PROFILE.hobbies,
    bio: docData.bio || DEFAULT_STUDENT_PROFILE.bio,
    reasonForTopic: docData.reason || docData.reasonForTopic || DEFAULT_STUDENT_PROFILE.reasonForTopic
  };
}

async function fetchAboutMeProfile() {
  if (!isFirebaseConfigured()) {
    return DEFAULT_STUDENT_PROFILE;
  }

  try {
    const snap = await getDoc(doc(db, "site_content", "about_me"));
    if (snap.exists()) {
      return mergeProfileWithFirestore(snap.data());
    }
  } catch (err) {
    console.warn("Không thể tải site_content/about_me từ Firestore, dùng dữ liệu mặc định:", err);
  }

  return DEFAULT_STUDENT_PROFILE;
}

function renderAboutMe(profile) {
  const container = document.getElementById("aboutMeContainer");
  if (!container) return;

  const fallbackAvatar = "https://placehold.co/400x400/131324/00f5d4?text=STUDENT";
  const hobbyHTML = profile.hobbies
    .map((hobby) => `<span class="hobby-tag">${escapeHtml(hobby)}</span>`)
    .join("");

  container.innerHTML = `
    <aside class="info-card">
      <div class="avatar-frame">
        <img
          src="${escapeHtml(profile.avatar)}"
          alt="Ảnh đại diện ${escapeHtml(profile.fullName)}"
          onerror="this.onerror=null; this.src='${fallbackAvatar}';"
        />
      </div>
      <h2 style="font-size: 1.3rem; font-weight: 800;">${escapeHtml(profile.fullName)}</h2>
      <p style="color: var(--accent-cyan); font-size: 0.9rem; margin-top: 4px;">
        MSSV: ${escapeHtml(profile.studentId)}
      </p>
      <p style="color: var(--text-secondary); font-size: 0.86rem; margin-top: 4px;">
        Lớp: ${escapeHtml(profile.className)}
      </p>
    </aside>

    <div class="info-card">
      <span class="section__tag">HỒ SƠ SINH VIÊN</span>
      <h2 class="section__title" style="margin-bottom: 10px;">Thông Tin Học Tập & Đề Tài</h2>
      <p style="color: var(--text-secondary);">${escapeHtml(profile.bio)}</p>

      <div class="info-list">
        <div class="info-item">
          <span class="info-item__label">Họ và tên</span>
          <span class="info-item__value">${escapeHtml(profile.fullName)}</span>
        </div>
        <div class="info-item">
          <span class="info-item__label">Mã sinh viên</span>
          <span class="info-item__value">${escapeHtml(profile.studentId)}</span>
        </div>
        <div class="info-item">
          <span class="info-item__label">Lớp</span>
          <span class="info-item__value">${escapeHtml(profile.className)}</span>
        </div>
        <div class="info-item">
          <span class="info-item__label">Ngành học</span>
          <span class="info-item__value">${escapeHtml(profile.major)}</span>
        </div>
      </div>

      <div style="margin-top: 22px;">
        <span class="info-item__label">Sở thích cá nhân</span>
        <div class="hobby-tags">${hobbyHTML}</div>
      </div>

      <div style="margin-top: 22px;">
        <span class="info-item__label">Lý do chọn đề tài ANIME AWARDS 2026</span>
        <p style="color: var(--text-secondary); margin-top: 6px;">${escapeHtml(profile.reasonForTopic)}</p>
      </div>
    </div>
  `;
}

document.addEventListener("DOMContentLoaded", async () => {
  const profile = await fetchAboutMeProfile();
  renderAboutMe(profile);
});