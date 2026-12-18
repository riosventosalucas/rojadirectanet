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
  await click("Mi cuenta");
  await click("Editar mi perfil");
  await fill("firstName", "Test nuevo");
  await click("Guardar perfil");
  const closed = () => p.waitForSelector(".dialog", { state: "detached" });
  await closed();
  await click("Mi cuenta");
  await p.getByText("Test nuevo Usuario", { exact: true }).waitFor();
  await click("Crear usuario");
  await fill("email", "player@example.invalid");
  await fill("password", "test-test-123");
  await click("Crear usuario");
  await closed();
  const manage = async () => {
    await click("Mi cuenta");
    await click("Usuarios y roles");
    await fillSearch();
    await p
      .locator(".accountRow")
      .filter({ hasText: "Perfil pendiente" })
      .click();
  };
  const fillSearch = async () =>
    p.getByLabel("Buscar por nombre").fill("pendiente");
  await manage();
  await p.locator("[name=role]").selectOption("admin");
  await p.locator("[name=team]").selectOption("t1");
  p.once("dialog", (dialog) => dialog.accept());
  await click("Guardar cambios");
  await closed();
  await manage();
  assert.equal(await p.locator("[name=role]").inputValue(), "admin");
  assert.equal(await p.locator("[name=team]").inputValue(), "t1");
  await click("Restablecer contraseña");
  await fill("password", "temporary-456");
  await fill("confirmPassword", "temporary-456");
  await click("Guardar contraseña temporal");
  await closed();
  await click("Mi cuenta");
  await click("Cerrar sesión");
  await closed();
  await click("Ingresar");
  await fill("email", "player@example.invalid");
  await fill("password", "temporary-456");
  await click("Ingresar");
  await fill("currentPassword", "temporary-456");
  await fill("password", "new-test-654");
  await fill("confirmPassword", "new-test-654");
  await click("Guardar contraseña");
  await fill("firstName", "Mateo");
  await fill("lastName", "Fernández");
  await click("Guardar perfil");
  await closed();
  await p.reload();
  await click("Mi cuenta");
  await p.getByRole("button", { name: "Usuarios y roles" }).waitFor();
  await click("Cerrar sesión");
  await closed();
  await click("Ingresar");
  assert.equal((await p.context().cookies()).length, 0);
  assert.equal(await p.evaluate(() => sessionStorage.length), 0);
  console.log(
    "Pages: perfil, equipo, ascenso, cambio obligatorio y cierre de sesión OK",
  );
} finally {
  await browser.close();
  child.kill();
  await once(child, "exit");
  rmSync(dir, { recursive: true });
}
