import test from "node:test";
import assert from "node:assert/strict";
import { createSchoolLogoSearch } from "../src/utils/schoolLogoSearch";

test("client cache normalizes queries, separates pages, expires and skips short inputs", async () => {
  let calls = 0;
  let clock = 0;
  const search = createSchoolLogoSearch((async url => {
    calls++;
    return Response.json({ schools: [], page: Number(new URL(String(url), "http://localhost").searchParams.get("page")), hasNext: false });
  }) as typeof fetch, () => clock);
  const signal = new AbortController().signal;
  await search("H", 1, signal);
  assert.equal(calls, 0);
  await search(" Harvard ", 1, signal);
  await search("harvard", 1, signal);
  assert.equal(calls, 1);
  await search("Harvard", 2, signal);
  assert.equal(calls, 2);
  clock = 5 * 60 * 1000 + 1;
  await search("Harvard", 1, signal);
  assert.equal(calls, 3);
  for (let i = 0; i < 41; i++) await search(`school ${i}`, 1, signal);
  const before = calls;
  await search("school 40", 1, signal);
  assert.equal(calls, before);
  await search("Harvard", 1, signal);
  assert.equal(calls, before + 1);
});

test("client failures can be retried, and canceled requests never populate its cache", async () => {
  let calls = 0;
  const controller = new AbortController();
  const search = createSchoolLogoSearch((async () => {
    calls++;
    if (calls === 1) return new Response(null, { status: 502 });
    if (calls === 2) controller.abort();
    return Response.json({ schools: [], page: 1, hasNext: false });
  }) as typeof fetch);
  await assert.rejects(search("Harvard", 1, new AbortController().signal));
  await assert.rejects(search("Harvard", 1, controller.signal));
  await search("Harvard", 1, new AbortController().signal);
  assert.equal(calls, 3);
});
