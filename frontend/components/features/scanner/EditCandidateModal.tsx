'use client';

import { useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { PartOfSpeech, ScanCandidate } from '@/types';

interface EditCandidateModalProps {
  candidate: ScanCandidate | null;
  onClose: () => void;
  onSave: (updated: ScanCandidate) => void;
}

export function EditCandidateModal({
  candidate,
  onClose,
  onSave,
}: EditCandidateModalProps) {
  return (
    <Modal open={Boolean(candidate)} onClose={onClose} title="Edit Vocabulary">
      {candidate && (
        <EditCandidateForm
          key={candidate.id}
          candidate={candidate}
          onClose={onClose}
          onSave={onSave}
        />
      )}
    </Modal>
  );
}

function EditCandidateForm({
  candidate,
  onClose,
  onSave,
}: {
  candidate: ScanCandidate;
  onClose: () => void;
  onSave: (updated: ScanCandidate) => void;
}) {
  const [word, setWord] = useState(candidate.word);
  const [partOfSpeech, setPartOfSpeech] = useState<PartOfSpeech>(
    candidate.partOfSpeech
  );
  const [vietnameseMeaning, setVietnameseMeaning] = useState(
    candidate.vietnameseMeaning
  );
  const [contextSentence, setContextSentence] = useState(
    candidate.contextSentence
  );
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!word.trim()) {
      setError('Please enter an English word.');
      return;
    }
    if (!vietnameseMeaning.trim()) {
      setError('Please enter a Vietnamese meaning.');
      return;
    }
    onSave({
      ...candidate,
      word: word.trim(),
      partOfSpeech,
      vietnameseMeaning: vietnameseMeaning.trim(),
      contextSentence: contextSentence.trim(),
    });
  };

  return (
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {error && (
          <p
            role="alert"
            className="text-label-md text-error-text bg-error-background border border-error-border rounded-input px-4 py-2.5"
          >
            {error}
          </p>
        )}

        <div className="flex flex-col gap-1.5">
          <label htmlFor="edit-word" className="text-label-md text-text-primary">
            English Word
          </label>
          <input
            id="edit-word"
            type="text"
            value={word}
            onChange={(e) => setWord(e.target.value)}
            className="w-full min-h-[44px] rounded-input border border-border-strong bg-surface px-4 py-2 text-body-md text-text-primary focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="edit-pos" className="text-label-md text-text-primary">
            Part of Speech
          </label>
          <select
            id="edit-pos"
            value={partOfSpeech}
            onChange={(e) => setPartOfSpeech(e.target.value as PartOfSpeech)}
            className="w-full min-h-[44px] rounded-input border border-border-strong bg-surface px-4 py-2 text-body-md text-text-primary focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none cursor-pointer"
          >
            <option value="adjective">adjective</option>
            <option value="noun">noun</option>
            <option value="verb">verb</option>
            <option value="adverb">adverb</option>
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="edit-meaning"
            className="text-label-md text-text-primary"
          >
            Vietnamese Meaning
          </label>
          <input
            id="edit-meaning"
            type="text"
            value={vietnameseMeaning}
            onChange={(e) => setVietnameseMeaning(e.target.value)}
            className="w-full min-h-[44px] rounded-input border border-border-strong bg-surface px-4 py-2 text-body-md text-text-primary focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="edit-context"
            className="text-label-md text-text-primary"
          >
            Context Sentence
          </label>
          <textarea
            id="edit-context"
            rows={3}
            value={contextSentence}
            onChange={(e) => setContextSentence(e.target.value)}
            className="w-full rounded-input border border-border-strong bg-surface p-4 text-body-md text-text-primary focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none resize-y"
          />
        </div>

        <p className="text-caption text-text-muted">
          Saving changes updates this candidate in your review list. It will not be added to your vocabulary until you click Save Selected Words.
        </p>

        <div className="pt-4 border-t border-border flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center min-h-[44px] px-6 py-2.5 rounded-full bg-surface text-text-primary border border-border-strong text-label-lg hover:bg-background-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="inline-flex items-center justify-center min-h-[44px] px-6 py-2.5 rounded-full bg-primary text-on-primary text-label-lg hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
          >
            Save Changes
          </button>
        </div>
      </form>
  );
}
