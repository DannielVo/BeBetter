import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import ts from "typescript";

const require = createRequire(import.meta.url);
const frontendRoot = path.resolve(import.meta.dirname, "..");

function loadTsModule(relativePath, mocks = {}) {
  const fullPath = path.join(frontendRoot, relativePath);
  const source = fs.readFileSync(fullPath, "utf8");
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
    },
  }).outputText;

  const mod = { exports: {} };
  const customRequire = (specifier) => {
    if (specifier in mocks) {
      return mocks[specifier];
    }
    return require(specifier);
  };
  const fn = new Function("exports", "require", "module", transpiled);
  fn(mod.exports, customRequire, mod);
  return mod.exports;
}

const apiModule = loadTsModule("lib/api.ts");
const authService = loadTsModule("services/authService.ts", {
  "@/lib/api": apiModule,
});

const VALID_USER = {
  id: "550e8400-e29b-41d4-a716-446655440000",
  clerk_user_id: "user_clerk_123",
  created_at: "2027-01-01T15:00:00Z",
  updated_at: "2027-01-01T15:00:00Z",
};

test("syncCurrentUser sends POST /auth/me with Bearer token and validates LocalUser", async () => {
  process.env.NEXT_PUBLIC_API_BASE_URL = "http://localhost:8000/api/v1";
  const calls = [];
  global.fetch = async (url, init) => {
    calls.push({ url, init });
    return new Response(JSON.stringify(VALID_USER), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  };

  const controller = new AbortController();
  const result = await authService.syncCurrentUser(
    async () => "clerk-jwt-token",
    "user_clerk_123",
    controller.signal,
  );

  assert.deepEqual(result, VALID_USER);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "http://localhost:8000/api/v1/auth/me");
  assert.equal(calls[0].init.method, "POST");
  assert.equal(calls[0].init.body, undefined);
  assert.equal(calls[0].init.signal, controller.signal);
  assert.equal(
    calls[0].init.headers.get("Authorization"),
    "Bearer clerk-jwt-token",
  );
});

test("validateLocalUserResponse rejects malformed payloads and identity mismatches", () => {
  for (const invalidPayload of [
    null,
    [],
    "string",
    {},
    { ...VALID_USER, id: "" },
    { ...VALID_USER, clerk_user_id: "" },
    { ...VALID_USER, created_at: null },
    { ...VALID_USER, updated_at: 123 },
    { ...VALID_USER, clerk_user_id: "user_other_999" },
  ]) {
    assert.throws(
      () =>
        authService.validateLocalUserResponse(
          invalidPayload,
          "user_clerk_123",
        ),
      (err) => err instanceof apiModule.ApiError,
    );
  }
});

test("syncCurrentUser maps HTTP failures safely and propagates intentional AbortError", async () => {
  process.env.NEXT_PUBLIC_API_BASE_URL = "http://localhost:8000/api/v1";

  global.fetch = async () => new Response("internal stack trace", { status: 503 });
  await assert.rejects(
    () => authService.syncCurrentUser(async () => "jwt", "user_clerk_123"),
    (err) => {
      assert.ok(err instanceof apiModule.ApiError);
      assert.equal(
        authService.getUserSyncErrorMessage(err, false),
        "The server is temporarily unavailable. Please try again in a moment.",
      );
      return true;
    },
  );

  global.fetch = async () => new Response("unauthorized", { status: 401 });
  await assert.rejects(
    () => authService.syncCurrentUser(async () => "jwt", "user_clerk_123"),
    (err) => {
      assert.ok(err instanceof apiModule.ApiError);
      assert.equal(
        authService.getUserSyncErrorMessage(err, false),
        "Your session could not be verified. Please try again or sign out.",
      );
      return true;
    },
  );

  assert.equal(
    authService.getUserSyncErrorMessage(new Error("aborted"), true),
    "Account setup timed out. Please try again.",
  );
  assert.equal(
    authService.getUserSyncErrorMessage(new apiModule.ApiError("raw", 500), false),
    "Something went wrong. Please try again.",
  );

  global.fetch = async (_url, init) => {
    assert.ok(init.signal.aborted);
    throw new DOMException("Aborted", "AbortError");
  };
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(
    () =>
      authService.syncCurrentUser(
        async () => "jwt",
        "user_clerk_123",
        controller.signal,
      ),
    (err) => err instanceof DOMException && err.name === "AbortError",
  );
});
