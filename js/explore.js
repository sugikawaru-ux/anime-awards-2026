// ============================================================================
// js/explore.js - Tìm kiếm, lọc thể loại/mùa/NSX và sắp xếp anime trên Explore
// ============================================================================

import { fetchAllAnime } from "./home.js";
import { showToast } from "./navigation.js";
import {
  GENRE_OPTIONS,
  SEASON_OPTIONS,
  normalizeAnimeRecord,
  normalizeGenresList,
  normalizeSeasonName
} from "./anime-catalog.js";

const PLATFORMS = [
  { name: "Crunchyroll", url: "https://www.crunchyroll.com/" },
  { name: "Netflix", url: "https://www.netflix.com/" },
  { name: "Muse Asia", url: "https://www.youtube.com/@MuseAsia" },
  { name: "Ani-One Asia", url: "https://www.youtube.com/@AniOneAsia" }
];

let ALL_EXPLORE_ANIME = [];

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = String(text ?? "");
  return div.innerHTML;
}

function getFallbackPoster(title) {
  return `https://placehold.co/450x600/131324/00f5d4?text=${encodeURIComponent(String(title || "Anime").slice(0, 22))}`;
}

function populateFilterOptions() {
  const genreSelect = document.getElementById("genreSelect");
  if (genreSelect) {
    const currentVal = genreSelect.value || "ALL";
    const dynamicGenres = new Set(GENRE_OPTIONS);
    ALL_EXPLORE_ANIME.forEach((item) => {
      normalizeGenresList(item.genres).forEach((g) => dynamicGenres.add(g));
    });

    genreSelect.innerHTML = `<option value="ALL">Tất cả thể loại</option>`;
    [...dynamicGenres].forEach((genre) => {
      const opt = document.createElement("option");
      opt.value = genre;
      opt.textContent = genre;
      genreSelect.appendChild(opt);
    });
    if ([...genreSelect.options].some((o) => o.value === currentVal)) {
      genreSelect.value = currentVal;
    }
  }

  const seasonSelect = document.getElementById("seasonSelect");
  if (seasonSelect) {
    const currentSeason = seasonSelect.value || "ALL";
    const dynamicSeasons = new Set(SEASON_OPTIONS);
    ALL_EXPLORE_ANIME.forEach((item) => {
      const s = normalizeSeasonName(item.season);
      if (s) dynamicSeasons.add(s);
    });

    seasonSelect.innerHTML = `<option value="ALL">Tất cả mùa 2026</option>`;
    [...dynamicSeasons].forEach((season) => {
      const opt = document.createElement("option");
      opt.value = season;
      opt.textContent = season;
      seasonSelect.appendChild(opt);
    });
    if ([...seasonSelect.options].some((o) => o.value === currentSeason)) {
      seasonSelect.value = currentSeason;
    }
  }

  const studioSelect = document.getElementById("studioSelect");
  if (studioSelect) {
    const currentStudio = studioSelect.value || "ALL";
    const studios = new Set();
    ALL_EXPLORE_ANIME.forEach((item) => {
      const st = String(item.studio || item.producer || "").trim();
      if (st && st !== "Đang cập nhật") studios.add(st);
    });

    studioSelect.innerHTML = `<option value="ALL">Tất cả NSX / Studio</option>`;
    [...studios]
      .sort((a, b) => a.localeCompare(b, "vi"))
      .forEach((studio) => {
        const opt = document.createElement("option");
        opt.value = studio;
        opt.textContent = studio;
        studioSelect.appendChild(opt);
      });
    if ([...studioSelect.options].some((o) => o.value === currentStudio)) {
      studioSelect.value = currentStudio;
    }
  }
}

