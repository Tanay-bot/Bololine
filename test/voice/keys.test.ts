import { describe, expect, it } from "vitest";
import {
  cleanToken,
  ElevenLabsKeyRing,
  KEY_COOLDOWN_MS,
  parseApiKeys,
  redactKeyMaterial,
} from "../../src/lib/voice/keys";
import { VoiceApiError, VoiceConfigError } from "../../src/lib/voice/types";
import { fakeFetch, jsonResponse, pathOf, type FetchCall } from "./fetch-fake";

const ENTRY_URL = "https://api.elevenlabs.io/v1/user";

function makeRing(
  handler: (call: FetchCall, index: number) => Response | Promise<Response>,
  options: { keys?: string; now?: () => number; cooldownMs?: number } = {},
) {
  const fake = fakeFetch(handler);
  const warnings: string[] = [];
  const ring = new ElevenLabsKeyRing({
    keys: parseApiKeys({ ELEVENLABS_API_KEYS: options.keys ?? "a:sk_aaa,b:sk_bbb,c:sk_ccc" }),
    fetchImpl: fake.fetchImpl,
    now: options.now ?? (() => 1_000),
    cooldownMs: options.cooldownMs ?? KEY_COOLDOWN_MS,
    logger: { warn: (...args: unknown[]) => warnings.push(args.map(String).join(" ")) },
  });
  return { ring, calls: fake.calls, warnings };
}

describe("cleanToken", () => {
  it("strips whitespace, angle brackets and quotes around a pasted key", () => {
    expect(cleanToken("  sk_abc123  ")).toBe("sk_abc123");
    expect(cleanToken("<sk_abc123>")).toBe("sk_abc123");
    expect(cleanToken(" <sk_abc123 > ")).toBe("sk_abc123");
    expect(cleanToken('"sk_abc123"')).toBe("sk_abc123");
    expect(cleanToken("'sk_abc123'")).toBe("sk_abc123");
    expect(cleanToken("sk_abc123")).toBe("sk_abc123");
  });
});

describe("parseApiKeys", () => {
  it("parses labelled keys the team pasted wrapped in angle brackets", () => {
    const keys = parseApiKeys({
      ELEVENLABS_API_KEYS:
        "key1:<sk_111>, key2:<sk_222 >,key3:sk_333,key4:\"sk_444\",key5:<sk_555>",
    });
    expect(keys).toEqual([
      { label: "key1", key: "sk_111" },
      { label: "key2", key: "sk_222" },
      { label: "key3", key: "sk_333" },
      { label: "key4", key: "sk_444" },
      { label: "key5", key: "sk_555" },
    ]);
  });

  it("gives bare keys positional labels", () => {
    const keys = parseApiKeys({ ELEVENLABS_API_KEYS: "sk_aaa, sk_bbb" });
    expect(keys).toEqual([
      { label: "key1", key: "sk_aaa" },
      { label: "key2", key: "sk_bbb" },
    ]);
  });

  it("accepts a single ELEVENLABS_API_KEY", () => {
    expect(parseApiKeys({ ELEVENLABS_API_KEY: " sk_single " })).toEqual([
      { label: "key1", key: "sk_single" },
    ]);
  });

  it("prefers ELEVENLABS_API_KEYS when both are set", () => {
    const keys = parseApiKeys({
      ELEVENLABS_API_KEYS: "one:sk_one,two:sk_two",
      ELEVENLABS_API_KEY: "sk_single",
    });
    expect(keys.map((k) => k.label)).toEqual(["one", "two"]);
  });

  it("throws a clear error with no key material when keys are missing", () => {
    expect(() => parseApiKeys({})).toThrow(VoiceConfigError);
    expect(() => parseApiKeys({})).toThrow(/ELEVENLABS_API_KEYS/);
    expect(() => parseApiKeys({ ELEVENLABS_API_KEYS: " , , " })).toThrow(VoiceConfigError);
  });

  it("rejects duplicate labels and empty key values", () => {
    expect(() => parseApiKeys({ ELEVENLABS_API_KEYS: "dup:sk_1,dup:sk_2" })).toThrow(
      /Duplicate ElevenLabs key label "dup"/,
    );
    expect(() => parseApiKeys({ ELEVENLABS_API_KEYS: "key1:sk_1,key2:" })).toThrow(
      /ElevenLabs key "key2" has no key value/,
    );
  });
});

describe("redactKeyMaterial", () => {
  it("replaces key values with [redacted]", () => {
    const keys = [{ label: "a", key: "sk_secret_alpha" }];
    expect(redactKeyMaterial("error for sk_secret_alpha and sk_secret_alpha", keys)).toBe(
      "error for [redacted] and [redacted]",
    );
  });
});

