// ============================================================================
// js/home.js - Render dữ liệu Trang chủ Anime Awards 2026 (Đồng bộ Firestore)
// ============================================================================

import { db, isFirebaseConfigured } from "./firebase-config.js";
import { collection, getDocs } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

export const SAMPLE_ANIME_2026 = [
  {
    id: "anime001",
    title: "Neon Chronicle: Zero Signal",
    season: "Winter 2026",
    genres: ["Action", "Sci-Fi", "Drama"],
    ratingAvg: 9.2,
    votesCount: 14820,
    featured: true,
    poster: "images/anime/anime001.jpg",
    synopsis: "Tại đô thị mạng Neo-Kuro, một kỹ sư âm thanh vô tình giải mã tín hiệu từ tương lai."
  },
  {
    id: "anime002",
    title: "Spring Lanterns of Kyoto",
    season: "Spring 2026",
    genres: ["Romance", "Drama", "Slice of Life"],
    ratingAvg: 8.9,
    votesCount: 11250,
    featured: true,
    poster: "images/anime/anime002.jpg",
    synopsis: "Câu chuyện trưởng thành và rung động mùa xuân xoay quanh lễ hội đèn lồng cổ truyền."
  },
  {
    id: "anime003",
    title: "Abyssal Tide: Grand Regatta",
    season: "Summer 2026",
    genres: ["Adventure", "Fantasy", "Action"],
    ratingAvg: 9.0,
    votesCount: 16400,
    featured: true,
    poster: "images/anime/anime003.jpg",
    synopsis: "Hành trình vượt đại dương bão tố tìm kiếm hòn đảo bí ẩn nơi các vị thần biển từng ngự trị."
  },
  {
    id: "anime004",
    title: "Autumn Grimoire & Clockwork",
    season: "Fall 2026",
    genres: ["Fantasy", "Isekai", "Comedy"],
    ratingAvg: 8.8,
    votesCount: 9740,
    featured: true,
    poster: "images/anime/anime004.jpg",
    synopsis: "Một học viên cơ khí xuyên sang thế giới phép thuật và chế tạo ma đạo cụ bằng bánh răng."
  }
];

const POPULAR_GENRES = [
  "Action",
  "Adventure",
  "Comedy",
  "Drama",
  "Fantasy",
  "Romance",
  "Horror",
  "Isekai",
  "Sports",
  "Sci-Fi"
];

const STREAMING_PLATFORMS = [
  {
    name: "MUSE VN",
    desc: "Kho anime bản quyền lớn với nhiều series phát sóng theo mùa.",
    url: "https://www.youtube.com/@MuseVi%E1%BB%87tNam"
  },
  {
    name: "AnimeT",
    desc: "Đứa con sinh sau đẻ muộn đang vươn lên top đầu thị trường Anime Vietsub hiện tại dù nhiều tranh cãi",
    url: "https://animesub.site/"
  },
  {
    name: "Anime47",
    desc: "Website xem Anime Vietsub có tâm có tầm còn tồn tại",
    url: "https://www.youtube.com/@MuseAsia"
  },
  {
    name: "Animevietsub",
    desc: "Animevietsub huyền thoại bất bại của mọi bảng xếp hạng tìm kiếm của người xem Việt.",
    url: "https://www.animevietsub.zone/"
  }
];

function normalizeAnimeDoc(id, raw = {}) {
  const genres = Array.isArray(raw.genres)
    ? raw.genres
    : typeof raw.genres === "string"
      ? raw.genres.split(",").map((g) => g.trim()).filter(Boolean)
      : [];

  return {
    id,
    title: raw.title || "Chưa có tên",
    season: raw.season || "Winter 2026",
    genres,
    ratingAvg: Number(raw.ratingAvg ?? raw.score ?? 0) || 0,
    votesCount: Number(raw.votesCount ?? raw.ratingCount ?? 0) || 0,
    featured: Boolean(raw.featured),
    poster: raw.poster || raw.image || `images/anime/${id}.jpg`,
    synopsis: raw.synopsis || raw.description || "Đang cập nhật nội dung giới thiệu."
  };
}

export async function fetchAllAnime() {
  if (!isFirebaseConfigured()) {
    return SAMPLE_ANIME_2026.map((item) => normalizeAnimeDoc(item.id, item));
  }

  try {
    const snap = await getDocs(collection(db, "anime"));
    if (snap.empty) {
      return SAMPLE_ANIME_2026.map((item) => normalizeAnimeDoc(item.id, item));
    }
    return snap.docs.map((d) => normalizeAnimeDoc(d.id, d.data()));
  } catch (err) {
    console.warn("Không thể tải collection 'anime' từ Firestore, dùng dữ liệu mẫu:", err);
    return SAMPLE_ANIME_2026.map((item) => normalizeAnimeDoc(item.id, item));
  }
}

function getFallbackPoster(title) {
  const encoded = encodeURIComponent(String(title || "Anime").slice(0, 22));
  return `https://placehold.co/450x600/131324/00f5d4?text=${encoded}`;
}

