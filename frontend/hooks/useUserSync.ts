"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { LocalUser, UserSyncStatus } from "@/types";
import {
  USER_SYNC_TIMEOUT_MS,
  getUserSyncErrorMessage,
  syncCurrentUser,
} from "@/services/authService";

interface SyncStateSnapshot {
  identityKey: string | null;
  localUser: LocalUser | null;
  status: UserSyncStatus;
  error: string | null;
}

interface InFlightSync {
  identityKey: string;
  attemptId: number;
  controller: AbortController;
}

const INITIAL_SYNC_STATE: SyncStateSnapshot = {
  identityKey: null,
  localUser: null,
  status: "idle",
  error: null,
};

export function useUserSync(isUserLoaded: boolean, isUserSignedIn: boolean) {
  const {
    isLoaded: isAuthLoaded,
    isSignedIn: isAuthSignedIn,
    userId,
    sessionId,
    getToken,
  } = useAuth();

  const [syncState, setSyncState] =
    useState<SyncStateSnapshot>(INITIAL_SYNC_STATE);
  const [retryNonce, setRetryNonce] = useState(0);

  const getTokenRef = useRef(getToken);
  const syncedIdentityKeyRef = useRef<string | null>(null);
  const attemptCounterRef = useRef(0);
  const inFlightRef = useRef<InFlightSync | null>(null);

  useEffect(() => {
    getTokenRef.current = getToken;
  }, [getToken]);

  const isAuthenticated = Boolean(
    isAuthLoaded &&
      isUserLoaded &&
      isAuthSignedIn &&
      isUserSignedIn &&
      userId &&
      sessionId,
  );

  const activeIdentityKey =
    isAuthenticated && userId && sessionId ? `${userId}:${sessionId}` : null;

  useEffect(() => {
    let active = true;

    if (!activeIdentityKey || !userId) {
      syncedIdentityKeyRef.current = null;
      if (inFlightRef.current) {
        inFlightRef.current.controller.abort();
        inFlightRef.current = null;
      }
      queueMicrotask(() => {
        if (active) {
          setSyncState(INITIAL_SYNC_STATE);
        }
      });
      return () => {
        active = false;
      };
    }

    if (syncedIdentityKeyRef.current === activeIdentityKey) {
      return () => {
        active = false;
      };
    }

    const attemptId = ++attemptCounterRef.current;
    const controller = new AbortController();
    inFlightRef.current = {
      identityKey: activeIdentityKey,
      attemptId,
      controller,
    };

    let timedOut = false;
    const timeoutId = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, USER_SYNC_TIMEOUT_MS);

    const abortPromise = new Promise<never>((_, reject) => {
      if (controller.signal.aborted) {
        reject(new DOMException("Aborted", "AbortError"));
        return;
      }
      controller.signal.addEventListener(
        "abort",
        () => reject(new DOMException("Aborted", "AbortError")),
        { once: true },
      );
    });

    (async () => {
      try {
        await Promise.resolve();
        if (!active || attemptCounterRef.current !== attemptId) {
          return;
        }

        setSyncState({
          identityKey: activeIdentityKey,
          localUser: null,
          status: "syncing",
          error: null,
        });

        const syncedUser = await Promise.race([
          syncCurrentUser(
            () => getTokenRef.current(),
            userId,
            controller.signal,
          ),
          abortPromise,
        ]);

        if (!active || attemptCounterRef.current !== attemptId) {
          return;
        }

        syncedIdentityKeyRef.current = activeIdentityKey;
        setSyncState({
          identityKey: activeIdentityKey,
          localUser: syncedUser,
          status: "success",
          error: null,
        });
      } catch (error) {
        if (!active || attemptCounterRef.current !== attemptId) {
          return;
        }

        const isIntentionalCancel =
          !timedOut &&
          ((error instanceof DOMException && error.name === "AbortError") ||
            controller.signal.aborted);

        if (isIntentionalCancel) {
          return;
        }

        syncedIdentityKeyRef.current = null;
        setSyncState({
          identityKey: activeIdentityKey,
          localUser: null,
          status: "error",
          error: getUserSyncErrorMessage(error, timedOut),
        });
      } finally {
        window.clearTimeout(timeoutId);
        if (inFlightRef.current?.attemptId === attemptId) {
          inFlightRef.current = null;
        }
      }
    })();

    return () => {
      active = false;
      window.clearTimeout(timeoutId);
      controller.abort();
      if (inFlightRef.current?.attemptId === attemptId) {
        inFlightRef.current = null;
      }
    };
  }, [activeIdentityKey, userId, retryNonce]);

  const retryUserSync = useCallback(() => {
    if (!activeIdentityKey) return;
    if (
      inFlightRef.current &&
      inFlightRef.current.identityKey === activeIdentityKey
    ) {
      return;
    }
    if (syncedIdentityKeyRef.current === activeIdentityKey) {
      return;
    }
    setSyncState({
      identityKey: activeIdentityKey,
      localUser: null,
      status: "syncing",
      error: null,
    });
    setRetryNonce((prev) => prev + 1);
  }, [activeIdentityKey]);

  const matchesActiveIdentity =
    activeIdentityKey !== null && syncState.identityKey === activeIdentityKey;

  const localUser =
    matchesActiveIdentity &&
    syncState.localUser !== null &&
    syncState.localUser.clerk_user_id === userId
      ? syncState.localUser
      : null;

  const userSyncStatus: UserSyncStatus =
    activeIdentityKey === null
      ? "idle"
      : matchesActiveIdentity
        ? syncState.status
        : "syncing";

  const userSyncError = matchesActiveIdentity ? syncState.error : null;

  return {
    localUser,
    userSyncStatus,
    userSyncError,
    retryUserSync,
  };
}
