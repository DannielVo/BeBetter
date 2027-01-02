export type PartOfSpeech = 'noun' | 'verb' | 'adjective' | 'adverb';

export type LearningStatus = 'new' | 'learning' | 'mastered';

export type ReviewRating = 'again' | 'hard' | 'good' | 'easy';

export interface UserProfile {
  id: string;
  name: string;
  firstName: string;
  email: string;
  avatarUrl: string;
}

export interface LocalUser {
  id: string;
  clerk_user_id: string;
  created_at: string;
  updated_at: string;
}

export type UserSyncStatus = "idle" | "syncing" | "success" | "error";

export interface VocabWord {
  id: string;
  word: string;
  partOfSpeech: PartOfSpeech;
  vietnameseMeaning: string;
  contextSentence: string;
  status: LearningStatus;
  dueToday: boolean;
  createdAt: string;
}

export interface KnownWord {
  id: string;
  word: string;
  partOfSpeech: PartOfSpeech;
  vietnameseMeaning: string;
  contextSentence?: string;
  markedAt: string;
}

export interface ScanCandidate {
  id: string;
  word: string;
  partOfSpeech: PartOfSpeech;
  vietnameseMeaning: string;
  contextSentence: string;
  state: 'selected' | 'skipped' | 'known' | 'already_saved';
}

export interface ReaderWord {
  word: string;
  partOfSpeech: PartOfSpeech;
  vietnameseMeaning: string;
  contextSentence: string;
  initialKind: 'suggested' | 'saved' | 'known';
}

export interface ReaderDocument {
  title: string;
  paragraphs: string[];
  words: ReaderWord[];
}

export interface ReviewHistoryEntry {
  id: string;
  dateLabel: string;
  wordsReviewed: number;
}

export interface ScanAnalysisResult {
  title: string;
  text: string;
  candidates: Array<{
    word: string;
    partOfSpeech: PartOfSpeech;
    vietnameseMeaning: string;
    contextSentence: string;
  }>;
}