function getFilteredAndSortedAnime() {
  const keyword = (document.getElementById("searchInput")?.value || "").trim().toLowerCase();
  const genre = (document.getElementById("genreSelect")?.value || "ALL").trim();
  const season = (document.getElementById("seasonSelect")?.value || "ALL").trim();
  const studioFilter = (document.getElementById("studioSelect")?.value || "ALL").trim();
  const minRatingRaw = document.getElementById("minRatingSelect")?.value || "0";
  const minRating = Number(minRatingRaw) || 0;
  const sortBy = document.getElementById("sortSelect")?.value || "rating_desc";

  const filtered = ALL_EXPLORE_ANIME.filter((rawItem) => {
    const anime = normalizeAnimeRecord(rawItem.id, rawItem);
    const titleLower = anime.title.toLowerCase();
    const studioLower = anime.studio.toLowerCase();

    const matchKeyword =
      !keyword ||
      titleLower.includes(keyword) ||
      studioLower.includes(keyword) ||
      anime.genres.some((g) => g.toLowerCase().includes(keyword));

    const matchGenre =
      genre === "ALL" ||
      anime.genres.some((g) => g.toLowerCase() === genre.toLowerCase());

    const matchSeason =
      season === "ALL" ||
      normalizeSeasonName(anime.season).toLowerCase() === normalizeSeasonName(season).toLowerCase();

    const matchStudio =
      studioFilter === "ALL" ||
      studioLower === studioFilter.toLowerCase();

    const matchRating = anime.ratingAvg >= minRating;

    return matchKeyword && matchGenre && matchSeason && matchStudio && matchRating;
  });

  if (sortBy === "votes_desc") {
    filtered.sort((a, b) => b.votesCount - a.votesCount || b.ratingAvg - a.ratingAvg);
  } else if (sortBy === "rating_asc") {
    filtered.sort((a, b) => a.ratingAvg - b.ratingAvg || b.votesCount - a.votesCount);
  } else if (sortBy === "title_asc") {
    filtered.sort((a, b) => a.title.localeCompare(b.title, "vi"));
  } else {
    filtered.sort((a, b) => b.ratingAvg - a.ratingAvg || b.votesCount - a.votesCount);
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
    .map((rawItem) => {
      const anime = normalizeAnimeRecord(rawItem.id, rawItem);
      const fallback = getFallbackPoster(anime.title);
      const genresText = anime.genres.length ? anime.genres.join(" • ") : "Đang cập nhật";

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
            <span class="anime-card__score">★ ${anime.ratingAvg.toFixed(1)}</span>
            <span class="anime-card__season">${escapeHtml(anime.season)}</span>
          </div>
          <div class="anime-card__body">
            <h3 class="anime-card__title">${escapeHtml(anime.title)}</h3>
            <p class="anime-card__genres">${escapeHtml(genresText)}</p>
            <p class="anime-card__genres" style="font-size: 0.8rem; opacity: 0.85;">
              NSX / Studio: ${escapeHtml(anime.studio)}
            </p>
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
        <h3 class="platform-card__name">${escapeHtml(p.name)}</h3>
        <a href="${escapeHtml(p.url)}" target="_blank" rel="noopener noreferrer" class="platform-card__link">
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
    const matched = [...genreSelect.options].find(
      (opt) => opt.value.toLowerCase() === genreParam.toLowerCase()
    );
    if (matched) genreSelect.value = matched.value;
  }

  const seasonParam = params.get("season");
  const seasonSelect = document.getElementById("seasonSelect");
  if (seasonParam && seasonSelect) {
    const normalizedSeason = normalizeSeasonName(seasonParam);
    const matched = [...seasonSelect.options].find(
      (opt) => opt.value.toLowerCase() === normalizedSeason.toLowerCase()
    );
    if (matched) seasonSelect.value = matched.value;
  }

  const studioParam = params.get("studio") || params.get("producer");
  const studioSelect = document.getElementById("studioSelect");
  if (studioParam && studioSelect) {
    const matched = [...studioSelect.options].find(
      (opt) => opt.value.toLowerCase() === studioParam.toLowerCase()
    );
    if (matched) studioSelect.value = matched.value;
  }

  const minRatingParam = params.get("minRating");
  const minRatingSelect = document.getElementById("minRatingSelect");
  if (minRatingParam && minRatingSelect) {
    const matched = [...minRatingSelect.options].find((opt) => opt.value === minRatingParam);
    if (matched) minRatingSelect.value = matched.value;
  }

  const queryParam = params.get("q");
  const searchInput = document.getElementById("searchInput");
  if (queryParam && searchInput) {
    searchInput.value = queryParam;
  }

  const sortParam = params.get("sort");
  const sortSelect = document.getElementById("sortSelect");
  if (sortParam && sortSelect) {
    const matched = [...sortSelect.options].find((opt) => opt.value === sortParam);
    if (matched) sortSelect.value = matched.value;
  }
}

function syncFilterToUrl() {
  const params = new URLSearchParams();
  const keyword = (document.getElementById("searchInput")?.value || "").trim();
  const genre = document.getElementById("genreSelect")?.value || "ALL";
  const season = document.getElementById("seasonSelect")?.value || "ALL";
  const studio = document.getElementById("studioSelect")?.value || "ALL";
  const minRating = document.getElementById("minRatingSelect")?.value || "0";
  const sort = document.getElementById("sortSelect")?.value || "rating_desc";

  if (keyword) params.set("q", keyword);
  if (genre !== "ALL") params.set("genre", genre);
  if (season !== "ALL") params.set("season", season);
  if (studio !== "ALL") params.set("studio", studio);
  if (Number(minRating) > 0) params.set("minRating", minRating);
  if (sort !== "rating_desc") params.set("sort", sort);

  const queryString = params.toString();
  const nextUrl = queryString ? `${window.location.pathname}?${queryString}` : window.location.pathname;
  window.history.replaceState({}, "", nextUrl);
}

document.addEventListener("DOMContentLoaded", async () => {
  renderPlatforms();
  const rawList = await fetchAllAnime();
  ALL_EXPLORE_ANIME = rawList.map((item) => normalizeAnimeRecord(item.id, item));
  populateFilterOptions();
  applyUrlParamsIfPresent();
  renderExploreResults();

  ["searchInput", "genreSelect", "seasonSelect", "studioSelect", "minRatingSelect", "sortSelect"].forEach((id) => {
    document.getElementById(id)?.addEventListener("input", renderExploreResults);
    document.getElementById(id)?.addEventListener("change", renderExploreResults);
  });

  document.getElementById("resetFilterBtn")?.addEventListener("click", () => {
    const searchEl = document.getElementById("searchInput");
    const genreEl = document.getElementById("genreSelect");
    const seasonEl = document.getElementById("seasonSelect");
    const studioEl = document.getElementById("studioSelect");
    const ratingEl = document.getElementById("minRatingSelect");
    const sortEl = document.getElementById("sortSelect");

    if (searchEl) searchEl.value = "";
    if (genreEl) genreEl.value = "ALL";
    if (seasonEl) seasonEl.value = "ALL";
    if (studioEl) studioEl.value = "ALL";
    if (ratingEl) ratingEl.value = "0";
    if (sortEl) sortEl.value = "rating_desc";

    window.history.replaceState({}, "", window.location.pathname);
    renderExploreResults();
    showToast("Đã đặt lại toàn bộ bộ lọc.", "info");
  });

  document.getElementById("shareFilterToastBtn")?.addEventListener("click", () => {
    syncFilterToUrl();
    showToast("Đã cập nhật trạng thái bộ lọc trên thanh địa chỉ.", "success");
  });
});