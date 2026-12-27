"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { createPortal } from "react-dom";
import {
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Eye,
  GraduationCap,
  Info,
  MinusCircle,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Trash2,
  Volume2,
} from "lucide-react";
import { useAppState } from "@/components/providers/AppStateProvider";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Modal } from "@/components/ui/Modal";
import { WordFormModal } from "@/components/features/vocabulary/WordFormModal";
import type {
  KnownWord,
  LearningStatus,
  PartOfSpeech,
  VocabWord,
} from "@/types";
import { formatPosLabel } from "@/services/mockData";
import { speakWord } from "@/lib/speech";

const PAGE_SIZE = 6;

export function VocabularyView() {
  const {
    savedWords,
    knownWords,
    addSavedWord,
    updateSavedWord,
    deleteSavedWord,
    markWordAsKnown,
    moveKnownToLearning,
    removeKnownWord,
    showToast,
  } = useAppState();

  const [tab, setTab] = useState<"saved" | "known">("saved");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | LearningStatus>(
    "all",
  );
  const [posFilter, setPosFilter] = useState<"all" | PartOfSpeech>("all");
  const [page, setPage] = useState(1);

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editingWord, setEditingWord] = useState<VocabWord | null>(null);
  const [detailWord, setDetailWord] = useState<VocabWord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<VocabWord | null>(null);
  const [removeKnownTarget, setRemoveKnownTarget] = useState<KnownWord | null>(
    null,
  );
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  const [menuPosition, setMenuPosition] = useState({
    top: 0,
    left: 0,
  });

  const menuRef = useRef<HTMLDivElement | null>(null);
  const menuTriggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!openMenuId) return;

    const closeMenu = () => {
      setOpenMenuId(null);
    };

    const handleOutsideClick = (event: PointerEvent) => {
      const target = event.target as Node;

      if (
        !menuRef.current?.contains(target) &&
        !menuTriggerRef.current?.contains(target)
      ) {
        closeMenu();
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeMenu();
        menuTriggerRef.current?.focus();
      }
    };

    menuRef.current?.querySelector("button")?.focus();

    document.addEventListener("pointerdown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", closeMenu);
    window.addEventListener("scroll", closeMenu, true);

    return () => {
      document.removeEventListener("pointerdown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", closeMenu);
      window.removeEventListener("scroll", closeMenu, true);
    };
  }, [openMenuId]);

  const filteredSaved = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return savedWords.filter((item) => {
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (posFilter !== "all" && item.partOfSpeech !== posFilter) return false;
      if (!q) return true;
      return (
        item.word.toLowerCase().includes(q) ||
        item.vietnameseMeaning.toLowerCase().includes(q) ||
        item.contextSentence.toLowerCase().includes(q)
      );
    });
  }, [savedWords, searchQuery, statusFilter, posFilter]);

  const filteredKnown = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return knownWords.filter((item) => {
      if (posFilter !== "all" && item.partOfSpeech !== posFilter) return false;
      if (!q) return true;
      return (
        item.word.toLowerCase().includes(q) ||
        item.vietnameseMeaning.toLowerCase().includes(q)
      );
    });
  }, [knownWords, searchQuery, posFilter]);

  const totalItems =
    tab === "saved" ? filteredSaved.length : filteredKnown.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;

  const visiblePages = Array.from(
    new Set([1, safePage - 1, safePage, safePage + 1, totalPages]),
  )
    .filter((n) => n >= 1 && n <= totalPages)
    .sort((a, b) => a - b);

  const pageSaved = filteredSaved.slice(startIdx, startIdx + PAGE_SIZE);
  const pageKnown = filteredKnown.slice(startIdx, startIdx + PAGE_SIZE);

  const handlePronounce = (word: string) => {
    const ok = speakWord(word, 1.0);
    if (!ok) {
      showToast("Speech playback is not supported in this browser.", "error");
    }
  };

  const rangeStart = totalItems === 0 ? 0 : startIdx + 1;
  const rangeEnd = Math.min(startIdx + PAGE_SIZE, totalItems);

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    posFilter !== "all" ||
    (tab === "saved" && statusFilter !== "all");

  const clearFilters = () => {
    setSearchQuery("");
    setStatusFilter("all");
    setPosFilter("all");
    setPage(1);
    setOpenMenuId(null);
  };

  return (
    <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-headline-lg-mobile sm:text-headline-lg text-text-primary">
            My Vocabulary
          </h1>
          <p className="text-body-md text-text-secondary text-pretty">
            Build and manage your personal English vocabulary.
          </p>
        </div>
        <div className="shrink-0">
          <button
            type="button"
            onClick={() => setAddModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 rounded-full bg-primary text-on-primary text-label-lg hover:bg-primary-hover active:bg-primary-active whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 cursor-pointer"
          >
            <Plus className="w-5 h-5" aria-hidden="true" />
            <span>Add Word</span>
          </button>
        </div>
      </div>

      {/* Tabs & Filter Toolbar */}
      <section
        aria-label="Vocabulary navigation and filters"
        className="flex flex-col gap-4"
      >
        <div
          role="group"
          aria-label="Vocabulary lists"
          className="inline-flex flex-wrap max-w-full p-1 rounded-full bg-background-muted self-start gap-1"
        >
          <button
            type="button"
            aria-pressed={tab === "saved"}
            onClick={() => {
              setTab("saved");
              setPage(1);
              setOpenMenuId(null);
            }}
            className={`inline-flex items-center gap-2 min-h-[44px] px-3 sm:px-5 py-2 rounded-full whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer ${
              tab === "saved"
                ? "bg-surface text-primary shadow-sm text-label-lg"
                : "bg-transparent text-text-secondary hover:text-text-primary text-label-md"
            }`}
          >
            <span>Saved Words</span>
            <span
              className={`inline-flex items-center justify-center px-2 py-0.5 rounded-full text-label-sm tabular-nums ${
                tab === "saved"
                  ? "bg-primary-light text-primary"
                  : "bg-surface text-text-secondary"
              }`}
            >
              {savedWords.length}
            </span>
          </button>

          <button
            type="button"
            aria-pressed={tab === "known"}
            onClick={() => {
              setTab("known");
              setPage(1);
              setOpenMenuId(null);
            }}
            className={`inline-flex items-center gap-2 min-h-[44px] px-3 sm:px-5 py-2 rounded-full whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer ${
              tab === "known"
                ? "bg-surface text-primary shadow-sm text-label-lg"
                : "bg-transparent text-text-secondary hover:text-text-primary text-label-md"
            }`}
          >
            <span>Known Words</span>
            <span
              className={`inline-flex items-center justify-center px-2 py-0.5 rounded-full text-label-sm tabular-nums ${
                tab === "known"
                  ? "bg-primary-light text-primary"
                  : "bg-surface text-text-secondary"
              }`}
            >
              {knownWords.length}
            </span>
          </button>
        </div>

        {tab === "known" && (
          <div className="bg-primary-light/60 border border-border rounded-card px-5 py-3.5 flex items-start sm:items-center gap-3">
            <Info
              className="w-5 h-5 text-primary shrink-0 mt-0.5 sm:mt-0"
              aria-hidden="true"
            />
            <p className="text-label-md text-text-primary text-pretty">
              Known Words are marked as already known in the AI Scanner and
              excluded from Daily Review. Move any word to Saved Words whenever
              you want to practice it again.
            </p>
          </div>
        )}

        <div className="bg-surface border border-border rounded-card p-4 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-col xl:flex-row xl:items-center gap-3 flex-1 min-w-0">
            <div className="relative w-full xl:flex-1 xl:max-w-[380px] min-w-0">
              <Search
                className="w-5 h-5 text-text-secondary absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <label htmlFor="vocab-search" className="sr-only">
                {tab === "saved" ? "Search vocabulary" : "Search known words"}
              </label>
              <input
                id="vocab-search"
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder={
                  tab === "saved"
                    ? "Search vocabulary..."
                    : "Search known words..."
                }
                className="w-full min-h-[44px] rounded-input border border-border-strong bg-surface pl-11 pr-4 py-2 text-body-md text-text-primary placeholder:text-text-muted focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
              />
            </div>

            {tab === "saved" && (
              <div
                role="group"
                aria-label="Filter by learning status"
                className="inline-flex items-center gap-1.5 flex-wrap"
              >
                {(["all", "new", "learning", "mastered"] as const).map(
                  (status) => {
                    const active = statusFilter === status;
                    const label =
                      status === "all"
                        ? "All"
                        : status.charAt(0).toUpperCase() + status.slice(1);
                    return (
                      <button
                        key={status}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          setStatusFilter(status);
                          setPage(1);
                        }}
                        className={`inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded-full border whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer ${
                          active
                            ? "bg-primary-light text-primary border-primary/20 text-label-lg"
                            : "bg-surface text-text-secondary border-border hover:bg-background-hover hover:text-text-primary text-label-md"
                        }`}
                      >
                        {label}
                      </button>
                    );
                  },
                )}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
            <label
              htmlFor="pos-filter"
              className="text-label-md text-text-secondary whitespace-nowrap"
            >
              Part of speech:
            </label>
            <div className="relative">
              <select
                id="pos-filter"
                value={posFilter}
                onChange={(e) => {
                  setPosFilter(e.target.value as "all" | PartOfSpeech);
                  setPage(1);
                }}
                className="appearance-none min-h-[44px] rounded-input border border-border-strong bg-surface pl-4 pr-10 py-2 text-label-md text-text-primary focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none cursor-pointer"
              >
                <option value="all">All types</option>
                <option value="noun">Noun</option>
                <option value="verb">Verb</option>
                <option value="adjective">Adjective</option>
                <option value="adverb">Adverb</option>
              </select>

              <ChevronDown
                className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary pointer-events-none"
                aria-hidden="true"
              />
            </div>
          </div>
        </div>
      </section>

      {/* List Card */}
      <section
        aria-label={tab === "saved" ? "Saved words list" : "Known words list"}
        className="bg-surface border border-border rounded-card shadow-sm overflow-hidden"
      >
        {totalItems === 0 ? (
          <div className="p-6 sm:p-12 text-center flex flex-col items-center gap-3">
            <p className="text-title-lg text-text-primary">
              {hasActiveFilters
                ? "No matching words found"
                : tab === "saved"
                  ? "No saved words yet"
                  : "No known words yet"}
            </p>

            <p className="text-body-md text-text-secondary max-w-md">
              {hasActiveFilters
                ? "Try clearing your search or filters to see more vocabulary."
                : tab === "saved"
                  ? "Add your first word manually or discover vocabulary using the AI Scanner."
                  : "Words you mark as known in AI Scanner, Reader, or Vocabulary will appear here."}
            </p>

            {hasActiveFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center justify-center min-h-[44px] px-5 rounded-full border border-border-strong text-primary text-label-lg hover:bg-primary-light cursor-pointer"
              >
                Clear Filters
              </button>
            ) : tab === "saved" ? (
              <button
                type="button"
                onClick={() => setAddModalOpen(true)}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-full bg-primary text-on-primary text-label-lg hover:bg-primary-hover cursor-pointer"
              >
                <Plus className="w-5 h-5" aria-hidden="true" />
                <span>Add Word</span>
              </button>
            ) : null}
          </div>
        ) : tab === "saved" ? (
          <>
            {/* Desktop Table */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border bg-background">
                    <th className="px-6 py-4 text-label-sm text-text-secondary uppercase tracking-wider">
                      Word
                    </th>
                    <th className="px-4 py-4 text-label-sm text-text-secondary uppercase tracking-wider">
                      Part of Speech
                    </th>
                    <th className="px-4 py-4 text-label-sm text-text-secondary uppercase tracking-wider">
                      Vietnamese Meaning
                    </th>
                    <th className="px-4 py-4 text-label-sm text-text-secondary uppercase tracking-wider">
                      Context
                    </th>
                    <th className="px-4 py-4 text-label-sm text-text-secondary uppercase tracking-wider">
                      Learning Status
                    </th>
                    <th className="px-6 py-4 text-label-sm text-text-secondary uppercase tracking-wider text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {pageSaved.map((item) => (
                    <tr
                      key={item.id}
                      className="hover:bg-background-hover/50 transition-colors"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => handlePronounce(item.word)}
                            aria-label={`Pronounce ${item.word}`}
                            className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-primary-light text-primary hover:bg-primary hover:text-on-primary transition-colors cursor-pointer shrink-0"
                          >
                            <Volume2 className="w-5 h-5" aria-hidden="true" />
                          </button>
                          <span className="text-title-lg text-text-primary">
                            {item.word}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <span className="inline-flex items-center px-3 py-1 rounded-full bg-background-muted text-text-secondary text-label-sm whitespace-nowrap">
                          {formatPosLabel(item.partOfSpeech)}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <span className="text-body-md text-text-primary">
                          {item.vietnameseMeaning}
                        </span>
                      </td>
                      <td className="px-4 py-4 max-w-[260px]">
                        <p className="text-body-md text-text-secondary truncate">
                          {item.contextSentence}
                        </p>
                      </td>
                      <td className="px-4 py-4">
                        <StatusBadge status={item.status} />
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-end gap-1 relative">
                          <button
                            type="button"
                            onClick={() => setDetailWord(item)}
                            aria-label={`View details for ${item.word}`}
                            title="View Details"
                            className="inline-flex items-center justify-center w-11 h-11 rounded-full text-text-secondary hover:bg-background-muted hover:text-text-primary cursor-pointer"
                          >
                            <Eye className="w-5 h-5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingWord(item)}
                            aria-label={`Edit ${item.word}`}
                            title="Edit Word"
                            className="inline-flex items-center justify-center w-11 h-11 rounded-full text-text-secondary hover:bg-background-muted hover:text-text-primary cursor-pointer"
                          >
                            <Pencil className="w-5 h-5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={(event) => {
                              if (openMenuId === item.id) {
                                setOpenMenuId(null);
                                return;
                              }

                              const trigger = event.currentTarget;
                              const rect = trigger.getBoundingClientRect();

                              const menuWidth = 192;
                              const menuHeight = 104;
                              const gap = 8;

                              menuTriggerRef.current = trigger;

                              setMenuPosition({
                                left: Math.max(
                                  gap,
                                  Math.min(
                                    rect.right - menuWidth,
                                    window.innerWidth - menuWidth - gap,
                                  ),
                                ),
                                top:
                                  rect.bottom + menuHeight + gap <=
                                  window.innerHeight
                                    ? rect.bottom + gap
                                    : Math.max(
                                        gap,
                                        rect.top - menuHeight - gap,
                                      ),
                              });

                              setOpenMenuId(item.id);
                            }}
                            aria-label={`More actions for ${item.word}`}
                            aria-expanded={openMenuId === item.id}
                            className="inline-flex items-center justify-center w-11 h-11 rounded-full text-text-secondary hover:bg-background-muted hover:text-text-primary cursor-pointer"
                          >
                            <MoreHorizontal
                              className="w-5 h-5"
                              aria-hidden="true"
                            />
                          </button>

                          {openMenuId === item.id &&
                            createPortal(
                              <div
                                ref={menuRef}
                                role="group"
                                aria-label={`Actions for ${item.word}`}
                                style={{
                                  top: menuPosition.top,
                                  left: menuPosition.left,
                                }}
                                onBlur={(event) => {
                                  const nextTarget =
                                    event.relatedTarget as Node | null;

                                  if (
                                    nextTarget &&
                                    !event.currentTarget.contains(nextTarget) &&
                                    !menuTriggerRef.current?.contains(
                                      nextTarget,
                                    )
                                  ) {
                                    setOpenMenuId(null);
                                  }
                                }}
                                className="fixed w-48 bg-surface border border-border rounded-card shadow-lg py-1.5 z-50"
                              >
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenMenuId(null);

                                    markWordAsKnown({
                                      savedId: item.id,
                                      word: item.word,
                                      partOfSpeech: item.partOfSpeech,
                                      vietnameseMeaning: item.vietnameseMeaning,
                                      contextSentence: item.contextSentence,
                                    });
                                  }}
                                  className="w-full flex items-center gap-2.5 min-h-[44px] px-4 text-left text-label-md text-text-primary hover:bg-background-hover cursor-pointer"
                                >
                                  <CheckCheck
                                    className="w-4 h-4 text-primary"
                                    aria-hidden="true"
                                  />
                                  <span>Mark as Known</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenMenuId(null);
                                    menuTriggerRef.current?.focus();
                                    setDeleteTarget(item);
                                  }}
                                  className="w-full flex items-center gap-2.5 min-h-[44px] px-4 text-left text-label-md text-error-text hover:bg-error-background cursor-pointer"
                                >
                                  <Trash2
                                    className="w-4 h-4"
                                    aria-hidden="true"
                                  />
                                  <span>Delete Word</span>
                                </button>
                              </div>,
                              document.body,
                            )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="lg:hidden divide-y divide-border">
              {pageSaved.map((item) => (
                <article key={item.id} className="p-4 flex flex-col gap-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => handlePronounce(item.word)}
                        aria-label={`Pronounce ${item.word}`}
                        className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-primary-light text-primary cursor-pointer shrink-0"
                      >
                        <Volume2 className="w-5 h-5" aria-hidden="true" />
                      </button>
                      <div className="min-w-0">
                        <h3 className="text-title-lg text-text-primary wrap-break-word">
                          {item.word}
                        </h3>
                        <span className="text-label-sm text-text-secondary">
                          {formatPosLabel(item.partOfSpeech)}
                        </span>
                      </div>
                    </div>
                    <StatusBadge status={item.status} />
                  </div>
                  <p className="text-body-md text-text-primary">
                    {item.vietnameseMeaning}
                  </p>
                  <p className="text-label-md text-text-secondary bg-background rounded-input p-3 border border-border">
                    {item.contextSentence}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setDetailWord(item)}
                      className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-full border border-border text-text-primary text-label-md hover:bg-background-hover cursor-pointer"
                    >
                      <Eye className="w-4 h-4" aria-hidden="true" />
                      <span>Details</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingWord(item)}
                      className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-full border border-border text-text-primary text-label-md hover:bg-background-hover cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" aria-hidden="true" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        markWordAsKnown({
                          savedId: item.id,
                          word: item.word,
                          partOfSpeech: item.partOfSpeech,
                          vietnameseMeaning: item.vietnameseMeaning,
                          contextSentence: item.contextSentence,
                        })
                      }
                      className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-full border border-border text-text-secondary text-label-md hover:bg-background-hover cursor-pointer"
                    >
                      <CheckCheck className="w-4 h-4" aria-hidden="true" />
                      <span>Known</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(item)}
                      className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-full text-error-text text-label-md hover:bg-error-background cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                      <span>Delete</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </>
        ) : (
          <>
            {/* Known Words Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border bg-background">
                    <th className="px-6 py-4 text-label-sm text-text-secondary uppercase tracking-wider">
                      Word
                    </th>
                    <th className="px-4 py-4 text-label-sm text-text-secondary uppercase tracking-wider">
                      Part of Speech
                    </th>
                    <th className="px-4 py-4 text-label-sm text-text-secondary uppercase tracking-wider">
                      Vietnamese Meaning
                    </th>
                    <th className="px-6 py-4 text-label-sm text-text-secondary uppercase tracking-wider text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {pageKnown.map((item) => (
                    <tr
                      key={item.id}
                      className="hover:bg-background-hover/50 transition-colors"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3 min-w-0">
                          <button
                            type="button"
                            onClick={() => handlePronounce(item.word)}
                            aria-label={`Pronounce ${item.word}`}
                            className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-primary-light text-primary hover:bg-primary hover:text-on-primary transition-colors cursor-pointer shrink-0"
                          >
                            <Volume2 className="w-5 h-5" aria-hidden="true" />
                          </button>
                          <span className="text-title-lg text-text-primary">
                            {item.word}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <span className="inline-flex items-center px-3 py-1 rounded-full bg-background-muted text-text-secondary text-label-sm whitespace-nowrap">
                          {formatPosLabel(item.partOfSpeech)}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <span className="text-body-md text-text-primary">
                          {item.vietnameseMeaning}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => moveKnownToLearning(item.id)}
                            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-full bg-surface text-text-primary border border-border-strong text-label-md hover:bg-background-hover whitespace-nowrap cursor-pointer"
                          >
                            <GraduationCap
                              className="w-[18px] h-[18px]"
                              aria-hidden="true"
                            />
                            <span>Move to Learning</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setRemoveKnownTarget(item)}
                            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-full bg-transparent text-error-text text-label-md hover:bg-error-background whitespace-nowrap cursor-pointer"
                          >
                            <MinusCircle
                              className="w-[18px] h-[18px]"
                              aria-hidden="true"
                            />
                            <span>Remove from Known</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Known Words Mobile Cards */}
            <div className="md:hidden divide-y divide-border">
              {pageKnown.map((item) => (
                <article key={item.id} className="p-4 flex flex-col gap-3">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handlePronounce(item.word)}
                      aria-label={`Pronounce ${item.word}`}
                      className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-primary-light text-primary cursor-pointer shrink-0"
                    >
                      <Volume2 className="w-5 h-5" aria-hidden="true" />
                    </button>
                    <div className="min-w-0">
                      <h3 className="text-title-lg text-text-primary wrap-break-word">
                        {item.word}
                      </h3>
                      <span className="text-label-sm text-text-secondary">
                        {formatPosLabel(item.partOfSpeech)}
                      </span>
                    </div>
                  </div>
                  <p className="text-body-md text-text-primary">
                    {item.vietnameseMeaning}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => moveKnownToLearning(item.id)}
                      className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-full bg-surface text-text-primary border border-border-strong text-label-md hover:bg-background-hover cursor-pointer"
                    >
                      <GraduationCap className="w-4 h-4" aria-hidden="true" />
                      <span>Move to Learning</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setRemoveKnownTarget(item)}
                      className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-full text-error-text text-label-md hover:bg-error-background cursor-pointer"
                    >
                      <MinusCircle className="w-4 h-4" aria-hidden="true" />
                      <span>Remove</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}

        {/* Pagination Footer */}
        {totalItems > 0 && (
          <div className="px-4 sm:px-6 py-4 border-t border-border bg-surface flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <p className="text-label-md text-text-secondary tabular-nums">
              Showing {rangeStart}–{rangeEnd} of {totalItems}{" "}
              {tab === "saved" ? "saved words" : "known words"}
            </p>
            <nav
              aria-label="Vocabulary pagination"
              className="flex items-center gap-1.5 flex-wrap"
            >
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage(Math.max(1, safePage - 1))}
                className="inline-flex items-center justify-center gap-1 min-h-[44px] px-4 py-2 rounded-full bg-surface border border-border text-label-md text-text-primary hover:bg-background-hover disabled:text-text-disabled disabled:hover:bg-surface disabled:cursor-not-allowed cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                <span>Previous</span>
              </button>
              {visiblePages.map((n, index) => (
                <div key={n} className="inline-flex items-center gap-1.5">
                  {index > 0 && n - visiblePages[index - 1] > 1 && (
                    <span
                      className="px-1 text-text-secondary"
                      aria-hidden="true"
                    >
                      …
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => setPage(n)}
                    aria-label={`Page ${n}`}
                    aria-current={n === safePage ? "page" : undefined}
                    className={`inline-flex items-center justify-center w-11 h-11 rounded-full tabular-nums cursor-pointer transition-colors ${
                      n === safePage
                        ? "bg-primary text-on-primary text-label-lg"
                        : "bg-surface text-text-secondary border border-border hover:bg-background-hover hover:text-text-primary text-label-md"
                    }`}
                  >
                    {n}
                  </button>
                </div>
              ))}
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage(Math.min(totalPages, safePage + 1))}
                className="inline-flex items-center justify-center gap-1 min-h-[44px] px-4 py-2 rounded-full bg-surface border border-border-strong text-label-md text-text-primary hover:bg-background-hover disabled:text-text-disabled disabled:border-border disabled:hover:bg-surface disabled:cursor-not-allowed cursor-pointer"
              >
                <span>Next</span>
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </nav>
          </div>
        )}
      </section>

      {/* Add Word Modal */}
      <WordFormModal
        open={addModalOpen}
        editingWord={null}
        onClose={() => setAddModalOpen(false)}
        onSubmit={(data) => {
          const key = data.word.trim().toLowerCase();

          const alreadyKnown = knownWords.some(
            (item) => item.word.trim().toLowerCase() === key,
          );

          if (alreadyKnown) {
            return {
              ok: false,
              error:
                "This word is already in Known Words. Use Move to Learning to practice it again.",
            };
          }

          const result = addSavedWord(data);

          if (result.ok) {
            setTab("saved");
            setSearchQuery("");
            setStatusFilter("all");
            setPosFilter("all");
            setPage(1);
            setOpenMenuId(null);
          }

          return result;
        }}
      />

      {/* Edit Word Modal */}
      <WordFormModal
        open={Boolean(editingWord)}
        editingWord={editingWord}
        onClose={() => setEditingWord(null)}
        onSubmit={(data) => {
          if (!editingWord) {
            return {
              ok: false,
              error: "No word selected.",
            };
          }

          const key = data.word.trim().toLowerCase();

          const alreadyKnown = knownWords.some(
            (item) => item.word.trim().toLowerCase() === key,
          );

          if (alreadyKnown) {
            return {
              ok: false,
              error: "This word already exists in Known Words.",
            };
          }

          const duplicateSaved = savedWords.some(
            (item) =>
              item.id !== editingWord.id &&
              item.word.trim().toLowerCase() === key,
          );

          if (duplicateSaved) {
            return {
              ok: false,
              error: "This word already exists in Saved Words.",
            };
          }

          return updateSavedWord(editingWord.id, data);
        }}
      />

      {/* Word Details Modal */}
      <Modal
        open={Boolean(detailWord)}
        onClose={() => setDetailWord(null)}
        title="Word Details"
        maxWidthClass="max-w-[500px]"
      >
        {detailWord && (
          <div className="flex flex-col gap-5">
            <div className="flex items-start justify-between gap-4">
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-headline-md text-text-primary">
                    {detailWord.word}
                  </h3>
                  <span className="px-3 py-1 rounded-full bg-background-muted text-text-secondary text-label-sm">
                    {formatPosLabel(detailWord.partOfSpeech)}
                  </span>
                </div>
                <StatusBadge status={detailWord.status} />
              </div>
              <button
                type="button"
                onClick={() => handlePronounce(detailWord.word)}
                aria-label={`Pronounce ${detailWord.word}`}
                className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-primary-light text-primary hover:bg-primary hover:text-on-primary transition-colors cursor-pointer shrink-0"
              >
                <Volume2 className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-label-sm text-text-secondary uppercase tracking-wider">
                Vietnamese Meaning
              </span>
              <p className="text-title-lg text-text-primary">
                {detailWord.vietnameseMeaning}
              </p>
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-label-sm text-text-secondary uppercase tracking-wider">
                Context Sentence
              </span>
              <p className="text-body-md text-text-primary bg-background border border-border rounded-input p-4">
                “{detailWord.contextSentence}”
              </p>
            </div>

            <div className="pt-4 border-t border-border flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  const word = detailWord;
                  setDetailWord(null);
                  setEditingWord(word);
                }}
                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-5 rounded-full bg-surface text-text-primary border border-border-strong text-label-lg hover:bg-background-hover cursor-pointer"
              >
                <Pencil className="w-4 h-4" aria-hidden="true" />
                <span>Edit</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  markWordAsKnown({
                    savedId: detailWord.id,
                    word: detailWord.word,
                    partOfSpeech: detailWord.partOfSpeech,
                    vietnameseMeaning: detailWord.vietnameseMeaning,
                    contextSentence: detailWord.contextSentence,
                  });
                  setDetailWord(null);
                }}
                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-5 rounded-full bg-primary text-on-primary text-label-lg hover:bg-primary-hover cursor-pointer"
              >
                <CheckCheck className="w-4 h-4" aria-hidden="true" />
                <span>Mark as Known</span>
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Word?"
        descriptionId="delete-modal-desc"
        maxWidthClass="max-w-[460px]"
        role="alertdialog"
      >
        {deleteTarget && (
          <div className="flex flex-col gap-6">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-full bg-error-background text-error-text flex items-center justify-center shrink-0">
                <Trash2 className="w-6 h-6" aria-hidden="true" />
              </div>
              <p
                id="delete-modal-desc"
                className="text-body-md text-text-secondary text-pretty"
              >
                Are you sure you want to remove{" "}
                <strong className="text-text-primary font-semibold">
                  {deleteTarget.word}
                </strong>{" "}
                from your saved vocabulary? This will remove the word and its
                associated learning information from your saved list.
              </p>
            </div>

            <div className="pt-4 border-t border-border flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="inline-flex items-center justify-center min-h-[44px] px-6 py-2.5 rounded-full bg-surface text-text-primary border border-border-strong text-label-lg hover:bg-background-hover cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteSavedWord(deleteTarget.id);
                  setDeleteTarget(null);
                }}
                className="inline-flex items-center justify-center min-h-[44px] px-6 py-2.5 rounded-full bg-error text-on-error text-label-lg hover:opacity-90 cursor-pointer"
              >
                Delete Word
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Remove Known Word Confirmation Modal */}
      <Modal
        open={Boolean(removeKnownTarget)}
        onClose={() => setRemoveKnownTarget(null)}
        title="Remove from Known Words?"
        descriptionId="remove-known-modal-desc"
        maxWidthClass="max-w-[460px]"
        role="alertdialog"
      >
        {removeKnownTarget && (
          <div className="flex flex-col gap-6">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-full bg-error-background text-error-text flex items-center justify-center shrink-0">
                <MinusCircle className="w-6 h-6" aria-hidden="true" />
              </div>

              <p
                id="remove-known-modal-desc"
                className="text-body-md text-text-secondary text-pretty"
              >
                Are you sure you want to remove{" "}
                <strong className="text-text-primary font-semibold">
                  {removeKnownTarget.word}
                </strong>{" "}
                from Known Words? It may appear as a new vocabulary suggestion
                in future scans.
              </p>
            </div>

            <div className="pt-4 border-t border-border flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setRemoveKnownTarget(null)}
                className="inline-flex items-center justify-center min-h-[44px] px-6 py-2.5 rounded-full bg-surface text-text-primary border border-border-strong text-label-lg hover:bg-background-hover cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={() => {
                  removeKnownWord(removeKnownTarget.id);
                  setRemoveKnownTarget(null);
                }}
                className="inline-flex items-center justify-center min-h-[44px] px-6 py-2.5 rounded-full bg-error text-on-error text-label-lg hover:opacity-90 cursor-pointer"
              >
                Remove Word
              </button>
            </div>
          </div>
        )}
      </Modal>
    </main>
  );
}
