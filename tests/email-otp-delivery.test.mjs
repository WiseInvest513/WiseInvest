import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import ts from "typescript";

const require = createRequire(import.meta.url);
function load(path, { overrides = {}, env = {}, log = () => {} } = {}) {
  const source = readFileSync(new URL("../" + path, import.meta.url), "utf8");
  const compiled = ts.transpileModule(source, { compilerOptions: {
    module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true,
  } }).outputText;
  const module = { exports: {} };
  new Function("require", "module", "exports", "process", "console", compiled)(
    name => Object.hasOwn(overrides, name) ? overrides[name] : require(name),
    module,
    module.exports,
    { env },
    { info: log },
  );
  return module.exports;
}

test("mock account previews require an explicit development flag and stay disabled in production", () => {
  for (const [env, expected] of [
    [{ NODE_ENV: "development" }, false],
    [{ NODE_ENV: "development", WISE_DEV_PREVIEW: "1" }, true],
    [{ NODE_ENV: "production", WISE_DEV_PREVIEW: "1" }, false],
  ]) {
    const { isDevPreviewEnabled } = load("lib/identity/dev-preview.ts", { env });
    assert.equal(isDevPreviewEnabled(), expected);
  }
});

test("an OTP returned by a debug adapter never appears in the public response", async () => {
  const { POST } = load("app/api/auth/email-otp/request/route.ts", {
    overrides: { "@/lib/email/otp": { requestEmailOtp: async () => ({ sent: false, devCode: "fixture-only" }) } },
  });
  const result = await POST(new Request("https://example.invalid/api/auth/email-otp/request", {
    method: "POST",
    body: JSON.stringify({ email: "fixture@example.invalid" }),
  }));
  assert.deepEqual(await result.json(), { ok: true, sent: false });
});

test("email OTP rejects missing delivery configuration before saving, except in explicit local preview", async () => {
  for (const local of [false, true]) {
    const writes = [];
    const logs = [];
    const { requestEmailOtp } = load("lib/email/otp.ts", {
      overrides: {
        "@/lib/identity/dev-preview": { isDevPreviewEnabled: () => local },
        "@/lib/prisma": {
          isDatabaseConfigured: () => true,
          getPrisma: () => ({ emailOtp: { count: async () => 0, create: async ({ data }) => { writes.push(data); } } }),
        },
      },
      env: { NODE_ENV: local ? "development" : "production" },
      log: message => logs.push(message),
    });
    if (local) {
      assert.deepEqual(await requestEmailOtp("fixture@example.invalid"), { sent: false });
      assert.equal(writes.length, 1);
      assert.match(writes[0].codeHash, /^[a-f0-9]{64}$/);
      assert.equal(logs.length, 1);
    } else {
      await assert.rejects(requestEmailOtp("fixture@example.invalid"), /RESEND_API_KEY/);
      assert.deepEqual(writes, []);
      assert.deepEqual(logs, []);
    }
  }
});
