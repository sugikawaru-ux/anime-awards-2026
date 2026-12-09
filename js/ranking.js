// ============================================================================
// js/ranking.js - Xếp hạng điểm cao, nhiều bình chọn, theo mùa & yêu thích 2026
// ============================================================================

import { fetchAllAnime } from "./home.js";

const EXTRA_RANKING_FALLBACK = [
];

let RANKING_DATA = [];

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = String(text ?? "");
  return div.innerHTML;
}

function getFallbackPoster(title) {
  return `https://placehold.co/450x600/131324/00f5d4?text=${encodeURIComponent(String(title || "Anime").slice(0, 22))}`;
}

async function loadRankingDataset() {
  const firestoreList = await fetchAllAnime();
  const hasRealFirestoreItem = firestoreList.some((item) => item.fromFirestore);

  if (hasRealFirestoreItem) {
    return firestoreList.map((item) => ({
      ...item,
      ratingAvg: Number(item.ratingAvg ?? 0) || 0,
      votesCount: Number(item.votesCount ?? item.ratingCount ?? 0) || 0,
      poster: item.poster || `images/anime/${item.id}.jpg`
    }));
  }

  const mergedMap = new Map(firestoreList.map((item) => [item.id, item]));
  EXTRA_RANKING_FALLBACK.forEach((extra) => {
    if (!mergedMap.has(extra.id)) {
      mergedMap.set(extra.id, {
        ...extra,
        ratingAvg: Number(extra.ratingAvg ?? 0) || 0,
        votesCount: Number(extra.votesCount ?? 0) || 0
      });
    }
  });

  return Array.from(mergedMap.values());
}

function renderTopScoreTable() {
  const tbody = document.getElementById("topScoreBody");
  if (!tbody) return;

  const sorted = [...RANKING_DATA]
    .sort((a, b) => b.ratingAvg - a.ratingAvg || b.votesCount - a.votesCount)
    .slice(0, 5);

  if (!sorted.length) {
    tbody.innerHTML = `<tr><td colspan="3">Chưa có dữ liệu xếp hạng.</td></tr>`;
    return;
  }

  tbody.innerHTML = sorted
    .map(
      (item, i) => `
        <tr>
          <td><span class="rank-badge ${i < 3 ? "rank-badge--top" : ""}">${i + 1}</span></td>
          <td><a href="anime-detail.html?id=${encodeURIComponent(item.id)}"><strong>${escapeHtml(item.title)}</strong></a></td>
          <td>★ ${Number(item.ratingAvg || 0).toFixed(1)}</td>
        </tr>
      `
    )
    .join("");
}

function renderMostVotedTable() {
  const tbody = document.getElementById("mostVotedBody");
  if (!tbody) return;

  const sorted = [...RANKING_DATA]
    .sort((a, b) => b.votesCount - a.votesCount || b.ratingAvg - a.ratingAvg)
    .slice(0, 5);

  if (!sorted.length) {
    tbody.innerHTML = `<tr><td colspan="3">Chưa có dữ liệu bình chọn.</td></tr>`;
    return;
  }

  tbody.innerHTML = sorted
    .map(
      (item, i) => `
        <tr>
          <td><span class="rank-badge ${i < 3 ? "rank-badge--top" : ""}">${i + 1}</span></td>
          <td><a href="anime-detail.html?id=${encodeURIComponent(item.id)}"><strong>${escapeHtml(item.title)}</strong></a></td>
          <td>${Number(item.votesCount || 0).toLocaleString("vi-VN")}</td>
        </tr>
      `
    )
    .join("");
}

function renderMiniAnimeCards(containerId, list) {
  const container = document.getElementById(containerId);
  if (!container) return;

  if (!list.length) {
    container.innerHTML = `<div class="empty-state" style="grid-column: 1 / -1;">Chưa có anime nào trong mục này.</div>`;
    return;
  }

  container.innerHTML = list
    .map((anime) => {
      const fallback = getFallbackPoster(anime.title);
      return `
        <article class="anime-card">
          <div class="anime-card__poster-wrap">
            <img
              src="${escapeHtml(anime.poster)}"
              alt="${escapeHtml(anime.title)}"
              class="anime-card__poster"
              loading="lazy"
              onerror="this.onerror=null; this.src='${fallback}';"
            />
            <span class="anime-card__score">★ ${Number(anime.ratingAvg || 0).toFixed(1)}</span>
            <span class="anime-card__season">${escapeHtml(anime.season)}</span>
          </div>
          <div class="anime-card__body">
            <h3 class="anime-card__title">${escapeHtml(anime.title)}</h3>
            <p class="anime-card__genres">${Number(anime.votesCount || 0).toLocaleString("vi-VN")} bình chọn</p>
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
  const scored = [...RANKING_DATA]
    .map((item) => ({
      ...item,
      compositeScore: Number(item.ratingAvg || 0) * 1000 + Number(item.votesCount || 0) * 0.1
    }))
    .sort((a, b) => b.compositeScore - a.compositeScore)
    .slice(0, 4);

  renderMiniAnimeCards("overallFavoriteList", scored);
}

document.addEventListener("DOMContentLoaded", async () => {
  RANKING_DATA = await loadRankingDataset();

  const activeTab = document.querySelector("#rankingSeasonTabs .tab-btn.is-active");
  const initialSeason = activeTab?.dataset.season || "Winter 2026";

  renderTopScoreTable();
  renderMostVotedTable();
  renderSeasonBest(initialSeason);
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