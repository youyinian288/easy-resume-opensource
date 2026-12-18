import { create } from "zustand";
import {
  createJSONStorage,
  persist,
  type PersistStorage,
} from "zustand/middleware";
import {
  buildAppleAuthorizeUrl,
  CloudApiError,
  computePkceChallenge,
  DEFAULT_ENTITLEMENT,
  exchangeAuthCodeForSession,
  fetchUserEntitlement,
  generatePkceVerifier,
  refreshCloudSession,
  signOutCloud,
  type CloudSession,
  type UserEntitlement,
} from "@/lib/cloud/client";
import {
  getCloudApiConfig,
  type CloudApiConfig,
} from "@/lib/cloud/config";
import type { ResumeData } from "@/types/resume";

export type CloudSyncStatus =
  | "idle"
  | "syncing"
  | "synced"
  | "conflict"
  | "error";

export interface CloudSyncConflict {
  id: string;
  title: string;
  kind?: "version" | "remoteDeleted";
  local: ResumeData;
  remote: ResumeData | null;
  remoteUpdatedAt: string;
  remoteDeletedAt?: string;
  remoteSourcePlatform: "web" | "ios";
}

export interface PersistedAuthData {
  session: CloudSession | null;
  entitlement: UserEntitlement;
  lastSyncedAt: string | null;
}

export interface AuthState extends PersistedAuthData {
  syncStatus: CloudSyncStatus;
  lastSyncError: string | null;
  isRefreshingEntitlement: boolean;
  syncConflicts: CloudSyncConflict[];
  pendingGuestDrafts: ResumeData[];
  startAppleSignIn: (returnTo?: string) => Promise<void>;
  completeAuthCallback: (code: string) => Promise<{ returnTo: string }>;
  getValidAccessToken: () => Promise<string | null>;
  refreshEntitlement: () => Promise<UserEntitlement>;
  setCreditsRemaining: (creditsRemaining: number) => void;
  setSyncState: (
    status: CloudSyncStatus,
    options?: { syncedAt?: string | null; error?: string | null }
  ) => void;
  setSyncConflicts: (conflicts: CloudSyncConflict[]) => void;
  upsertSyncConflict: (conflict: CloudSyncConflict) => void;
  removeSyncConflict: (resumeId: string) => void;
  setPendingGuestDrafts: (drafts: ResumeData[]) => void;
  removePendingGuestDraft: (resumeId: string) => void;
  setSessionAndEntitlement: (
    session: CloudSession | null,
    entitlement?: UserEntitlement
  ) => void;
  signOut: () => Promise<void>;
}

const PKCE_VERIFIER_STORAGE_KEY = "easyresume.cloud.pkce_verifier";
const PKCE_RETURN_TO_STORAGE_KEY = "easyresume.cloud.return_to";
const DEFAULT_RETURN_TO = "/app/dashboard/settings";

const signOutListeners = new Set<() => void>();

export function onAuthSignOut(listener: () => void): () => void {
  signOutListeners.add(listener);
  return () => {
    signOutListeners.delete(listener);
  };
}

export function sanitizeReturnTo(value: string | null | undefined): string {
  if (typeof value !== "string") return DEFAULT_RETURN_TO;
  const trimmed = value.trim();
  if (
    !trimmed ||
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("/\\") ||
    trimmed.includes("\\") ||
    /[\u0000-\u001F\u007F]/.test(trimmed)
  ) {
    return DEFAULT_RETURN_TO;
  }
  return trimmed;
}

export interface AuthStoreDeps {
  getConfig?: () => CloudApiConfig | null;
  fetcher?: typeof fetch;
  storage?: PersistStorage<PersistedAuthData>;
}

const noopMemoryStorage: PersistStorage<PersistedAuthData> = {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {},
};

