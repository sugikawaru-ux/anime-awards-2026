// ============================================================================
// js/seasons.js - Danh sách anime theo 4 mùa năm 2026 đồng bộ Firestore & Catalog
// ============================================================================

import { fetchAllAnime } from "./home.js";
import {
  GENRE_OPTIONS,
  SEASON_OPTIONS,
  normalizeAnimeRecord,
  normalizeGenresList,
  normalizeSeasonName
} from "./anime-catalog.js";

let ALL_SEASON_ANIME = [];
let currentSeason = "Winter 2026";

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = String(text ?? "");
  return div.innerHTML;
}

function getFallbackPoster(title) {
  return `https://placehold.co/450x600/131324/00f5d4?text=${encodeURIComponent(String(title || "Anime").slice(0, 22))}`;
}

function populateSeasonFilters() {
  const genreSelect = document.getElementById("seasonGenreSelect");
  if (genreSelect) {
    const prevGenre = genreSelect.value || "ALL";
    const genreSet = new Set(GENRE_OPTIONS);
    ALL_SEASON_ANIME.forEach((item) => {
      normalizeGenresList(item.genres).forEach((g) => genreSet.add(g));
    });

    genreSelect.innerHTML = `<option value="ALL">Tất cả thể loại</option>`;
    [...genreSet].forEach((genre) => {
      const opt = document.createElement("option");
      opt.value = genre;
      opt.textContent = genre;
      genreSelect.appendChild(opt);
    });
    if ([...genreSelect.options].some((o) => o.value === prevGenre)) {
      genreSelect.value = prevGenre;
    }
  }

  const studioSelect = document.getElementById("seasonStudioSelect");
  if (studioSelect) {
    const prevStudio = studioSelect.value || "ALL";
    const studioSet = new Set();
    ALL_SEASON_ANIME.forEach((item) => {
      const st = String(item.studio || item.producer || "").trim();
      if (st && st !== "Đang cập nhật") studioSet.add(st);
    });

    studioSelect.innerHTML = `<option value="ALL">Tất cả NSX / Studio</option>`;
    [...studioSet]
      .sort((a, b) => a.localeCompare(b, "vi"))
      .forEach((studio) => {
        const opt = document.createElement("option");
        opt.value = studio;
        opt.textContent = studio;
        studioSelect.appendChild(opt);
      });
    if ([...studioSelect.options].some((o) => o.value === prevStudio)) {
      studioSelect.value = prevStudio;
    }
  }
}

function getSeasonFilteredAnime() {
  const targetSeason = normalizeSeasonName(currentSeason).toLowerCase();
  const selectedGenre = (document.getElementById("seasonGenreSelect")?.value || "ALL").trim();
  const selectedStudio = (document.getElementById("seasonStudioSelect")?.value || "ALL").trim();
  const sortBy = document.getElementById("seasonSortSelect")?.value || "rating_desc";

  const list = ALL_SEASON_ANIME.filter((rawItem) => {
    const anime = normalizeAnimeRecord(rawItem.id, rawItem);
    const matchSeason = normalizeSeasonName(anime.season).toLowerCase() === targetSeason;
    const matchGenre =
      selectedGenre === "ALL" ||
      anime.genres.some((g) => g.toLowerCase() === selectedGenre.toLowerCase());
    const matchStudio =
      selectedStudio === "ALL" ||
      anime.studio.toLowerCase() === selectedStudio.toLowerCase();

    return matchSeason && matchGenre && matchStudio;
  });

  if (sortBy === "votes_desc") {
    list.sort((a, b) => b.votesCount - a.votesCount || b.ratingAvg - a.ratingAvg);
  } else if (sortBy === "title_asc") {
    list.sort((a, b) => a.title.localeCompare(b.title, "vi"));
  } else {
    list.sort((a, b) => b.ratingAvg - a.ratingAvg || b.votesCount - a.votesCount);
  }

  return list;
}

function renderSeasonAnime() {
  const grid = document.getElementById("seasonAnimeGrid");
  const titleEl = document.getElementById("activeSeasonTitle");
  const countEl = document.getElementById("seasonCountText");
  if (!grid) return;

  const normalizedSeason = normalizeSeasonName(currentSeason);
  const filtered = getSeasonFilteredAnime();

  if (titleEl) {
    titleEl.textContent = `Danh Sách Anime — ${normalizedSeason}`;
  }
  if (countEl) {
    countEl.textContent = `Hiển thị ${filtered.length} tác phẩm thuộc ${normalizedSeason}`;
  }

  if (filtered.length === 0) {
    grid.innerHTML = `
      <div class="empty-state" style="grid-column: 1 / -1;">
        Chưa có anime phù hợp cho ${escapeHtml(normalizedSeason)} với bộ lọc hiện tại.
      </div>
    `;
    return;
  }

  grid.innerHTML = filtered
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

function setActiveSeasonTab(seasonName) {
  const normalized = normalizeSeasonName(seasonName);
  currentSeason = SEASON_OPTIONS.includes(normalized) ? normalized : "Winter 2026";

  const tabs = document.querySelectorAll("#seasonTabs .tab-btn");
  tabs.forEach((tab) => {
    const tabSeason = normalizeSeasonName(tab.dataset.season || "");
    tab.classList.toggle("is-active", tabSeason === currentSeason);
  });

  renderSeasonAnime();
}

document.addEventListener("DOMContentLoaded", async () => {
  const rawList = await fetchAllAnime();
  ALL_SEASON_ANIME = rawList.map((item) => normalizeAnimeRecord(item.id, item));
  populateSeasonFilters();

  const params = new URLSearchParams(window.location.search);
  const seasonParam = params.get("season");
  const activeTab = document.querySelector("#seasonTabs .tab-btn.is-active");
  setActiveSeasonTab(seasonParam || activeTab?.dataset.season || "Winter 2026");

  document.querySelectorAll("#seasonTabs .tab-btn").forEach((tab) => {
    tab.addEventListener("click", () => {
      const chosen = tab.dataset.season || "Winter 2026";
      setActiveSeasonTab(chosen);
      const nextUrl = `${window.location.pathname}?season=${encodeURIComponent(currentSeason)}`;
      window.history.replaceState({}, "", nextUrl);
    });
  });

  ["seasonGenreSelect", "seasonStudioSelect", "seasonSortSelect"].forEach((id) => {
    document.getElementById(id)?.addEventListener("change", renderSeasonAnime);
  });
});