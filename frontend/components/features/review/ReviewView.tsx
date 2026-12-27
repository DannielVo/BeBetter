"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Brain,
  CheckCircle2,
  Clock,
  Eye,
  Meh,
  Play,
  RotateCcw,
  SlidersHorizontal,
  ThumbsUp,
  Volume2,
  X,
  Zap,
} from "lucide-react";
import { useAppState } from "@/components/providers/AppStateProvider";
import { Modal } from "@/components/ui/Modal";
import type { ReviewRating, VocabWord } from "@/types";
import { formatPosLabel } from "@/services/mockData";
import { speakWord, stopSpeaking } from "@/lib/speech";

type ReviewMode = "overview" | "session" | "completed";

const PRACTICE_SESSION_SIZE = 8;

const INITIAL_RATING_SUMMARY: Record<ReviewRating, number> = {
  again: 0,
  hard: 0,
  good: 0,
  easy: 0,
};

export function ReviewView() {
  const { savedWords, recordReviewOutcome, completeReviewSession, showToast } =
    useAppState();

  const dueWords = savedWords.filter((w) => w.dueToday);

  const [mode, setMode] = useState<ReviewMode>("overview");
  const [queue, setQueue] = useState<VocabWord[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [endModalOpen, setEndModalOpen] = useState(false);
  const [ratingSummary, setRatingSummary] = useState<
    Record<ReviewRating, number>
  >({
    ...INITIAL_RATING_SUMMARY,
  });
  const startSession = (wordsToStudy: VocabWord[]) => {
    if (wordsToStudy.length === 0) return;

    stopSpeaking();

    setQueue([...wordsToStudy]);
    setCurrentIndex(0);
    setRevealed(false);
    setEndModalOpen(false);
    setRatingSummary({ ...INITIAL_RATING_SUMMARY });
    setMode("session");
  };

  const startPracticeSession = () => {
    const shuffledWords = [...savedWords];

    for (let i = shuffledWords.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));

      [shuffledWords[i], shuffledWords[j]] = [
        shuffledWords[j],
        shuffledWords[i],
      ];
    }

    startSession(shuffledWords.slice(0, PRACTICE_SESSION_SIZE));
  };

  const currentCard = queue[currentIndex];

  const reviewedCount =
    ratingSummary.again +
    ratingSummary.hard +
    ratingSummary.good +
    ratingSummary.easy;

  const progressPct =
    queue.length === 0 ? 0 : Math.round((reviewedCount / queue.length) * 100);

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, [currentCard?.id, mode]);

  // Flashcard keyboard shortcuts
  useEffect(() => {
    if (mode !== "session" || !currentCard || endModalOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      const isFlipKey = event.key === "Enter" || event.code === "Space";

      if (
        !isFlipKey ||
        event.defaultPrevented ||
        event.isComposing ||
        event.ctrlKey ||
        event.altKey ||
        event.metaKey ||
        event.shiftKey
      ) {
        return;
      }

      const target = event.target;

      if (
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          target.closest(
            'button, a, input, textarea, select, [role="button"], [role="menuitem"], [role="dialog"], [role="alertdialog"]',
          ))
      ) {
        return;
      }

      event.preventDefault();

      if (event.repeat) return;

      setRevealed((previous) => !previous);
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [mode, currentCard, endModalOpen]);

  const handlePronounce = (word: string) => {
    const ok = speakWord(word, 1.0);
    if (!ok) {
      showToast("Speech playback is not supported in this browser.", "error");
    }
  };

  const handleRate = (rating: ReviewRating) => {
    if (mode !== "session" || !currentCard || !revealed || endModalOpen) {
      return;
    }

    stopSpeaking();

    recordReviewOutcome(currentCard.id, rating);

    const nextSummary = {
      ...ratingSummary,
      [rating]: ratingSummary[rating] + 1,
    };

    setRatingSummary(nextSummary);
    setRevealed(false);

    const nextReviewedCount = reviewedCount + 1;

    if (currentIndex + 1 >= queue.length) {
      completeReviewSession(nextReviewedCount);
      setMode("completed");
    } else {
      setCurrentIndex((prev) => prev + 1);
    }
  };

  const resetSession = () => {
    stopSpeaking();

    setQueue([]);
    setCurrentIndex(0);
    setRevealed(false);
    setEndModalOpen(false);
    setRatingSummary({ ...INITIAL_RATING_SUMMARY });
    setMode("overview");
  };

  const handleConfirmEnd = () => {
    if (mode !== "session") return;

    if (reviewedCount > 0) {
      completeReviewSession(reviewedCount);
    }

    resetSession();
  };

  if (mode === "session" && currentCard) {
    return (
      <main className="flex-1 w-full max-w-[760px] mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-8">
        {/* Session Progress Header */}
        <section
          aria-label="Review session progress"
          className="flex flex-col gap-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4">
            <button
              type="button"
              onClick={() => setEndModalOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-full bg-surface text-text-primary border border-border-strong text-label-md hover:bg-background-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
            >
              <X className="w-[18px] h-[18px]" aria-hidden="true" />
              <span>End Session</span>
            </button>
            <span className="text-label-lg text-text-secondary tabular-nums">
              Card {currentIndex + 1} of {queue.length}
            </span>
          </div>

          <div
            className="w-full h-2.5 rounded-full bg-background-muted overflow-hidden"
            role="progressbar"
            aria-valuenow={reviewedCount}
            aria-valuemin={0}
            aria-valuemax={queue.length}
            aria-label="Review session progress"
            aria-valuetext={`${reviewedCount} of ${queue.length} cards reviewed`}
          >
            <div
              className="h-full rounded-full bg-primary transition-[width] duration-300 motion-reduce:transition-none"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </section>

        {/* Flashcard */}
        <section
          aria-label={revealed ? "Flashcard answer" : "Flashcard"}
          className="flex flex-col gap-6"
        >
          {/* Flashcard Flip Container */}
          <div
            key={currentCard.id}
            className="w-full min-w-0 [perspective:1200px]"
          >
            <div
              className={`relative grid w-full min-w-0
      [transform-style:preserve-3d]
      transition-transform duration-500 ease-in-out
      motion-reduce:transition-none
      ${
        revealed ? "[transform:rotateY(180deg)]" : "[transform:rotateY(0deg)]"
      }`}
            >
              {/* Front Face */}
              <article
                aria-hidden={revealed}
                inert={revealed}
                onClick={() => setRevealed(true)}
                className="col-start-1 row-start-1
        [backface-visibility:hidden]
        bg-surface border border-border rounded-card
        p-4 sm:p-8 lg:p-12 shadow-sm
        flex flex-col items-center justify-center
        text-center gap-6
        min-h-[320px] sm:min-h-[380px]
        min-w-0 cursor-pointer"
              >
                <div className="flex flex-col items-center gap-4 w-full min-w-0">
                  <span className="inline-flex items-center px-3 py-1 rounded-full bg-background-muted text-text-secondary text-label-md">
                    {formatPosLabel(currentCard.partOfSpeech)}
                  </span>

                  <h1 className="text-display-lg-mobile sm:text-display-lg text-text-primary max-w-full wrap-break-word">
                    {currentCard.word}
                  </h1>

                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      handlePronounce(currentCard.word);
                    }}
                    aria-label={`Pronounce ${currentCard.word}`}
                    className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2 rounded-full bg-primary-light text-primary hover:bg-primary hover:text-on-primary transition-colors cursor-pointer"
                  >
                    <Volume2 className="w-5 h-5" aria-hidden="true" />

                    <span className="text-label-md">Listen</span>
                  </button>
                </div>

                <p className="text-body-md text-text-secondary text-pretty max-w-md">
                  Try to recall the meaning before revealing the answer.
                </p>
              </article>

              {/* Back Face */}
              <article
                aria-hidden={!revealed}
                inert={!revealed}
                onClick={() => setRevealed(false)}
                className="col-start-1 row-start-1
        [backface-visibility:hidden]
        [transform:rotateY(180deg)]
        bg-surface border border-border rounded-card
        p-4 sm:p-8 lg:p-12 shadow-sm
        flex flex-col items-center justify-center
        text-center gap-6
        min-h-[320px] sm:min-h-[380px]
        min-w-0 cursor-pointer"
              >
                <div className="flex flex-col items-center gap-3 w-full min-w-0">
                  <span className="inline-flex items-center px-3 py-1 rounded-full bg-background-muted text-text-secondary text-label-md">
                    {formatPosLabel(currentCard.partOfSpeech)}
                  </span>

                  <p className="text-title-lg text-text-secondary max-w-full wrap-break-word">
                    {currentCard.word}
                  </p>

                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      handlePronounce(currentCard.word);
                    }}
                    aria-label={`Pronounce ${currentCard.word}`}
                    className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2 rounded-full bg-primary-light text-primary hover:bg-primary hover:text-on-primary transition-colors cursor-pointer"
                  >
                    <Volume2 className="w-5 h-5" aria-hidden="true" />

                    <span className="text-label-md">Listen</span>
                  </button>
                </div>

                <hr className="w-full border-border" />

                <div className="flex flex-col items-center gap-4 w-full max-w-xl">
                  <p className="text-headline-md text-primary text-balance max-w-full wrap-break-word">
                    {currentCard.vietnameseMeaning}
                  </p>

                  {currentCard.contextSentence.trim() && (
                    <div className="w-full bg-background border border-border rounded-input p-4">
                      <p className="text-body-md text-text-primary text-pretty wrap-break-word">
                        &ldquo;{currentCard.contextSentence}&rdquo;
                      </p>
                    </div>
                  )}
                </div>
              </article>
            </div>
          </div>

          {/* Flashcard Controls */}
          <div className="flex flex-col items-center gap-3">
            <button
              type="button"
              onClick={() => setRevealed((previous) => !previous)}
              aria-keyshortcuts="Enter Space"
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-10 py-3 rounded-full bg-primary text-on-primary text-label-lg hover:bg-primary-hover active:bg-primary-active transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 cursor-pointer"
            >
              <RotateCcw className="w-5 h-5" aria-hidden="true" />

              {revealed ? "Show Word" : "Reveal Answer"}
            </button>

            <p className="hidden sm:flex flex-wrap items-center justify-center gap-1.5 text-label-sm text-text-muted">
              <span>Press</span>

              <kbd className="px-2 py-1 rounded-sm border border-border bg-surface text-text-secondary font-sans">
                Enter
              </kbd>

              <span>or</span>

              <kbd className="px-2 py-1 rounded-sm border border-border bg-surface text-text-secondary font-sans">
                Space
              </kbd>

              <span>to flip the card</span>
            </p>

            <p className="sm:hidden text-label-sm text-text-muted">
              Tap the card to flip
            </p>
          </div>

          {/* Screen Reader Announcement */}
          <p className="sr-only" aria-live="polite">
            {revealed
              ? `Answer: ${currentCard.vietnameseMeaning}`
              : `Flashcard ${currentIndex + 1}: ${currentCard.word}`}
          </p>

          {revealed && (
            <div className="flex flex-col gap-3">
              <p className="text-label-lg text-text-primary text-center">
                How well did you remember this word?
              </p>

              <div
                role="group"
                aria-label="Rate your recall"
                className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3 items-stretch"
              >
                <button
                  type="button"
                  onClick={() => handleRate("again")}
                  className="flex flex-col items-center justify-center gap-1 min-h-[44px] p-3 sm:p-4 rounded-card bg-error-background border border-error-border text-error-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-error transition-opacity cursor-pointer h-full"
                >
                  <RotateCcw className="w-[22px] h-[22px]" aria-hidden="true" />
                  <span className="text-label-lg">Again</span>
                  <span className="text-caption text-error-text">
                    Forgot the word
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleRate("hard")}
                  className="flex flex-col items-center justify-center gap-1 min-h-[44px] p-3 sm:p-4 rounded-card bg-warning-background border border-warning-border text-warning-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warning transition-opacity cursor-pointer h-full"
                >
                  <Meh className="w-[22px] h-[22px]" aria-hidden="true" />
                  <span className="text-label-lg">Hard</span>
                  <span className="text-caption text-warning-text">
                    Difficult to recall
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleRate("good")}
                  className="flex flex-col items-center justify-center gap-1 min-h-[44px] p-3 sm:p-4 rounded-card bg-success-background border border-success-border text-success-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-success transition-opacity cursor-pointer h-full"
                >
                  <ThumbsUp className="w-[22px] h-[22px]" aria-hidden="true" />
                  <span className="text-label-lg">Good</span>
                  <span className="text-caption text-success-text">
                    Recalled correctly
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleRate("easy")}
                  className="flex flex-col items-center justify-center gap-1 min-h-[44px] p-3 sm:p-4 rounded-card bg-info-background border border-info-border text-info-text hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-info transition-opacity cursor-pointer h-full"
                >
                  <Zap className="w-[22px] h-[22px]" aria-hidden="true" />
                  <span className="text-label-lg">Easy</span>
                  <span className="text-caption text-info-text">
                    Recalled effortlessly
                  </span>
                </button>
              </div>
            </div>
          )}
        </section>

        <Modal
          open={endModalOpen}
          onClose={() => setEndModalOpen(false)}
          title="End Review Session?"
          descriptionId="end-review-modal-desc"
          maxWidthClass="max-w-[440px]"
          role="alertdialog"
        >
          <div className="flex flex-col gap-5">
            <p
              id="end-review-modal-desc"
              className="text-body-md text-text-secondary"
            >
              You have completed{" "}
              <strong className="text-text-primary tabular-nums">
                {reviewedCount}
              </strong>{" "}
              of{" "}
              <strong className="text-text-primary tabular-nums">
                {queue.length}
              </strong>{" "}
              cards in this session. Your ratings so far have been saved.
            </p>
            <div className="pt-4 border-t border-border flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setEndModalOpen(false)}
                className="inline-flex items-center justify-center min-h-[44px] px-5 rounded-full bg-surface text-text-primary border border-border-strong text-label-lg hover:bg-background-hover cursor-pointer"
              >
                Keep Reviewing
              </button>
              <button
                type="button"
                onClick={handleConfirmEnd}
                className="inline-flex items-center justify-center min-h-[44px] px-5 rounded-full bg-primary text-on-primary text-label-lg hover:bg-primary-hover cursor-pointer"
              >
                End Session
              </button>
            </div>
          </div>
        </Modal>
      </main>
    );
  }

  if (mode === "completed") {
    return (
      <main className="flex-1 w-full max-w-[760px] mx-auto px-4 sm:px-6 lg:px-8 py-12 flex flex-col gap-8">
        <section
          aria-live="polite"
          className="bg-surface border border-border rounded-card p-4 sm:p-8 lg:p-14 shadow-sm flex flex-col items-center text-center gap-6"
        >
          <div className="w-16 h-16 rounded-full bg-success-background border border-success-border text-success-text flex items-center justify-center">
            <CheckCircle2 className="w-8 h-8" aria-hidden="true" />
          </div>
          <div className="flex flex-col gap-2 max-w-md">
            <h1 className="text-headline-md text-text-primary">
              Session completed!
            </h1>
            <p className="text-body-md text-text-secondary">
              You reviewed{" "}
              <strong className="text-text-primary tabular-nums">
                {reviewedCount}
              </strong>{" "}
              {reviewedCount === 1 ? "word" : "words"} and updated your study
              progress.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full max-w-lg pt-1">
            <div className="rounded-input bg-error-background border border-error-border p-3">
              <p className="text-headline-md text-error-text tabular-nums">
                {ratingSummary.again}
              </p>
              <p className="text-label-sm text-error-text">Again</p>
            </div>
            <div className="rounded-input bg-warning-background border border-warning-border p-3">
              <p className="text-headline-md text-warning-text tabular-nums">
                {ratingSummary.hard}
              </p>
              <p className="text-label-sm text-warning-text">Hard</p>
            </div>
            <div className="rounded-input bg-success-background border border-success-border p-3">
              <p className="text-headline-md text-success-text tabular-nums">
                {ratingSummary.good}
              </p>
              <p className="text-label-sm text-success-text">Good</p>
            </div>
            <div className="rounded-input bg-info-background border border-info-border p-3">
              <p className="text-headline-md text-info-text tabular-nums">
                {ratingSummary.easy}
              </p>
              <p className="text-label-sm text-info-text">Easy</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href="/dashboard"
              className="inline-flex items-center justify-center min-h-[44px] px-7 py-3 rounded-full bg-primary text-on-primary text-label-lg hover:bg-primary-hover whitespace-nowrap"
            >
              Back to Dashboard
            </Link>
            <button
              type="button"
              onClick={resetSession}
              className="inline-flex items-center justify-center min-h-[44px] px-6 py-3 rounded-full bg-surface text-text-primary border border-border-strong text-label-lg hover:bg-background-hover whitespace-nowrap cursor-pointer"
            >
              Review Overview
            </button>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-8">
      <div className="max-w-[760px] w-full mx-auto flex flex-col gap-1">
        <h1 className="text-headline-lg-mobile sm:text-headline-lg text-text-primary">
          Daily Review
        </h1>

        <p className="text-body-md text-text-secondary text-pretty">
          Strengthen your vocabulary through active recall and flashcard
          practice.
        </p>
      </div>

      <div className="max-w-[760px] w-full mx-auto rounded-input border border-info-border bg-info-background px-4 py-3 flex flex-col gap-1">
        <p className="text-label-lg text-info-text">Preview Mode</p>

        <p className="text-label-md text-info-text">
          Review ratings and learning progress are stored locally. Spaced
          repetition scheduling is not yet available.
        </p>
      </div>

      <section
        aria-label="Review overview"
        className="max-w-[760px] w-full mx-auto flex flex-col gap-6"
      >
        {savedWords.length === 0 ? (
          <article className="bg-surface border border-border rounded-banner p-4 sm:p-8 lg:p-10 text-center flex flex-col items-center gap-4 shadow-sm">
            <h2 className="text-headline-md text-text-primary">
              Your vocabulary is empty
            </h2>
            <p className="text-body-md text-text-secondary max-w-md">
              Scan an English passage or add words manually before starting your
              first Daily Review.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                href="/scan"
                className="inline-flex items-center justify-center min-h-[44px] px-7 rounded-full bg-primary text-on-primary text-label-lg hover:bg-primary-hover"
              >
                Open AI Scanner
              </Link>
              <Link
                href="/vocabulary"
                className="inline-flex items-center justify-center min-h-[44px] px-6 rounded-full bg-surface text-text-primary border border-border-strong text-label-lg hover:bg-background-hover"
              >
                Add Words
              </Link>
            </div>
          </article>
        ) : (
          <article className="bg-primary-light border border-border rounded-banner p-4 sm:p-8 flex flex-col lg:flex-row items-center justify-between gap-6 lg:gap-8">
            <div className="flex flex-col gap-4 flex-1 w-full min-w-0">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface text-primary self-start border border-border">
                <Clock className="w-4 h-4" aria-hidden="true" />
                <span className="text-label-sm">Due Today</span>
              </div>
              <div className="flex items-baseline gap-2.5 flex-wrap">
                <span className="text-display-lg text-text-primary tabular-nums">
                  {dueWords.length}
                </span>
                <span className="text-headline-md text-text-secondary">
                  {dueWords.length === 1 ? "word ready" : "words ready"}
                </span>
              </div>
              <p className="text-body-md text-text-secondary text-pretty">
                {dueWords.length > 0
                  ? "Try to recall each word's meaning before revealing the answer, then rate how well you remembered it to update your learning progress."
                  : "All due words are reviewed for today! You can still practice your saved words anytime."}
              </p>
              <div className="pt-1 flex flex-wrap items-center gap-3">
                {dueWords.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => startSession(dueWords)}
                    className="inline-flex items-center justify-center gap-2 min-h-[44px] px-7 py-3 rounded-full bg-primary text-on-primary text-label-lg hover:bg-primary-hover active:bg-primary-active whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 cursor-pointer"
                  >
                    <Play className="w-5 h-5 fill-current" aria-hidden="true" />
                    <span>Start Review</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={startPracticeSession}
                    className="inline-flex items-center justify-center gap-2 min-h-[44px] px-7 py-3 rounded-full bg-primary text-on-primary text-label-lg hover:bg-primary-hover whitespace-nowrap cursor-pointer"
                  >
                    <Play className="w-5 h-5 fill-current" aria-hidden="true" />
                    <span>Practice Saved Words</span>
                  </button>
                )}
                <Link
                  href="/vocabulary"
                  className="inline-flex items-center justify-center min-h-[44px] px-6 py-3 rounded-full bg-surface text-text-primary border border-border-strong text-label-lg hover:bg-background-hover whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  Browse Vocabulary
                </Link>
              </div>
            </div>

            <div className="w-full lg:w-[240px] shrink-0 flex items-center justify-center">
              <Image
                src="/images/welcome-illustration.jpg"
                alt="Illustration of an open book and vocabulary flashcards"
                width={480}
                height={360}
                sizes="(max-width: 320px) 100vw, 240px"
                className="w-full max-w-[240px] h-auto rounded-card object-cover"
              />
            </div>
          </article>
        )}

        {/* How It Works */}
        <article className="bg-surface border border-border rounded-card p-4 sm:p-6 shadow-sm grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-input bg-primary-light text-primary flex items-center justify-center shrink-0">
              <Brain className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-1">
              <h2 className="text-label-lg text-text-primary">1. Recall</h2>
              <p className="text-label-md text-text-secondary text-pretty">
                See the English word and recall its meaning first.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-input bg-primary-light text-primary flex items-center justify-center shrink-0">
              <Eye className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-1">
              <h2 className="text-label-lg text-text-primary">2. Reveal</h2>
              <p className="text-label-md text-text-secondary text-pretty">
                Check the Vietnamese meaning and context sentence.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-input bg-primary-light text-primary flex items-center justify-center shrink-0">
              <SlidersHorizontal className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-1">
              <h2 className="text-label-lg text-text-primary">3. Rate</h2>
              <p className="text-label-md text-text-secondary text-pretty">
                Rate how well you remembered the word to update your learning
                progress.
              </p>
            </div>
          </div>
        </article>
      </section>
    </main>
  );
}
