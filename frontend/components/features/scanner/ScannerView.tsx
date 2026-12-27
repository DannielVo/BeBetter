"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeftRight,
  BookmarkCheck,
  BookmarkPlus,
  BookOpenText,
  Check,
  CheckCheck,
  CheckCircle2,
  ChevronRight,
  Image as ImageIcon,
  Info,
  Library,
  Loader2,
  Pencil,
  Sparkles,
  SquarePen,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useAppState } from "@/components/providers/AppStateProvider";
import { EditCandidateModal } from "@/components/features/scanner/EditCandidateModal";
import type { ReaderWord, ScanAnalysisResult, ScanCandidate } from "@/types";
import { SAMPLE_SCAN_RESULT, SAMPLE_SCAN_TEXT } from "@/services/mockData";
import {
  analyzeImageVocabulary,
  analyzeTextVocabulary,
  MAX_TEXT_LENGTH,
  MAX_IMAGE_SIZE,
  ALLOWED_IMAGE_TYPES,
} from "@/services/scannerService";

type ScannerStep = "input" | "analyzing" | "confirm" | "complete";
type InputMode = "text" | "image";

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function ScannerView() {
  const router = useRouter();
  const {
    savedWords,
    knownWords,
    saveScanCandidates,
    setReaderDocument,
    showToast,
  } = useAppState();

  const [step, setStep] = useState<ScannerStep>("input");
  const [inputMode, setInputMode] = useState<InputMode>("text");

  const [textInput, setTextInput] = useState(SAMPLE_SCAN_TEXT);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [imageMeta, setImageMeta] = useState<{
    name: string;
    sizeLabel: string;
  } | null>(null);
  const [usingSampleImage, setUsingSampleImage] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  const [analyzedTitle, setAnalyzedTitle] = useState("");
  const [analyzedText, setAnalyzedText] = useState("");
  const [candidates, setCandidates] = useState<ScanCandidate[]>([]);
  const [activeCandidateId, setActiveCandidateId] = useState<string | null>(
    null,
  );
  const [editingCandidate, setEditingCandidate] =
    useState<ScanCandidate | null>(null);
  const [savedCount, setSavedCount] = useState(0);

  const [knownSummaryCount, setKnownSummaryCount] = useState(0);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      if (imagePreviewUrl && imagePreviewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(imagePreviewUrl);
      }
    };
  }, [imagePreviewUrl]);

  const hydrateAnalysis = (result: ScanAnalysisResult) => {
    const savedLower = new Set(
      savedWords.map((w) => w.word.trim().toLowerCase()),
    );

    const knownLower = new Set(
      knownWords.map((w) => w.word.trim().toLowerCase()),
    );

    const seen = new Set<string>();
    const mapped: ScanCandidate[] = [];

    for (const item of result.candidates) {
      const word = item.word.trim();
      const key = word.toLowerCase();

      if (!key || seen.has(key)) continue;

      seen.add(key);

      mapped.push({
        id: crypto.randomUUID(),
        word,
        partOfSpeech: item.partOfSpeech,
        vietnameseMeaning: item.vietnameseMeaning,
        contextSentence: item.contextSentence,
        state: knownLower.has(key)
          ? "known"
          : savedLower.has(key)
            ? "already_saved"
            : "selected",
      });
    }

    setAnalyzedTitle(result.title);
    setAnalyzedText(result.text);
    setCandidates(mapped);
    setActiveCandidateId(mapped[0]?.id ?? null);
    setStep("confirm");
  };

  const handleFileChosen = (file: File) => {
    setValidationError(null);
    setErrorMessage(null);

    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      setValidationError("Please select a JPG, PNG, WebP, or GIF image.");
      return;
    }

    if (file.size === 0) {
      setValidationError("The selected image is empty.");
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setValidationError("Please choose an image up to 7 MB.");
      return;
    }

    const url = URL.createObjectURL(file);

    setSelectedFile(file);
    setImagePreviewUrl(url);
    setImageMeta({
      name: file.name,
      sizeLabel: formatFileSize(file.size),
    });

    setUsingSampleImage(false);
  };

  const handleLoadSampleImage = () => {
    setSelectedFile(null);
    setImagePreviewUrl("/images/sample-scan-article.jpg");

    setImageMeta({
      name: "sample-scan-article.jpg",
      sizeLabel: "Sample image",
    });

    setUsingSampleImage(true);
    setValidationError(null);
    setErrorMessage(null);
  };

  const handleRemoveImage = () => {
    setSelectedFile(null);
    setImagePreviewUrl(null);
    setImageMeta(null);
    setUsingSampleImage(false);

    setValidationError(null);
    setErrorMessage(null);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleAnalyze = async () => {
    setValidationError(null);
    setErrorMessage(null);

    if (inputMode === "text") {
      const trimmed = textInput.trim();
      if (!trimmed) {
        setValidationError("Please paste some English text before analyzing.");
        return;
      }
      if (trimmed.length > MAX_TEXT_LENGTH) {
        setValidationError(
          `Please keep text under ${MAX_TEXT_LENGTH.toLocaleString()} characters.`,
        );
        return;
      }

      setStep("analyzing");
      try {
        const result = await analyzeTextVocabulary(trimmed);
        hydrateAnalysis(result);
      } catch (err) {
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Unable to analyze text right now.",
        );
        setStep("input");
      }
      return;
    }

    if (!imagePreviewUrl) {
      setValidationError("Please upload an image before analyzing.");
      return;
    }

    setStep("analyzing");
    try {
      let fileToSend = selectedFile;
      if (!fileToSend && usingSampleImage) {
        const response = await fetch("/images/sample-scan-article.jpg");

        if (!response.ok) {
          throw new Error("Unable to load the sample image.");
        }

        const blob = await response.blob();
        fileToSend = new File([blob], "article-page-01.jpg", {
          type: blob.type || "image/jpeg",
        });
      }
      if (!fileToSend) {
        throw new Error("Selected image could not be loaded.");
      }
      const result = await analyzeImageVocabulary(fileToSend);
      hydrateAnalysis(result);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Unable to analyze image right now.",
      );
      setStep("input");
    }
  };

  const selectableCandidates = candidates.filter(
    (c) => c.state !== "already_saved" && c.state !== "known",
  );
  const selectedCandidates = candidates.filter((c) => c.state === "selected");
  const existingKnownKeys = new Set(
    knownWords.map((word) => word.word.trim().toLowerCase()),
  );

  const newlyKnownCandidates = candidates.filter(
    (candidate) =>
      candidate.state === "known" &&
      !existingKnownKeys.has(candidate.word.trim().toLowerCase()),
  );

  const canConfirm =
    selectedCandidates.length > 0 || newlyKnownCandidates.length > 0;
  const skippedCount = candidates.filter((c) => c.state === "skipped").length;
  const alreadySavedCount = candidates.filter(
    (c) => c.state === "already_saved",
  ).length;
  const knownCount = candidates.filter((c) => c.state === "known").length;
  const allSelected =
    selectableCandidates.length > 0 &&
    selectableCandidates.every((c) => c.state === "selected");

  const toggleSelectAll = () => {
    setCandidates((prev) =>
      prev.map((c) => {
        if (c.state === "already_saved" || c.state === "known") return c;
        return { ...c, state: allSelected ? "skipped" : "selected" };
      }),
    );
  };

  const toggleCandidate = (id: string) => {
    setCandidates((prev) =>
      prev.map((c) => {
        if (c.id !== id || c.state === "already_saved" || c.state === "known") {
          return c;
        }
        return { ...c, state: c.state === "selected" ? "skipped" : "selected" };
      }),
    );
    setActiveCandidateId(id);
  };

  const setCandidateState = (
    id: string,
    nextState: "selected" | "skipped" | "known",
  ) => {
    setCandidates((prev) =>
      prev.map((candidate) => {
        if (
          candidate.id !== id ||
          candidate.state === "already_saved" ||
          existingKnownKeys.has(candidate.word.trim().toLowerCase())
        ) {
          return candidate;
        }

        return {
          ...candidate,
          state: nextState,
        };
      }),
    );
  };

  const handleSaveCandidateEdit = (updated: ScanCandidate): string | null => {
    const key = updated.word.trim().toLowerCase();

    const duplicateCandidate = candidates.some(
      (candidate) =>
        candidate.id !== updated.id &&
        candidate.word.trim().toLowerCase() === key,
    );

    const duplicateSaved = savedWords.some(
      (word) => word.word.trim().toLowerCase() === key,
    );

    const duplicateKnown = knownWords.some(
      (word) => word.word.trim().toLowerCase() === key,
    );

    if (duplicateCandidate || duplicateSaved || duplicateKnown) {
      return "This word already exists in your vocabulary or candidate list.";
    }

    setCandidates((prev) =>
      prev.map((candidate) =>
        candidate.id === updated.id ? updated : candidate,
      ),
    );

    setEditingCandidate(null);
    showToast(`Updated "${updated.word}".`);

    return null;
  };

  const handleSaveSelected = () => {
    if (!canConfirm) return;

    const actualSavedCount = saveScanCandidates(candidates);

    setSavedCount(actualSavedCount);
    setKnownSummaryCount(newlyKnownCandidates.length);

    const paragraphs = analyzedText
      .split(/\n+/)
      .map((p) => p.trim())
      .filter(Boolean);

    const readerWords: ReaderWord[] = candidates.map((c) => ({
      word: c.word.toLowerCase(),
      partOfSpeech: c.partOfSpeech,
      vietnameseMeaning: c.vietnameseMeaning,
      contextSentence: c.contextSentence,
      initialKind:
        c.state === "known"
          ? "known"
          : c.state === "selected" || c.state === "already_saved"
            ? "saved"
            : "suggested",
    }));

    setReaderDocument({
      title: analyzedTitle || "Analyzed English Text",
      paragraphs: paragraphs.length > 0 ? paragraphs : [analyzedText],
      words: readerWords,
    });

    setStep("complete");
  };

  const handleReset = () => {
    setStep("input");
    setErrorMessage(null);
    setValidationError(null);

    setAnalyzedTitle("");
    setAnalyzedText("");
    setCandidates([]);

    setActiveCandidateId(null);
    setEditingCandidate(null);

    setSavedCount(0);
    setKnownSummaryCount(0);

    setIsDragging(false);
  };

  const renderHighlightedParagraphs = () => {
    const paragraphs = analyzedText
      .split(/\n+/)
      .map((p) => p.trim())
      .filter(Boolean);

    if (candidates.length === 0) {
      return paragraphs.map((p, idx) => <p key={idx}>{p}</p>);
    }

    const byLower = new Map(candidates.map((c) => [c.word.toLowerCase(), c]));
    const pattern = candidates
      .map((c) => escapeRegex(c.word))
      .sort((a, b) => b.length - a.length)
      .join("|");
    const regex = new RegExp(`\\b(${pattern})\\b`, "gi");

    return paragraphs.map((paragraph, pIdx) => {
      const parts = paragraph.split(regex);
      return (
        <p key={pIdx} className="text-pretty">
          {parts.map((part, idx) => {
            const match = byLower.get(part.toLowerCase());
            if (!match) return <span key={idx}>{part}</span>;
            const isActive = match.id === activeCandidateId;
            const isMuted =
              match.state === "skipped" ||
              match.state === "already_saved" ||
              match.state === "known";
            return (
              <button
                key={idx}
                type="button"
                aria-pressed={isActive}
                onClick={() => setActiveCandidateId(match.id)}
                className={`inline px-1.5 py-0.5 rounded-sm cursor-pointer transition-colors focus-visible:ring-2 focus-visible:ring-primary ${
                  isActive
                    ? "bg-primary text-on-primary font-semibold"
                    : isMuted
                      ? "bg-background-muted text-text-secondary border-b border-border-strong"
                      : "bg-primary-light text-primary border-b-2 border-primary font-medium"
                }`}
              >
                {part}
              </button>
            );
          })}
        </p>
      );
    });
  };

  return (
    <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-8">
      {/* Header + Progress Stepper */}
      <div
        className={`${
          step === "confirm" ? "w-full" : "max-w-[880px] w-full mx-auto"
        } flex flex-col md:flex-row md:items-end justify-between gap-6`}
      >
        <div className="flex flex-col gap-1">
          <h1 className="text-headline-lg-mobile sm:text-headline-lg text-text-primary">
            AI Scanner
          </h1>
          <p className="text-body-md text-text-secondary">
            {step === "confirm"
              ? "Review suggested vocabulary and confirm which words to save."
              : "Discover new vocabulary from everyday English text and images."}
          </p>
        </div>

        <nav
          aria-label="Scanner progress"
          className="flex items-center gap-2 shrink-0 flex-wrap"
        >
          {/* Step 1 */}
          <div
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full whitespace-nowrap ${
              step === "input"
                ? "bg-primary-light text-primary"
                : "bg-background-muted text-text-secondary"
            }`}
          >
            {step === "input" ? (
              <span className="w-5 h-5 rounded-full bg-primary text-on-primary inline-flex items-center justify-center text-label-sm">
                1
              </span>
            ) : (
              <CheckCircle2
                className="w-4 h-4 text-primary"
                aria-hidden="true"
              />
            )}
            <span
              className={step === "input" ? "text-label-lg" : "text-label-md"}
            >
              Input
            </span>
          </div>

          <ChevronRight
            className="w-4 h-4 text-text-muted"
            aria-hidden="true"
          />

          {/* Step 2 */}
          <div
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full whitespace-nowrap ${
              step === "analyzing"
                ? "bg-primary-light text-primary"
                : "bg-background-muted text-text-secondary"
            }`}
          >
            {step === "confirm" || step === "complete" ? (
              <CheckCircle2
                className="w-4 h-4 text-primary"
                aria-hidden="true"
              />
            ) : (
              <span
                className={`w-5 h-5 rounded-full inline-flex items-center justify-center text-label-sm ${
                  step === "analyzing"
                    ? "bg-primary text-on-primary"
                    : "bg-border text-text-secondary"
                }`}
              >
                2
              </span>
            )}
            <span
              className={
                step === "analyzing" ? "text-label-lg" : "text-label-md"
              }
            >
              Analyze
            </span>
          </div>

          <ChevronRight
            className="w-4 h-4 text-text-muted"
            aria-hidden="true"
          />

          {/* Step 3 */}
          <div
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full whitespace-nowrap ${
              step === "complete"
                ? "bg-success-background border border-success-border text-success-text"
                : step === "confirm"
                  ? "bg-primary-light text-primary"
                  : "bg-background-muted text-text-secondary"
            }`}
          >
            {step === "complete" ? (
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
            ) : (
              <span
                className={`w-5 h-5 rounded-full inline-flex items-center justify-center text-label-sm ${
                  step === "confirm"
                    ? "bg-primary text-on-primary"
                    : "bg-border text-text-secondary"
                }`}
              >
                3
              </span>
            )}
            <span
              className={
                step === "confirm" || step === "complete"
                  ? "text-label-lg"
                  : "text-label-md"
              }
            >
              {step === "complete" ? "Saved" : "Confirm"}
            </span>
          </div>
        </nav>
      </div>

      <div
        role="note"
        className="w-full max-w-[880px] mx-auto flex items-start gap-3 rounded-input border border-info-border bg-info-background p-4 text-info-text"
      >
        <Info className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />

        <div className="flex flex-col gap-1">
          <p className="text-label-lg">Preview Mode</p>

          <p className="text-label-md">
            The AI Scanner currently uses predefined sample results. Your text
            and images are not sent to an external AI service.
          </p>
        </div>
      </div>

      {/* Step 1: Input */}
      {step === "input" && (
        <section
          aria-label="Vocabulary input"
          className="max-w-[880px] w-full mx-auto"
        >
          <div className="bg-surface border border-border rounded-card p-4 sm:p-8 shadow-sm flex flex-col gap-6">
            {/* Input Mode Tabs */}
            <div
              role="group"
              aria-label="Input method"
              className="inline-flex flex-wrap max-w-full p-1 rounded-full bg-background-muted self-start gap-1"
            >
              <button
                type="button"
                aria-pressed={inputMode === "text"}
                onClick={() => {
                  setInputMode("text");
                  setValidationError(null);
                  setErrorMessage(null);
                }}
                className={`inline-flex items-center gap-2 min-h-[44px] px-3 sm:px-5 py-2 rounded-full whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer ${
                  inputMode === "text"
                    ? "bg-surface text-primary shadow-sm text-label-lg"
                    : "bg-transparent text-text-secondary hover:text-text-primary text-label-md"
                }`}
              >
                <SquarePen className="w-[18px] h-[18px]" aria-hidden="true" />
                <span>Paste Text</span>
              </button>
              <button
                type="button"
                aria-pressed={inputMode === "image"}
                onClick={() => {
                  setInputMode("image");
                  setValidationError(null);
                  setErrorMessage(null);
                }}
                className={`inline-flex items-center gap-2 min-h-[44px] px-3 sm:px-5 py-2 rounded-full whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer ${
                  inputMode === "image"
                    ? "bg-surface text-primary shadow-sm text-label-lg"
                    : "bg-transparent text-text-secondary hover:text-text-primary text-label-md"
                }`}
              >
                <ImageIcon className="w-[18px] h-[18px]" aria-hidden="true" />
                <span>Upload Image</span>
              </button>
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-input bg-error-background border border-error-border text-error-text text-label-md"
              >
                <div className="flex items-start gap-2.5">
                  <AlertCircle
                    className="w-5 h-5 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{errorMessage}</span>
                </div>
                <button
                  type="button"
                  onClick={() => hydrateAnalysis(SAMPLE_SCAN_RESULT)}
                  className="inline-flex items-center justify-center min-h-[40px] px-4 rounded-full bg-surface border border-border-strong text-text-primary text-label-sm hover:bg-background-hover whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Preview sample result
                </button>
              </div>
            )}

            {validationError && (
              <div
                role="alert"
                className="flex items-center gap-2 p-3.5 rounded-input bg-warning-background border border-warning-border text-warning-text text-label-md"
              >
                <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{validationError}</span>
              </div>
            )}

            {inputMode === "text" ? (
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between gap-4">
                  <label
                    htmlFor="english-text-input"
                    className="text-label-lg text-text-primary"
                  >
                    English Text
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setTextInput("");
                      setValidationError(null);
                    }}
                    disabled={textInput.length === 0}
                    className="inline-flex items-center gap-1 min-h-[44px] px-3 rounded-full bg-transparent text-primary text-label-md hover:bg-primary-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <X className="w-[18px] h-[18px]" aria-hidden="true" />
                    <span>Clear text</span>
                  </button>
                </div>

                <textarea
                  id="english-text-input"
                  rows={8}
                  value={textInput}
                  onChange={(e) => {
                    setTextInput(e.target.value);
                    if (validationError) setValidationError(null);
                  }}
                  maxLength={MAX_TEXT_LENGTH}
                  placeholder="Paste an English article, paragraph, or sentence here..."
                  className="w-full rounded-input border border-border-strong bg-surface p-4 text-body-md text-text-primary placeholder:text-text-muted focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-colors resize-y"
                />

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <p className="text-caption text-text-muted flex items-start gap-1.5">
                    <Info
                      className="w-4 h-4 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>
                      Preview mode uses sample vocabulary results. Nothing is
                      saved until you confirm.
                    </span>
                  </p>
                  <span className="text-label-sm text-text-secondary tabular-nums shrink-0">
                    {textInput.length.toLocaleString()} /{" "}
                    {MAX_TEXT_LENGTH.toLocaleString()} characters
                  </span>
                </div>

                <div className="pt-2 flex items-center justify-end">
                  <button
                    type="button"
                    onClick={handleAnalyze}
                    className="inline-flex items-center justify-center gap-2 min-h-[44px] px-8 py-3 rounded-full bg-primary text-on-primary text-label-lg hover:bg-primary-hover active:bg-primary-active whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 cursor-pointer"
                  >
                    <Sparkles className="w-5 h-5" aria-hidden="true" />
                    <span>Analyze Vocabulary</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-5">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept={Array.from(ALLOWED_IMAGE_TYPES).join(",")}
                  aria-label="Upload an English article image"
                  className="sr-only"
                  tabIndex={-1}
                  onChange={(e) => {
                    const file = e.target.files?.[0];

                    if (file) handleFileChosen(file);

                    e.target.value = "";
                  }}
                />

                {!imagePreviewUrl ? (
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsDragging(false);
                      const file = e.dataTransfer.files?.[0];
                      if (file) handleFileChosen(file);
                    }}
                    className={`border-2 border-dashed rounded-card p-4 sm:p-10 text-center flex flex-col items-center gap-4 transition-colors ${
                      isDragging
                        ? "border-primary bg-primary-light/50"
                        : "border-border-strong bg-background"
                    }`}
                  >
                    <div className="w-14 h-14 rounded-full bg-primary-light text-primary flex items-center justify-center">
                      <Upload className="w-6 h-6" aria-hidden="true" />
                    </div>
                    <div className="flex flex-col gap-1">
                      <p className="text-title-lg text-text-primary">
                        Upload a photo of English text
                      </p>
                      <p className="text-body-md text-text-secondary">
                        Drag and drop an image here, or choose a JPG, PNG, WebP,
                        or GIF file up to 7 MB.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 rounded-full bg-primary text-on-primary text-label-lg hover:bg-primary-hover cursor-pointer"
                      >
                        <Upload className="w-4 h-4" aria-hidden="true" />
                        <span>Choose Image</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleLoadSampleImage}
                        className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 rounded-full bg-surface text-text-primary border border-border-strong text-label-md hover:bg-background-hover cursor-pointer"
                      >
                        <span>Use Sample Article</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="border border-border rounded-card bg-background p-4 flex flex-col gap-4">
                    <div className="overflow-hidden rounded-input border border-border bg-surface">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={imagePreviewUrl}
                        alt="Selected English article page preview"
                        className="w-full max-h-[340px] object-contain"
                      />
                    </div>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-center gap-3 min-w-0">
                        <CheckCircle2
                          className="w-5 h-5 text-primary shrink-0"
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <p className="text-label-lg text-text-primary truncate">
                            {imageMeta?.name || "selected-image.jpg"}
                          </p>
                          <p className="text-caption text-text-secondary tabular-nums">
                            {imageMeta?.sizeLabel || "Ready"} · Ready to analyze
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-full bg-surface text-text-primary border border-border-strong text-label-md hover:bg-background-hover whitespace-nowrap cursor-pointer"
                        >
                          <ArrowLeftRight
                            className="w-[18px] h-[18px]"
                            aria-hidden="true"
                          />
                          <span>Replace Image</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleRemoveImage}
                          className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-full bg-transparent text-error-text text-label-md hover:bg-error-background whitespace-nowrap cursor-pointer"
                        >
                          <Trash2
                            className="w-[18px] h-[18px]"
                            aria-hidden="true"
                          />
                          <span>Remove Image</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                <p className="text-caption text-text-muted flex items-start gap-1.5">
                  <Info
                    className="w-4 h-4 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>
                    Images are previewed locally. Actual AI-powered image
                    analysis will be available when the backend is connected.
                  </span>
                </p>

                <div className="pt-2 flex items-center justify-end">
                  <button
                    type="button"
                    onClick={handleAnalyze}
                    className="inline-flex items-center justify-center gap-2 min-h-[44px] px-8 py-3 rounded-full bg-primary text-on-primary text-label-lg hover:bg-primary-hover active:bg-primary-active whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 cursor-pointer"
                  >
                    <Sparkles className="w-5 h-5" aria-hidden="true" />
                    <span>Analyze Vocabulary</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Step 2: Analyzing */}
      {step === "analyzing" && (
        <section aria-live="polite" className="max-w-[880px] w-full mx-auto">
          <div className="bg-surface border border-border rounded-card p-6 sm:p-12 lg:p-16 shadow-sm flex flex-col items-center text-center gap-5">
            <div className="w-16 h-16 rounded-full bg-primary-light text-primary flex items-center justify-center">
              <Loader2
                className="w-8 h-8 animate-spin motion-reduce:animate-none"
                aria-hidden="true"
              />
            </div>

            <div className="flex flex-col gap-1.5 max-w-md">
              <h2 className="text-headline-md text-text-primary">
                Preparing vocabulary preview…
              </h2>

              <p className="text-body-md text-text-secondary">
                Loading sample vocabulary, Vietnamese meanings, and context
                sentences.
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Step 3: Confirmation Workspace */}
      {step === "confirm" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Analyzed Text */}
          <section
            aria-labelledby="analyzed-text-heading"
            className="lg:col-span-5 bg-surface border border-border rounded-card p-6 sm:p-8 shadow-sm flex flex-col gap-4 lg:sticky lg:top-[96px]"
          >
            <div className="flex items-center justify-between gap-4 pb-3 border-b border-border">
              <h2
                id="analyzed-text-heading"
                className="text-headline-md text-text-primary"
              >
                Analyzed Text
              </h2>
              <button
                type="button"
                onClick={handleReset}
                className="text-label-md text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm cursor-pointer whitespace-nowrap"
              >
                New Scan
              </button>
            </div>

            <div className="text-body-lg text-text-primary leading-relaxed flex flex-col gap-4">
              {renderHighlightedParagraphs()}
            </div>

            <div className="pt-4 border-t border-border flex flex-wrap items-center gap-4 text-caption text-text-secondary">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-primary inline-block" />
                <span>Active word</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-primary-light border border-primary inline-block" />
                <span>Suggested</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-background-muted border border-border-strong inline-block" />
                <span>Saved / Known / Skipped</span>
              </span>
            </div>
          </section>

          {/* Right Column: Suggested Vocabulary */}
          <section
            aria-labelledby="suggested-vocab-heading"
            className="lg:col-span-7 flex flex-col gap-4"
          >
            <div className="bg-surface border border-border rounded-card p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h2
                    id="suggested-vocab-heading"
                    className="text-headline-md text-text-primary"
                  >
                    Suggested Vocabulary
                  </h2>
                  <span className="inline-flex items-center px-3 py-1 rounded-full bg-primary-light text-primary text-label-sm tabular-nums">
                    {candidates.length} found
                  </span>
                </div>
                <p className="text-label-md text-text-secondary tabular-nums">
                  {selectedCandidates.length} selected to save · {skippedCount}{" "}
                  skipped · {alreadySavedCount} already saved
                  {knownCount > 0 ? ` · ${knownCount} known` : ""}
                </p>
              </div>

              {selectableCandidates.length > 0 && (
                <label className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-full border border-border bg-background hover:bg-background-hover cursor-pointer select-none shrink-0">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={toggleSelectAll}
                    className="w-4 h-4 rounded-sm border-border-strong text-primary focus:ring-primary accent-primary"
                  />
                  <span className="text-label-md text-text-primary whitespace-nowrap">
                    Select All
                  </span>
                </label>
              )}
            </div>

            {candidates.length === 0 ? (
              <div className="bg-surface border border-border rounded-card p-10 text-center flex flex-col items-center gap-3">
                <p className="text-title-lg text-text-primary">
                  No vocabulary candidates found
                </p>
                <p className="text-body-md text-text-secondary max-w-md">
                  No vocabulary suggestions are available for this analysis. Try
                  scanning another English passage.
                </p>
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center justify-center min-h-[44px] px-6 rounded-full bg-primary text-on-primary text-label-lg hover:bg-primary-hover cursor-pointer mt-2"
                >
                  Scan Another Passage
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {candidates.map((item) => {
                  const isActive = item.id === activeCandidateId;

                  if (item.state === "already_saved") {
                    return (
                      <article
                        key={item.id}
                        onClick={() => setActiveCandidateId(item.id)}
                        className="bg-background-muted border border-border rounded-card p-5 flex items-center justify-between gap-4 cursor-pointer"
                      >
                        <div className="flex flex-col gap-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-title-lg text-text-secondary">
                              {item.word}
                            </h3>
                            <span className="px-2.5 py-0.5 rounded-full bg-surface border border-border text-text-muted text-label-sm">
                              {item.partOfSpeech}
                            </span>
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-success-background border border-success-border text-success-text text-label-sm">
                              <BookmarkCheck
                                className="w-3.5 h-3.5"
                                aria-hidden="true"
                              />
                              <span>Already Saved</span>
                            </span>
                          </div>
                          <p className="text-label-md text-text-secondary">
                            {item.vietnameseMeaning} — Already in your
                            Vocabulary
                          </p>
                        </div>
                      </article>
                    );
                  }

                  if (item.state === "known") {
                    return (
                      <article
                        key={item.id}
                        onClick={() => setActiveCandidateId(item.id)}
                        className="bg-background-muted border border-border rounded-card p-5 flex items-center justify-between gap-4 cursor-pointer"
                      >
                        <div className="flex flex-col gap-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-title-lg text-text-secondary">
                              {item.word}
                            </h3>
                            <span className="px-2.5 py-0.5 rounded-full bg-surface border border-border text-text-muted text-label-sm">
                              {item.partOfSpeech}
                            </span>
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-surface border border-border-strong text-text-secondary text-label-sm">
                              <Check
                                className="w-3.5 h-3.5"
                                aria-hidden="true"
                              />
                              <span>
                                {existingKnownKeys.has(
                                  item.word.trim().toLowerCase(),
                                )
                                  ? "Already Known"
                                  : "Marked Known"}
                              </span>
                            </span>
                          </div>
                          <p className="text-label-md text-text-secondary">
                            {item.vietnameseMeaning}
                          </p>
                        </div>

                        {!existingKnownKeys.has(
                          item.word.trim().toLowerCase(),
                        ) && (
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              setCandidateState(item.id, "selected");
                            }}
                            className="min-h-[44px] px-4 rounded-full text-primary text-label-md hover:bg-primary-light cursor-pointer shrink-0"
                          >
                            Undo
                          </button>
                        )}
                      </article>
                    );
                  }

                  if (item.state === "skipped") {
                    return (
                      <article
                        key={item.id}
                        onClick={() => setActiveCandidateId(item.id)}
                        className="bg-background border border-border rounded-card p-5 flex flex-col gap-2 cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <input
                              type="checkbox"
                              checked={false}
                              onChange={() => toggleCandidate(item.id)}
                              aria-label={`Select ${item.word}`}
                              className="w-5 h-5 rounded-sm border-border-strong text-primary focus:ring-primary accent-primary cursor-pointer"
                            />
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="text-title-lg text-text-secondary">
                                {item.word}
                              </h3>
                              <span className="px-2.5 py-0.5 rounded-full bg-surface border border-border text-text-muted text-label-sm">
                                {item.partOfSpeech}
                              </span>
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-warning-background border border-warning-border text-warning-text text-label-sm">
                                Skipped
                              </span>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setCandidateState(item.id, "selected");
                            }}
                            className="inline-flex items-center min-h-[44px] px-4 rounded-full text-primary hover:bg-primary-light text-label-md cursor-pointer shrink-0"
                          >
                            Include
                          </button>
                        </div>
                        <p className="text-label-md text-text-muted pl-8">
                          {item.vietnameseMeaning}
                        </p>
                      </article>
                    );
                  }

                  return (
                    <article
                      key={item.id}
                      onClick={() => setActiveCandidateId(item.id)}
                      className={`bg-surface rounded-card p-5 sm:p-6 shadow-sm flex flex-col gap-3 cursor-pointer transition-colors ${
                        isActive
                          ? "border-2 border-primary"
                          : "border border-border hover:border-border-strong"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <input
                          type="checkbox"
                          checked={true}
                          onChange={() => toggleCandidate(item.id)}
                          aria-label={`Select ${item.word}`}
                          className="mt-1 w-5 h-5 rounded-sm border-border-strong text-primary focus:ring-primary accent-primary cursor-pointer shrink-0"
                        />
                        <div className="flex flex-col gap-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-title-lg text-text-primary">
                              {item.word}
                            </h3>
                            <span className="px-2.5 py-0.5 rounded-full bg-background-muted text-text-secondary text-label-sm">
                              {item.partOfSpeech}
                            </span>
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-primary-light text-primary text-label-sm">
                              <Check
                                className="w-3.5 h-3.5"
                                aria-hidden="true"
                              />
                              <span>Selected</span>
                            </span>
                          </div>
                          <p className="text-body-md text-text-primary">
                            {item.vietnameseMeaning}
                          </p>
                        </div>
                      </div>

                      <p className="text-label-md text-text-secondary bg-background rounded-input p-3.5 border border-border">
                        “{item.contextSentence}”
                      </p>

                      <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingCandidate(item);
                          }}
                          className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-full border border-border text-text-primary hover:bg-background-hover text-label-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" aria-hidden="true" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setCandidateState(item.id, "known");
                          }}
                          className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-full border border-border text-text-secondary hover:bg-background-hover text-label-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
                        >
                          <CheckCheck className="w-4 h-4" aria-hidden="true" />
                          <span>Mark as Known</span>
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setCandidateState(item.id, "skipped");
                          }}
                          className="inline-flex items-center min-h-[44px] px-4 rounded-full text-text-muted hover:bg-background-hover text-label-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
                        >
                          Skip
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {/* Confirmation Footer */}
            {candidates.length > 0 && (
              <div className="bg-surface border border-border rounded-card p-5 sm:p-6 shadow-sm flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                <p className="text-label-md text-text-secondary">
                  <strong className="text-text-primary">
                    {selectedCandidates.length}
                  </strong>{" "}
                  words to save ·{" "}
                  <strong className="text-text-primary">
                    {newlyKnownCandidates.length}
                  </strong>{" "}
                  words to mark as known.
                </p>

                <button
                  type="button"
                  disabled={!canConfirm}
                  onClick={handleSaveSelected}
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-7 py-3 rounded-full bg-primary text-on-primary text-label-lg hover:bg-primary-hover active:bg-primary-active whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed shrink-0"
                >
                  <BookmarkPlus className="w-5 h-5" aria-hidden="true" />
                  <span>Confirm Changes</span>
                </button>
              </div>
            )}
          </section>
        </div>
      )}

      {/* Step 4: Completion */}
      {step === "complete" && (
        <section aria-live="polite" className="max-w-[880px] w-full mx-auto">
          <div className="bg-surface border border-border rounded-card p-4 sm:p-10 lg:p-16 shadow-sm flex flex-col items-center text-center gap-6">
            <div className="w-16 h-16 rounded-full bg-success-background border border-success-border text-success-text flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" aria-hidden="true" />
            </div>

            <div className="flex flex-col gap-2 max-w-md">
              <h2 className="text-headline-md text-text-primary">
                Changes confirmed successfully!
              </h2>

              <p className="text-body-md text-text-secondary">
                <strong className="text-text-primary tabular-nums">
                  {savedCount}
                </strong>{" "}
                new {savedCount === 1 ? "word" : "words"} saved.
              </p>

              <p className="text-body-md text-text-secondary">
                <strong className="text-text-primary tabular-nums">
                  {knownSummaryCount}
                </strong>{" "}
                {knownSummaryCount === 1 ? "word" : "words"} marked as known.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                href="/vocabulary"
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-7 py-3 rounded-full bg-primary text-on-primary text-label-lg hover:bg-primary-hover active:bg-primary-active whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
              >
                <Library className="w-5 h-5" aria-hidden="true" />
                <span>View Vocabulary</span>
              </Link>

              <button
                type="button"
                onClick={() => router.push("/reader")}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-3 rounded-full bg-surface text-text-primary border border-border-strong text-label-lg hover:bg-background-hover whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
              >
                <BookOpenText className="w-5 h-5" aria-hidden="true" />
                <span>Open in Reader</span>
              </button>

              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-3 rounded-full bg-transparent text-primary text-label-lg hover:bg-primary-light whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
              >
                Analyze Again
              </button>
            </div>
          </div>
        </section>
      )}

      <EditCandidateModal
        candidate={editingCandidate}
        onClose={() => setEditingCandidate(null)}
        onSave={handleSaveCandidateEdit}
      />
    </main>
  );
}
