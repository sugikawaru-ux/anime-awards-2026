// ============================================================================
// js/anime-catalog.js - Danh mục chuẩn thể loại, mùa phim & nhà sản xuất (NSX)
// ============================================================================

export const GENRE_OPTIONS = [
  "Action",
  "Adventure",
  "Comedy",
  "Drama",
  "Fantasy",
  "Romance",
  "Horror",
  "Isekai",
  "Sports",
  "Sci-Fi",
  "Mystery",
  "Slice of Life",
  "Music"
];

export const SEASON_OPTIONS = [
  "Winter 2026",
  "Spring 2026",
  "Summer 2026",
  "Fall 2026"
];

export const STUDIO_OPTIONS = [
  "MAPPA",
  "ufotable",
  "Madhouse",
  "Wit Studio",
  "Kyoto Animation",
  "CloverWorks",
  "A-1 Pictures",
  "Bones",
  "Trigger",
  "TOHO animation",
  "Aniplex"
];

const GENRE_ALIAS_MAP = {
  action: "Action",
  "hành động": "Action",
  adventure: "Adventure",
  "phiêu lưu": "Adventure",
  comedy: "Comedy",
  "hài": "Comedy",
  "hài hước": "Comedy",
  drama: "Drama",
  "chính kịch": "Drama",
  fantasy: "Fantasy",
  "giả tưởng": "Fantasy",
  romance: "Romance",
  "lãng mạn": "Romance",
  horror: "Horror",
  "kinh dị": "Horror",
  isekai: "Isekai",
  "dị giới": "Isekai",
  sports: "Sports",
  sport: "Sports",
  "thể thao": "Sports",
  "sci-fi": "Sci-Fi",
  "scifi": "Sci-Fi",
  "khoa học viễn tưởng": "Sci-Fi",
  mystery: "Mystery",
  "bí ẩn": "Mystery",
  "slice of life": "Slice of Life",
  "đời thường": "Slice of Life",
  music: "Music",
  "âm nhạc": "Music"
};

const SEASON_ALIAS_MAP = {
  "winter 2026": "Winter 2026",
  winter: "Winter 2026",
  "mùa đông 2026": "Winter 2026",
  "mùa đông": "Winter 2026",
  "spring 2026": "Spring 2026",
  spring: "Spring 2026",
  "mùa xuân 2026": "Spring 2026",
  "mùa xuân": "Spring 2026",
  "summer 2026": "Summer 2026",
  summer: "Summer 2026",
  "mùa hè 2026": "Summer 2026",
  "mùa hè": "Summer 2026",
  "fall 2026": "Fall 2026",
  "autumn 2026": "Fall 2026",
  fall: "Fall 2026",
  autumn: "Fall 2026",
  "mùa thu 2026": "Fall 2026",
  "mùa thu": "Fall 2026"
};

export function normalizeGenreName(raw) {
  const cleaned = String(raw || "").trim();
  if (!cleaned) return "";
  const lower = cleaned.toLowerCase();
  if (GENRE_ALIAS_MAP[lower]) return GENRE_ALIAS_MAP[lower];

  const exactMatch = GENRE_OPTIONS.find((g) => g.toLowerCase() === lower);
  if (exactMatch) return exactMatch;

  return cleaned
    .split(/\s+/)
    .map((word) => (word.toLowerCase() === "sci-fi" ? "Sci-Fi" : word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()))
    .join(" ");
}

export function normalizeGenresList(genresInput) {
  let rawItems = [];
  if (Array.isArray(genresInput)) {
    rawItems = genresInput;
  } else if (typeof genresInput === "string") {
    rawItems = genresInput.split(/[,;|]+/);
  }

  const normalized = [];
  const seen = new Set();

  for (const item of rawItems) {
    const g = normalizeGenreName(item);
    if (g && !seen.has(g.toLowerCase())) {
      seen.add(g.toLowerCase());
      normalized.push(g);
    }
  }
  return normalized;
}

export function normalizeSeasonName(seasonInput) {
  const cleaned = String(seasonInput || "").trim();
  if (!cleaned) return "Winter 2026";
  const lower = cleaned.toLowerCase();
  if (SEASON_ALIAS_MAP[lower]) return SEASON_ALIAS_MAP[lower];

  const exact = SEASON_OPTIONS.find((s) => s.toLowerCase() === lower);
  return exact || cleaned;
}

export function normalizeNumber(value, fallback = 0, min = null, max = null) {
  const parsed = Number(value);
  let num = Number.isFinite(parsed) ? parsed : fallback;
  if (min !== null && num < min) num = min;
  if (max !== null && num > max) num = max;
  return num;
}

export function normalizeAnimeRecord(id, raw = {}) {
  const genres = normalizeGenresList(raw.genres);
  const season = normalizeSeasonName(raw.season);
  const studio = String(raw.studio || raw.producer || raw.production || "").trim() || "Đang cập nhật";
  const producer = String(raw.producer || raw.studio || raw.production || "").trim() || studio;
  const ratingAvg = normalizeNumber(raw.ratingAvg ?? raw.score ?? raw.rating, 0, 0, 10);
  const votesCount = Math.round(normalizeNumber(raw.votesCount ?? raw.ratingCount ?? raw.votes, 0, 0));

  return {
    ...raw,
    id: String(id || raw.id || "").trim(),
    title: String(raw.title || "Tác phẩm chưa đặt tên").trim(),
    season,
    genres,
    studio,
    producer,
    ratingAvg,
    votesCount,
    poster: String(raw.poster || raw.image || `images/anime/${id || "default"}.jpg`).trim(),
    synopsis: String(raw.synopsis || raw.description || "").trim()
  };
}