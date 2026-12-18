import test from "node:test";
import assert from "node:assert/strict";
import { normalizeRichTextContent, sanitizeRichTextHtml } from "../src/lib/richText";
import { normalizeImportedResumePayload } from "../src/utils/resumeJsonImport";
import { toRichHtml } from "../src/mcp/resumeTransform";
import { createAuthStore, sanitizeReturnTo } from "../src/store/useAuthStore";
import { CloudApiError, DEFAULT_ENTITLEMENT } from "../src/lib/cloud/client";
import { runAtsAudit } from "../src/lib/atsAudit";
import { blankResumeState, blankResumeStateEn } from "../src/config/initialResumeData";
import { DEFAULT_TEMPLATES } from "../src/config";
import { useResumeStore } from "../src/store/useResumeStore";
import type { PersistStorage, StorageValue } from "zustand/middleware";
import type { PersistedAuthData } from "../src/store/useAuthStore";

function createMemoryAuthStorage(): PersistStorage<PersistedAuthData> {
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

test("HTML sanitizer strips XSS payloads across richText, MCP toRichHtml, and JSON import", () => {
  const malicious =
    '<p>Hello</p><img src="x" onerror="alert(1)"><script>fetch("https://evil.test")</script><a href="javascript:alert(2)" onclick="alert(3)">click</a>';
  const sanitized = sanitizeRichTextHtml(malicious);
  assert.ok(!sanitized.includes("<script"));
  assert.ok(!sanitized.includes("onerror"));
  assert.ok(!sanitized.includes("onclick"));
  assert.ok(!sanitized.includes("javascript:"));
  assert.ok(sanitized.includes("<p>Hello</p>"));
  assert.ok(sanitized.includes("<a>click</a>"));

  const rendered = normalizeRichTextContent(malicious);
  assert.ok(!rendered.includes("<img"));
  assert.ok(!rendered.includes("onerror"));
  assert.ok(!rendered.includes("javascript:"));

  const mcpHtml = toRichHtml(malicious);
  assert.ok(!mcpHtml.includes("<img"));
  assert.ok(!mcpHtml.includes("<script"));
  assert.ok(!mcpHtml.includes("javascript:"));

  const imported = normalizeImportedResumePayload(
    {
      title: "Test",
      basic: { name: "Alice" },
      skillContent: malicious,
      experience: [{ id: "1", company: "Acme", position: "Eng", date: "2024", details: malicious }],
      customData: {
        __proto__: [{ id: "p", title: "pollute" }],
        awards: [{ id: "a", title: "Award", description: malicious }],
      },
    },
    { allowEmpty: true }
  );
  assert.ok(!imported.skillContent.includes("onerror"));
  assert.ok(!imported.experience[0].details.includes("<script"));
  assert.ok(!imported.customData.awards[0].description.includes("javascript:"));
  assert.equal(Object.prototype.hasOwnProperty.call(imported.customData, "__proto__"), false);
});

test("Auth refresh preserves session on offline/5xx errors, clears on 401, and prevents signOut race", async () => {
  let mode: "offline" | "unauthorized" | "slowSuccess" = "offline";
  const store = createAuthStore({
    getConfig: () => ({ baseUrl: "https://api.resume.zijingling.cn" }),
    storage: createMemoryAuthStorage(),
    fetcher: (async (url: RequestInfo | URL) => {
      const urlStr = String(url);
      if (urlStr.endsWith("/api/auth/refresh")) {
        if (mode === "offline") {
          throw new TypeError("Failed to fetch");
        }
        if (mode === "unauthorized") {
          return new Response(
            JSON.stringify({ code: "invalid_grant", message: "Refresh expired" }),
            { status: 401, headers: { "Content-Type": "application/json" } }
          );
        }
        await new Promise((r) => setTimeout(r, 30));
        return new Response(
          JSON.stringify({
            access_token: "resurrected-token",
            refresh_token: "refresh-2",
            expires_in: 3600,
            user: { id: "user-1" },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response("", { status: 204 });
    }) as typeof fetch,
  });

  const expiringSession = {
    accessToken: "access-expiring",
    refreshToken: "refresh-1",
    expiresAt: Math.floor(Date.now() / 1000) + 10,
    user: { id: "user-1" },
  };
  store.getState().setSessionAndEntitlement(expiringSession, DEFAULT_ENTITLEMENT);

  // Offline network failure must NOT log the user out
  mode = "offline";
  const tokenOffline = await store.getState().getValidAccessToken();
  assert.equal(tokenOffline, null);
  assert.equal(store.getState().session?.user.id, "user-1");

  // signOut() while slow refresh is in flight must NOT resurrect session
  mode = "slowSuccess";
  const refreshInFlight = store.getState().getValidAccessToken();
  await store.getState().signOut();
  await refreshInFlight;
  assert.equal(store.getState().session, null);

  // Explicit 401 rejection on refresh clears session
  mode = "unauthorized";
  store.getState().setSessionAndEntitlement(expiringSession, DEFAULT_ENTITLEMENT);
  const tokenUnauth = await store.getState().getValidAccessToken();
  assert.equal(tokenUnauth, null);
  assert.equal(store.getState().session, null);

  assert.equal(sanitizeReturnTo("/app/dashboard/pro"), "/app/dashboard/pro");
  assert.equal(sanitizeReturnTo("//evil.com"), "/app/dashboard/settings");
  assert.equal(sanitizeReturnTo("/\\evil.com"), "/app/dashboard/settings");
  assert.equal(sanitizeReturnTo("https://evil.com"), "/app/dashboard/settings");
});

test("setActiveSection does not bump updatedAt and ATS handles C++/C# and CJK JDs", () => {
  const resumeId = useResumeStore.getState().createResume("classic", true);
  const before = useResumeStore.getState().resumes[resumeId];
  assert.ok(before);
  const initialUpdatedAt = before.updatedAt;

  useResumeStore.getState().setActiveSection("experience");
  const after = useResumeStore.getState().resumes[resumeId];
  assert.equal(after.activeSection, "experience");
  assert.equal(after.updatedAt, initialUpdatedAt);

  useResumeStore.getState().deleteResume(after);

  // Verify `c` in JD does not match `C++`
  const classic = DEFAULT_TEMPLATES.find((t) => t.id === "classic");
  const cppResume = {
    ...blankResumeStateEn,
    basic: {
      ...blankResumeStateEn.basic,
      email: "a@b.com",
      phone: "123",
      location: "Austin",
    },
    skillContent: "<p>C++, C#, TypeScript</p>",
  };
  const auditCpp = runAtsAudit(cppResume, classic, "Requires C and R programming");
  assert.ok(auditCpp.missingKeywords.includes("C"));
  assert.ok(auditCpp.missingKeywords.includes("R"));

  // Verify CJK JD extracts CJK keywords
  const zhResume = {
    ...blankResumeState,
    basic: { ...blankResumeState.basic, email: "a@b.cn", phone: "13800138000", location: "上海" },
    skillContent: "<p>熟悉前端架构与性能优化</p>",
  };
  const auditZh = runAtsAudit(zhResume, classic, "岗位职责：负责前端架构设计与性能优化。");
  assert.ok(auditZh.matchedKeywords.length + auditZh.missingKeywords.length > 0);
  void CloudApiError;
});
