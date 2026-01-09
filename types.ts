
export interface StorySegment {
  pageRange: string;
  title: string;
  content: string;
}

export interface Recommendation {
  title: string;
  reason: string;
}

export interface BookSummary {
  title: string;
  author: string;
  genre: string;
  totalPages: number;
  segments: StorySegment[];
  lessons: string[];
  vibe: string;
  authorRecommendations: Recommendation[];
}

export enum AppStatus {
  IDLE = 'IDLE',
  LOADING = 'LOADING',
  SUCCESS = 'SUCCESS',
  ERROR = 'ERROR'
}
