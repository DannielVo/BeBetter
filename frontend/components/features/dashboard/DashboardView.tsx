"use client";

import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  BookOpen,
  CalendarCheck2,
  Clock,
  GraduationCap,
  Library,
  Play,
  ScanText,
} from "lucide-react";
import { useAppState } from "@/components/providers/AppStateProvider";
import { StatusBadge } from "@/components/ui/StatusBadge";

export function DashboardView() {
  const { user, savedWords, reviewHistory } = useAppState();

  const totalSaved = savedWords.length;
  const dueTodayCount = savedWords.filter((w) => w.dueToday).length;
  const newCount = savedWords.filter((w) => w.status === "new").length;
  const learningCount = savedWords.filter(
    (w) => w.status === "learning",
  ).length;
  const masteredCount = savedWords.filter(
    (w) => w.status === "mastered",
  ).length;

  const pct = (count: number) =>
    totalSaved === 0 ? 0 : Math.round((count / totalSaved) * 100);

  const newPct = pct(newCount);
  const learningPct = pct(learningCount);
  const masteredPct = pct(masteredCount);

  return (
    <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-10">
      {/* A. Welcome Banner */}
      <section aria-label="Welcome banner">
        <article className="bg-primary-light border border-border rounded-banner p-6 sm:p-8 flex flex-col lg:flex-row items-center justify-between gap-8">
          <div className="flex flex-col gap-3 max-w-xl">
            <h1 className="text-headline-lg-mobile sm:text-headline-lg text-text-primary text-balance">
              {user
                ? `Welcome back, ${user.firstName}!`
                : "Welcome to BeBetter!"}
            </h1>
            <p className="text-body-md text-text-secondary text-pretty">
              {dueTodayCount > 0
                ? `You have ${dueTodayCount} ${dueTodayCount === 1 ? "word" : "words"} due for review today. A few focused minutes turns everyday reading into lasting knowledge.`
                : "You are all caught up with today’s reviews. Scan something new or explore the Interactive Reader."}
            </p>
            <div className="pt-1">
              <Link
                href={dueTodayCount > 0 ? "/review" : "/scan"}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-3 rounded-full bg-primary text-on-primary text-label-lg hover:bg-primary-hover active:bg-primary-active whitespace-nowrap transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
              >
                {dueTodayCount > 0 ? (
                  <Play className="w-5 h-5 fill-current" aria-hidden="true" />
                ) : (
                  <ScanText className="w-5 h-5" aria-hidden="true" />
                )}

                <span>
                  {dueTodayCount > 0
                    ? "Start Daily Review"
                    : "Discover New Words"}
                </span>
              </Link>
            </div>
          </div>

          <div className="w-full md:w-[300px] shrink-0 flex items-center justify-center">
            <Image
              src="/images/welcome-illustration.jpg"
              alt="Illustration of an open book and vocabulary flashcards"
              width={560}
              height={420}
              preload
              sizes="(max-width: 320px) 100vw, 280px"
              className="w-full max-w-[280px] h-auto rounded-card object-cover"
            />
          </div>
        </article>
      </section>

      {/* B. Learning Overview */}
      <section
        aria-labelledby="overview-heading"
        className="flex flex-col gap-4"
      >
        <h2
          id="overview-heading"
          className="text-headline-md text-text-primary"
        >
          Learning Overview
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
          <article className="bg-surface border border-border rounded-card p-6 shadow-sm flex flex-col justify-between gap-4 h-full hover:border-primary motion-safe:hover:-translate-y-1 transition-[translate,border-color] duration-200 motion-reduce:transition-none">
            <div className="flex items-center justify-between gap-3">
              <div className="w-10 h-10 rounded-input bg-primary-light text-primary flex items-center justify-center shrink-0">
                <BookOpen className="w-5 h-5" aria-hidden="true" />
              </div>
              <span className="text-label-sm text-text-muted">Vocabulary</span>
            </div>
            <div className="flex flex-col gap-1">
              <p className="text-headline-lg text-text-primary tabular-nums">
                {totalSaved}
              </p>
              <h3 className="text-label-md text-text-secondary">
                Total Saved Words
              </h3>
            </div>
          </article>

          <article className="bg-surface border border-border rounded-card p-6 shadow-sm flex flex-col justify-between gap-4 h-full hover:border-primary motion-safe:hover:-translate-y-1 transition-[translate,border-color] duration-200 motion-reduce:transition-none">
            <div className="flex items-center justify-between gap-3">
              <div className="w-10 h-10 rounded-input bg-primary-light text-primary flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5" aria-hidden="true" />
              </div>
              <span className="text-label-sm text-text-muted">
                Daily Review
              </span>
            </div>
            <div className="flex flex-col gap-1">
              <p className="text-headline-lg text-text-primary tabular-nums">
                {dueTodayCount}
              </p>
              <h3 className="text-label-md text-text-secondary">Due Today</h3>
            </div>
          </article>

          <article className="bg-surface border border-border rounded-card p-6 shadow-sm flex flex-col justify-between gap-4 h-full hover:border-primary motion-safe:hover:-translate-y-1 transition-[translate,border-color] duration-200 motion-reduce:transition-none">
            <div className="flex items-center justify-between gap-3">
              <div className="w-10 h-10 rounded-input bg-primary-light text-primary flex items-center justify-center shrink-0">
                <GraduationCap className="w-5 h-5" aria-hidden="true" />
              </div>
              <span className="text-label-sm text-text-muted">
                Active Study
              </span>
            </div>
            <div className="flex flex-col gap-1">
              <p className="text-headline-lg text-text-primary tabular-nums">
                {learningCount}
              </p>
              <h3 className="text-label-md text-text-secondary">
                Words in Learning
              </h3>
            </div>
          </article>
        </div>
      </section>

      {/* C. Learning Progress & Quick Actions */}
      <section
        aria-label="Learning progress and quick actions"
        className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch"
      >
        <article className="bg-surface border border-border rounded-card p-6 shadow-sm flex flex-col gap-6 h-full">
          <div>
            <h2 className="text-headline-md text-text-primary">
              Learning Progress
            </h2>
            <p className="text-label-md text-text-secondary tabular-nums">
              Distribution across your {totalSaved} saved words
            </p>
          </div>

          {totalSaved === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center gap-3 py-8">
              <div className="w-12 h-12 rounded-full bg-primary-light text-primary flex items-center justify-center">
                <BookOpen className="w-6 h-6" aria-hidden="true" />
              </div>

              <h3 className="text-title-lg text-text-primary">
                No saved words yet
              </h3>

              <p className="text-body-md text-text-secondary">
                Discover and save your first words to start tracking your
                learning progress.
              </p>

              <Link
                href="/scan"
                className="text-label-lg text-primary hover:underline"
              >
                Discover New Words
              </Link>
            </div>
          ) : (
            <div className="flex flex-col gap-6 flex-1 justify-center">
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-3">
                  <StatusBadge status="new" />
                  <span className="text-label-md text-text-primary tabular-nums">
                    {newCount} words
                  </span>
                </div>
                <div
                  className="w-full h-2.5 rounded-full bg-background-muted overflow-hidden"
                  role="progressbar"
                  aria-valuenow={newPct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`New words: ${newCount} of ${totalSaved}`}
                >
                  <div
                    className="h-full rounded-full bg-info transition-[width] duration-300 motion-reduce:transition-none"
                    style={{ width: `${newPct}%` }}
                  />
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-3">
                  <StatusBadge status="learning" />
                  <span className="text-label-md text-text-primary tabular-nums">
                    {learningCount} words
                  </span>
                </div>
                <div
                  className="w-full h-2.5 rounded-full bg-background-muted overflow-hidden"
                  role="progressbar"
                  aria-valuenow={learningPct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`Learning words: ${learningCount} of ${totalSaved}`}
                >
                  <div
                    className="h-full rounded-full bg-warning transition-[width] duration-300 motion-reduce:transition-none"
                    style={{ width: `${learningPct}%` }}
                  />
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-3">
                  <StatusBadge status="mastered" />
                  <span className="text-label-md text-text-primary tabular-nums">
                    {masteredCount} words
                  </span>
                </div>
                <div
                  className="w-full h-2.5 rounded-full bg-background-muted overflow-hidden"
                  role="progressbar"
                  aria-valuenow={masteredPct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`Mastered words: ${masteredCount} of ${totalSaved}`}
                >
                  <div
                    className="h-full rounded-full bg-success transition-[width] duration-300 motion-reduce:transition-none"
                    style={{ width: `${masteredPct}%` }}
                  />
                </div>
              </div>
            </div>
          )}
        </article>

        <div className="flex flex-col gap-4 h-full">
          <h2 className="text-headline-md text-text-primary">Quick Actions</h2>
          <div className="flex flex-col gap-4 flex-1">
            <Link
              href="/scan"
              className="group bg-surface border border-border rounded-card p-6 shadow-sm flex items-center gap-4 flex-1 hover:border-primary hover:bg-background-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 transition-colors duration-150"
            >
              <div className="w-12 h-12 rounded-input bg-primary-light text-primary flex items-center justify-center shrink-0">
                <ScanText className="w-6 h-6" aria-hidden="true" />
              </div>
              <div className="flex flex-col gap-1 flex-1">
                <h3 className="text-title-lg text-text-primary group-hover:text-primary transition-colors">
                  Analyze New Text or Image
                </h3>
                <p className="text-label-md text-text-secondary">
                  Extract vocabulary, Vietnamese meanings, and context from
                  articles or photos.
                </p>
              </div>
              <ArrowRight
                className="w-5 h-5 text-text-muted group-hover:text-primary shrink-0 transition-colors"
                aria-hidden="true"
              />
            </Link>

            <Link
              href="/vocabulary"
              className="group bg-surface border border-border rounded-card p-6 shadow-sm flex items-center gap-4 flex-1 hover:border-primary hover:bg-background-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 transition-colors duration-150"
            >
              <div className="w-12 h-12 rounded-input bg-primary-light text-primary flex items-center justify-center shrink-0">
                <Library className="w-6 h-6" aria-hidden="true" />
              </div>
              <div className="flex flex-col gap-1 flex-1">
                <h3 className="text-title-lg text-text-primary group-hover:text-primary transition-colors">
                  Browse Vocabulary
                </h3>
                <p className="text-label-md text-text-secondary">
                  Search, filter, and manage your saved and known English words.
                </p>
              </div>
              <ArrowRight
                className="w-5 h-5 text-text-muted group-hover:text-primary shrink-0 transition-colors"
                aria-hidden="true"
              />
            </Link>
          </div>
        </div>
      </section>

      {/* D. Recent Review History */}
      <section
        aria-labelledby="history-heading"
        className="flex flex-col gap-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            id="history-heading"
            className="text-headline-md text-text-primary"
          >
            Recent Review History
          </h2>
          <Link
            href="/review"
            className="inline-flex items-center gap-1 min-h-[44px] px-4 rounded-full text-label-lg text-primary hover:bg-primary-light whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Start Review
          </Link>
        </div>

        <div className="bg-surface border border-border rounded-card shadow-sm overflow-hidden">
          {reviewHistory.length === 0 ? (
            <div className="p-8 text-center text-body-md text-text-secondary">
              No review sessions recorded yet. Start your first Daily Review to
              track your progress here.
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {reviewHistory.map((entry, idx) => (
                <li
                  key={entry.id}
                  className="px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-9 h-9 rounded-input flex items-center justify-center shrink-0 ${
                        idx === 0
                          ? "bg-primary-light text-primary"
                          : "bg-background-muted text-text-secondary"
                      }`}
                    >
                      <CalendarCheck2
                        className="w-[18px] h-[18px]"
                        aria-hidden="true"
                      />
                    </div>
                    <span className="text-body-md text-text-primary">
                      {entry.dateLabel}
                    </span>
                  </div>
                  <span className="text-label-md text-text-secondary tabular-nums whitespace-nowrap">
                    {entry.wordsReviewed} words reviewed
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </main>
  );
}
