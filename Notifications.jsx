import React, { useState, useEffect } from "react";
import { Bell, BellRing } from "lucide-react";

const supported =
  window.isSecureContext &&
  "serviceWorker" in navigator &&
  "PushManager" in window &&
  "Notification" in window;
let ready;
if ("serviceWorker" in navigator) {
  ready = navigator.serviceWorker
    .register(import.meta.env.BASE_URL + "sw.js")
    .then(() => navigator.serviceWorker.ready)
    .catch(() => null);
}
export function Notifications({ api }) {
  const [enabled, setEnabled] = useState(false),
    [busy, wait] = useState(supported),
    [error, fail] = useState("");
  useEffect(() => {
    if (!supported) return;
    ready
      .then(async (registration) => {
        if (!registration) throw Error();
        const sub = await registration.pushManager.getSubscription();
        setEnabled(!!sub && Notification.permission === "granted");
      })
      .catch(() => fail("No se pudo consultar el estado de los avisos."))
      .finally(() => wait(false));
  }, []);
  async function toggle() {
    wait(true);
    fail("");
    try {
      if (!enabled && (await Notification.requestPermission()) !== "granted")
        throw Error(
          "Permití las notificaciones en la configuración del navegador o del dispositivo.",
        );
      const registration = await ready;
      if (!registration)
        throw Error("Volvé a abrir la aplicación para activar los avisos.");
      const push = registration.pushManager;
      let subscription = await push.getSubscription();
      if (enabled) {
        if (subscription) {
          await api("push", { subscription, enabled: false });
          await subscription.unsubscribe();
        }
      } else {
        const { key } = await api("push/key");
        subscription ||= await push.subscribe({
          userVisibleOnly: true,
          applicationServerKey: key,
        });
        try {
          await api("push", { subscription, enabled: true });
        } catch (e) {
          await subscription.unsubscribe();
          throw e;
        }
      }
      setEnabled(!enabled);
    } catch (e) {
      fail(
        e instanceof DOMException
          ? "No se pudo activar el servicio de notificaciones. Revisá los permisos y la conexión."
          : e.message,
      );
    } finally {
      wait(false);
    }
  }
  return (
    <div className="stack">
      <p>
        Recibí un aviso en este dispositivo cuando se publique un partido. Tocá
        el aviso para abrir el detalle.
      </p>
      {supported ? (
        <button
          className={enabled ? "outline" : "primary"}
          disabled={busy}
          onClick={toggle}
        >
          {enabled ? <BellRing /> : <Bell />}
          {enabled ? "Desactivar notificaciones" : "Activar notificaciones"}
        </button>
      ) : (
        <p>
          Usá una conexión HTTPS y un navegador compatible. En iPhone, agregá la
          app a inicio desde Safari y abrila desde el ícono.
        </p>
      )}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
    </div>
  );
}
