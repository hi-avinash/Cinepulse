import type { TvSearchResult, TvShow, TvShowDetails, TvShowImage } from '../types/show';

const BASE_URL = 'https://api.tvmaze.com';

/** Ensures image URLs use HTTPS so browsers do not block mixed content on Expo Web. */
export function getShowPoster(image: TvShowImage | null | undefined, size: 'medium' | 'original' = 'medium'): string | null {
  const raw = size === 'original' ? image?.original ?? image?.medium : image?.medium ?? image?.original;
  if (!raw) return null;
  return raw.replace(/^http:\/\//i, 'https://');
}

/** Strips HTML tags and common entities from TVMaze summary markup. */
export function stripHtml(html: string | null | undefined): string {
  if (!html) return 'No synopsis available for this title.';
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

async function fetchJson<T>(path: string): Promise<T> {
  const response = await fetch(`${BASE_URL}${path}`);
  if (!response.ok) {
    throw new Error(`TVMaze API error (${response.status}): ${response.statusText}`);
  }
  return (await response.json()) as T;
}

/** Fetches a catalog page of TV shows from the TVMaze REST API. */
export async function fetchShowsCatalog(page = 0): Promise<TvShow[]> {
  const shows = await fetchJson<TvShow[]>(`/shows?page=${page}`);
  // Prioritize shows that have artwork and ratings for a rich discovery feed
  return shows
    .filter((show) => Boolean(show.image?.medium))
    .sort((a, b) => (b.rating?.average ?? 0) - (a.rating?.average ?? 0));
}

/** Searches TV shows by title/keyword via the TVMaze external API. */
export async function searchShows(query: string): Promise<TvShow[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];
  const results = await fetchJson<TvSearchResult[]>(`/search/shows?q=${encodeURIComponent(trimmed)}`);
  return results.map((entry) => entry.show);
}

/** Fetches complete show metadata along with embedded cast and episode guide. */
export async function fetchShowDetails(showId: number): Promise<TvShowDetails> {
  return fetchJson<TvShowDetails>(`/shows/${showId}?embed[]=cast&embed[]=episodes`);
}
