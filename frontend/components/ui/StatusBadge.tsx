import type { LearningStatus } from "@/types";

const STATUS_STYLES: Record<LearningStatus, string> = {
  new: "bg-info-background border-info-border text-info-text",
  learning: "bg-warning-background border-warning-border text-warning-text",
  mastered: "bg-success-background border-success-border text-success-text",
};

const STATUS_LABELS: Record<LearningStatus, string> = {
  new: "New",
  learning: "Learning",
  mastered: "Mastered",
};

export function StatusBadge({ status }: { status: LearningStatus }) {
  return (
    <span
      className={`inline-flex items-center px-3 py-1 rounded-full border text-label-sm whitespace-nowrap shrink-0 ${STATUS_STYLES[status]}`}
    >
      {STATUS_LABELS[status]}
    </span>
  );
}