export const createAuthStore = (deps: AuthStoreDeps = {}) => {
  const getConfig = deps.getConfig ?? getCloudApiConfig;
  const fetcher = deps.fetcher ?? fetch;
  const storage =
    deps.storage ??
    (typeof window !== "undefined"
      ? createJSONStorage<PersistedAuthData>(() => localStorage)
      : noopMemoryStorage);

  let refreshPromise: Promise<string | null> | null = null;
  let authEpoch = 0;
  const pendingAuthCodes = new Map<string, Promise<{ returnTo: string }>>();

  return create<AuthState>()(
    persist<AuthState, [], [], PersistedAuthData>(
      (set, get) => ({
        session: null,
        entitlement: { ...DEFAULT_ENTITLEMENT },
        lastSyncedAt: null,
        syncStatus: "idle",
        lastSyncError: null,
        isRefreshingEntitlement: false,
        syncConflicts: [],
        pendingGuestDrafts: [],

        startAppleSignIn: async (returnTo = DEFAULT_RETURN_TO) => {
          const config = getConfig();
          if (!config) {
            throw new Error("Cloud sync is not configured");
          }
          if (typeof window === "undefined") {
            throw new Error("Apple Sign-In requires a browser environment");
          }
          const verifier = generatePkceVerifier();
          const challenge = await computePkceChallenge(verifier);
          const safeReturnTo = sanitizeReturnTo(returnTo);

          window.sessionStorage.setItem(PKCE_VERIFIER_STORAGE_KEY, verifier);
          window.sessionStorage.setItem(PKCE_RETURN_TO_STORAGE_KEY, safeReturnTo);

          const redirectTo = `${window.location.origin}/auth/callback`;
          window.location.assign(
            buildAppleAuthorizeUrl(config, redirectTo, challenge)
          );
        },

        completeAuthCallback: async (code: string) => {
          const existing = pendingAuthCodes.get(code);
          if (existing) {
            return existing;
          }

          const task = (async () => {
            const config = getConfig();
            if (!config) {
              throw new Error("Cloud sync is not configured");
            }
            if (typeof window === "undefined") {
              throw new Error("Auth callback requires a browser environment");
            }

            const verifier =
              window.sessionStorage.getItem(PKCE_VERIFIER_STORAGE_KEY) || "";
            const returnTo = sanitizeReturnTo(
              window.sessionStorage.getItem(PKCE_RETURN_TO_STORAGE_KEY)
            );

            if (!verifier) {
              throw new Error("Missing PKCE verifier; please retry Apple Sign-In");
            }

            try {
              const session = await exchangeAuthCodeForSession(
                config,
                code,
                verifier,
                fetcher
              );
              authEpoch += 1;
              set({
                session,
                entitlement: { ...DEFAULT_ENTITLEMENT },
                lastSyncError: null,
              });
              await get().refreshEntitlement().catch(() => {});
              return { returnTo };
            } finally {
              window.sessionStorage.removeItem(PKCE_VERIFIER_STORAGE_KEY);
              window.sessionStorage.removeItem(PKCE_RETURN_TO_STORAGE_KEY);
            }
          })();

          pendingAuthCodes.set(code, task);
          try {
            return await task;
          } finally {
            pendingAuthCodes.delete(code);
          }
        },

        getValidAccessToken: async () => {
          const { session } = get();
          if (!session) return null;
          const nowSeconds = Math.floor(Date.now() / 1000);
          if (session.expiresAt > nowSeconds + 60) {
            return session.accessToken;
          }

          const config = getConfig();
          if (!config || !session.refreshToken) {
            return session.expiresAt > nowSeconds ? session.accessToken : null;
          }

          if (!refreshPromise) {
            const epochAtStart = authEpoch;
            refreshPromise = refreshCloudSession(
              config,
              session.refreshToken,
              fetcher
            )
              .then((nextSession) => {
                if (epochAtStart !== authEpoch || !get().session) {
                  return null;
                }
                set({ session: nextSession });
                return nextSession.accessToken;
              })
              .catch((error: unknown) => {
                const isPermanentRejection =
                  error instanceof CloudApiError &&
                  (error.status === 400 ||
                    error.status === 401 ||
                    error.status === 403);
                if (isPermanentRejection && epochAtStart === authEpoch) {
                  set({
                    session: null,
                    entitlement: { ...DEFAULT_ENTITLEMENT },
                    syncStatus: "idle",
                  });
                }
                return null;
              })
              .finally(() => {
                refreshPromise = null;
              });
          }

          return refreshPromise;
        },

        refreshEntitlement: async () => {
          const config = getConfig();
          const token = await get().getValidAccessToken();
          const userId = get().session?.user?.id;
          if (!config || !token || !userId) {
            const free = { ...DEFAULT_ENTITLEMENT };
            set({ entitlement: free, isRefreshingEntitlement: false });
            return free;
          }

          set({ isRefreshingEntitlement: true });
          try {
            const entitlement = await fetchUserEntitlement(
              config,
              token,
              fetcher
            );
            set({ entitlement, isRefreshingEntitlement: false });
            return entitlement;
          } catch (error) {
            set({ isRefreshingEntitlement: false });
            throw error;
          }
        },

        setCreditsRemaining: (creditsRemaining: number) => {
          const normalized = Math.max(0, Math.floor(creditsRemaining));
          set((state) => ({
            entitlement: {
              ...state.entitlement,
              creditsRemaining: normalized,
            },
          }));
        },

        setSyncState: (status, options = {}) => {
          set((state) => ({
            syncStatus: status,
            lastSyncedAt:
              options.syncedAt !== undefined
                ? options.syncedAt
                : state.lastSyncedAt,
            lastSyncError:
              options.error !== undefined ? options.error : null,
          }));
        },

        setSyncConflicts: (conflicts) => {
          set({ syncConflicts: conflicts });
        },

        upsertSyncConflict: (conflict) => {
          set((state) => ({
            syncConflicts: [
              ...state.syncConflicts.filter((c) => c.id !== conflict.id),
              conflict,
            ],
            syncStatus: "conflict",
          }));
        },

        removeSyncConflict: (resumeId) => {
          set((state) => {
            const next = state.syncConflicts.filter((c) => c.id !== resumeId);
            return {
              syncConflicts: next,
              syncStatus:
                state.syncStatus === "conflict" && next.length === 0
                  ? "synced"
                  : state.syncStatus,
            };
          });
        },

        setPendingGuestDrafts: (drafts) => {
          set({ pendingGuestDrafts: drafts });
        },

        removePendingGuestDraft: (resumeId) => {
          set((state) => ({
            pendingGuestDrafts: state.pendingGuestDrafts.filter(
              (d) => d.id !== resumeId
            ),
          }));
        },

        setSessionAndEntitlement: (session, entitlement) => {
          authEpoch += 1;
          set({
            session,
            entitlement: entitlement ?? { ...DEFAULT_ENTITLEMENT },
            syncStatus: "idle",
            lastSyncError: null,
            syncConflicts: [],
            pendingGuestDrafts: [],
          });
        },

        signOut: async () => {
          const config = getConfig();
          const session = get().session;
          authEpoch += 1;
          refreshPromise = null;
          for (const listener of Array.from(signOutListeners)) {
            try {
              listener();
            } catch {
              // Ignore listener errors during sign-out
            }
          }
          set({
            session: null,
            entitlement: { ...DEFAULT_ENTITLEMENT },
            syncStatus: "idle",
            lastSyncedAt: null,
            lastSyncError: null,
            syncConflicts: [],
            pendingGuestDrafts: [],
          });
          if (config && session?.accessToken) {
            await signOutCloud(
              config,
              session.accessToken,
              session.refreshToken,
              fetcher
            ).catch(() => {});
          }
        },
      }),
      {
        name: "easyresume-auth-storage",
        version: 1,
        storage,
        partialize: ({ session, entitlement, lastSyncedAt }) => ({
          session,
          entitlement,
          lastSyncedAt,
        }),
      }
    )
  );
};

export const useAuthStore = createAuthStore();
