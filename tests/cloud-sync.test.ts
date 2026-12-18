import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import {
  buildAppleAuthorizeUrl,
  computePkceChallenge,
  DEFAULT_ENTITLEMENT,
  generatePkceVerifier,
  upsertCloudResume,
} from "../src/lib/cloud/client";
import {
  getCloudApiConfig,
  isCloudSyncConfigured,
} from "../src/lib/cloud/config";
import { createAuthStore, type PersistedAuthData } from "../src/store/useAuthStore";
import {
  clearLocalResumeDeletion,
  planCloudResumeSync,
  readLocalDeletedResumes,
  recordLocalResumeDeletion,
  type StorageLike,
} from "../src/utils/cloudResumeSync";
import { blankResumeState } from "../src/config/initialResumeData";
import type { ResumeData } from "../src/types/resume";
import type { PersistStorage, StorageValue } from "zustand/middleware";

function createMemoryStorage(): PersistStorage<PersistedAuthData> {
  const map = new Map<string, StorageValue<PersistedAuthData>>();
  return {
    getItem: (name) => map.get(name) ?? null,
    setItem: (name, value) => {
      map.set(name, value);
    },
    removeItem: (name) => {
      map.delete(name);
    },
  };
}

function toBase64Url(input: string | Buffer): string {
  const buf = typeof input === "string" ? Buffer.from(input, "utf8") : input;
  return buf
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

test("getCloudApiConfig reads VITE_API_BASE_URL and VITE_CLOUD_SYNC_ENABLED", () => {
  const prevApi = process.env.VITE_API_BASE_URL;
  const prevEnabled = process.env.VITE_CLOUD_SYNC_ENABLED;
  try {
    delete process.env.VITE_API_BASE_URL;
    delete process.env.VITE_CLOUD_SYNC_ENABLED;
    assert.equal(isCloudSyncConfigured(), false);
    assert.equal(getCloudApiConfig(), null);

    process.env.VITE_CLOUD_SYNC_ENABLED = "true";
    assert.equal(isCloudSyncConfigured(), true);
    assert.deepEqual(getCloudApiConfig(), { baseUrl: "" });

    delete process.env.VITE_CLOUD_SYNC_ENABLED;
    process.env.VITE_API_BASE_URL = "https://api.resume.zijingling.cn/";
    assert.equal(isCloudSyncConfigured(), true);
    assert.deepEqual(getCloudApiConfig(), {
      baseUrl: "https://api.resume.zijingling.cn",
    });
  } finally {
    if (prevApi === undefined) delete process.env.VITE_API_BASE_URL;
    else process.env.VITE_API_BASE_URL = prevApi;
    if (prevEnabled === undefined) delete process.env.VITE_CLOUD_SYNC_ENABLED;
    else process.env.VITE_CLOUD_SYNC_ENABLED = prevEnabled;
  }
});

test("PKCE verifier/challenge and Apple authorize URL target resume-server with S256", async () => {
  const verifier = generatePkceVerifier();
  assert.ok(verifier.length >= 43);
  const challenge = await computePkceChallenge(verifier);
  const expected = toBase64Url(createHash("sha256").update(verifier).digest());
  assert.equal(challenge, expected);

  const authUrl = new URL(
    buildAppleAuthorizeUrl(
      { baseUrl: "https://api.resume.zijingling.cn" },
      "https://resume.zijingling.cn/auth/callback",
      challenge
    )
  );
  assert.equal(authUrl.origin, "https://api.resume.zijingling.cn");
  assert.equal(authUrl.pathname, "/api/auth/apple/authorize");
  assert.equal(authUrl.searchParams.get("provider"), "apple");
  assert.equal(
    authUrl.searchParams.get("redirect_to"),
    "https://resume.zijingling.cn/auth/callback"
  );
  assert.equal(authUrl.searchParams.get("code_challenge"), challenge);
  assert.equal(authUrl.searchParams.get("code_challenge_method"), "s256");
});

test("auth store refreshes expiring tokens, updates entitlement, and signs out cleanly", async () => {
  const calls: string[] = [];
  const store = createAuthStore({
    getConfig: () => ({ baseUrl: "https://api.resume.zijingling.cn" }),
    storage: createMemoryStorage(),
    fetcher: (async (url: RequestInfo | URL) => {
      const urlStr = String(url);
      calls.push(urlStr);
      if (urlStr.endsWith("/api/auth/refresh")) {
        return new Response(
          JSON.stringify({
            access_token: "access-new",
            refresh_token: "refresh-new",
            expires_in: 3600,
            user: { id: "user-1", email: "pro@icloud.com" },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      if (urlStr.endsWith("/api/entitlement")) {
        return new Response(
          JSON.stringify({
            tier: "pro_lifetime",
            isPro: true,
            productId: "Pro_Resume",
            purchaseDate: "2026-12-05T01:00:00.000Z",
            creditsTotal: 20,
            creditsRemaining: 17,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      if (urlStr.endsWith("/api/auth/logout")) {
        return new Response("", { status: 204 });
      }
      return new Response("Not found", { status: 404 });
    }) as typeof fetch,
  });

  store.getState().setSessionAndEntitlement(
    {
      accessToken: "access-expiring",
      refreshToken: "refresh-old",
      expiresAt: Math.floor(Date.now() / 1000) + 10,
      user: { id: "user-1", email: "pro@icloud.com" },
    },
    DEFAULT_ENTITLEMENT
  );

  const ent = await store.getState().refreshEntitlement();
  assert.equal(ent.isPro, true);
  assert.equal(ent.creditsTotal, 20);
  assert.equal(ent.creditsRemaining, 17);
  assert.equal(store.getState().session?.accessToken, "access-new");
  assert.ok(calls.some((u) => u.endsWith("/api/auth/refresh")));

  store.getState().setCreditsRemaining(16);
  assert.equal(store.getState().entitlement.creditsRemaining, 16);

  await store.getState().signOut();
  assert.equal(store.getState().session, null);
  assert.equal(store.getState().entitlement.isPro, false);
  assert.equal(store.getState().entitlement.creditsRemaining, 0);
  assert.ok(calls.some((u) => u.endsWith("/api/auth/logout")));
});

test("planCloudResumeSync resolves newer local, newer remote, iOS native payloads, and remote deletes", () => {
  const base: ResumeData = {
    ...blankResumeState,
    id: "r-local-newer",
    title: "Local Newer",
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-05T10:00:00.000Z",
    basic: { ...blankResumeState.basic, name: "Alice" },
  };
  const staleLocal: ResumeData = {
    ...blankResumeState,
    id: "r-remote-newer",
    title: "Old Title",
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-05T08:00:00.000Z",
    basic: { ...blankResumeState.basic, name: "Old Name" },
  };
  const deletedLocallyToo: ResumeData = {
    ...blankResumeState,
    id: "r-remote-deleted",
    title: "Should Be Deleted",
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-05T08:00:00.000Z",
    basic: { ...blankResumeState.basic, name: "Gone" },
  };

  const remoteRows = [
    {
      id: "row-1",
      user_id: "user-1",
      client_resume_id: "r-local-newer",
      title: "Older Remote",
      payload: { ...base, title: "Older Remote" },
      source_platform: "ios" as const,
      updated_at: "2026-12-05T09:00:00.000Z",
      deleted_at: null,
    },
    {
      id: "row-2",
      user_id: "user-1",
      client_resume_id: "r-remote-newer",
      title: "Updated From iOS",
      payload: {
        name: { id: "1", value: "Bob" },
        wantJobTitle: { id: "2", value: "iOS Engineer" },
      },
      source_platform: "ios" as const,
      updated_at: "2026-12-05T11:00:00.000Z",
      deleted_at: null,
    },
    {
      id: "row-3",
      user_id: "user-1",
      client_resume_id: "r-remote-deleted",
      title: "Should Be Deleted",
      payload: deletedLocallyToo,
      source_platform: "web" as const,
      updated_at: "2026-12-05T09:30:00.000Z",
      deleted_at: "2026-12-05T09:30:00.000Z",
    },
  ];

  const plan = planCloudResumeSync(
    {
      [base.id]: base,
      [staleLocal.id]: staleLocal,
      [deletedLocallyToo.id]: deletedLocallyToo,
    },
    remoteRows
  );

  assert.deepEqual(
    plan.toPushRemotely.map((r) => r.id),
    ["r-local-newer"]
  );
  assert.deepEqual(plan.toDeleteLocally, ["r-remote-deleted"]);
  assert.equal(plan.toApplyLocally.length, 1);
  assert.equal(plan.toApplyLocally[0].resume.id, "r-remote-newer");
  assert.equal(plan.toApplyLocally[0].resume.basic.name, "Bob");
  assert.equal(plan.toApplyLocally[0].resume.basic.title, "iOS Engineer");
});

function loadSyncScenarios() {
  const currentDir = dirname(fileURLToPath(import.meta.url));
  const raw = readFileSync(
    join(currentDir, "fixtures/cloud-sync-scenarios.json"),
    "utf8"
  );
  return JSON.parse(raw);
}

function createPlainMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

test("local deletion tombstones prevent resurrection, queue remote delete, and clear appropriately", () => {
  const scenarios = loadSyncScenarios();
  const storage = createPlainMemoryStorage();
  const delDocId = scenarios.remoteDeleted.documentId as string;

  // Offline/unauthenticated deletion records a tombstone
  recordLocalResumeDeletion(delDocId, "2026-12-05T12:30:00.000Z", storage);
  const recorded = readLocalDeletedResumes(storage);
  assert.equal(recorded[delDocId], "2026-12-05T12:30:00.000Z");

  // Case A: remote still has active row older than local deletion -> queue remote delete, do not resurrect
  const activeRemoteRow = {
    ...scenarios.remoteDeleted.deletedRow,
    updated_at: "2026-12-05T11:00:00.000Z",
    deleted_at: null,
  };
  const planA = planCloudResumeSync(
    {},
    [activeRemoteRow, scenarios.remoteDeleted.alternateActiveRow],
    recorded
  );
  assert.deepEqual(
    planA.toApplyLocally.map((x) => x.resume.id),
    ["doc-alt-active"]
  );
  assert.deepEqual(planA.toDeleteRemotely, [
    { id: delDocId, deletedAt: "2026-12-05T12:30:00.000Z" },
  ]);

  // Case B: remote already confirmed deleted_at -> clear tombstone
  const planB = planCloudResumeSync(
    {},
    [scenarios.remoteDeleted.deletedRow],
    recorded
  );
  assert.deepEqual(planB.toDeleteRemotely, []);
  assert.deepEqual(planB.toApplyLocally, []);
  assert.deepEqual(planB.toClearLocalDeletedIds, [delDocId]);

  // Case C: remote was edited AFTER local deletion -> pull remote and clear tombstone
  const newerRemoteRow = {
    ...scenarios.remoteDeleted.deletedRow,
    updated_at: "2026-12-05T13:00:00.000Z",
    deleted_at: null,
  };
  const planC = planCloudResumeSync({}, [newerRemoteRow], recorded);
  assert.deepEqual(
    planC.toApplyLocally.map((x) => x.resume.id),
    [delDocId]
  );
  assert.deepEqual(planC.toClearLocalDeletedIds, [delDocId]);

  clearLocalResumeDeletion(delDocId, storage);
  assert.deepEqual(readLocalDeletedResumes(storage), {});
});

test("planCloudResumeSync detects 3-way conflicts via lastSyncedAtById and resolves single-sided edits", () => {
  const scenarios = loadSyncScenarios();
  const c = scenarios.concurrentConflict;
  const localResume: ResumeData = {
    ...blankResumeState,
    id: c.documentId,
    title: `${c.localName} - ${c.localJobTitle}`,
    createdAt: "2026-12-05T08:00:00.000Z",
    updatedAt: c.localUpdatedAt,
    basic: {
      ...blankResumeState.basic,
      name: c.localName,
      title: c.localJobTitle,
    },
  };

  // Both local and remote changed after baseUpdatedAt -> conflict
  const conflictPlan = planCloudResumeSync(
    { [c.documentId]: localResume },
    [c.remoteRow],
    {},
    { [c.documentId]: c.baseUpdatedAt }
  );
  assert.equal(conflictPlan.toConflict.length, 1);
  assert.equal(conflictPlan.toConflict[0].id, c.documentId);
  assert.equal(conflictPlan.toConflict[0].remote.basic.name, "Cloud Bob");
  assert.equal(conflictPlan.toConflict[0].local.basic.name, "Local Bob");
  assert.equal(conflictPlan.toApplyLocally.length, 0);
  assert.equal(conflictPlan.toPushRemotely.length, 0);

  // If local timestamp was NOT modified after base (even if localUpdatedAt > remoteUpdatedAt due to clock skew), never push local
  const skewedLocal: ResumeData = {
    ...localResume,
    updatedAt: "2026-12-05T15:00:00.000Z",
  };
  const skewedNoPushPlan = planCloudResumeSync(
    { [c.documentId]: skewedLocal },
    [c.remoteRow],
    {},
    { [c.documentId]: "2026-12-05T15:00:00.000Z" }
  );
  assert.equal(skewedNoPushPlan.toConflict.length, 0);
  assert.equal(skewedNoPushPlan.toPushRemotely.length, 0);

  // Only remote changed since baseUpdatedAt -> pull remote
  const remoteOnlyPlan = planCloudResumeSync(
    { [c.documentId]: { ...localResume, updatedAt: c.baseUpdatedAt } },
    [c.remoteRow],
    {},
    { [c.documentId]: c.baseUpdatedAt }
  );
  assert.equal(remoteOnlyPlan.toApplyLocally.length, 1);
  assert.equal(remoteOnlyPlan.toConflict.length, 0);

  // Only local changed since baseUpdatedAt -> push local
  const localOnlyPlan = planCloudResumeSync(
    { [c.documentId]: localResume },
    [{ ...c.remoteRow, updated_at: c.baseUpdatedAt }],
    {},
    { [c.documentId]: c.baseUpdatedAt }
  );
  assert.deepEqual(
    localOnlyPlan.toPushRemotely.map((r) => r.id),
    [c.documentId]
  );
  assert.equal(localOnlyPlan.toConflict.length, 0);
});

test("planCloudResumeSync picks newest duplicate remote row and ignores deleted rows", () => {
  const scenarios = loadSyncScenarios();
  const plan = planCloudResumeSync({}, scenarios.duplicateAndUnsortedRows.rows);
  const pulledById = new Map(
    plan.toApplyLocally.map((item) => [item.resume.id, item.resume])
  );
  assert.equal(pulledById.size, 3);
  assert.equal(pulledById.get("doc-dup")?.title, "Newest Dup Title");
  assert.equal(pulledById.get("doc-dup")?.templateId, "minimalist");
  assert.equal(pulledById.has("doc-gone"), false);
  assert.equal(pulledById.has("doc-older"), true);
  assert.equal(pulledById.has("doc-newest"), true);
});

test("upsertCloudResume sends base_updated_at and parses server-returned updated_at", async () => {
  const scenarios = loadSyncScenarios();
  const ts = scenarios.serverTimestampAlignment;
  let capturedBody: Record<string, unknown> | null = null;

  const result = await upsertCloudResume(
    { baseUrl: "https://api.resume.zijingling.cn" },
    "token-123",
    {
      client_resume_id: ts.documentId,
      title: `${ts.name} - ${ts.jobTitle}`,
      payload: { id: ts.documentId },
      updated_at: ts.clientEditUpdatedAt,
      base_updated_at: "2026-12-05T14:00:00.000Z",
    },
    (async (_url: RequestInfo | URL, init?: RequestInit) => {
      capturedBody = JSON.parse(String(init?.body ?? "{}")) as Record<
        string,
        unknown
      >;
      return new Response(
        JSON.stringify({ ok: true, updated_at: ts.serverReturnedUpdatedAt }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }) as typeof fetch
  );

  assert.equal(
    capturedBody?.["base_updated_at"],
    "2026-12-05T14:00:00.000Z"
  );
  assert.equal(capturedBody?.["updated_at"], ts.clientEditUpdatedAt);
  assert.equal(result.updated_at, ts.serverReturnedUpdatedAt);
  assert.equal(result.stale, undefined);
});

test("upsertCloudResume surfaces stale: true when server rejects stale write with 200", async () => {
  const result = await upsertCloudResume(
    { baseUrl: "https://api.resume.zijingling.cn" },
    "token-123",
    {
      client_resume_id: "doc-stale",
      title: "Stale Resume",
      payload: { id: "doc-stale" },
      updated_at: "2026-12-05T10:00:00.000Z",
    },
    (async () =>
      new Response(
        JSON.stringify({
          ok: true,
          updated_at: "2026-12-05T12:00:00.000Z",
          stale: true,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )) as typeof fetch
  );

  assert.equal(result.updated_at, "2026-12-05T12:00:00.000Z");
  assert.equal(result.stale, true);
});

test("planCloudResumeSync preserves unsynced local edits as remoteDeleted conflict and isolates guest drafts", () => {
  const editedLocally: ResumeData = {
    ...blankResumeState,
    id: "r-edited-deleted",
    title: "Edited Before Delete",
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-05T10:00:00.000Z",
  };
  const guestDraft: ResumeData = {
    ...blankResumeState,
    id: "r-guest-draft",
    title: "Guest Draft",
    createdAt: "2026-12-05T11:00:00.000Z",
    updatedAt: "2026-12-05T11:00:00.000Z",
  };

  const plan = planCloudResumeSync(
    {
      [editedLocally.id]: editedLocally,
      [guestDraft.id]: guestDraft,
    },
    [
      {
        id: "row-del",
        user_id: "user-1",
        client_resume_id: editedLocally.id,
        title: "Edited Before Delete",
        payload: {},
        source_platform: "ios",
        updated_at: "2026-12-05T10:30:00.000Z",
        deleted_at: "2026-12-05T10:30:00.000Z",
      },
    ],
    {},
    {
      [editedLocally.id]: "2026-12-05T09:00:00.000Z",
    },
    {
      guestDraftIds: new Set([guestDraft.id]),
    }
  );

  assert.deepEqual(plan.toDeleteLocally, []);
  assert.equal(plan.toConflict.length, 1);
  assert.equal(plan.toConflict[0].id, editedLocally.id);
  assert.equal(plan.toConflict[0].kind, "remoteDeleted");
  assert.deepEqual(plan.toPushRemotely, []);
  assert.deepEqual(
    plan.toConfirmGuestDrafts.map((d) => d.id),
    [guestDraft.id]
  );
});
