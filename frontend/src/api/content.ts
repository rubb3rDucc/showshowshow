import { apiCall } from './client';
import type { SearchResponse, SearchResult, Content, Episode } from '../types/api';
import type { TitleDetail, TitleSeason } from '../types/titleDetail';

/**
 * Search for content (shows/movies) via TMDB or Jikan
 * @param query - Search query string
 * @param page - Page number (default: 1)
 * @param includeAdult - Whether to include adult content (default: false)
 * @param source - Data source: 'tmdb' | 'jikan' | 'auto' (default: 'tmdb')
 */
export async function searchContent(
  query: string, 
  page: number = 1, 
  includeAdult: boolean = false,
  source: 'tmdb' | 'jikan' | 'auto' = 'tmdb'
): Promise<SearchResponse> {
  const params = new URLSearchParams({
    q: query,
    page: page.toString(),
    include_adult: includeAdult.toString(),
    source: source,
  });
  
  return apiCall<SearchResponse>(`/api/content/search?${params}`);
}

/**
 * Get content details by TMDB ID
 * @param tmdbId - TMDB ID
 * @param type - Optional content type ('tv' or 'movie')
 */
export async function getContentByTmdbId(tmdbId: number, type?: 'tv' | 'movie'): Promise<Content> {
  const params = type ? `?type=${type}` : '';
  return apiCall<Content>(`/api/content/${tmdbId}${params}`);
}

/**
 * "More like this" for a title: TMDB recommendations, or similar titles when there are none
 * @param type - Content type ('tv' or 'movie')
 * @param tmdbId - TMDB ID of the title
 */
export async function getRelatedTitles(type: 'tv' | 'movie', tmdbId: number): Promise<SearchResult[]> {
  const res = await apiCall<{ results: SearchResult[] }>(`/api/content/${type}/${tmdbId}/related`);
  return res.results;
}

/** The anime detail page's data, minus seasons and "More like this" (fetched separately) */
export type AnimeTitleDetail = Omit<TitleDetail, 'seasons' | 'recommendations'>;

/**
 * Anime detail page data by MAL ID: content row plus cast, crew, relations, streaming
 * @param malId - MyAnimeList ID
 */
export async function getAnimeTitleDetail(malId: number): Promise<AnimeTitleDetail> {
  return apiCall<AnimeTitleDetail>(`/api/content/anime/${malId}`);
}

/** Season picker for anime split across entries; empty when there's only one season */
export async function getAnimeSeasons(malId: number): Promise<TitleSeason[]> {
  const res = await apiCall<{ seasons: TitleSeason[] }>(`/api/content/anime/${malId}/seasons`);
  return res.seasons;
}

/** "More like this" for an anime: user recommendations from the anime provider */
export async function getAnimeRelated(malId: number): Promise<SearchResult[]> {
  const res = await apiCall<{ results: SearchResult[] }>(`/api/content/anime/${malId}/related`);
  return res.results;
}

/**
 * Get content details by MAL ID (Jikan/MyAnimeList)
 * @param malId - MyAnimeList ID
 */
export async function getContentByMalId(malId: number): Promise<Content> {
  return apiCall<Content>(`/api/content/jikan/${malId}`);
}

/**
 * Get episodes for a show by content ID (supports both TMDB and Jikan)
 * @param contentId - Content ID (UUID)
 * @param season - Optional season number
 */
export async function getEpisodesByContentId(contentId: string, season?: number): Promise<Episode[]> {
  const params = season ? `?season=${season}` : '';
  return apiCall<Episode[]>(`/api/content/by-id/${contentId}/episodes${params}`);
}

/**
 * Get episodes for a show by TMDB ID (legacy, for backward compatibility)
 * @param tmdbId - TMDB ID
 * @param season - Optional season number
 */
export async function getEpisodes(tmdbId: number, season?: number): Promise<Episode[]> {
  const params = season ? `?season=${season}` : '';
  return apiCall<Episode[]>(`/api/content/${tmdbId}/episodes${params}`);
}

/**
 * Refresh/update existing content (re-fetch from API)
 * @param contentId - Content ID (UUID)
 */
export async function refreshContent(contentId: string): Promise<Content> {
  return apiCall<Content>(`/api/content/${contentId}/refresh`, {
    method: 'PUT',
  });
}

