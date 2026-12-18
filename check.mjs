import { chromium } from "playwright";
import fs from "node:fs";
import assert from "node:assert/strict";
import { fork } from "node:child_process";
import { once } from "node:events";
import os from "node:os";
import { createServer } from "vite";
const tmp = fs.mkdtempSync(os.tmpdir() + "/roja-");
const child = fork("../backend/server.js", [], {
  env: { ...process.env, PORT: "0", DATA_DIR: tmp, NODE_ENV: "test" },
});
const [port] = await once(child, "message");
const vite = await createServer({
  configFile: false,
  server: {
    host: "127.0.0.1",
    port: 5188,
    proxy: { "/api": "http://127.0.0.1:" + port },
  },
});
await vite.listen();
const b = await chromium.launch();
async function page() {
  const p = await b.newPage({ baseURL: vite.resolvedUrls.local[0], viewport: { width: 390, height: 866 } });
  p.setDefaultTimeout(12000);
  p.on("pageerror", console.error);
  await p.goto(vite.resolvedUrls.local[0]);
  await p.waitForSelector(".game");
  return p;
}
let p = await page();
const click = async (n) =>
  p.getByRole("button", { name: n, exact: true }).last().click();
const fill = async (n, v) => p.locator("[name=" + n + "]").fill(v);
async function auth(name) {
  await fill("name", name);
  await fill("email", name + "@test.com");
  await fill("password", "Test123456");
}
const close = async () => p.waitForSelector(".dialog", { state: "detached" });
try {
  await click("Ingresar");
  await click("Configurar primer administrador");
  await fill("code", fs.readFileSync(tmp + "/setup.secret", "utf8"));
  await auth("Admin");
  await click("Configurar administrador");
  await close();
  await click("Mi cuenta");
  await click("Crear usuario");
  await auth("Jugador");
  await click("Crear usuario");
  await close();
  const a = p;
  p = await page();
  assert.equal((await p.request.put("/api/state", { data: {} })).status(), 403);
  assert.deepEqual(
    (await (await p.request.get("/api/state")).json()).users,
    [],
  );
  await click("Ingresar");
  await click("Crear mi cuenta");
  await auth("JugadorDos");
  await click("Crear mi cuenta");
  await close();
  await click("Confirmar asistencia");
  await click("Guardar respuesta");
  await close();
  assert.match(await p.locator(".faces").innerText(), /9\/10/);
  await click("Mi cuenta");
  await click("Cerrar sesión");
  await close();
  await click("Confirmar asistencia");
  await fill("email", "jugador@test.com");
  await click("Guardar respuesta");
  await close();
  assert.match(await p.locator(".price").innerText(), /4.800/);
  p = a;
  await p.reload();
  await click("Ver detalle");
  await click("Cargar resultado");
  await fill("local", "2");
  await fill("gp0", "2");
  await click("Guardar resultado");
  await close();
  await click("Nuevo partido");
  await fill("place", "Cancha Uno");
  await click("Guardar partido");
  await close();
  await click("Equipos");
  await p.locator(".panel").first().getByText("Agregar").click();
  await fill("name", "Equipo Uno");
  await click("Guardar equipo");
  await close();
  await click("Competencias");
  await click("Agregar");
  await fill("name", "Copa Uno");
  await p.locator("[name=type]").selectOption("Torneo");
  for (const i of [0, 1]) await p.locator("[name=teams]").nth(i).check();
  await click("Guardar competencia");
  await close();
  await click("Mi cuenta");
  p.once("dialog", (d) => d.accept());
  await click("Borrar datos de ejemplo y reiniciar grupo");
  await close();
  const state = await (await p.request.get("/api/state")).json();
  assert.equal(state.players.length, 3);
  assert.equal(state.matches.length, 0);
  console.log("OK");
} catch (e) {
  console.error(e, await p.locator("body").innerText());
  process.exitCode = 1;
}
await b.close();
await vite.close();
child.kill();
await once(child, "exit");
fs.rmSync(tmp, { recursive: true });
