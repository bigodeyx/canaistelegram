import assert from "node:assert/strict";
import { readFile, mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { resolve, basename } from "node:path";

const variant = process.env.PERF_VARIANT;
assert.ok(["baseline", "menu", "fonts"].includes(variant));
const origin = "http://127.0.0.1:8080";
const api = "http://127.0.0.1:54321";
const pwRequire = createRequire(resolve(process.env.PW_DIR, "package.json"));
const { chromium } = pwRequire("playwright");
const out = resolve(process.env.PERF_OUTPUT);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ headless: true });
const failures = [];
const results = [];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const panelPath = /\/assets\/SideMenuPanel[-.][^/]+\.js(?:\?|$)/;
const fontHosts = new Set(["fonts.googleapis.com", "fonts.gstatic.com"]);
const fakeUser = { id: "00000000-0000-4000-8000-000000009999", aud: "authenticated", role: "authenticated", email: "fixture@example.invalid", app_metadata: {}, user_metadata: {}, created_at: "2025-01-01T00:00:00Z" };

async function contextFor({ mobile = true, slow = false, auth = false, failPanel = false, delayPanel = false } = {}) {
  const context = await browser.newContext({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile,
    locale: "pt-BR", timezoneId: "America/Sao_Paulo", serviceWorkers: "block",
  });
  let panelAttempts = 0;
  let closing = false;
  const forbidden = [], externalFonts = [], errors = [], panelRequests = [];
  const cors = { "access-control-allow-origin": origin, "access-control-allow-methods": "GET,HEAD,POST,OPTIONS", "access-control-allow-headers": "*", "access-control-expose-headers": "content-range" };
  await context.route("**/*", async route => {
    try {
    const req = route.request(), url = new URL(req.url());
    if (url.origin === origin) {
      if (url.pathname === "/og-default.png") return await route.fulfill({ status: 200, contentType: "image/png", body: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X2ZkAAAAASUVORK5CYII=", "base64") });
      if (panelPath.test(url.pathname)) {
        panelAttempts++;
        panelRequests.push(url.pathname);
        if (failPanel && panelAttempts === 1) return await route.abort("failed");
        if (delayPanel && panelAttempts === 1) await sleep(900);
      }
      return await route.continue();
    }
    if (url.origin === api) {
      if (req.method() === "OPTIONS") return await route.fulfill({ status: 204, headers: { ...cors, "access-control-allow-headers": req.headers()["access-control-request-headers"] || "*" } });
      if (url.pathname === "/rest/v1/user_roles" && req.method() === "GET") return await route.fulfill({ status: 200, headers: cors, json: null });
      if (url.pathname === "/auth/v1/user" && req.method() === "GET" && auth) return await route.fulfill({ status: 200, headers: cors, json: fakeUser });
      if (url.pathname === "/rest/v1/rpc/increment_channel_views" && req.method() === "POST") return await route.fulfill({ status: 200, headers: cors, json: null });
      if (req.method() === "GET" || req.method() === "HEAD" || (req.method() === "POST" && ["/rest/v1/rpc/get_public_homepage_snapshot", "/rest/v1/rpc/get_approved_directory_stats"].includes(url.pathname))) {
        // Read fixture bytes using Node fetch so closing a browser context cannot dispose an APIResponse.
        const headers = Object.fromEntries(Object.entries(req.headers()).filter(([key]) => ["accept", "content-type", "prefer", "range", "range-unit", "apikey", "authorization"].includes(key)));
        const response = await fetch(url, { method: req.method(), headers, body: req.method() === "POST" ? req.postData() : undefined, redirect: "manual" });
        const body = Buffer.from(await response.arrayBuffer());
        if (closing) return;
        return await route.fulfill({ status: response.status, body, headers: { ...Object.fromEntries(response.headers), ...cors } });
      }
      forbidden.push(req.method() + " " + url.pathname);
      return await route.abort("blockedbyclient");
    }
    if (url.protocol === "https:" && fontHosts.has(url.hostname) && ["stylesheet", "font"].includes(req.resourceType())) {
      externalFonts.push(url.hostname);
      // Baseline/menu may load only the public Google Fonts assets, never user data or tracking.
      return variant === "fonts" ? route.abort("blockedbyclient") : route.continue();
    }
    if (url.hostname === "www.googletagmanager.com" && req.resourceType() === "script") return await route.fulfill({ status: 200, contentType: "application/javascript", body: "/* tracking blocked in synthetic test */" });
    // Do not send any requests to production, Telegram, payment APIs or analytics.
    forbidden.push(url.origin);
    return await route.abort("blockedbyclient");
    } catch (error) {
      if (closing) return;
      errors.push("route handler: " + String(error));
      await route.abort("failed").catch(() => {});
    }
  });
  await context.addInitScript(({ auth, fakeUser }) => {
    window.__perf = { shifts: [], lcp: 0 };
    new PerformanceObserver(list => {
      for (const e of list.getEntries()) if (!e.hadRecentInput) window.__perf.shifts.push({ value: e.value, time: e.startTime });
    }).observe({ type: "layout-shift", buffered: true });
    new PerformanceObserver(list => {
      for (const e of list.getEntries()) window.__perf.lcp = e.startTime;
    }).observe({ type: "largest-contentful-paint", buffered: true });
    if (auth) {
      const encode = x => btoa(JSON.stringify(x)).replace(/=+$/g, "").replace(/\+/g, "-").replace(/\//g, "_");
      const exp = Math.floor(Date.now() / 1000) + 3600;
      // Synthetic session, never valid outside this fixture.
      const token = encode({ alg: "HS256", typ: "JWT" }) + "." + encode({ sub: fakeUser.id, exp, role: "authenticated", aud: "authenticated" }) + ".fixture";
      localStorage.setItem("sb-127-auth-token", JSON.stringify({ access_token: token, refresh_token: "fixture-only", expires_at: exp, expires_in: 3600, token_type: "bearer", user: fakeUser }));
    }
  }, { auth, fakeUser });
  const page = await context.newPage();
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", msg => { if (msg.type() === "error" && /hydration|hydrated|did not match|server rendered|Minified React error #(?:418|423|425)/i.test(msg.text())) errors.push(msg.text()); });
  if (slow) {
    const cdp = await context.newCDPSession(page);
    await cdp.send("Network.enable");
    await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 200000, uploadThroughput: 100000, connectionType: "cellular4g" });
  }
  return { page, context, errors, externalFonts, forbidden, panelRequests, close: async () => { closing = true; await context.close(); } };
}

async function loadPage(page, path = "/") {
  const response = await page.goto(origin + path, { waitUntil: "load", timeout: 90000 });
  assert.equal(response?.status(), 200);
  await page.locator("h1").first().waitFor({ state: "visible", timeout: 30000 });
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await page.waitForLoadState("networkidle", { timeout: 30000 }).catch(() => {});
}

async function capture(page) {
  return page.evaluate(() => {
    const resources = performance.getEntriesByType("resource");
    const scripts = resources.filter(e => new URL(e.name).origin === location.origin && /\.js(?:\?|$)/.test(e.name));
    const sum = (arr, key) => arr.reduce((n, e) => n + (e[key] || 0), 0);
    let max = 0, total = 0, start = -Infinity, last = -Infinity;
    for (const e of window.__perf.shifts) {
      if (e.time - last > 1000 || e.time - start > 5000) { start = e.time; total = 0; }
      total += e.value; last = e.time; max = Math.max(max, total);
    }
    const h = document.querySelector("h1"), rect = h.getBoundingClientRect();
    return {
      fcp: performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? null,
      lcp: window.__perf.lcp, cls: max,
      jsDecoded: sum(scripts, "decodedBodySize"), jsEncoded: sum(scripts, "encodedBodySize"),
      scripts: scripts.map(e => new URL(e.name).pathname),
      fontFiles: resources.filter(e => /\.woff2(?:\?|$)/.test(e.name)).map(e => ({ url: e.name, bytes: e.encodedBodySize })),
      fontFaces: [...document.fonts].map(f => ({ family: f.family, weight: f.weight, status: f.status })),
      h1: { text: h.textContent.trim(), font: getComputedStyle(h).fontFamily, width: rect.width, height: rect.height, y: rect.y },
    };
  });
}

function assertNoHydration(errors) { assert.deepEqual(errors, [], "browser / hydration errors"); }
function assertFontFaces(data) {
  for (const family of ["Inter", "Plus Jakarta Sans"]) {
    assert.ok(data.fontFaces.some(f => f.family.replace(/["']/g, "") === family && f.status === "loaded"), "actual loaded face " + family);
  }
}
async function scenario(name, fn) {
  try { const result = await fn(); results.push({ name, pass: true, ...result }); console.log("PERF_RESULT", JSON.stringify({ variant, name, pass: true, ...result })); }
  catch (e) { failures.push(name); results.push({ name, pass: false, error: String(e.stack || e) }); console.log("PERF_RESULT", JSON.stringify({ variant, name, pass: false, error: String(e.stack || e) })); }
}

for (const [label, mobile, slow] of [["mobile", true, false], ["desktop", false, false], ["slow-mobile", true, true]]) {
  for (const path of ["/", "/categoria/noticias", "/canal/fixture-grupo-0001"]) {
    await scenario("load-" + label + "-" + path, async () => {
      const t = await contextFor({ mobile, slow });
      try {
        await loadPage(t.page, path);
        const data = await capture(t.page);
        const key = label + "-" + (path === "/" ? "home" : path.replaceAll("/", "-").slice(1));
        await t.page.screenshot({ path: resolve(out, key + ".png"), fullPage: false, animations: "disabled" });
        console.log("PERF_MEASURE", JSON.stringify({ variant, label, path, ...data }));
        assertNoHydration(t.errors);
        if (variant === "fonts") {
          assert.deepEqual(t.externalFonts, [], "no Google font requests");
          assertFontFaces(data);
          assert.ok(data.fontFiles.some(f => /\/fonts\/inter-latin-/.test(f.url)));
          assert.ok(data.fontFiles.some(f => /\/fonts\/jakarta-latin-/.test(f.url)));
          assert.ok(data.cls <= 0.1, "CLS exceeded good threshold");
        }
        if (variant === "menu") assert.deepEqual(t.panelRequests, [], "menu downloaded before interaction");
        return { ...data, externalFonts: [...new Set(t.externalFonts)], blockedOrigins: [...new Set(t.forbidden)] };
      } finally { await t.close(); }
    });
  }
}

if (variant === "fonts") {
  await scenario("extended-characters", async () => {
    const t = await contextFor();
    try {
      await loadPage(t.page);
      const f = await t.page.evaluate(async () => {
        const a = await document.fonts.load('600 20px Inter', 'Ж');
        const b = await document.fonts.load('700 20px "Plus Jakarta Sans"', 'Ł');
        return { inter: a.length, jakarta: b.length, files: performance.getEntriesByType("resource").filter(e => /extended-.*\.woff2/.test(e.name)).map(e => e.name) };
      });
      assert.ok(f.inter && f.jakarta);
      assert.ok(f.files.some(x => /inter-extended-/.test(x)) && f.files.some(x => /jakarta-extended-/.test(x)));
      assertNoHydration(t.errors);
      return f;
    } finally { await t.close(); }
  });
}

if (variant === "menu" || variant === "baseline") {
  for (const mobile of [true, false]) {
    await scenario("menu-" + (mobile ? "mobile" : "desktop"), async () => {
      const t = await contextFor({ mobile, delayPanel: variant === "menu" });
      try {
        await loadPage(t.page);
        const before = await capture(t.page);
        const trigger = t.page.getByRole("button", { name: "Abrir menu", exact: true });
        await trigger.focus();
        await trigger.press("Enter");
        if (variant === "menu") await t.page.getByRole("button", { name: "Carregando menu", exact: true }).waitFor({ state: "visible", timeout: 5000 });
        const dialog = t.page.getByRole("dialog");
        await dialog.waitFor({ state: "visible", timeout: 30000 });
        await dialog.getByRole("link", { name: "Notícias de teste" }).waitFor({ state: "visible" });
        await dialog.getByRole("link", { name: "Entrar / Cadastrar" }).waitFor({ state: "visible" });
        assert.ok(await dialog.getByRole("link", { name: "Enviar grupo" }).isVisible());
        if (variant === "menu") assert.ok(t.panelRequests.length > 0);
        const after = await capture(t.page);
        await t.page.keyboard.press("Escape");
        await dialog.waitFor({ state: "hidden" });
        await t.page.waitForFunction(() => document.activeElement?.getAttribute("aria-label") === "Abrir menu");
        await trigger.click();
        await dialog.getByRole("link", { name: "Notícias de teste" }).click();
        await t.page.waitForURL("**/categoria/noticias");
        await t.page.getByRole("heading", { level: 1, name: "Notícias de teste", exact: true }).waitFor({ state: "visible", timeout: 15000 });
        assert.equal(await t.page.locator("h1").innerText(), "Notícias de teste");
        await dialog.waitFor({ state: "hidden" });
        assertNoHydration(t.errors);
        return { initialJs: before.jsDecoded, afterOpenJs: after.jsDecoded, panelRequests: t.panelRequests };
      } finally { await t.close(); }
    });
  }
}

if (variant === "menu") {
  await scenario("menu-retry-after-chunk-error", async () => {
    const t = await contextFor({ failPanel: true });
    try {
      await loadPage(t.page);
      await t.page.getByRole("button", { name: "Abrir menu", exact: true }).click();
      const retry = t.page.getByRole("button", { name: /Não foi possível abrir o menu/ });
      await retry.waitFor({ state: "visible" });
      await retry.click();
      const dialog = t.page.getByRole("dialog", { name: "Menu" });
      await dialog.waitFor({ state: "visible", timeout: 12000 });
      await dialog.getByRole("link", { name: "Notícias de teste" }).waitFor({ state: "visible" });
      assert.ok(await dialog.getByRole("link", { name: "Enviar grupo" }).isVisible());
      assert.ok(await dialog.getByRole("link", { name: "Entrar / Cadastrar" }).isVisible());
      assert.equal(t.page.url(), origin + "/", "fallback must not reload/navigate");
      await t.page.keyboard.press("Escape");
      await dialog.waitFor({ state: "hidden" });
      await t.page.waitForFunction(() => document.activeElement?.getAttribute("aria-label") === "Abrir menu");
      await t.page.getByRole("button", { name: "Abrir menu", exact: true }).click();
      await dialog.waitFor({ state: "visible" });
      assertNoHydration(t.errors);
      return { panelRequests: t.panelRequests, fallback: true };
    } finally { await t.close(); }
  });
  await scenario("menu-authenticated-fixture", async () => {
    const t = await contextFor({ auth: true, mobile: false });
    try {
      await loadPage(t.page);
      await t.page.locator("header").getByRole("link", { name: "Meu perfil", exact: true }).waitFor({ state: "visible", timeout: 10000 });
      await t.page.getByRole("button", { name: "Abrir menu", exact: true }).click();
      const dialog = t.page.getByRole("dialog");
      await dialog.getByRole("link", { name: "Meu perfil", exact: true }).waitFor({ state: "visible" });
      assert.ok(await dialog.getByRole("button", { name: "Sair", exact: true }).isVisible());
      assert.equal(await dialog.getByRole("link", { name: "Admin", exact: true }).count(), 0);
      assertNoHydration(t.errors);
      return { profile: true, logout: true };
    } finally { await t.close(); }
  });
  await scenario("image-encoder-real-browser-no-upload", async () => {
    const t = await contextFor();
    try {
      await loadPage(t.page);
      const projectRequire = createRequire(resolve(process.env.SUBJECT_DIR, "package.json"));
      const ts = projectRequire("typescript");
      const source = await readFile(resolve(process.env.SUBJECT_DIR, "src/lib/optimize-channel-upload.ts"), "utf8");
      const js = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
      const result = await t.page.evaluate(async source => {
        const url = URL.createObjectURL(new Blob([source], { type: "text/javascript" }));
        try {
          const { optimizeChannelUpload } = await import(url);
          const canvas = document.createElement("canvas"); canvas.width = 1200; canvas.height = 800;
          const ctx = canvas.getContext("2d");
          const image = ctx.createImageData(600, 500);
          let n = 12345;
          for (let i = 0; i < image.data.length; i += 4) {
            for (let k = 0; k < 3; k++) { n = (Math.imul(n, 1664525) + 1013904223) >>> 0; image.data[i+k] = n >>> 24; }
            image.data[i+3] = 255;
          }
          ctx.putImageData(image, 0, 0);
          const blob = await new Promise(r => canvas.toBlob(r, "image/png"));
          const input = new File([blob], "fixture.png", { type: "image/png" });
          const output = await optimizeChannelUpload(input);
          const bmp = await createImageBitmap(output);
          const c = document.createElement("canvas"); c.width = bmp.width; c.height = bmp.height;
          const p = c.getContext("2d"); p.drawImage(bmp, 0, 0);
          const result = { input: input.size, output: output.size, type: output.type, filename: output.name, width: bmp.width, height: bmp.height, alpha: p.getImageData(c.width-1,c.height-1,1,1).data[3] };
          bmp.close(); return result;
        } finally { URL.revokeObjectURL(url); }
      }, js);
      assert.equal(result.type, "image/webp");
      assert.equal(result.filename, "fixture.webp");
      assert.equal(result.width, 960); assert.equal(result.height, 640);
      assert.equal(result.alpha, 0);
      assert.ok(result.output < result.input && result.input <= 2*1024*1024);
      return result;
    } finally { await t.close(); }
  });
}
await browser.close();
await import("node:fs/promises").then(fs => fs.writeFile(resolve(out, "results.json"), JSON.stringify({ variant, results, failures }, null, 2)));
assert.deepEqual(failures, [], "failed scenarios");
