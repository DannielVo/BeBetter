import { ApiError, TokenGetter, fetchWithAuth } from "@/lib/api";
import { LocalUser } from "@/types";

export const USER_SYNC_TIMEOUT_MS = 15_000;

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

export function validateLocalUserResponse(
  payload: unknown,
  expectedClerkUserId: string,
): LocalUser {
  if (typeof payload !== "object" || payload === null || Array.isArray(payload)) {
    throw new ApiError("Received an invalid user synchronization response.");
  }

  const record = payload as Record<string, unknown>;

  if (
    !isNonEmptyString(record.id) ||
    !isNonEmptyString(record.clerk_user_id) ||
    !isNonEmptyString(record.created_at) ||
    !isNonEmptyString(record.updated_at)
  ) {
    throw new ApiError("Received an incomplete user synchronization response.");
  }

  if (record.clerk_user_id !== expectedClerkUserId) {
    throw new ApiError("Synchronized user identity mismatch.");
  }

  return {
    id: record.id,
    clerk_user_id: record.clerk_user_id,
    created_at: record.created_at,
    updated_at: record.updated_at,
  };
}

export function getUserSyncErrorMessage(
  error: unknown,
  timedOut: boolean,
): string {
  if (timedOut) {
    return "Account setup timed out. Please try again.";
  }

  if (error instanceof ApiError) {
    if (error.status === 503) {
      return "The server is temporarily unavailable. Please try again in a moment.";
    }
    if (error.status === 401) {
      return "Your session could not be verified. Please try again or sign out.";
    }
  }

  return "Something went wrong. Please try again.";
}

export async function syncCurrentUser(
  getToken: TokenGetter,
  expectedClerkUserId: string,
  signal?: AbortSignal,
): Promise<LocalUser> {
  const response = await fetchWithAuth("/auth/me", getToken, {
    method: "POST",
    signal,
  });

  let payload: unknown;
  try {
    payload = await response.json();
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }
    throw new ApiError("Received an invalid response from the server.");
  }

  return validateLocalUserResponse(payload, expectedClerkUserId);
}
