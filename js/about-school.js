// ============================================================================
// js/about-school.js - Thông tin mẫu về trường học & môi trường đào tạo
// ============================================================================

const SCHOOL_INFO = {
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

function renderAboutSchool() {
  const container = document.getElementById("aboutSchoolContainer");
  if (!container) return;

  const fallbackLogo = "https://placehold.co/120x120/131324/00f5d4?text=LOGO";
  const fallbackBanner = "https://placehold.co/1200x420/131324/c77dff?text=CAMPUS+PREVIEW";
  const majorsHTML = SCHOOL_INFO.majors
    .map((major) => `<span class="hobby-tag">${major}</span>`)
    .join("");

  container.innerHTML = `
    <div class="info-card" style="margin-bottom: 24px;">
      <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 18px; margin-bottom: 18px;">
        <img
          src="${SCHOOL_INFO.logo}"
          alt="Logo ${SCHOOL_INFO.schoolName}"
          style="width: 72px; height: 72px; border-radius: 14px; object-fit: cover; border: 1px solid var(--border-neon);"
          onerror="this.onerror=null; this.src='${fallbackLogo}';"
        />
        <div>
          <span class="section__tag">CƠ SỞ ĐÀO TẠO</span>
          <h2 style="font-size: 1.45rem; font-weight: 800;">${SCHOOL_INFO.schoolName}</h2>
          <p style="color: var(--text-secondary); font-size: 0.9rem;">Địa chỉ: ${SCHOOL_INFO.address}</p>
        </div>
      </div>

      <img
        src="${SCHOOL_INFO.campusBanner}"
        alt="Hình ảnh khuôn viên trường"
        style="width: 100%; max-height: 360px; object-fit: cover; border-radius: var(--radius-md); margin-bottom: 20px; border: 1px solid var(--border-subtle);"
        onerror="this.onerror=null; this.src='${fallbackBanner}';"
      />

      <div class="info-list">
        <div class="info-item">
          <span class="info-item__label">Giới thiệu chung</span>
          <p class="info-item__value" style="font-weight: 400; color: var(--text-secondary);">${SCHOOL_INFO.overview}</p>
        </div>
        <div class="info-item">
          <span class="info-item__label">Môi trường học tập</span>
          <p class="info-item__value" style="font-weight: 400; color: var(--text-secondary);">${SCHOOL_INFO.environment}</p>
        </div>
      </div>

      <div style="margin-top: 22px;">
        <span class="info-item__label">Các ngành đào tạo tiêu biểu</span>
        <div class="hobby-tags">${majorsHTML}</div>
      </div>
    </div>
  `;
}

document.addEventListener("DOMContentLoaded", renderAboutSchool);