"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import Link from "next/link";
import {
  BookmarkCheck,
  BookmarkPlus,
  Check,
  ChevronDown,
  MousePointerClick,
  Pause,
  Play,
  ScanText,
  Square,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useAppState } from "@/components/providers/AppStateProvider";
import { Modal } from "@/components/ui/Modal";
import type { ReaderWord } from "@/types";
import { capitalizeWord, formatPosLabel } from "@/services/mockData";
import { isSpeechSupported, speakWord, stopSpeaking } from "@/lib/speech";

type AudioState = "ready" | "playing" | "paused" | "unsupported";

const DESKTOP_MEDIA_QUERY = "(min-width: 1024px)";

function subscribeSpeechSupport() {
  return () => {};
}

function getServerSpeechSupport() {
  return false;
}

function subscribeDesktop(callback: () => void) {
  const mediaQuery = window.matchMedia(DESKTOP_MEDIA_QUERY);

  mediaQuery.addEventListener("change", callback);

  return () => {
    mediaQuery.removeEventListener("change", callback);
  };
}

function getDesktopSnapshot() {
  return window.matchMedia(DESKTOP_MEDIA_QUERY).matches;
}

function getServerDesktopSnapshot() {
  return false;
}

function normalizeWord(word: string): string {
  return word.trim().toLowerCase();
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function ReaderView() {
  const {
    readerDocument,
    savedWords,
    knownWords,
    addSavedWord,
    markWordAsKnown,
    moveKnownToLearning,
    showToast,
  } = useAppState();

  const [selectedWordKey, setSelectedWordKey] = useState<string | null>(null);
  const [audioStatus, setAudioState] = useState<AudioState>("ready");
  const [speed, setSpeed] = useState<number>(1.0);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  const speechSupported = useSyncExternalStore(
    subscribeSpeechSupport,
    isSpeechSupported,
    getServerSpeechSupport,
  );

  const isDesktop = useSyncExternalStore(
    subscribeDesktop,
    getDesktopSnapshot,
    getServerDesktopSnapshot,
  );

  const audioState: AudioState = speechSupported ? audioStatus : "unsupported";

  useEffect(() => {
    return () => {
      const utterance = utteranceRef.current;

      utteranceRef.current = null;

      if (utterance) {
        utterance.onend = null;
        utterance.onerror = null;
      }

      stopSpeaking();
    };
  }, []);

  const wordMap = useMemo(() => {
    const map = new Map<string, ReaderWord>();

    for (const item of readerDocument.words) {
      const key = normalizeWord(item.word);

      if (key && !map.has(key)) {
        map.set(key, item);
      }
    }

    return map;
  }, [readerDocument.words]);

  const savedLowerMap = useMemo(() => {
    const map = new Map<string, (typeof savedWords)[number]>();

    for (const item of savedWords) {
      map.set(normalizeWord(item.word), item);
    }

    return map;
  }, [savedWords]);

  const knownLowerMap = useMemo(() => {
    const map = new Map<string, (typeof knownWords)[number]>();

    for (const item of knownWords) {
      map.set(normalizeWord(item.word), item);
    }

    return map;
  }, [knownWords]);

  const getWordKind = (wordLower: string): "suggested" | "saved" | "known" => {
    if (knownLowerMap.has(wordLower)) return "known";
    if (savedLowerMap.has(wordLower)) return "saved";
    return "suggested";
  };

  const selectedReaderWord = selectedWordKey
    ? (wordMap.get(selectedWordKey) ?? null)
    : null;

  const selectedVocabularyWord = selectedWordKey
    ? (knownLowerMap.get(selectedWordKey) ?? savedLowerMap.get(selectedWordKey))
    : undefined;

  const selectedWord: ReaderWord | null = selectedReaderWord
    ? {
        ...selectedReaderWord,
        word: selectedVocabularyWord?.word ?? selectedReaderWord.word,
        partOfSpeech:
          selectedVocabularyWord?.partOfSpeech ??
          selectedReaderWord.partOfSpeech,
        vietnameseMeaning:
          selectedVocabularyWord?.vietnameseMeaning ??
          selectedReaderWord.vietnameseMeaning,
      }
    : null;

  const selectedKind = selectedWord
    ? getWordKind(normalizeWord(selectedWord.word))
    : null;

  const hasReadingContent = readerDocument.paragraphs.some(
    (paragraph) => paragraph.trim().length > 0,
  );

  const fullText = useMemo(() => {
    const paragraphs = readerDocument.paragraphs
      .map((paragraph) => paragraph.trim())
      .filter(Boolean);

    if (paragraphs.length === 0) return "";

    const title = readerDocument.title.trim();

    const spokenTitle = title
      ? /[.!?]$/.test(title)
        ? title
        : `${title}.`
      : "";

    return [spokenTitle, ...paragraphs].filter(Boolean).join(" ");
  }, [readerDocument]);

  const handleStop = () => {
    const utterance = utteranceRef.current;

    utteranceRef.current = null;

    if (utterance) {
      utterance.onend = null;
      utterance.onerror = null;
    }

    stopSpeaking();

    setAudioState(isSpeechSupported() ? "ready" : "unsupported");
  };

  const handlePlayPause = () => {
    if (!isSpeechSupported()) {
      setAudioState("unsupported");
      return;
    }

    if (!fullText.trim()) return;

    if (audioState === "playing") {
      try {
        window.speechSynthesis.pause();
        setAudioState("paused");
      } catch {
        handleStop();
        showToast("Unable to pause audio playback.", "error");
      }

      return;
    }

    if (audioState === "paused") {
      try {
        window.speechSynthesis.resume();
        setAudioState("playing");
      } catch {
        handleStop();
        showToast("Unable to resume audio playback.", "error");
      }

      return;
    }

    handleStop();

    try {
      const utterance = new SpeechSynthesisUtterance(fullText);

      utterance.lang = "en-US";
      utterance.rate = speed;

      utterance.onend = () => {
        if (utteranceRef.current !== utterance) return;

        utteranceRef.current = null;
        setAudioState("ready");
      };

      utterance.onerror = (event) => {
        if (utteranceRef.current !== utterance) return;

        utteranceRef.current = null;
        setAudioState("ready");

        if (event.error !== "canceled" && event.error !== "interrupted") {
          showToast("Unable to play reading audio.", "error");
        }
      };

      utteranceRef.current = utterance;

      window.speechSynthesis.speak(utterance);

      setAudioState("playing");
    } catch {
      handleStop();
      showToast("Unable to start audio playback.", "error");
    }
  };

  const handleSpeedChange = (nextSpeed: number) => {
    if (![0.75, 1, 1.25, 1.5].includes(nextSpeed)) {
      return;
    }

    handleStop();
    setSpeed(nextSpeed);
  };

  const handlePronounce = (word: string) => {
    handleStop();

    const ok = speakWord(word, speed);

    if (!ok) {
      showToast("Unable to pronounce this word.", "error");
    }
  };

  const handleSaveWord = (item: ReaderWord) => {
    const key = normalizeWord(item.word);

    if (!key || savedLowerMap.has(key) || knownLowerMap.has(key)) {
      return;
    }

    const res = addSavedWord({
      word: item.word,
      partOfSpeech: item.partOfSpeech,
      vietnameseMeaning: item.vietnameseMeaning,
      contextSentence: item.contextSentence,
    });

    if (!res.ok && res.error) {
      showToast(res.error, "error");
    }
  };

  const handleMarkKnown = (item: ReaderWord) => {
    const key = normalizeWord(item.word);

    if (!key || knownLowerMap.has(key)) {
      return;
    }

    const existingSaved = savedLowerMap.get(key);

    markWordAsKnown({
      savedId: existingSaved?.id,
      word: existingSaved?.word ?? item.word,
      partOfSpeech: existingSaved?.partOfSpeech ?? item.partOfSpeech,
      vietnameseMeaning:
        existingSaved?.vietnameseMeaning ?? item.vietnameseMeaning,
      contextSentence: existingSaved?.contextSentence ?? item.contextSentence,
    });
  };

  const highlightRegex = useMemo(() => {
    const pattern = Array.from(wordMap.keys())
      .sort((a, b) => b.length - a.length)
      .map(escapeRegex)
      .join("|");

    if (!pattern) return null;

    return new RegExp(`\\b(${pattern})\\b`, "gi");
  }, [wordMap]);

  const renderParagraph = (paragraph: string, pIdx: number) => {
    if (!highlightRegex) {
      return (
        <p key={pIdx} className="text-pretty wrap-break-word">
          {paragraph}
        </p>
      );
    }

    const parts = paragraph.split(highlightRegex);

    return (
      <p key={pIdx} className="text-pretty wrap-break-word">
        {parts.map((part, idx) => {
          const key = normalizeWord(part);
          const match = wordMap.get(key);

          if (idx % 2 === 0 || !match) {
            return <span key={idx}>{part}</span>;
          }

          const kind = getWordKind(key);
          const isSelected = selectedWordKey === key;

          let classes =
            "inline px-1.5 py-0.5 rounded-sm cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ";
          if (isSelected) {
            classes +=
              "font-semibold bg-primary text-on-primary ring-2 ring-primary ring-offset-1";
          } else if (kind === "saved") {
            classes +=
              "font-medium text-success-text bg-success-background border-b-2 border-success hover:opacity-90";
          } else if (kind === "known") {
            classes +=
              "text-text-primary bg-background-muted border-b border-dashed border-border-strong hover:bg-background-hover";
          } else {
            classes +=
              "font-semibold text-primary bg-primary-light/70 border-b-2 border-primary hover:bg-primary-light";
          }

          return (
            <button
              key={idx}
              type="button"
              aria-pressed={isSelected}
              aria-label={`${part}, ${
                kind === "saved"
                  ? "saved vocabulary"
                  : kind === "known"
                    ? "known word"
                    : "suggested vocabulary"
              }. Show word details`}
              onClick={() => {
                setSelectedWordKey((previous) =>
                  previous === key ? null : key,
                );
              }}
              className={`${classes} max-w-full wrap-break-word`}
            >
              {part}
            </button>
          );
        })}
      </p>
    );
  };

  const renderWordDetailsCard = (
    item: ReaderWord,
    kind: "suggested" | "saved" | "known",
    insideModal = false,
  ) => {
    const knownMatch = knownLowerMap.get(normalizeWord(item.word));

    return (
      <article
        className={
          insideModal
            ? "flex flex-col gap-5 min-w-0"
            : "bg-surface border border-border rounded-card p-4 sm:p-6 lg:p-8 shadow-sm flex flex-col gap-5 min-w-0"
        }
      >
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-border">
          <div className="flex flex-col gap-2 flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-headline-md text-text-primary max-w-full wrap-break-word">
                {capitalizeWord(item.word)}
              </h2>
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-background-muted text-text-secondary text-label-sm">
                {formatPosLabel(item.partOfSpeech)}
              </span>
            </div>

            {kind === "saved" && (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-success-background border border-success-border text-success-text text-label-sm self-start">
                <BookmarkCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Already Saved</span>
              </span>
            )}
            {kind === "known" && (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-background-muted border border-border-strong text-text-secondary text-label-sm self-start">
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Known Word</span>
              </span>
            )}
            {kind === "suggested" && (
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-primary-light text-primary text-label-sm self-start">
                Suggested Vocabulary
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handlePronounce(item.word)}
              aria-label={`Pronounce ${capitalizeWord(item.word)}`}
              className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-primary-light text-primary hover:bg-primary hover:text-on-primary transition-colors cursor-pointer"
            >
              <Volume2 className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <span className="text-label-sm text-text-secondary uppercase tracking-wider">
            Vietnamese Meaning
          </span>
          <p className="text-title-lg text-text-primary wrap-break-word">
            {item.vietnameseMeaning}
          </p>
        </div>

        {item.contextSentence.trim() && (
          <div className="flex flex-col gap-1.5">
            <span className="text-label-sm text-text-secondary uppercase tracking-wider">
              Context Sentence
            </span>

            <div className="bg-background border border-border rounded-input p-4">
              <p className="text-body-md text-text-primary text-pretty wrap-break-word">
                &ldquo;{item.contextSentence}&rdquo;
              </p>
            </div>
          </div>
        )}

        <div className="pt-4 border-t border-border flex flex-col items-stretch gap-2.5">
          {kind === "saved" ? (
            <div className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[44px] px-5 py-2.5 rounded-full bg-success-background border border-success-border text-success-text text-label-lg">
              <BookmarkCheck className="w-[18px] h-[18px]" aria-hidden="true" />
              <span>Saved in Vocabulary</span>
            </div>
          ) : kind === "known" && knownMatch ? (
            <button
              type="button"
              onClick={() => moveKnownToLearning(knownMatch.id)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[44px] px-5 py-2.5 rounded-full bg-primary text-on-primary text-label-lg hover:bg-primary-hover transition-colors cursor-pointer"
            >
              <BookmarkPlus className="w-[18px] h-[18px]" aria-hidden="true" />
              <span>Move to Learning</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleSaveWord(item)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-[44px] px-5 py-2.5 rounded-full bg-primary text-on-primary text-label-lg hover:bg-primary-hover transition-colors cursor-pointer text-center"
            >
              <BookmarkPlus className="w-[18px] h-[18px]" aria-hidden="true" />
              <span>Save to Vocabulary</span>
            </button>
          )}

          {kind !== "known" && (
            <button
              type="button"
              onClick={() => handleMarkKnown(item)}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-5 py-2.5 rounded-full bg-surface text-text-primary border border-border-strong text-label-lg hover:bg-background-hover transition-colors cursor-pointer text-center"
            >
              <Check className="w-[18px] h-[18px]" aria-hidden="true" />
              <span>Mark as Known</span>
            </button>
          )}
        </div>
      </article>
    );
  };

  if (!hasReadingContent) {
    return (
      <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-6">
        <div className="flex flex-col gap-1">
          <h1 className="text-headline-lg-mobile sm:text-headline-lg text-text-primary">
            Interactive Reader
          </h1>

          <p className="text-body-md text-text-secondary">
            Read, listen, and discover vocabulary in context.
          </p>
        </div>

        <section className="w-full max-w-[760px] mx-auto bg-surface border border-border rounded-card p-6 sm:p-12 shadow-sm flex flex-col items-center text-center gap-4">
          <div className="w-14 h-14 rounded-full bg-primary-light text-primary flex items-center justify-center">
            <ScanText className="w-7 h-7" aria-hidden="true" />
          </div>

          <h2 className="text-headline-md text-text-primary">
            No reading content yet
          </h2>

          <p className="text-body-md text-text-secondary max-w-md">
            Analyze an English passage using the AI Scanner to start reading and
            discovering vocabulary in context.
          </p>

          <Link
            href="/scan"
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-3 rounded-full bg-primary text-on-primary text-label-lg hover:bg-primary-hover transition-colors"
          >
            <ScanText className="w-5 h-5" aria-hidden="true" />
            Analyze New Content
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-6 pb-24 lg:pb-12">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-headline-lg-mobile sm:text-headline-lg text-text-primary">
            Interactive Reader
          </h1>
          <p className="text-body-md text-text-secondary text-pretty">
            Read, listen, and discover vocabulary in context.
          </p>
        </div>
        <div className="shrink-0">
          <Link
            href="/scan"
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-full bg-surface text-text-primary border border-border-strong text-label-lg hover:bg-background-hover whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <ScanText className="w-5 h-5" aria-hidden="true" />
            <span>Analyze New Content</span>
          </Link>
        </div>
      </div>

      {/* Web Speech Audio Control Bar */}
      <section
        aria-label="Audio playback controls"
        className="bg-surface border border-border rounded-card px-3 sm:px-5 py-3.5 shadow-sm flex flex-wrap items-center justify-between gap-3 sm:gap-4"
      >
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={audioState === "unsupported"}
            onClick={handlePlayPause}
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-5 py-2 rounded-full bg-primary text-on-primary text-label-lg hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap"
          >
            {audioState === "playing" ? (
              <>
                <Pause className="w-5 h-5" aria-hidden="true" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="w-5 h-5 fill-current" aria-hidden="true" />
                <span>{audioState === "paused" ? "Resume" : "Play"}</span>
              </>
            )}
          </button>

          <button
            type="button"
            disabled={audioState === "ready" || audioState === "unsupported"}
            onClick={handleStop}
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-full bg-surface border border-border text-label-md text-text-primary hover:bg-background-hover disabled:text-text-disabled disabled:hover:bg-surface disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
          >
            <Square className="w-4 h-4 fill-current" aria-hidden="true" />
            <span>Stop</span>
          </button>

          <div
            role="status"
            aria-live="polite"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-background-muted text-text-secondary"
          >
            {audioState === "unsupported" ? (
              <VolumeX className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Volume2 className="w-4 h-4" aria-hidden="true" />
            )}
            <span className="text-label-sm whitespace-nowrap">
              {audioState === "playing"
                ? "Playing"
                : audioState === "paused"
                  ? "Paused"
                  : audioState === "unsupported"
                    ? "Audio unavailable"
                    : "Ready to play"}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <label
            htmlFor="playback-speed"
            className="text-label-md text-text-secondary whitespace-nowrap"
          >
            Speed:
          </label>
          <div className="relative">
            <select
              id="playback-speed"
              value={speed}
              onChange={(e) => handleSpeedChange(Number(e.target.value))}
              disabled={audioState === "unsupported"}
              className="appearance-none min-h-[44px] rounded-input border border-border-strong bg-surface pl-4 pr-10 py-2 text-label-md text-text-primary tabular-nums focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <option value={0.75}>0.75x</option>
              <option value={1.0}>1.0x</option>
              <option value={1.25}>1.25x</option>
              <option value={1.5}>1.5x</option>
            </select>

            <ChevronDown
              className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary pointer-events-none"
              aria-hidden="true"
            />
          </div>
        </div>
      </section>

      {/* Two-Column Reading Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 lg:gap-8 items-start">
        <section aria-label="Reading content" className="lg:col-span-7 min-w-0">
          <article className="bg-surface border border-border rounded-card p-4 sm:p-6 lg:p-8 shadow-sm flex flex-col gap-6 w-full min-w-0">
            <header className="pb-4 border-b border-border">
              <h2 className="text-headline-md text-text-primary text-balance wrap-break-word">
                {readerDocument.title}
              </h2>
            </header>

            <div className="flex flex-col gap-5 sm:gap-6 text-body-md sm:text-body-lg text-text-primary leading-relaxed min-w-0">
              {readerDocument.paragraphs.map((p, idx) =>
                renderParagraph(p, idx),
              )}
            </div>

            <footer className="pt-4 border-t border-border flex flex-wrap items-center gap-5">
              <div className="inline-flex items-center gap-1.5">
                <span
                  className="w-3 h-3 rounded-sm bg-primary-light border border-primary inline-block"
                  aria-hidden="true"
                />
                <span className="text-label-sm text-text-secondary">
                  Suggested
                </span>
              </div>
              <div className="inline-flex items-center gap-1.5">
                <span
                  className="w-3 h-3 rounded-sm bg-success-background border border-success inline-block"
                  aria-hidden="true"
                />
                <span className="text-label-sm text-text-secondary">
                  Already Saved
                </span>
              </div>
              <div className="inline-flex items-center gap-1.5">
                <span
                  className="w-3 h-3 rounded-sm bg-background-muted border border-border-strong inline-block"
                  aria-hidden="true"
                />
                <span className="text-label-sm text-text-secondary">
                  Known Word
                </span>
              </div>
            </footer>
          </article>
        </section>

        {/* Desktop Right Panel */}
        <aside
          aria-label="Word details"
          className="hidden lg:block lg:col-span-5 lg:sticky lg:top-[96px] min-w-0 lg:max-h-[calc(100dvh-112px)] lg:overflow-y-auto"
        >
          {selectedWord && selectedKind ? (
            renderWordDetailsCard(selectedWord, selectedKind)
          ) : (
            <div className="bg-surface border border-border rounded-card p-6 xl:p-12 shadow-sm flex flex-col items-center text-center gap-3">
              <div className="w-12 h-12 rounded-full bg-primary-light text-primary flex items-center justify-center">
                <MousePointerClick className="w-6 h-6" aria-hidden="true" />
              </div>
              <h2 className="text-title-lg text-text-primary">Word Details</h2>
              <p className="text-body-md text-text-secondary text-pretty max-w-xs">
                Select a highlighted word to explore its meaning.
              </p>
            </div>
          )}
        </aside>
      </div>

      {/* Mobile Word Details Modal */}
      <Modal
        open={!isDesktop && selectedWord !== null && selectedKind !== null}
        onClose={() => setSelectedWordKey(null)}
        title="Word Details"
        maxWidthClass="max-w-[520px]"
      >
        <div className="max-h-[65dvh] overflow-y-auto">
          {selectedWord &&
            selectedKind &&
            renderWordDetailsCard(selectedWord, selectedKind, true)}
        </div>
      </Modal>
    </main>
  );
}
