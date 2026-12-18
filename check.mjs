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
const b = await chromium.launch({ channel: "chromium" });
async function page() {
  const p = await b.newPage({
    baseURL: vite.resolvedUrls.local[0],
    viewport: { width: 390, height: 866 },
  });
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
  assert.equal(await p.locator("[name=name]").count(), 0);
  await fill("email", name + "@test.com");
  await fill("password", "Test123456");
}
async function profile(name) {
  await fill("firstName", name);
  await fill("lastName", "García");
  await click("Guardar perfil");
  await close();
  const state = await (await p.request.get("/api/state")).json();
  assert(!JSON.stringify(state).includes("@"));
  assert.equal(
    state.players.find((x) => x.id === state.me.pid).name,
    name + " García",
  );
}
const close = async () => p.waitForSelector(".dialog", { state: "detached" });
try {
  await click("Ingresar");
  await click("Configurar primer administrador");
  await fill("code", fs.readFileSync(tmp + "/setup.secret", "utf8"));
  await auth("Admin");
  await click("Configurar administrador");
  await profile("Admin");
  await click("Mi cuenta");
  await click("Crear usuario");
  await auth("Jugador");
  await click("Crear usuario");
  await close();
  await click("Mi cuenta");
  await click("Usuarios y roles");
  assert(!(await p.locator(".dialog").innerText()).includes("@"));
  await click("Cerrar");
  const a = p;
  p = await page();
  await click("Ingresar");
  await auth("Jugador");
  await click("Ingresar");
  await profile("Jugador");
  await p.close();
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
  await p.waitForSelector("[name=firstName]");
  await p.reload();
  await fill("firstName", "oculto@test.com");
  await fill("lastName", "Uno");
  await click("Guardar perfil");
  await p.waitForSelector("[role=alert]");
  await profile("JugadorDos");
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
  await click("Inicio");
  for (const place of ["Cancha Norte", "Cancha Sur"]) {
    await click("Nuevo partido");
    await fill("place", place);
    if (place === "Cancha Sur") await fill("homeName", "Los del Sur");
    await click("Guardar partido");
    await close();
  }
  const north = p.locator("main .game").filter({ hasText: "Cancha Norte" });
  const south = p.locator("main .game").filter({ hasText: "Cancha Sur" });
  assert.equal(await p.locator("main .game").count(), 2);
  assert.match(await north.innerText(), /Equipo 1/);
  assert.match(await south.innerText(), /Los del Sur/);
  await north.getByText("Confirmar asistencia").click();
  await click("Guardar respuesta");
  await close();
  await north.getByText("Ver detalle").click();
  await click("Armar equipos");
  await click("Admin García · Equipo 2");
  await fill("awayName", "Los Azules");
  await click("Guardar equipos");
  await close();
  assert.match(await north.innerText(), /Los Azules/);
  assert.match(await south.innerText(), /Equipo 2/);
  const after = await (await p.request.get("/api/state")).json();
  const n = after.matches.find((m) => m.place === "Cancha Norte");
  const southMatch = after.matches.find((m) => m.place === "Cancha Sur");
  assert.equal(n.lineup[after.me.pid], "away");
  assert.deepEqual(southMatch.attendees, []);
  assert.deepEqual(southMatch.lineup, {});
  assert.equal(n.date + n.time, southMatch.date + southMatch.time);
  await north.getByText("Confirmar asistencia").click();
  await p.locator("[name=going]").selectOption("no");
  await click("Guardar respuesta");
  await close();
  assert.deepEqual(
    (await (await p.request.get("/api/state")).json()).matches.find(
      (m) => m.id === n.id,
    ).lineup,
    {},
  );
  await click("Partidos");
  await click("Finalizados");
  await p.reload();
  await p.getByRole("heading", { name: "Resultados", exact: true }).waitFor();
  await click("Programados");
  await p.locator(".match").filter({ hasText: "Cancha Sur" }).click();
  await p.reload();
  await p
    .getByRole("dialog")
    .getByText("Cancha Sur", { exact: true })
    .waitFor();
  await click("Cerrar");
  await p.reload();
  await p.getByRole("heading", { name: "Partidos", exact: true }).waitFor();
  assert.equal(await p.locator(".dialog").count(), 0);
  await click("Estadísticas");
  await click("Asistencias");
  await p.reload();
  await p.locator(".tabs .active").filter({ hasText: "Asistencias" }).waitFor();
  await click("Equipos");
  await p.reload();
  await p.locator("nav .active").filter({ hasText: "Equipos" }).waitFor();
  await click("Mi cuenta");
  await click("Usuarios y roles");
  await p.reload();
  await p.getByLabel("Buscar por nombre").waitFor();
  await click("Cerrar");
  await p.goto(vite.resolvedUrls.local[0] + "?partido=" + n.id);
  await p
    .getByRole("dialog")
    .getByText("Cancha Norte", { exact: true })
    .waitFor();
  await click("Cerrar");
  await p.context().grantPermissions(["notifications"]);
  await p.evaluate(async () => {
    const reg = await navigator.serviceWorker.ready;
    let sub = null;
    Object.defineProperty(reg, "pushManager", {
      value: {
        getSubscription: async () => sub,
        subscribe: async () =>
          (sub = {
            endpoint: "https://fcm.googleapis.com/fcm/send/sample",
            keys: { p256dh: "A".repeat(87), auth: "B".repeat(22) },
            unsubscribe: async () => {
              sub = null;
            },
          }),
      },
    });
  });
  await click("Notificaciones");
  await click("Activar notificaciones");
  await click("Desactivar notificaciones");
  await p.getByText("Activar notificaciones", { exact: true }).waitFor();
  await click("Cerrar");
  const worker = p.context().serviceWorkers()[0];
  const shown = await worker.evaluate(async () => {
    const event = new PushEvent("push", {
      data: JSON.stringify({
        id: "m0",
        body: "Hay un nuevo partido en Roja Directa NET.",
      }),
    });
    let done;
    event.waitUntil = (promise) => {
      done = promise;
    };
    self.dispatchEvent(event);
    await done;
    return (await registration.getNotifications()).map((n) => [
      n.title,
      n.body,
      n.data.id,
    ]);
  });
  assert.deepEqual(shown, [
    ["Roja Directa NET", "Hay un nuevo partido en Roja Directa NET.", "m0"],
  ]);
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
