export interface TvShowImage {
  medium?: string;
  original?: string;
}

export interface TvShowRating {
  average: number | null;
}

export interface TvShowNetwork {
  id: number;
  name: string;
  country?: {
    name: string;
    code: string;
  } | null;
}

export interface TvShowSchedule {
  time: string;
  days: string[];
}

export interface TvShow {
  id: number;
  name: string;
  type?: string;
  language?: string | null;
  genres: string[];
  status: string;
  runtime: number | null;
  averageRuntime?: number | null;
  premiered: string | null;
  ended?: string | null;
  officialSite?: string | null;
  schedule?: TvShowSchedule;
  rating: TvShowRating;
  network?: TvShowNetwork | null;
  webChannel?: TvShowNetwork | null;
  image: TvShowImage | null;
  summary: string | null;
}

export interface TvSearchResult {
  score: number;
  show: TvShow;
}

export interface TvCastMember {
  person: {
    id: number;
    name: string;
    image: TvShowImage | null;
  };
  character: {
    id: number;
    name: string;
    image: TvShowImage | null;
  };
}

export interface TvEpisode {
  id: number;
  name: string;
  season: number;
  number: number | null;
  airdate: string;
  runtime: number | null;
  rating: TvShowRating;
  image: TvShowImage | null;
  summary: string | null;
}

export interface TvShowDetails extends TvShow {
  _embedded?: {
    cast?: TvCastMember[];
    episodes?: TvEpisode[];
  };
}

export type WatchStatus = 'want_to_watch' | 'watching' | 'completed';

export interface WatchlistItem {
  showId: number;
  title: string;
  posterUrl: string | null;
  genres: string[];
  premiered: string | null;
  apiRating: number | null;
  status: WatchStatus;
  userRating: number;
  notes: string;
  updatedAt: string;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  favoriteGenre: string;
  bio: string;
  createdAt: string;
}
