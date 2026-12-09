// ============================================================================
// js/contact.js - Gửi biểu mẫu liên hệ vào Firestore collection "contact_messages"
// ============================================================================

import { collection, addDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { db, isFirebaseConfigured } from "./firebase-config.js";
import { showToast } from "./navigation.js";

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("contactForm");
  const banner = document.getElementById("contactStatusBanner");
  const submitBtn = document.getElementById("contactSubmitBtn");
  if (!form) return;

  const setBanner = (msg, isError = false) => {
    if (!banner) return;
    banner.textContent = msg;
    banner.classList.toggle("is-visible", Boolean(msg));
    banner.classList.toggle("status-banner--error", isError);
  };

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fullName = document.getElementById("contactFullName")?.value.trim() || "";
    const email = document.getElementById("contactEmail")?.value.trim() || "";
    const subject = document.getElementById("contactSubject")?.value.trim() || "";
    const message = document.getElementById("contactMessage")?.value.trim() || "";

    if (!fullName || !email || !subject || !message) {
      setBanner("Vui lòng nhập đầy đủ tất cả các trường thông tin.", true);
      return;
    }

    if (!isFirebaseConfigured()) {
      setBanner("Chưa cấu hình Firebase trong js/firebase-config.js nên chưa thể gửi dữ liệu lên Firestore.", true);
      showToast("Chưa kết nối Firebase.", "error");
      return;
    }

    try {
      if (submitBtn) submitBtn.disabled = true;
      setBanner("Đang gửi tin nhắn lên hệ thống...");

      await addDoc(collection(db, "contact_messages"), {
        fullName,
        email,
        subject,
        message,
        status: "NEW",
        createdAt: serverTimestamp()
      });

      setBanner("Đã gửi tin nhắn thành công! Admin sẽ xem xét và phản hồi sớm nhất.");
      showToast("Gửi liên hệ thành công!", "success");
      form.reset();
    } catch (error) {
      setBanner(error.message || "Có lỗi xảy ra khi gửi tin nhắn.", true);
      showToast("Gửi liên hệ thất bại.", "error");
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });
}); 