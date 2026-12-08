// ============================================================================
// js/seasons.js - Chuyển đổi và hiển thị anime theo 4 mùa năm 2026
// ============================================================================

import { SAMPLE_ANIME_2026 } from "./home.js";

// Bổ sung thêm dữ liệu mẫu cho đủ 4 mùa để kiểm thử chuyển mùa mượt mà
const SEASONAL_CATALOG = [
  ...SAMPLE_ANIME_2026,
  {
    id: "anime007",
    title: "Frostbound Symphony",
    season: "Winter 2026",
    genres: ["Music", "Drama"],
    ratingAvg: 8.8,
    votesCount: 6540,
    poster: "images/anime/anime007.jpg"
  },
  {
    id: "anime008",
    title: "Blossom Courier Guild",
    season: "Spring 2026",
    genres: ["Adventure", "Comedy", "Fantasy"],
    ratingAvg: 8.6,
    votesCount: 7120,
    poster: "images/anime/anime008.jpg"
  },
  {
    id: "anime009",
    title: "Solar Flare Striker",
    season: "Summer 2026",
    genres: ["Sports", "Action"],
    ratingAvg: 8.9,
    votesCount: 9380,
    poster: "images/anime/anime009.jpg"
  },
  {
    id: "anime010",
    title: "Starlight Alchemist Notes",
    season: "Fall 2026",
    genres: ["Fantasy", "Mystery"],
    ratingAvg: 9.1,
    votesCount: 12150,
    poster: "images/anime/anime010.jpg"
  }
];

function getFallbackPoster(title) {
  return `https://placehold.co/450x600/131324/00f5d4?text=${encodeURIComponent(title.slice(0, 22))}`;
}

function renderSeasonAnime(seasonName) {
  const grid = document.getElementById("seasonAnimeGrid");
  const summary = document.getElementById("seasonSummaryText");
  if (!grid) return;

  const list = SEASONAL_CATALOG.filter((item) => item.season === seasonName);
  if (summary) {
    summary.textContent = `Mùa ${seasonName} — ${list.length} bộ anime`;
  }

  if (list.length === 0) {
    grid.innerHTML = `<div class="empty-state">Chưa có anime mẫu cho mùa ${seasonName}.</div>`;
    return;
  }

  grid.innerHTML = list
    .map((anime) => {
      const fallback = getFallbackPoster(anime.title);
      return `
        <article class="anime-card">
          <div class="anime-card__poster-wrap">
            <img
              src="${anime.poster}"
              alt="${anime.title}"
              class="anime-card__poster"
              loading="lazy"
              onerror="this.onerror=null; this.src='${fallback}';"
            />
            <span class="anime-card__score">★ ${anime.ratingAvg.toFixed(1)}</span>
            <span class="anime-card__season">${anime.season}</span>
          </div>
          <div class="anime-card__body">
            <h3 class="anime-card__title">${anime.title}</h3>
            <p class="anime-card__genres">${anime.genres.join(" • ")}</p>
            <div class="anime-card__footer">
              <span class="anime-card__votes">${anime.votesCount.toLocaleString("vi-VN")} bình chọn</span>
              <a href="anime-detail.html?id=${encodeURIComponent(anime.id)}" class="btn btn--outline btn--sm">
                Xem chi tiết
              </a>
            </div>
          </div>
        </article>
      `;
    })
    .join("");
}

function initSeasonTabs() {
  const tabButtons = document.querySelectorAll("#seasonTabs .tab-btn");
  tabButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      tabButtons.forEach((b) => b.classList.remove("is-active"));
      btn.classList.add("is-active");
      const selectedSeason = btn.dataset.season || "Winter 2026";
      renderSeasonAnime(selectedSeason);
    });
  });
}

document.addEventListener("DOMContentLoaded", () => {
  initSeasonTabs();
  renderSeasonAnime("Winter 2026");
});