function createAnimeCardHTML(anime) {
  const genresText = anime.genres.length ? anime.genres.join(" • ") : "Đang cập nhật";
  const votesFormatted = anime.votesCount.toLocaleString("vi-VN");
  const fallback = getFallbackPoster(anime.title);

  return `
    <article class="anime-card">
      <div class="anime-card__poster-wrap">
        <img
          src="${anime.poster}"
          alt="Poster ${anime.title}"
          class="anime-card__poster"
          loading="lazy"
          onerror="this.onerror=null; this.src='${fallback}';"
        />
        <span class="anime-card__score">★ ${anime.ratingAvg.toFixed(1)}</span>
        <span class="anime-card__season">${anime.season}</span>
      </div>
      <div class="anime-card__body">
        <h3 class="anime-card__title">${anime.title}</h3>
        <p class="anime-card__genres">${genresText}</p>
        <div class="anime-card__footer">
          <span class="anime-card__votes">${votesFormatted} bình chọn</span>
          <a href="anime-detail.html?id=${encodeURIComponent(anime.id)}" class="btn btn--outline btn--sm">
            Chi tiết
          </a>
        </div>
      </div>
    </article>
  `;
}

function renderSpotlightHero(animeList) {
  const container = document.getElementById("heroSpotlightCard");
  if (!container || !animeList.length) return;

  const topAnime = [...animeList].sort((a, b) => b.ratingAvg - a.ratingAvg || b.votesCount - a.votesCount)[0];
  const fallback = getFallbackPoster(topAnime.title);

  container.innerHTML = `
    <div class="spotlight-card">
      <img
        src="${topAnime.poster}"
        alt="${topAnime.title}"
        class="spotlight-card__poster"
        onerror="this.onerror=null; this.src='${fallback}';"
      />
      <div class="spotlight-card__meta">
        <span>ĐỀ CỬ TIÊU ĐIỂM • ${topAnime.season}</span>
        <span>★ ${topAnime.ratingAvg.toFixed(1)}/10</span>
      </div>
      <h2 class="spotlight-card__title">${topAnime.title}</h2>
      <p class="spotlight-card__desc">${topAnime.synopsis}</p>
      <a href="anime-detail.html?id=${encodeURIComponent(topAnime.id)}" class="btn btn--neon btn--sm">
        Xem chi tiết & bình chọn →
      </a>
    </div>
  `;
}

function renderAnimeSections(animeList) {
  const featuredGrid = document.getElementById("featuredAnimeGrid");
  const seasonalGrid = document.getElementById("seasonalAnimeGrid");
  const topRatedGrid = document.getElementById("topRatedAnimeGrid");
  const mostVotedGrid = document.getElementById("mostVotedAnimeGrid");

  const featuredSource = animeList.filter((item) => item.featured);
  const featuredList = (featuredSource.length ? featuredSource : animeList).slice(0, 4);
  const seasonalList = animeList.slice(0, 4);
  const topRatedList = [...animeList].sort((a, b) => b.ratingAvg - a.ratingAvg).slice(0, 4);
  const mostVotedList = [...animeList].sort((a, b) => b.votesCount - a.votesCount).slice(0, 4);

  if (featuredGrid) featuredGrid.innerHTML = featuredList.map(createAnimeCardHTML).join("");
  if (seasonalGrid) seasonalGrid.innerHTML = seasonalList.map(createAnimeCardHTML).join("");
  if (topRatedGrid) topRatedGrid.innerHTML = topRatedList.map(createAnimeCardHTML).join("");
  if (mostVotedGrid) mostVotedGrid.innerHTML = mostVotedList.map(createAnimeCardHTML).join("");
}

function renderGenres() {
  const grid = document.getElementById("popularGenresGrid");
  if (!grid) return;

  grid.innerHTML = POPULAR_GENRES.map(
    (genre) => `
      <a href="explore.html?genre=${encodeURIComponent(genre)}" class="genre-chip">
        <span>${genre}</span>
        <span>→</span>
      </a>
    `
  ).join("");
}

function renderPlatforms() {
  const grid = document.getElementById("platformsGrid");
  if (!grid) return;

  grid.innerHTML = STREAMING_PLATFORMS.map(
    (platform) => `
      <div class="platform-card">
        <div>
          <h3 class="platform-card__name">${platform.name}</h3>
          <p class="platform-card__desc">${platform.desc}</p>
        </div>
        <a
          href="${platform.url}"
          target="_blank"
          rel="noopener noreferrer"
          class="platform-card__link"
        >
          Truy cập nền tảng ↗
        </a>
      </div>
    `
  ).join("");
}

function renderHomeRankingTable(animeList) {
  const tbody = document.getElementById("homeRankingBody");
  if (!tbody) return;

  const ranked = [...animeList].sort(
    (a, b) => b.ratingAvg - a.ratingAvg || b.votesCount - a.votesCount
  );

  tbody.innerHTML = ranked
    .map(
      (anime, idx) => `
        <tr>
          <td>
            <span class="rank-badge ${idx < 3 ? "rank-badge--top" : ""}">${idx + 1}</span>
          </td>
          <td><strong>${anime.title}</strong></td>
          <td>${anime.season}</td>
          <td>★ ${anime.ratingAvg.toFixed(1)}</td>
          <td>${anime.votesCount.toLocaleString("vi-VN")}</td>
          <td>
            <a href="anime-detail.html?id=${encodeURIComponent(anime.id)}" class="btn btn--outline btn--sm">
              Xem
            </a>
          </td>
        </tr>
      `
    )
    .join("");
}

document.addEventListener("DOMContentLoaded", async () => {
  renderGenres();
  renderPlatforms();

  const animeList = await fetchAllAnime();
  renderSpotlightHero(animeList);
  renderAnimeSections(animeList);
  renderHomeRankingTable(animeList);
});