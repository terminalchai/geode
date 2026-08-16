import assert from "node:assert/strict";
import { test } from "node:test";
import type { HeadResult, StorageClient } from "../storage/storage.ts";
import { fakeStorage } from "./fake.ts";
import { MANIFEST_KEY } from "./plan.ts";
import { manifestUnchanged, shouldProbe } from "./probe.ts";

function storageWithHead(result: HeadResult, seen: string[]): StorageClient {
  const { storage } = fakeStorage();
  storage.headObject = async (key) => {
    seen.push(key);
    return result;
  };

  return storage;
}

test("manifestUnchanged: only a successful matching ETag rules out a full pass", async () => {
  const cases: { name: string; head: HeadResult; want: boolean }[] = [
    {
      name: "matching manifest",
      head: { ok: true, status: "ok", message: "", etag: '"v2"' },
      want: true,
    },
    {
      name: "changed manifest",
      head: { ok: true, status: "ok", message: "", etag: '"v3"' },
      want: false,
    },
    {
      name: "missing ETag",
      head: { ok: true, status: "ok", message: "", etag: null },
      want: false,
    },
    {
      name: "failed HEAD",
      head: { ok: false, status: "network", message: "offline", etag: null },
      want: false,
    },
  ];

  for (const c of cases) {
    const seen: string[] = [];
    const unchanged = await manifestUnchanged(storageWithHead(c.head, seen), '"v2"');

    assert.equal(unchanged, c.want, c.name);
    assert.deepEqual(seen, [MANIFEST_KEY], c.name);
  }
});

test("shouldProbe: only idle focus and poll passes may take the manifest shortcut", () => {
  assert.equal(shouldProbe("poll", false), true);
  assert.equal(shouldProbe("focus", false), true);
  assert.equal(shouldProbe("poll", true), false);

  for (const trigger of ["startup", "local", "reconcile", "retry", "manual"] as const) {
    assert.equal(shouldProbe(trigger, false), false, trigger);
  }
});
