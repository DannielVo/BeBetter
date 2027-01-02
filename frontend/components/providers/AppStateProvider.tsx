"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useUser } from "@clerk/nextjs";
import { useUserSync } from "@/hooks/useUserSync";
import {
  KnownWord,
  LocalUser,
  PartOfSpeech,
  ReaderDocument,
  ReviewHistoryEntry,
  ReviewRating,
  ScanCandidate,
  UserProfile,
  UserSyncStatus,
  VocabWord,
} from "@/types";
import {
  INITIAL_KNOWN_WORDS,
  INITIAL_READER_DOCUMENT,
  INITIAL_REVIEW_HISTORY,
  INITIAL_SAVED_WORDS,
  capitalizeWord,
} from "@/services/mockData";
import { CheckCircle2, AlertCircle, X } from "lucide-react";

const STORAGE_KEY = "bebetter_state_v1";

interface PersistedState {
  savedWords: VocabWord[];
  knownWords: KnownWord[];
  reviewHistory: ReviewHistoryEntry[];
  readerDocument: ReaderDocument;
}

interface ToastMessage {
  id: number;
  text: string;
  tone: "success" | "error";
}

interface AddWordInput {
  word: string;
  partOfSpeech: PartOfSpeech;
  vietnameseMeaning: string;
  contextSentence: string;
}

interface ActionResult {
  ok: boolean;
  error?: string;
}

interface AppStateContextValue {
  isInitialized: boolean;
  initError: string | null;
  retryInit: () => void;

  user: UserProfile | null;
  localUser: LocalUser | null;
  userSyncStatus: UserSyncStatus;
  userSyncError: string | null;
  retryUserSync: () => void;
  authModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;

  savedWords: VocabWord[];
  knownWords: KnownWord[];
  reviewHistory: ReviewHistoryEntry[];
  readerDocument: ReaderDocument;

  addSavedWord: (input: AddWordInput) => ActionResult;
  updateSavedWord: (id: string, input: AddWordInput) => ActionResult;
  deleteSavedWord: (id: string) => void;
  markWordAsKnown: (input: AddWordInput & { savedId?: string }) => void;
  moveKnownToLearning: (id: string) => void;
  removeKnownWord: (id: string) => void;
  saveScanCandidates: (candidates: ScanCandidate[]) => number;
  recordReviewOutcome: (wordId: string, rating: ReviewRating) => void;
  completeReviewSession: (reviewedCount: number) => void;
  setReaderDocument: (doc: ReaderDocument) => void;
  showToast: (text: string, tone?: "success" | "error") => void;
}

