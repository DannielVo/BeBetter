"use client";

import { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import type { PartOfSpeech, VocabWord } from "@/types";

interface WordFormModalProps {
  open: boolean;
  editingWord: VocabWord | null;
  onClose: () => void;
  onSubmit: (data: {
    word: string;
    partOfSpeech: PartOfSpeech;
    vietnameseMeaning: string;
    contextSentence: string;
  }) => { ok: boolean; error?: string };
}

export function WordFormModal({
  open,
  editingWord,
  onClose,
  onSubmit,
}: WordFormModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingWord ? "Edit Word" : "Add Word"}
    >
      {open && (
        <WordFormBody
          key={editingWord ? editingWord.id : "new"}
          editingWord={editingWord}
          onClose={onClose}
          onSubmit={onSubmit}
        />
      )}
    </Modal>
  );
}

function WordFormBody({
  editingWord,
  onClose,
  onSubmit,
}: {
  editingWord: VocabWord | null;
  onClose: () => void;
  onSubmit: WordFormModalProps["onSubmit"];
}) {
  const [word, setWord] = useState(editingWord?.word ?? "");
  const [partOfSpeech, setPartOfSpeech] = useState<PartOfSpeech | "">(
    editingWord?.partOfSpeech ?? "",
  );
  const [vietnameseMeaning, setVietnameseMeaning] = useState(
    editingWord?.vietnameseMeaning ?? "",
  );
  const [contextSentence, setContextSentence] = useState(
    editingWord?.contextSentence ?? "",
  );
  const [error, setError] = useState<string | null>(null);

  const handleFormSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    const normalizedWord = word.trim();
    const normalizedMeaning = vietnameseMeaning.trim();
    const normalizedContext = contextSentence.trim();

    if (!normalizedWord) {
      setError("Please enter an English word.");
      return;
    }

    if (!partOfSpeech) {
      setError("Please select a part of speech.");
      return;
    }

    if (!normalizedMeaning) {
      setError("Please enter a Vietnamese meaning.");
      return;
    }

    const result = onSubmit({
      word: normalizedWord,
      partOfSpeech,
      vietnameseMeaning: normalizedMeaning,
      contextSentence: normalizedContext,
    });

    if (!result.ok) {
      setError(result.error || "Please check the entered fields.");
      return;
    }

    onClose();
  };

  return (
    <form onSubmit={handleFormSubmit} className="flex flex-col gap-4">
      {error && (
        <p
          role="alert"
          className="text-label-md text-error-text bg-error-background border border-error-border rounded-input px-4 py-2.5"
        >
          {error}
        </p>
      )}

      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="vocab-word-input"
          className="text-label-md text-text-primary"
        >
          English Word{" "}
          <span className="text-error" aria-hidden="true">
            *
          </span>
        </label>
        <input
          id="vocab-word-input"
          type="text"
          aria-required="true"
          value={word}
          onChange={(e) => {
            setWord(e.target.value);
            if (error) setError(null);
          }}
          placeholder="e.g. Resilient"
          className="w-full min-h-[44px] rounded-input border border-border-strong bg-surface px-4 py-2 text-body-md text-text-primary placeholder:text-text-muted focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="vocab-pos-input"
          className="text-label-md text-text-primary"
        >
          Part of Speech{" "}
          <span className="text-error" aria-hidden="true">
            *
          </span>
        </label>

        <select
          id="vocab-pos-input"
          value={partOfSpeech}
          aria-required="true"
          onChange={(e) => {
            setPartOfSpeech(e.target.value as PartOfSpeech | "");
            if (error) setError(null);
          }}
          className="w-full min-h-[44px] rounded-input border border-border-strong bg-surface px-4 py-2 text-body-md text-text-primary focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none cursor-pointer"
        >
          <option value="" disabled>
            Select part of speech
          </option>
          <option value="noun">Noun</option>
          <option value="verb">Verb</option>
          <option value="adjective">Adjective</option>
          <option value="adverb">Adverb</option>
        </select>
      </div>

      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="vocab-meaning-input"
          className="text-label-md text-text-primary"
        >
          Vietnamese Meaning{" "}
          <span className="text-error" aria-hidden="true">
            *
          </span>
        </label>
        <input
          id="vocab-meaning-input"
          type="text"
          aria-required="true"
          value={vietnameseMeaning}
          onChange={(e) => {
            setVietnameseMeaning(e.target.value);
            if (error) setError(null);
          }}
          placeholder="e.g. Kiên cường, có khả năng phục hồi"
          className="w-full min-h-[44px] rounded-input border border-border-strong bg-surface px-4 py-2 text-body-md text-text-primary placeholder:text-text-muted focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="vocab-context-input"
          className="text-label-md text-text-primary"
        >
          Context Sentence <span className="text-text-muted">(Optional)</span>
        </label>
        <textarea
          id="vocab-context-input"
          rows={3}
          value={contextSentence}
          onChange={(e) => setContextSentence(e.target.value)}
          placeholder="Write or paste a sentence showing how this word is used..."
          className="w-full rounded-input border border-border-strong bg-surface p-4 text-body-md text-text-primary placeholder:text-text-muted focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none resize-y"
        />
      </div>

      <div className="pt-4 border-t border-border flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center justify-center min-h-[44px] px-6 py-2.5 rounded-full bg-surface text-text-primary border border-border-strong text-label-lg hover:bg-background-hover cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="inline-flex items-center justify-center min-h-[44px] px-6 py-2.5 rounded-full bg-primary text-on-primary text-label-lg hover:bg-primary-hover cursor-pointer"
        >
          {editingWord ? "Save Changes" : "Add Word"}
        </button>
      </div>
    </form>
  );
}
