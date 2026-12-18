import test from "node:test";
import assert from "node:assert/strict";
import { migrateDeepSeekSettings } from "../src/store/useAIConfigStore";
import {
  buildApiUrl,
  buildImageProxyUrl,
  getApiBaseUrl,
} from "../src/lib/api-config";

test("migrateDeepSeekSettings preserves DeepSeek key from legacy v2 store", () => {
  const migrated = migrateDeepSeekSettings({
    models: [
      { id: "builtin:openai:gpt-5", provider: "openai", apiKey: "sk-openai" },
      { id: "builtin:deepseek:deepseek-flash", provider: "deepseek", apiKey: "sk-ds-legacy" },
    ],
  });
  assert.deepEqual(migrated, { deepseekApiKey: "sk-ds-legacy" });
});

test("buildApiUrl and buildImageProxyUrl respect VITE_API_BASE_URL and avoid double wrapping", () => {
  const prev = process.env.VITE_API_BASE_URL;
  try {
    delete process.env.VITE_API_BASE_URL;
    assert.equal(getApiBaseUrl(), "");
    assert.equal(buildApiUrl("/api/polish"), "/api/polish");
    assert.equal(
      buildImageProxyUrl("https://cdn.example.com/a.png"),
      "/api/proxy/image?url=https%3A%2F%2Fcdn.example.com%2Fa.png"
    );
    assert.equal(
      buildImageProxyUrl("/api/proxy/image?url=https%3A%2F%2Fcdn.example.com%2Fa.png"),
      "/api/proxy/image?url=https%3A%2F%2Fcdn.example.com%2Fa.png"
    );

    process.env.VITE_API_BASE_URL = "https://api.example.com/";
    assert.equal(getApiBaseUrl(), "https://api.example.com");
    assert.equal(buildApiUrl("/api/polish"), "https://api.example.com/api/polish");
    const wrapped = buildImageProxyUrl("https://cdn.example.com/a.png");
    assert.equal(
      wrapped,
      "https://api.example.com/api/proxy/image?url=https%3A%2F%2Fcdn.example.com%2Fa.png"
    );
    assert.equal(buildImageProxyUrl(wrapped), wrapped);
    assert.equal(buildImageProxyUrl("/avatar.webp"), "/avatar.webp");
  } finally {
    if (prev === undefined) delete process.env.VITE_API_BASE_URL;
    else process.env.VITE_API_BASE_URL = prev;
  }
});
