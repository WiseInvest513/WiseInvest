import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import ts from "typescript";

const require = createRequire(import.meta.url);
function load(file, mocks = {}) {
  const module = { exports: {} };
  const source = readFileSync(new URL(`../app/login/${file}`, import.meta.url), "utf8");
  const compiled = ts.transpileModule(source, { compilerOptions: {
    module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022, esModuleInterop: true,
  } }).outputText;
  new Function("require", "module", "exports", compiled)(name => Object.hasOwn(mocks, name) ? mocks[name] : require(name), module, module.exports);
  return module.exports;
}

const { getLoginDestination } = load("login-destination.ts");
test("login retains internal article, series, repeated query and chapter context", () => {
  for (const destination of ["/account", "/articles/crypto/first-spot-trade?series=crypto&stage=2&tag=a&tag=b#h-3", "/oauth/authorize?client_id=wise&redirect_uri=https%3A%2F%2Fexample.com%2Fcallback&state=abc"]) {
    assert.equal(getLoginDestination(destination), destination);
  }
});

test("login refuses external and browser-normalized network-path redirects", () => {
  for (const destination of [undefined, null, [], "/", "https://example.com", "//example.com", "/\\example.com", "/\t/example.com", "/\n/example.com", "javascript:alert(1)", " /account"]) {
    assert.equal(getLoginDestination(destination), destination === "/" ? "/" : "/account");
  }
});

function formHarness(overrides = {}) {
  const state = { values: [], index: 0, pending: false, calls: [], navigations: [], refreshed: 0, notified: 0, result: { ok: true }, failure: null, tasks: [] };
  const hooks = {
    useState(initial) {
      const index = state.index++;
      if (!(index in state.values)) state.values[index] = initial;
      return [state.values[index], value => { state.values[index] = value; }];
    },
    useTransition() {
      return [state.pending, action => {
        state.pending = true;
        state.tasks.push(Promise.resolve().then(action).finally(() => { state.pending = false; }));
      }];
    },
  };
  const { LoginForm } = load("login-form.tsx", {
    react: hooks,
    "next/link": { __esModule: true, default: "a" },
    "next/image": { __esModule: true, default: "img" },
    "lucide-react": { ArrowRight: "arrow-icon", Loader2: "loader-icon", LockKeyhole: "lock-icon" },
    "./login.module.css": { __esModule: true, default: {} },
    "@/components/ui/button": { Button: "button" },
    "@/components/ui/input": { Input: "input" },
    "@/components/ui/password-input": { PasswordInput: "password-input" },
    "@/lib/auth/nav-session-client": { notifyNavSessionChanged: () => { state.notified++; } },
    "next/navigation": { useRouter: () => ({ push: href => state.navigations.push(href), refresh: () => { state.refreshed++; } }) },
    "next-auth/react": { async signIn(...args) { state.calls.push(args); if (state.failure) throw state.failure; return state.result; } },
  });
  const props = { callbackUrl: "/articles/crypto/first-spot-trade?series=crypto&stage=2#h-3", databaseConfigured: true, googleEnabled: true, githubEnabled: true, ...overrides };
  function elements() {
    state.index = 0;
    const found = [];
    function walk(node) { if (!node || typeof node !== "object") return; if (Array.isArray(node)) return node.forEach(walk); found.push(node); walk(node.props?.children); }
    walk(LoginForm(props));
    return found;
  }
  function find(type, predicate = () => true) { return elements().find(el => el.type === type && predicate(el.props)); }
  function fill() {
    find("input").props.onChange({ target: { value: " login-test@example.invalid " } });
    find("password-input").props.onChange({ target: { value: "test-only-password" } });
  }
  return { state, props, elements, find, fill, settle: () => Promise.all(state.tasks) };
}

test("email form submits on its form event and preserves the successful return destination", async () => {
  const h = formHarness();
  assert.equal(h.find("button", p => p.type === "submit").props.disabled, true);
  h.fill();
  assert.equal(h.find("button", p => p.type === "submit").props.disabled, false);
  let prevented = false;
  h.find("form").props.onSubmit({ preventDefault() { prevented = true; } });
  assert.equal(h.find("button", p => p.type === "submit").props.disabled, true);
  await h.settle();
  assert.equal(prevented, true);
  assert.deepEqual(h.state.calls, [["password", { email: "login-test@example.invalid", password: "test-only-password", redirect: false, callbackUrl: h.props.callbackUrl }]]);
  assert.deepEqual(h.state.navigations, [h.props.callbackUrl]);
  assert.equal(h.state.notified, 1);
  assert.equal(h.state.refreshed, 1);
});

test("invalid credentials, empty responses and network errors do not navigate or update sessions", async () => {
  for (const scenario of ["credentials", "empty", "network"]) {
    const h = formHarness();
    if (scenario === "credentials") h.state.result = { error: "CredentialsSignin" };
    if (scenario === "empty") h.state.result = undefined;
    if (scenario === "network") h.state.failure = new Error("offline");
    h.fill(); h.find("form").props.onSubmit({ preventDefault() {} }); await h.settle();
    assert.equal(h.state.navigations.length, 0);
    assert.equal(h.state.notified, 0);
    assert.ok(h.find("p", p => p.role === "alert"));
    assert.equal(h.find("button", p => p.type === "submit").props.disabled, false);
  }
});

test("Google and GitHub preserve callbackUrl; reset and register links preserve query and hash", async () => {
  for (const [provider, text] of [["google", "Google 登录"], ["github", "GitHub 登录"]]) {
    const h = formHarness();
    h.find("button", p => p.children.includes(text)).props.onClick();
    await h.settle();
    assert.deepEqual(h.state.calls, [[provider, { callbackUrl: h.props.callbackUrl }]]);
    for (const route of ["/register", "/reset-password"]) {
      const link = h.find("a", p => p.href.startsWith(route));
      assert.equal(new URL(link.props.href, "https://example.invalid").searchParams.get("callbackUrl"), h.props.callbackUrl);
    }
  }
});

test("unavailable database/providers remain disabled and OAuth failure stays recoverable", async () => {
  const disabled = formHarness({ databaseConfigured: false });
  assert.ok(disabled.elements().filter(el => el.type === "button").every(el => el.props.disabled));
  disabled.fill(); disabled.find("form").props.onSubmit({ preventDefault() {} }); await disabled.settle();
  assert.equal(disabled.state.calls.length, 0);
  const unavailable = formHarness({ googleEnabled: false });
  assert.equal(unavailable.find("button", p => p.children.includes("Google 登录")).props.disabled, true);
  const failure = formHarness();
  failure.state.failure = new Error("offline");
  failure.find("button", p => p.children.includes("Google 登录")).props.onClick(); await failure.settle();
  assert.ok(failure.find("p", p => p.role === "alert"));
  assert.equal(failure.find("button", p => p.children.includes("Google 登录")).props.disabled, false);
});
