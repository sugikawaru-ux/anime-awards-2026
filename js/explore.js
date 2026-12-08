// ============================================================================
// js/explore.js - Tìm kiếm, lọc thể loại/mùa và sắp xếp anime trên Explore
// ============================================================================

import { SAMPLE_ANIME_2026 } from "./home.js";
import { showToast } from "./navigation.js";

const EXPLORE_ANIME_LIST = [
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

const PLATFORMS = [
  { name: "Crunchyroll", url: "https://www.crunchyroll.com/" },
  { name: "Netflix", url: "https://www.netflix.com/" },
  { name: "Muse Asia", url: "https://www.youtube.com/@MuseAsia" },
  { name: "Ani-One Asia", url: "https://www.youtube.com/@AniOneAsia" }
];

function getFallbackPoster(title) {
  return `https://placehold.co/450x600/131324/00f5d4?text=${encodeURIComponent(title.slice(0, 22))}`;
}

function getFilteredAndSortedAnime() {
  const keyword = (document.getElementById("searchInput")?.value || "").trim().toLowerCase();
  const genre = document.getElementById("genreSelect")?.value || "ALL";
  const season = document.getElementById("seasonSelect")?.value || "ALL";
  const sortBy = document.getElementById("sortSelect")?.value || "rating_desc";

  const filtered = EXPLORE_ANIME_LIST.filter((anime) => {
    const matchKeyword = !keyword || anime.title.toLowerCase().includes(keyword);
    const matchGenre = genre === "ALL" || anime.genres.includes(genre);
    const matchSeason = season === "ALL" || anime.season === season;
    return matchKeyword && matchGenre && matchSeason;
  });

  if (sortBy === "votes_desc") {
    filtered.sort((a, b) => b.votesCount - a.votesCount);
  } else if (sortBy === "title_asc") {
    filtered.sort((a, b) => a.title.localeCompare(b.title, "vi"));
  } else {
    filtered.sort((a, b) => b.ratingAvg - a.ratingAvg);
  }

  return filtered;
}

function renderExploreResults() {
  const grid = document.getElementById("exploreAnimeGrid");
  const countText = document.getElementById("exploreCountText");
  if (!grid) return;

  const list = getFilteredAndSortedAnime();
  if (countText) {
    countText.textContent = `Tìm thấy ${list.length} bộ anime phù hợp`;
  }

  if (list.length === 0) {
    grid.innerHTML = `
      <div class="empty-state" style="grid-column: 1 / -1;">
        Không tìm thấy anime khớp với bộ lọc hiện tại. Hãy thử đổi từ khóa hoặc bấm "Đặt lại".
      </div>
    `;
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
                Chi tiết
              </a>
            </div>
          </div>
        </article>
      `;
    })
    .join("");
}

function renderPlatforms() {
  const grid = document.getElementById("explorePlatformsGrid");
  if (!grid) return;

  grid.innerHTML = PLATFORMS.map(
    (p) => `
      <div class="platform-card">
        <h3 class="platform-card__name">${p.name}</h3>
        <a href="${p.url}" target="_blank" rel="noopener noreferrer" class="platform-card__link">
          Mở website chính thức ↗
        </a>
      </div>
    `
  ).join("");
}

function applyUrlParamsIfPresent() {
  const params = new URLSearchParams(window.location.search);
  const genreParam = params.get("genre");
  const genreSelect = document.getElementById("genreSelect");
  if (genreParam && genreSelect) {
    const optionExists = [...genreSelect.options].some((opt) => opt.value === genreParam);
    if (optionExists) {
      genreSelect.value = genreParam;
    }
  }
}

document.addEventListener("DOMContentLoaded", () => {
  applyUrlParamsIfPresent();
  renderExploreResults();
  renderPlatforms();

  ["searchInput", "genreSelect", "seasonSelect", "sortSelect"].forEach((id) => {
    document.getElementById(id)?.addEventListener("input", renderExploreResults);
    document.getElementById(id)?.addEventListener("change", renderExploreResults);
  });

  document.getElementById("resetFilterBtn")?.addEventListener("click", () => {
    document.getElementById("searchInput").value = "";
    document.getElementById("genreSelect").value = "ALL";
    document.getElementById("seasonSelect").value = "ALL";
    document.getElementById("sortSelect").value = "rating_desc";
    renderExploreResults();
    showToast("Đã đặt lại toàn bộ bộ lọc.", "info");
  });

  document.getElementById("shareFilterToastBtn")?.addEventListener("click", () => {
    showToast("Bộ lọc hiện tại đang hoạt động trên danh sách anime.", "success");
  });
});