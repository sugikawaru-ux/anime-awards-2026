// ============================================================================
// js/about-school.js - Đồng bộ thông tin trường học từ Firestore (site_content/about_school)
// ============================================================================

import { doc, getDoc } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { db, isFirebaseConfigured } from "./firebase-config.js";

const DEFAULT_SCHOOL_INFO = {
  schoolName: "Trường Đại Học Công Nghệ & Truyền Thông (Dữ liệu mẫu)",
  shortName: "UTCM",
  logo: "images/logo/school-logo.png",
  campusBanner: "images/banners/school-campus.jpg",
  address: "Số 123 Đường Công Nghệ, Quận Trung Tâm (Cập nhật địa chỉ trường thật)",
  website: "https://example.edu.vn",
  overview:
    "Cơ sở đào tạo định hướng ứng dụng thực tiễn, chú trọng kỹ năng phân tích hệ thống, phát triển phần mềm, công nghệ web hiện đại và làm việc nhóm theo dự án.",
  environment:
    "Phòng thực hành máy tính trang bị cấu hình phù hợp cho lập trình web, cơ sở dữ liệu và triển khai ứng dụng; giảng viên đồng hành sát sao qua các bài tập lớn và đồ án học phần.",
  majors: [
    "Công nghệ thông tin",
    "Kỹ thuật phần mềm",
    "Thương mại điện tử",
    "Thiết kế đồ họa & Đa phương tiện",
    "An toàn thông tin"
  ]
};

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = String(text ?? "");
  return div.innerHTML;
}

function mergeSchoolWithFirestore(docData = {}) {
  let majors = DEFAULT_SCHOOL_INFO.majors;
  if (Array.isArray(docData.majors) && docData.majors.length) {
    majors = docData.majors;
  } else if (typeof docData.majors === "string" && docData.majors.trim()) {
    majors = docData.majors
      .split(/[,;\n]+/)
      .map((m) => m.trim())
      .filter(Boolean);
  }

  return {
    schoolName: docData.schoolName || DEFAULT_SCHOOL_INFO.schoolName,
    shortName: docData.shortName || DEFAULT_SCHOOL_INFO.shortName,
    logo: docData.logo || DEFAULT_SCHOOL_INFO.logo,
    campusBanner: docData.campusBanner || DEFAULT_SCHOOL_INFO.campusBanner,
    address: docData.address || DEFAULT_SCHOOL_INFO.address,
    website: docData.website || DEFAULT_SCHOOL_INFO.website,
    overview: docData.overview || DEFAULT_SCHOOL_INFO.overview,
    environment: docData.environment || DEFAULT_SCHOOL_INFO.environment,
    majors
  };
}

async function fetchAboutSchoolInfo() {
  if (!isFirebaseConfigured()) {
    return DEFAULT_SCHOOL_INFO;
  }

  try {
    const snap = await getDoc(doc(db, "site_content", "about_school"));
    if (snap.exists()) {
      return mergeSchoolWithFirestore(snap.data());
    }
  } catch (err) {
    console.warn("Không thể tải site_content/about_school từ Firestore, dùng dữ liệu mặc định:", err);
  }

  return DEFAULT_SCHOOL_INFO;
}

function renderAboutSchool(info) {
  const container = document.getElementById("aboutSchoolContainer");
  if (!container) return;

  const fallbackLogo = "https://placehold.co/120x120/131324/00f5d4?text=LOGO";
  const fallbackBanner = "https://placehold.co/1200x420/131324/c77dff?text=CAMPUS+PREVIEW";
  const majorsHTML = info.majors
    .map((major) => `<span class="hobby-tag">${escapeHtml(major)}</span>`)
    .join("");

  container.innerHTML = `
    <div class="info-card" style="margin-bottom: 24px;">
      <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 18px; margin-bottom: 18px;">
        <img
          src="${escapeHtml(info.logo)}"
          alt="Logo ${escapeHtml(info.schoolName)}"
          style="width: 72px; height: 72px; border-radius: 14px; object-fit: cover; border: 1px solid var(--border-neon);"
          onerror="this.onerror=null; this.src='${fallbackLogo}';"
        />
        <div>
          <span class="section__tag">CƠ SỞ ĐÀO TẠO</span>
          <h2 style="font-size: 1.45rem; font-weight: 800;">${escapeHtml(info.schoolName)}</h2>
          <p style="color: var(--text-secondary); font-size: 0.9rem;">Địa chỉ: ${escapeHtml(info.address)}</p>
        </div>
      </div>

      <img
        src="${escapeHtml(info.campusBanner)}"
        alt="Hình ảnh khuôn viên trường"
        style="width: 100%; max-height: 360px; object-fit: cover; border-radius: var(--radius-md); margin-bottom: 20px; border: 1px solid var(--border-subtle);"
        onerror="this.onerror=null; this.src='${fallbackBanner}';"
      />

      <div class="info-list">
        <div class="info-item">
          <span class="info-item__label">Giới thiệu chung</span>
          <p class="info-item__value" style="font-weight: 400; color: var(--text-secondary);">${escapeHtml(info.overview)}</p>
        </div>
        <div class="info-item">
          <span class="info-item__label">Môi trường học tập</span>
          <p class="info-item__value" style="font-weight: 400; color: var(--text-secondary);">${escapeHtml(info.environment)}</p>
        </div>
      </div>

      <div style="margin-top: 22px;">
        <span class="info-item__label">Các ngành đào tạo tiêu biểu</span>
        <div class="hobby-tags">${majorsHTML}</div>
      </div>
    </div>
  `;
}

document.addEventListener("DOMContentLoaded", async () => {
  const info = await fetchAboutSchoolInfo();
  renderAboutSchool(info);
});