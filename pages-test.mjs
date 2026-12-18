import { chromium } from "playwright";
import { fork } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, rmSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import assert from "node:assert/strict";
const dir = mkdtempSync(tmpdir() + "/pages-test-");
const child = fork("../backend/server.js", [], {
  env: {
    ...process.env,
    DB_DRIVER: "sqlite",
    DB: "test.sqlite",
    DATA_DIR: dir,
    PORT: "0",
    NODE_ENV: "production",
  },
});
const [port] = await once(child, "message");
const root = "https://rojadirectanet.github.io/";
const origin = new URL(root).origin;
const endpoint = "http://127.0.0.1:" + port;
const browser = await chromium.launch();
try {
  for (const from of [
    origin,
    "https://riosventosalucas.github.io",
    "https://untrusted.invalid",
  ]) {
    const preflight = await fetch(endpoint + "/api/state", {
      method: "OPTIONS",
      headers: {
        Origin: from,
        "Access-Control-Request-Method": "PUT",
        "Access-Control-Request-Headers": "Content-Type, Authorization",
      },
    });
    assert.equal(
      preflight.headers.get("access-control-allow-origin"),
      from === "https://untrusted.invalid" ? null : from,
    );
    if (from === origin) assert.equal(preflight.status, 204);
  }
  const p = await browser.newPage({
    serviceWorkers: "block",
    viewport: { width: 390, height: 844 },
  });
  p.setDefaultTimeout(5000);
  p.on("pageerror", console.error);
  await p.route(root + "**", async (r) => {
    const path = new URL(r.request().url()).pathname.slice(
      new URL(root).pathname.length,
    );
    await r.fulfill({ path: "dist/" + (path || "index.html") });
  });
  await p.route("https://api-rojadirectanet.mteam.com.ar/api/**", async (r) => {
    const res = await r.fetch({
      url: endpoint + new URL(r.request().url()).pathname,
    });
    await r.fulfill({ response: res });
  });
  await p.goto(root);
  await p.waitForSelector(".game");
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).last().click();
  const fill = (name, v) => p.locator("[name=" + name + "]").fill(v);
  await click("Ingresar");
  await click("Configurar primer administrador");
  await fill("code", readFileSync(dir + "/setup.secret", "utf8"));
  await fill("email", "admin@example.invalid");
  await fill("password", "test-test-123");
  await click("Configurar administrador");
  await fill("firstName", "Test");
  await fill("lastName", "Usuario");
  await click("Guardar perfil");
  await p.waitForSelector(".dialog", { state: "detached" });
  await p.reload();
  await click("Mi cuenta");
  await click("Cerrar sesión");
  await p.waitForSelector(".dialog", { state: "detached" });
  await click("Ingresar");
  assert.equal((await p.context().cookies()).length, 0);
  assert.equal(await p.evaluate(() => sessionStorage.length), 0);
  console.log("Pages build: CORS, registration, profile, reload and logout OK");
} finally {
  await browser.close();
  child.kill();
  await once(child, "exit");
  rmSync(dir, { recursive: true });
}
