import type { ScanAnalysisResult } from "@/types";
import { SAMPLE_SCAN_RESULT } from "@/services/mockData";

export const MAX_TEXT_LENGTH = 5000;

export const MAX_IMAGE_SIZE = 7 * 1024 * 1024;

export const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

/**
 * Mock scanner service for UI Foundation.
 *
 * Returns predefined sample results without calling
 * an external API or performing actual AI extraction.
 */

function createMockResult(): ScanAnalysisResult {
  return {
    ...SAMPLE_SCAN_RESULT,
    candidates: SAMPLE_SCAN_RESULT.candidates.map((candidate) => ({
      ...candidate,
    })),
  };
}

export async function analyzeTextVocabulary(
  text: string,
): Promise<ScanAnalysisResult> {
  const normalizedText = text.trim();

  if (!normalizedText) {
    throw new Error("Please enter some English text to analyze.");
  }

  if (normalizedText.length > MAX_TEXT_LENGTH) {
    throw new Error(
      `Text must be ${MAX_TEXT_LENGTH.toLocaleString()} characters or fewer.`,
    );
  }

  return createMockResult();
}

export async function analyzeImageVocabulary(
  file: File,
): Promise<ScanAnalysisResult> {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error("Please provide a valid JPG, PNG, WebP, or GIF image.");
  }

  if (file.size === 0) {
    throw new Error("The selected image is empty.");
  }

  if (file.size > MAX_IMAGE_SIZE) {
    throw new Error("Image is too large. Please upload an image up to 7 MB.");
  }

  return createMockResult();
}