const AppStateContext = createContext<AppStateContextValue | null>(null);

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function formatDateLabel(date: Date): string {
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const { isLoaded: isUserLoaded, isSignedIn, user: clerkUser } = useUser();
  const { localUser, userSyncStatus, userSyncError, retryUserSync } =
    useUserSync(isUserLoaded, Boolean(isSignedIn));

  const [storageInitialized, setStorageInitialized] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);

  const [authModalOpen, setAuthModalOpen] = useState(false);

  const user = useMemo<UserProfile | null>(() => {
    if (!isUserLoaded || !isSignedIn || !clerkUser) {
      return null;
    }

    const email = clerkUser.primaryEmailAddress?.emailAddress ?? "";
    const fullName =
      clerkUser.fullName?.trim() ||
      [clerkUser.firstName, clerkUser.lastName]
        .filter(Boolean)
        .join(" ")
        .trim() ||
      email ||
      "BeBetter Learner";
    const firstName =
      clerkUser.firstName?.trim() ||
      fullName.split(/\s+/)[0] ||
      "Learner";

    return {
      id: clerkUser.id,
      name: fullName,
      firstName,
      email,
      avatarUrl: clerkUser.imageUrl || "/images/avatar-alex.jpg",
    };
  }, [isUserLoaded, isSignedIn, clerkUser]);

  const isInitialized = storageInitialized && isUserLoaded;

  const [savedWords, setSavedWords] =
    useState<VocabWord[]>(INITIAL_SAVED_WORDS);
  const [knownWords, setKnownWords] =
    useState<KnownWord[]>(INITIAL_KNOWN_WORDS);
  const [reviewHistory, setReviewHistory] = useState<ReviewHistoryEntry[]>(
    INITIAL_REVIEW_HISTORY,
  );
  const [readerDocument, setReaderDocumentState] = useState<ReaderDocument>(
    INITIAL_READER_DOCUMENT,
  );
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const loadFromStorage = useCallback(() => {
    try {
      setInitError(null);
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedState>;
        if (Array.isArray(parsed.savedWords)) {
          setSavedWords(parsed.savedWords);
        }
        if (Array.isArray(parsed.knownWords)) {
          setKnownWords(parsed.knownWords);
        }
        if (Array.isArray(parsed.reviewHistory)) {
          setReviewHistory(parsed.reviewHistory);
        }
        if (
          parsed.readerDocument &&
          typeof parsed.readerDocument.title === "string" &&
          Array.isArray(parsed.readerDocument.paragraphs)
        ) {
          setReaderDocumentState(parsed.readerDocument);
        }
      }
      setStorageInitialized(true);
    } catch {
      setStorageInitialized(false);
      setInitError("Could not restore your local learning data. Please retry.");
    }
  }, []);

  const retryInit = useCallback(() => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);

      setSavedWords(INITIAL_SAVED_WORDS);
      setKnownWords(INITIAL_KNOWN_WORDS);
      setReviewHistory(INITIAL_REVIEW_HISTORY);
      setReaderDocumentState(INITIAL_READER_DOCUMENT);

      loadFromStorage();
    } catch {
      setInitError("Could not reset local learning data. Please retry.");
    }
  }, [loadFromStorage]);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) {
        loadFromStorage();
      }
    });
    return () => {
      active = false;
    };
  }, [loadFromStorage]);

  useEffect(() => {
    if (!storageInitialized) return;
    try {
      const payload: PersistedState = {
        savedWords,
        knownWords,
        reviewHistory,
        readerDocument,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore quota/private mode errors
    }
  }, [
    storageInitialized,
    savedWords,
    knownWords,
    reviewHistory,
    readerDocument,
  ]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const showToast = useCallback(
    (text: string, tone: "success" | "error" = "success") => {
      setToast({ id: Date.now(), text, tone });
    },
    [],
  );

  const openAuthModal = useCallback(() => setAuthModalOpen(true), []);
  const closeAuthModal = useCallback(() => setAuthModalOpen(false), []);

  const addSavedWord = useCallback(
    (input: AddWordInput): ActionResult => {
      const word = capitalizeWord(input.word);
      const meaning = input.vietnameseMeaning.trim();
      const context = input.contextSentence.trim();
      if (!word) return { ok: false, error: "Please enter an English word." };
      if (!meaning) {
        return { ok: false, error: "Please enter a Vietnamese meaning." };
      }

      const lower = word.toLowerCase();
      if (savedWords.some((w) => w.word.toLowerCase() === lower)) {
        return {
          ok: false,
          error: `"${word}" is already in your Saved Words.`,
        };
      }

      setKnownWords((prev) =>
        prev.filter((k) => k.word.toLowerCase() !== lower),
      );

      const next: VocabWord = {
        id: makeId("w"),
        word,
        partOfSpeech: input.partOfSpeech,
        vietnameseMeaning: meaning,
        contextSentence:
          context || `Practice using "${word}" in a real sentence.`,
        status: "new",
        dueToday: true,
        createdAt: todayIso(),
      };

      setSavedWords((prev) => [next, ...prev]);
      showToast(`Saved "${word}" to your vocabulary.`);
      return { ok: true };
    },
    [savedWords, showToast],
  );

  const updateSavedWord = useCallback(
    (id: string, input: AddWordInput): ActionResult => {
      const word = capitalizeWord(input.word);
      const meaning = input.vietnameseMeaning.trim();
      const context = input.contextSentence.trim();
      if (!word) return { ok: false, error: "Please enter an English word." };
      if (!meaning) {
        return { ok: false, error: "Please enter a Vietnamese meaning." };
      }

      const lower = word.toLowerCase();
      const duplicate = savedWords.some(
        (w) => w.id !== id && w.word.toLowerCase() === lower,
      );
      if (duplicate) {
        return {
          ok: false,
          error: `"${word}" already exists in your Saved Words.`,
        };
      }

      setSavedWords((prev) =>
        prev.map((w) =>
          w.id === id
            ? {
                ...w,
                word,
                partOfSpeech: input.partOfSpeech,
                vietnameseMeaning: meaning,
                contextSentence: context,
              }
            : w,
        ),
      );
      showToast(`Updated "${word}".`);
      return { ok: true };
    },
    [savedWords, showToast],
  );

  const deleteSavedWord = useCallback(
    (id: string) => {
      const target = savedWords.find((w) => w.id === id);
      setSavedWords((prev) => prev.filter((w) => w.id !== id));
      if (target) {
        showToast(`Deleted "${target.word}" from your vocabulary.`);
      }
    },
    [savedWords, showToast],
  );

  const markWordAsKnown = useCallback(
    (input: AddWordInput & { savedId?: string }) => {
      const word = capitalizeWord(input.word);
      const lower = word.toLowerCase();

      if (input.savedId) {
        setSavedWords((prev) => prev.filter((w) => w.id !== input.savedId));
      } else {
        setSavedWords((prev) =>
          prev.filter((w) => w.word.toLowerCase() !== lower),
        );
      }

      setKnownWords((prev) => {
        if (prev.some((k) => k.word.toLowerCase() === lower)) return prev;
        return [
          {
            id: makeId("k"),
            word,
            partOfSpeech: input.partOfSpeech,
            vietnameseMeaning: input.vietnameseMeaning.trim(),
            contextSentence: input.contextSentence.trim() || undefined,
            markedAt: todayIso(),
          },
          ...prev,
        ];
      });
      showToast(`Marked "${word}" as known.`);
    },
    [showToast],
  );

  const moveKnownToLearning = useCallback(
    (id: string) => {
      const target = knownWords.find((k) => k.id === id);
      if (!target) return;

      setKnownWords((prev) => prev.filter((k) => k.id !== id));
      setSavedWords((prev) => {
        if (
          prev.some((w) => w.word.toLowerCase() === target.word.toLowerCase())
        ) {
          return prev;
        }
        return [
          {
            id: makeId("w"),
            word: target.word,
            partOfSpeech: target.partOfSpeech,
            vietnameseMeaning: target.vietnameseMeaning,
            contextSentence:
              target.contextSentence ||
              `Practice using "${target.word}" in an everyday sentence.`,
            status: "learning",
            dueToday: true,
            createdAt: todayIso(),
          },
          ...prev,
        ];
      });
      showToast(`Moved "${target.word}" back to Saved Words.`);
    },
    [knownWords, showToast],
  );

  const removeKnownWord = useCallback(
    (id: string) => {
      const target = knownWords.find((k) => k.id === id);
      setKnownWords((prev) => prev.filter((k) => k.id !== id));
      if (target) {
        showToast(`Removed "${target.word}" from Known Words.`);
      }
    },
    [knownWords, showToast],
  );

  const saveScanCandidates = useCallback(
    (candidates: ScanCandidate[]): number => {
      const savedKeys = new Set(
        savedWords.map((word) => word.word.toLowerCase()),
      );

      const knownKeys = new Set(
        knownWords.map((word) => word.word.toLowerCase()),
      );

      const savedAdditions: VocabWord[] = [];
      const knownAdditions: KnownWord[] = [];

      for (const candidate of candidates) {
        const word = capitalizeWord(candidate.word);
        const key = word.toLowerCase();

        if (!word) continue;

        if (savedKeys.has(key) || knownKeys.has(key)) {
          continue;
        }

        if (candidate.state === "selected") {
          savedAdditions.push({
            id: makeId("w"),
            word,
            partOfSpeech: candidate.partOfSpeech,
            vietnameseMeaning: candidate.vietnameseMeaning.trim(),
            contextSentence: candidate.contextSentence.trim(),
            status: "new",
            dueToday: true,
            createdAt: todayIso(),
          });

          savedKeys.add(key);
        } else if (candidate.state === "known") {
          knownAdditions.push({
            id: makeId("k"),
            word,
            partOfSpeech: candidate.partOfSpeech,
            vietnameseMeaning: candidate.vietnameseMeaning.trim(),
            contextSentence: candidate.contextSentence.trim(),
            markedAt: todayIso(),
          });

          knownKeys.add(key);
        }
      }

      if (savedAdditions.length > 0) {
        setSavedWords((prev) => [...savedAdditions, ...prev]);
      }

      if (knownAdditions.length > 0) {
        setKnownWords((prev) => [...knownAdditions, ...prev]);
      }

      return savedAdditions.length;
    },
    [savedWords, knownWords],
  );

  const recordReviewOutcome = useCallback(
    (wordId: string, rating: ReviewRating) => {
      setSavedWords((prev) =>
        prev.map((w) => {
          if (w.id !== wordId) return w;
          if (rating === "again") {
            return { ...w, status: "learning", dueToday: true };
          }
          if (rating === "hard") {
            return { ...w, status: "learning", dueToday: false };
          }
          if (rating === "good") {
            return {
              ...w,
              status: w.status === "new" ? "learning" : w.status,
              dueToday: false,
            };
          }
          return { ...w, status: "mastered", dueToday: false };
        }),
      );
    },
    [],
  );

  const completeReviewSession = useCallback((reviewedCount: number) => {
    if (reviewedCount <= 0) return;
    const label = formatDateLabel(new Date());
    setReviewHistory((prev) => {
      if (prev[0]?.dateLabel === label) {
        return [
          {
            ...prev[0],
            wordsReviewed: prev[0].wordsReviewed + reviewedCount,
          },
          ...prev.slice(1),
        ];
      }
      return [
        {
          id: makeId("rh"),
          dateLabel: label,
          wordsReviewed: reviewedCount,
        },
        ...prev,
      ].slice(0, 8);
    });
  }, []);

  const setReaderDocument = useCallback((doc: ReaderDocument) => {
    setReaderDocumentState(doc);
  }, []);

  return (
    <AppStateContext.Provider
      value={{
        isInitialized,
        initError,
        retryInit,
        user,
        localUser,
        userSyncStatus,
        userSyncError,
        retryUserSync,
        authModalOpen,
        openAuthModal,
        closeAuthModal,
        savedWords,
        knownWords,
        reviewHistory,
        readerDocument,
        addSavedWord,
        updateSavedWord,
        deleteSavedWord,
        markWordAsKnown,
        moveKnownToLearning,
        removeKnownWord,
        saveScanCandidates,
        recordReviewOutcome,
        completeReviewSession,
        setReaderDocument,
        showToast,
      }}
    >
      {children}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-[60] max-w-sm flex items-center gap-3 px-4 py-3 rounded-card border shadow-lg text-label-md transition-all duration-150 ${
            toast.tone === "error"
              ? "bg-error-background border-error-border text-error-text"
              : "bg-surface border-border text-text-primary"
          }`}
        >
          {toast.tone === "error" ? (
            <AlertCircle
              className="w-5 h-5 text-error shrink-0"
              aria-hidden="true"
            />
          ) : (
            <CheckCircle2
              className="w-5 h-5 text-primary shrink-0"
              aria-hidden="true"
            />
          )}
          <span className="flex-1">{toast.text}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="p-1 rounded-full text-text-muted hover:text-text-primary hover:bg-background-hover cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </AppStateContext.Provider>
  );
}

export function useAppState(): AppStateContextValue {
  const ctx = useContext(AppStateContext);
  if (!ctx) {
    throw new Error("useAppState must be used inside AppStateProvider.");
  }
  return ctx;
}
