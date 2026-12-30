// API types
export interface User {
  id: string;
  email: string;
  created_at: string;
  updated_at: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
}

export interface ApiError {
  statusCode: number;
  code: string;
  error: string;
  message: string;
}

// Content types
export interface Content {
  id: string;
  tmdb_id: number | null;
  mal_id: number | null;
  anilist_id: number | null;
  data_source: 'tmdb' | 'jikan' | 'anilist' | 'kitsu';
  content_type: 'show' | 'movie';
  title: string;
  title_english: string | null;
  title_japanese: string | null;
  /** Original-language title (romaji for anime) when the display title is a translation */
  original_title: string | null;
  poster_url: string | null;
  backdrop_url: string | null;
  overview: string | null;
  release_date: string | null;
  first_air_date: string | null;
  last_air_date: string | null;
  default_duration: number;
  number_of_seasons: number | null;
  number_of_episodes: number | null;
  status: string | null;
  rating: string | null;
  created_at: string;
  updated_at: string;
}

export interface SearchResult {
  tmdb_id: number | null;
  mal_id: number | null;
  title: string;
  title_english: string | null;
  title_japanese: string | null;
  overview: string | null;
  poster_url: string | null;
  backdrop_url: string | null;
  content_type: 'tv' | 'movie';
  media_type: 'tv' | 'movie';
  release_date: string | null;
  vote_average: number;
  popularity: number;
  data_source?: 'tmdb' | 'jikan' | 'anilist' | 'kitsu';
  rating?: string | null;
  is_cached: boolean;
  cached_id: string | null;
  cached_type: 'show' | 'movie' | null;
}

export interface SearchResponse {
  results: SearchResult[];
  page: number;
  total_pages: number;
  total_results: number;
}

export interface Episode {
  id: string;
  content_id: string;
  season: number;
  episode_number: number;
  title: string;
  overview: string | null;
  duration: number;
  air_date: string | null;
  still_url: string | null;
  created_at: string;
}
