// ============================================================================
// js/ranking.js - Xếp hạng điểm cao, nhiều bình chọn, theo mùa & yêu thích 2026
// ============================================================================

import { SAMPLE_ANIME_2026 } from "./home.js";

const RANKING_DATA = [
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

function renderTopScoreTable() {
  const tbody = document.getElementById("topScoreBody");
  if (!tbody) return;

  const sorted = [...RANKING_DATA].sort((a, b) => b.ratingAvg - a.ratingAvg).slice(0, 5);
  tbody.innerHTML = sorted
    .map(
      (item, i) => `
        <tr>
          <td><span class="rank-badge ${i < 3 ? "rank-badge--top" : ""}">${i + 1}</span></td>
          <td><a href="anime-detail.html?id=${encodeURIComponent(item.id)}"><strong>${item.title}</strong></a></td>
          <td>★ ${item.ratingAvg.toFixed(1)}</td>
        </tr>
      `
    )
    .join("");
}

function renderMostVotedTable() {
  const tbody = document.getElementById("mostVotedBody");
  if (!tbody) return;

  const sorted = [...RANKING_DATA].sort((a, b) => b.votesCount - a.votesCount).slice(0, 5);
  tbody.innerHTML = sorted
    .map(
      (item, i) => `
        <tr>
          <td><span class="rank-badge ${i < 3 ? "rank-badge--top" : ""}">${i + 1}</span></td>
          <td><a href="anime-detail.html?id=${encodeURIComponent(item.id)}"><strong>${item.title}</strong></a></td>
          <td>${item.votesCount.toLocaleString("vi-VN")}</td>
        </tr>
      `
    )
    .join("");
}

function renderMiniAnimeCards(containerId, list) {
  const container = document.getElementById(containerId);
  if (!container) return;

  container.innerHTML = list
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
            <p class="anime-card__genres">${anime.votesCount.toLocaleString("vi-VN")} bình chọn</p>
            <div class="anime-card__footer">
              <a href="anime-detail.html?id=${encodeURIComponent(anime.id)}" class="btn btn--outline btn--sm">
                Chi tiết
              </a>
            </div>
          </div>
        </article>
      `;
    })
    .join("");
}

function renderSeasonBest(seasonName) {
  const list = RANKING_DATA
    .filter((item) => item.season === seasonName)
    .sort((a, b) => b.ratingAvg - a.ratingAvg || b.votesCount - a.votesCount);
  renderMiniAnimeCards("seasonBestList", list);
}

function renderOverallFavorites() {
  // Điểm tổng hợp cân bằng giữa điểm trung bình (0-10) và lượt bình chọn
  const scored = [...RANKING_DATA]
    .map((item) => ({
      ...item,
      compositeScore: item.ratingAvg * 1000 + item.votesCount * 0.1
    }))
    .sort((a, b) => b.compositeScore - a.compositeScore)
    .slice(0, 4);

  renderMiniAnimeCards("overallFavoriteList", scored);
}

document.addEventListener("DOMContentLoaded", () => {
  renderTopScoreTable();
  renderMostVotedTable();
  renderSeasonBest("Winter 2026");
  renderOverallFavorites();

  const tabs = document.querySelectorAll("#rankingSeasonTabs .tab-btn");
  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      tabs.forEach((t) => t.classList.remove("is-active"));
      tab.classList.add("is-active");
      renderSeasonBest(tab.dataset.season || "Winter 2026");
    });
  });
});