describe("ElevenLabsKeyRing", () => {
  it("uses keys in turn (round-robin)", async () => {
    const { ring, calls } = makeRing(() => jsonResponse(200, { ok: true }));
    const labels: string[] = [];
    for (let i = 0; i < 4; i++) {
      const result = await ring.requestJson(ENTRY_URL);
      labels.push(result.keyLabel);
    }
    expect(labels).toEqual(["a", "b", "c", "a"]);
    expect(calls.map((c) => c.headers["xi-api-key"])).toEqual([
      "sk_aaa",
      "sk_bbb",
      "sk_ccc",
      "sk_aaa",
    ]);
    expect(calls.every((c) => pathOf(c.url) === "/v1/user")).toBe(true);
  });

  it("retries the next key after 401 and rests the failed key", async () => {
    const { ring, calls, warnings } = makeRing((call) =>
      call.headers["xi-api-key"] === "sk_aaa"
        ? jsonResponse(401, { detail: { message: "Invalid API key" } })
        : jsonResponse(200, { ok: true }),
    );
    const first = await ring.requestJson(ENTRY_URL);
    expect(first.keyLabel).toBe("b");
    expect(first.data).toEqual({ ok: true });
    expect(calls.map((c) => c.headers["xi-api-key"])).toEqual(["sk_aaa", "sk_bbb"]);
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain("key a failed (HTTP 401)");
    expect(warnings[0]).not.toContain("sk_aaa");

    // The next request starts after the key that succeeded.
    const second = await ring.requestJson(ENTRY_URL);
    expect(second.keyLabel).toBe("c");
  });

  it("retries on 403 and 429 and skips a resting key until the cooldown ends", async () => {
    let time = 1_000;
    const { ring, calls } = makeRing(
      (call) =>
        call.headers["xi-api-key"] === "sk_aaa" && time < 60_000
          ? jsonResponse(429, { detail: "rate limited" })
          : jsonResponse(200, { ok: true }),
      { now: () => time },
    );

    // a -> 429, rests; b succeeds.
    const r1 = await ring.requestJson(ENTRY_URL);
    expect(r1.keyLabel).toBe("b");

    // c next.
    const r2 = await ring.requestJson(ENTRY_URL);
    expect(r2.keyLabel).toBe("c");

    // Pointer is back at a, but a is resting: b is used.
    const r3 = await ring.requestJson(ENTRY_URL);
    expect(r3.keyLabel).toBe("b");

    // After the cooldown a is usable again (after c).
    time = 1_000 + KEY_COOLDOWN_MS + 1;
    const r4 = await ring.requestJson(ENTRY_URL);
    expect(r4.keyLabel).toBe("c");
    const r5 = await ring.requestJson(ENTRY_URL);
    expect(r5.keyLabel).toBe("a");

    expect(calls.map((c) => c.headers["xi-api-key"])).toEqual([
      "sk_aaa", // 429 on request 1
      "sk_bbb", // success
      "sk_ccc", // request 2
      "sk_bbb", // request 3 (a resting)
      "sk_ccc", // request 4
      "sk_aaa", // request 5 (a recovered)
    ]);
  });

  it("falls through to later keys when 403 happens", async () => {
    const { ring, calls } = makeRing((call) =>
      call.headers["xi-api-key"] === "sk_aaa"
        ? jsonResponse(403, { detail: "forbidden" })
        : call.headers["xi-api-key"] === "sk_bbb"
          ? jsonResponse(403, { detail: "forbidden" })
          : jsonResponse(200, { ok: true }),
    );
    const result = await ring.requestJson(ENTRY_URL);
    expect(result.keyLabel).toBe("c");
    expect(calls).toHaveLength(3);
  });

  it("fails over with all keys resting when necessary", async () => {
    let time = 1_000;
    let aShouldFail = true;
    const { ring, calls } = makeRing(
      () => (aShouldFail ? jsonResponse(401, { detail: "bad" }) : jsonResponse(200, { ok: true })),
      { now: () => time },
    );
    await expect(ring.requestJson(ENTRY_URL)).rejects.toBeInstanceOf(VoiceApiError);
    // All three are resting now; a later call still tries them in order.
    aShouldFail = false;
    time += 1_000;
    const result = await ring.requestJson(ENTRY_URL);
    expect(result.keyLabel).toBe("a");
    expect(calls).toHaveLength(4);
  });

  it("fails over on 402 (out of credits) to a key whose account still has credits", async () => {
    const { ring, calls, warnings } = makeRing((call) =>
      call.headers["xi-api-key"] === "sk_aaa"
        ? jsonResponse(402, { detail: { message: "Not enough credits" } })
        : jsonResponse(200, { ok: true }),
    );
    const result = await ring.requestJson(ENTRY_URL);
    expect(result.keyLabel).toBe("b");
    expect(calls.map((c) => c.headers["xi-api-key"])).toEqual(["sk_aaa", "sk_bbb"]);
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain("key a failed (HTTP 402)");
  });

  it("tries every key when all return 402, then throws the credits error", async () => {
    const { ring, calls, warnings } = makeRing(() =>
      jsonResponse(402, { detail: { message: "Not enough credits" } }),
    );
    await expect(ring.requestJson(ENTRY_URL)).rejects.toMatchObject({
      name: "VoiceApiError",
      status: 402,
      keyLabel: "c",
    });
    expect(calls).toHaveLength(3);
    expect(warnings).toHaveLength(3);
  });

  it("does not retry another key on other errors (500)", async () => {
    const { ring, calls } = makeRing(() => jsonResponse(500, { detail: "server error" }));
    await expect(ring.requestJson(ENTRY_URL)).rejects.toMatchObject({ status: 500 });
    expect(calls).toHaveLength(1);
  });

  it("uses only the pinned key and leaves round-robin untouched", async () => {
    const seen: string[] = [];
    const { ring, calls } = makeRing((call) => {
      seen.push(call.headers["xi-api-key"]);
      return jsonResponse(200, { ok: true });
    });
    const pinned = await ring.requestJson(ENTRY_URL, { pinnedLabel: "b" });
    expect(pinned.keyLabel).toBe("b");
    expect(seen).toEqual(["sk_bbb"]);

    // The regular rotation still starts at a.
    const next = await ring.requestJson(ENTRY_URL);
    expect(next.keyLabel).toBe("a");
    expect(calls).toHaveLength(2);
  });

  it("does not fail over from a failing pinned key", async () => {
    const { ring, calls } = makeRing((call) =>
      jsonResponse(call.headers["xi-api-key"] === "sk_bbb" ? 429 : 200, { ok: true }),
    );
    await expect(
      ring.requestJson(ENTRY_URL, { pinnedLabel: "b" }),
    ).rejects.toMatchObject({ status: 429, keyLabel: "b" });
    expect(calls).toHaveLength(1);
    expect(calls[0].headers["xi-api-key"]).toBe("sk_bbb");
  });

  it("throws a clear error when the pinned label is not configured", async () => {
    const { ring, calls } = makeRing(() => jsonResponse(200, { ok: true }));
    await expect(ring.requestJson(ENTRY_URL, { pinnedLabel: "nope" })).rejects.toThrow(
      /key label "nope" is not in ELEVENLABS_API_KEYS/,
    );
    expect(calls).toHaveLength(0);
  });

  it("never leaks key material in logs or errors, even when the API echoes a key", async () => {
    const secrets = ["sk_secret_alpha", "sk_secret_beta", "sk_secret_gamma"];
    const logged: string[] = [];
    const errors: Error[] = [];

    const scenarios: Array<(call: FetchCall) => Response> = [
      // Echoes the key in the error body.
      (call) =>
        call.headers["xi-api-key"] === secrets[0]
          ? jsonResponse(401, { detail: `Invalid API key ${secrets[0]}` })
          : jsonResponse(200, { ok: true }),
      // All keys fail.
      (call) => jsonResponse(429, { detail: `slow down ${call.headers["xi-api-key"]}` }),
      // Out of credits, with the key echoed.
      (call) => jsonResponse(402, { detail: { message: `no credits for ${call.headers["xi-api-key"]}` } }),
    ];

    for (const handler of scenarios) {
      const fake = fakeFetch(handler);
      const ring = new ElevenLabsKeyRing({
        keys: parseApiKeys({
          ELEVENLABS_API_KEYS: `a:${secrets[0]},b:${secrets[1]},c:${secrets[2]}`,
        }),
        fetchImpl: fake.fetchImpl,
        logger: { warn: (...args: unknown[]) => logged.push(args.map(String).join(" ")) },
      });
      try {
        await ring.requestJson(ENTRY_URL);
      } catch (err) {
        errors.push(err as Error);
      }
    }

    // Network failure whose message contains a key.
    const networkRing = new ElevenLabsKeyRing({
      keys: parseApiKeys({ ELEVENLABS_API_KEYS: `a:${secrets[0]}` }),
      fetchImpl: (async () => {
        throw new Error(`socket closed while sending ${secrets[0]}`);
      }) as typeof fetch,
      logger: { warn: (...args: unknown[]) => logged.push(args.map(String).join(" ")) },
    });
    try {
      await networkRing.requestJson(ENTRY_URL);
    } catch (err) {
      errors.push(err as Error);
    }

    expect(errors.length).toBe(3);
    const everything = [...logged, ...errors.map((e) => `${e.message} ${JSON.stringify(e)}`)].join("\n");
    for (const secret of secrets) expect(everything).not.toContain(secret);
    expect(everything).toContain("[redacted]");
  });
});
