import { readView, storeView, restoreDialog } from "./navigation.js";
import { Lineup, sides } from "./Lineup.jsx";
import { Notifications } from "./Notifications.jsx";
import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  House,
  CalendarDays,
  Users,
  Trophy,
  ChartNoAxesColumn,
  LogIn,
  Plus,
  Share2,
  MapPin,
  UserRoundCheck,
  Wallet,
  ArrowRight,
  ChevronRight,
  X,
  Medal,
  UserRound,
  Download,
  Bell,
  ChevronDown,
  History,
} from "lucide-react";
import "@fontsource-variable/manrope";
import "./style.css";

const pages = ["Inicio", "Partidos", "Equipos", "Competencias", "Estadísticas"],
  icons = [House, CalendarDays, Users, Trophy, ChartNoAxesColumn];
const money = (n) =>
  "$" + n.toLocaleString("es-AR", { maximumFractionDigits: 2 });
const day = (m, short = false) =>
  new Date(m.date + "T12:00")
    .toLocaleDateString("es-AR", {
      weekday: short ? undefined : "long",
      day: "numeric",
      month: "short",
    })
    .replace(",", "")
    .replace(" de ", " ")
    .replace(".", "");
const key = (m) => m.date + m.time;
function Crest({ t, size = 32 }) {
  const c = t.color,
    d = "M50 5Q70 17 91 17V48Q90 79 50 96Q10 79 9 48V17Q30 17 50 5Z";
  const id = React.useId().replaceAll(":", "");
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className="crest">
      <defs>
        <clipPath id={id}>
          <path d={d} />
        </clipPath>
      </defs>
      <path d={d} fill={c} stroke="white" strokeWidth="8" />
      <g clipPath={"url(#" + id + ")"}>
        {
          [
            <g fill="white">
              <path d="M22 0h11v100H22zm23 0h10v100H45zm22 0h11v100H67z" />
              <path fill={c} d="M0 0H100V39H0Z" />
              <path d="M50 13l3 8h9l-7 5 3 9-8-5-8 5 3-9-7-5h9Z" />
            </g>,
            <g>
              <path d="M0 72L94 0h6v24L0 101Z" fill="white" />
              <path fill="white" d="M29 23l3 7h8l-6 5 2 8-7-5-7 5 2-8-6-5h8Z" />
            </g>,
            <path d="M10 25L50 52 90 25V43L50 70 10 43Z" fill="white" />,
            <path d="M40 0H60V95H40ZM0 36H100V55H0Z" fill="#122942" />,
          ][t.style]
        }
        <path d="M50 0H100V100H50Z" fill="#001020" opacity=".1" />
      </g>
      <path d={d} fill="none" stroke={c} strokeWidth="4" />
    </svg>
  );
}
function Avatar({ p }) {
  return p?.photo ? (
    <img
      className="avatar"
      src={import.meta.env.BASE_URL + "fotos/" + p.photo + ".jpg"}
    />
  ) : (
    <span className="avatar">{p?.name.slice(0, 2).toUpperCase()}</span>
  );
}
const apiBase = new URL(
  import.meta.env.VITE_API_URL || "/api/",
  location.origin,
);
const external = apiBase.origin !== location.origin;
const sessionKey = "roja:session:" + apiBase.origin;
async function api(url, body, method = "POST") {
  const token = external && sessionStorage.getItem(sessionKey);
  const headers = {};
  if (token) headers.Authorization = "Bearer " + token;
  if (body) headers["Content-Type"] = "application/json";
  const r = await fetch(new URL(url, apiBase), {
    credentials: external ? "omit" : "same-origin",
    headers,
    method: body ? method : "GET",
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!r.headers.get("content-type")?.includes("application/json"))
    throw Error("API no disponible. Intentá de nuevo en un minuto.");
  const v = await r.json();
  if (!r.ok) throw Error(v.error);
  if (external) {
    if (url === "auth" && body.mode !== "create") {
      if (!v.token)
        throw Error("La API todavía no admite el ingreso desde GitHub Pages.");
      sessionStorage.setItem(sessionKey, v.token);
    }
    if (
      url === "logout" ||
      (url === "state" &&
        !v.me &&
        token &&
        token === sessionStorage.getItem(sessionKey))
    )
      sessionStorage.removeItem(sessionKey);
  }
  return v;
}
function App() {
  const [initialView] = useState(readView);
  const [loaded, markLoaded] = useState(false);
  const [d, set] = useState(null),
    [page, go] = useState(initialView.page),
    [dialogState, show] = useState(null),
    [error, fail] = useState(""),
    [notice, tell] = useState(""),
    [cid, choose] = useState(initialView.cid),
    [tab, select] = useState(initialView.tab),
    [busy, wait] = useState(false),
    [query, setQuery] = useState(""),
    [past, filter] = useState(initialView.past);
  useEffect(() => {
    if (loaded) storeView({ page, past, tab, cid, dialog: dialogState });
  }, [loaded, page, past, tab, cid, dialogState]);
  useEffect(() => {
    if (!loaded) return;
    const y = history.state?.rojaScroll;
    if (y) window.scrollTo(0, y);
    const capture = () =>
      history.replaceState(
        { ...history.state, rojaScroll: window.scrollY },
        "",
      );
    window.addEventListener("pagehide", capture);
    return () => window.removeEventListener("pagehide", capture);
  }, [loaded]);
  async function refresh() {
    const state = await api("state");
    if (!state.me)
      show((current) =>
        [
          "cuenta",
          "users",
          "usuario",
          "password",
          "resetPassword",
          "editarPerfil",
        ].includes(current?.type)
          ? null
          : current,
      );
    set(state);
    return state;
  }
  useEffect(() => {
    let initialized = false;
    function load() {
      return refresh()
        .then((s) => {
          if (initialized) return;
          initialized = true;
          fail("");
          show(restoreDialog(initialView, s));
          markLoaded(true);
        })
        .catch(() => {
          if (!initialized)
            fail("Todavía no pudimos conectar con el servidor.");
        });
    }
    load();
    const i = setInterval(() => {
      if (!document.hidden) load();
    }, 15000);
    return () => clearInterval(i);
  }, []);
  useEffect(() => {
    if (notice) {
      const i = setTimeout(() => tell(""), 3500);
      return () => clearTimeout(i);
    }
  }, [notice]);
  useEffect(() => {
    document.body.style.overflow =
      dialogState || d?.me?.needsProfile || d?.me?.mustChange ? "hidden" : "";
    const esc = (e) => {
      if (e.key === "Escape") show(null);
    };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [dialogState, d?.me?.needsProfile, d?.me?.mustChange]);
  function open(type, obj = {}, extra = {}) {
    fail("");
    if (type === "cuenta") setQuery("");
    if (type === "jugador" && d?.accountManagement) {
      const u = d.users.find((u) => u.pid === obj.id && u.active);
      if (u) return show({ type: "usuario", obj: u, rev: d.rev });
    }
    show({ type, obj, rev: d?.rev, ...extra });
  }
  if (!d)
    return (
      <div className="connecting">
        <img width="62" alt="" src={import.meta.env.BASE_URL + "logo.svg"} />
        <h1>
          Roja Directa <em>NET</em>
        </h1>
        <p role="status">{error || "Conectando con el grupo…"}</p>
        {error && (
          <>
            <small>Vamos a reintentar cada 15 segundos.</small>
            <button className="primary" onClick={() => location.reload()}>
              Reintentar ahora
            </button>
          </>
        )}
      </div>
    );
  const { players, teams, cups, matches, me } = d,
    admin = me?.admin;
  const modal = me?.mustChange
    ? { type: "password", obj: {} }
    : me?.needsProfile
      ? { type: "perfil", obj: {} }
      : dialogState;
  const team = (id) =>
      teams.find((t) => t.id === id) || sides.find((t) => t.id === id),
    player = (id) => players.find((p) => p.id === id);
  const sideName = (m, id) =>
    id === "sideA"
      ? m.homeName || "Equipo 1"
      : id === "sideB"
        ? m.awayName || "Equipo 2"
        : team(id)?.name;
  const teamMatches = (id) =>
    matches.filter((m) => [m.home, m.away].includes(id));
  const gamesPlayed = (id) =>
    done.filter((m) => m.attendees.includes(id)).length;
  const cup = cups.find((c) => c.id === cid) || cups[0];
  const ordered = [...matches].sort((a, b) => key(a).localeCompare(key(b))),
    future = ordered.filter((m) => !m.score),
    done = ordered.filter((m) => m.score).reverse(),
    next = future[0];
  function navigate(i) {
    if (i === 0) select(0);
    go(i);
    show(null);
    window.scrollTo(0, 0);
  }
  const manage = (type, obj = {}) =>
    admin
      ? open(type, obj)
      : open(me ? "permiso" : "login", {}, { reason: true });
  async function run(action, msg) {
    if (busy) return;
    fail("");
    wait(true);
    try {
      await action();
      await refresh();
      show(null);
      tell(msg);
    } catch (e) {
      fail(e.message);
    } finally {
      wait(false);
    }
  }
  function save(list, o, remove = false) {
    const items = d[list].filter((x) => x.id !== o.id);
    if (!remove) items.push(o);
    return run(
      () => api("state", { ...d, rev: modal.rev, [list]: items }, "PUT"),
      remove ? "Eliminado" : "Cambios guardados",
    );
  }
  function share(m) {
    const url =
      new URL(import.meta.env.BASE_URL, location.origin).href +
      "?partido=" +
      encodeURIComponent(m.id);
    const text =
      sideName(m, m.home) +
      " vs. " +
      sideName(m, m.away) +
      " · " +
      day(m) +
      " " +
      m.time +
      " · " +
      m.place;
    if (navigator.share) navigator.share({ text, url }).catch(() => {});
    else if (navigator.clipboard)
      navigator.clipboard
        .writeText(text + " " + url)
        .then(() => tell("Enlace copiado"))
        .catch(() => open("link", { url }));
    else open("link", { url });
  }
  function board(full = false) {
    const rows = (cup?.teams || [])
      .map((id) => {
        let pts = 0,
          diff = 0,
          w = 0,
          l = 0,
          e = 0;
        for (const m of done.filter(
          (m) => m.cup === cup.id && [m.home, m.away].includes(id),
        )) {
          const delta = (m.score[0] - m.score[1]) * (m.home === id ? 1 : -1);
          diff += delta;
          if (delta > 0) {
            pts += 3;
            w++;
          } else if (!delta) {
            pts++;
            e++;
          } else l++;
        }
        return { t: team(id), pts, diff, w, l, e };
      })
      .sort((a, b) => b.pts - a.pts || b.diff - a.diff);
    return (
      <section className="panel">
        <div className="row">
          <h2>
            <Trophy />
            Posiciones
          </h2>
          {cup && (
            <label className="selector">
              <select
                aria-label="Competencia"
                value={cup.id}
                onChange={(e) => choose(e.target.value)}
              >
                {cups.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <ChevronDown size={15} />
            </label>
          )}
        </div>
        {cup ? (
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Equipo</th>
                  <th>PJ</th>
                  {full && (
                    <>
                      <th>G</th>
                      <th>E</th>
                      <th>P</th>
                    </>
                  )}
                  <th>DG</th>
                  <th>Pts</th>
                </tr>
              </thead>
              <tbody>
                {rows
                  .slice(0, full ? undefined : 5)
                  .map(({ t, pts, diff, w, l, e }, i) => (
                    <tr key={t.id}>
                      <td>{i + 1}</td>
                      <td>
                        <div className="flex">
                          <Crest t={t} size={27} />
                          {t.name}
                        </div>
                      </td>
                      <td>{w + l + e}</td>
                      {full && (
                        <>
                          <td>{w}</td>
                          <td>{e}</td>
                          <td>{l}</td>
                        </>
                      )}
                      <td>
                        {diff > 0 ? "+" : ""}
                        {diff}
                      </td>
                      <td>
                        <b>{pts}</b>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p>Sin competencias todavía.</p>
        )}
        {!full && (
          <button className="footerLink" onClick={() => navigate(3)}>
            Ver competencias <ArrowRight />
          </button>
        )}
      </section>
    );
  }
  function ranking(full = false) {
    const list = players
      .map((p) => ({
        p,
        n:
          tab === 2
            ? done.filter((m) => m.attendees.includes(p.id)).length
            : done.reduce((s, m) => s + (m.stats[p.id]?.[tab] || 0), 0),
      }))
      .filter((o) => o.n)
      .sort((a, b) => b.n - a.n);
    return (
      <section className="panel">
        <h2>
          <Medal />
          {full ? "Estadísticas individuales" : "Goleadores"}
        </h2>
        {full && tabs(["Goles", "Asistencias", "Presencias"], tab, select)}
        {list.slice(0, full ? undefined : 3).map(({ p, n }, i) => (
          <div key={p.id} className="rank row">
            <div className="flex">
              <small>{i + 1}</small>
              <Avatar p={p} />
              <div>
                {p.name}
                <small>{gamesPlayed(p.id) + " partidos"}</small>
              </div>
            </div>
            <b>
              {n} <small>{["goles", "asist.", "partidos"][tab]}</small>
            </b>
          </div>
        ))}
        {!list.length && <p>Sin estadísticas todavía.</p>}
        {!full && (
          <button className="footerLink" onClick={() => navigate(4)}>
            Ver estadísticas <ArrowRight />
          </button>
        )}
      </section>
    );
  }
  function game(m, detail = false) {
    const n = m.attendees.length;
    return (
      <section className="game" key={m.id}>
        <div className="stadium">
          <div className="row">
            <span className="badge">
              <i />
              {m.score
                ? "Finalizado"
                : next && key(m) === key(next)
                  ? "Próximo partido"
                  : "Programado"}
            </span>
            <button
              className="share"
              aria-label="Compartir partido"
              onClick={() => share(m)}
            >
              <Share2 size={18} />
            </button>
          </div>
          <div className="versus">
            {[m.home, null, m.away].map((id, i) =>
              id ? (
                <div key={id}>
                  <Crest size={86} t={team(id)} />
                  <strong>{sideName(m, id)}</strong>
                </div>
              ) : (
                <div key={i} className="when">
                  <span>{day(m)}</span>
                  <b>{m.score ? m.score.join(" - ") : m.time}</b>
                  <small>
                    {cups.find((c) => c.id === m.cup)?.name || "Amistoso"}
                    {m.round ? " · " + m.round : ""}
                  </small>
                </div>
              ),
            )}
          </div>
          <div className="location">
            <MapPin size={17} />
            {m.place}
          </div>
        </div>
        <div className="info">
          <div className="split">
            <div>
              <div className="flex">
                <Users />
                Asistencia
              </div>
              <div className="faces">
                {m.attendees.slice(0, 4).map((id) => (
                  <Avatar key={id} p={player(id)} />
                ))}
                {n > 4 && <span className="avatar">+{n - 4}</span>}
                <strong>
                  {n}/{m.limit}
                </strong>
              </div>
            </div>
            <div>
              <div className="flex">
                <Wallet />
                Costo por persona
              </div>
              <div className="price">
                {n ? money(m.cost / n) : "—"} <small>de {money(m.cost)}</small>
              </div>
            </div>
          </div>
          {!m.score && (
            <div className="actions">
              <button className="primary" onClick={() => open("asistencia", m)}>
                <UserRoundCheck />
                Confirmar asistencia
              </button>
              {!detail && (
                <button className="outline" onClick={() => open("detalle", m)}>
                  Ver detalle
                  <ChevronRight />
                </button>
              )}
            </div>
          )}
        </div>
      </section>
    );
  }
  function games(list, title, more = false) {
    return (
      <section className="panel">
        <div className="row">
          <h2>
            <History />
            {title}
          </h2>
          {more && (
            <button
              className="link"
              onClick={() => {
                filter(true);
                navigate(1);
              }}
            >
              Ver todos <ArrowRight />
            </button>
          )}
        </div>
        {list.map((m) => (
          <button
            key={m.id}
            className="match"
            onClick={() => open("detalle", m)}
          >
            <small>{day(m, true)}</small>
            <span>
              {sideName(m, m.home)}
              <Crest t={team(m.home)} />
            </span>
            <b>{m.score ? m.score.join(" - ") : m.time}</b>
            <span>
              <Crest t={team(m.away)} />
              {sideName(m, m.away)}
            </span>
            <ChevronRight size={16} />
            {!m.score && (
              <span className="matchPlace">
                <MapPin />
                {m.place} · {day(m)} · {m.attendees.length}/{m.limit}{" "}
                confirmados
              </span>
            )}
          </button>
        ))}
        {!list.length && <p>Sin partidos para mostrar.</p>}
      </section>
    );
  }
  function tabs(names, value, change) {
    return (
      <div className="tabs">
        {names.map((n, i) => (
          <button
            key={n}
            className={i === value ? "active" : ""}
            onClick={() => change(i)}
          >
            {n}
          </button>
        ))}
      </div>
    );
  }
  function cards(list, label, type) {
    return (
      <section className="panel">
        <div className="row">
          <h2>{label}</h2>
          {admin && (
            <button className="link" onClick={() => open(type)}>
              <Plus />
              Agregar
            </button>
          )}
        </div>
        {list.map((o) => (
          <button
            key={o.id}
            className="item"
            onClick={() => open(type === "create" ? "jugador" : type, o)}
          >
            {o.color ? (
              <Crest t={o} />
            ) : o.teams ? (
              <Trophy />
            ) : (
              <Avatar p={o} />
            )}
            <div>
              {o.name}
              <small>
                {o.color
                  ? teamMatches(o.id).length + " partidos"
                  : o.teams
                    ? o.type + " · " + o.teams.length + " equipos"
                    : gamesPlayed(o.id) + " partidos"}
              </small>
            </div>
            <ChevronRight />
          </button>
        ))}
        {!list.length && <p>Todavía no hay registros.</p>}
      </section>
    );
  }
  const nav = (
    <nav>
      {pages.map((name, i) => {
        const Icon = icons[i];
        return (
          <button
            key={name}
            className={page === i ? "active" : ""}
            onClick={() => {
              select(0);
              navigate(i);
            }}
          >
            <Icon />
            {name}
          </button>
        );
      })}
    </nav>
  );
  function dialog() {
    const { type: k, obj: o } = modal;
    const m = matches.find((x) => x.id === o.id) || o;
    const field = (label, name, value = "", type = "text", props = {}) => (
      <label>
        {label}
        <input
          required
          name={name}
          type={type}
          defaultValue={value}
          min={type === "number" ? 0 : undefined}
          maxLength={type === "password" ? 128 : 254}
          {...props}
        />
      </label>
    );
    const options = (label, name, items, value, empty) => (
      <label>
        {label}
        <select name={name} required={!empty} defaultValue={value || ""}>
          {empty && <option value="">{empty}</option>}
          {items.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name}
            </option>
          ))}
        </select>
      </label>
    );
    const nameFields = (p) => {
      const separate = p.firstName && p.firstName + " " + p.lastName === p.name;
      const [first, ...rest] = p.name.split(" ");
      return (
        <>
          {field(
            "Nombre",
            "firstName",
            separate ? p.firstName : first,
            "text",
            { maxLength: 68 },
          )}
          {field(
            "Apellido",
            "lastName",
            separate ? p.lastName : rest.join(" "),
            "text",
            { maxLength: 68 },
          )}
        </>
      );
    };
    const accounts =
      k === "users"
        ? d.users.filter(
            (u) =>
              u.active &&
              (
                (player(u.pid)?.name || "Perfil pendiente") +
                " #" +
                u.pid.slice(0, 6)
              )
                .toLocaleLowerCase()
                .includes(query.trim().toLocaleLowerCase()),
          )
        : [];
    const email = field("Email", "email", "", "email");
    const link = (text, fn) => (
      <button type="button" className="link" onClick={fn}>
        {text}
      </button>
    );
    const submit = (text, fn, body, list) => (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.target);
          fn(Object.fromEntries(f), f);
        }}
      >
        {body}
        <button className="primary" disabled={busy}>
          {text}
        </button>
        {list && o.id && (
          <button
            className="danger"
            type="button"
            onClick={() => {
              if (confirm("¿Eliminar este registro?")) save(list, o, true);
            }}
          >
            Eliminar
          </button>
        )}
      </form>
    );
    const box = (title, body) => (
      <>
        <div className="row">
          <h2>{title}</h2>
          {k !== "perfil" && !me?.mustChange && (
            <button aria-label="Cerrar" onClick={() => show(null)}>
              <X />
            </button>
          )}
        </div>
        {body}
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
      </>
    );
    const picks = (items, selected, name) => (
      <div className="picks">
        {items.map((p) => (
          <label key={p.id}>
            <input
              type="checkbox"
              name={name}
              defaultChecked={selected.includes(p.id)}
              value={p.id}
            />
            {p.name}
          </label>
        ))}
      </div>
    );
    const id =
      o.id || Array.from(crypto.getRandomValues(new Uint32Array(4))).join("-");
    switch (k) {
      case "link":
        return box(
          "Compartir partido",
          field("Copiá el enlace", "url", o.url, "text", {
            readOnly: true,
            onFocus: (e) => e.target.select(),
          }),
        );
      case "permiso":
        return box(
          "Acceso de administrador",
          <p>Solo un administrador puede hacer estos cambios.</p>,
        );
      case "avisos":
        return box("Notificaciones", <Notifications api={api} />);
      case "perfil":
        return box(
          "Completá tu perfil",
          submit(
            "Guardar perfil",
            (v) => run(() => api("profile", v), "Perfil guardado"),
            <>
              <p>
                El grupo solo verá tu nombre y apellido. Tu email es privado.
              </p>
              {field("Nombre", "firstName", "", "text", {
                autoComplete: "given-name",
                maxLength: 60,
              })}
              {field("Apellido", "lastName", "", "text", {
                autoComplete: "family-name",
                maxLength: 60,
              })}
              {link("Cerrar sesión", () =>
                run(() => api("logout", {}), "Sesión cerrada"),
              )}
            </>,
          ),
        );
      case "cuenta":
        return box(
          "Mi cuenta",
          <div className="stack">
            <p>
              <strong>{player(me.pid)?.name}</strong> ·{" "}
              {admin ? "Administrador" : "Jugador"}
              <small>ID #{me.pid.slice(0, 6)}</small>
            </p>
            {d.accountManagement && (
              <>
                <button
                  className="outline"
                  onClick={() => open("editarPerfil")}
                >
                  Editar mi perfil
                </button>
                <button className="outline" onClick={() => open("password")}>
                  Cambiar contraseña
                </button>
              </>
            )}
            {admin && (
              <>
                <button className="primary" onClick={() => open("create")}>
                  Crear usuario
                </button>
                <button className="outline" onClick={() => open("users")}>
                  Usuarios y roles
                </button>
                {d.demo && (
                  <button
                    className="danger"
                    onClick={() => {
                      if (
                        confirm(
                          "Se borrarán TODOS los equipos, competencias y partidos, incluso los nuevos. Se conservarán las cuentas reales. ¿Continuar?",
                        )
                      )
                        run(
                          () => api("reset", { rev: d.rev }),
                          "Grupo reiniciado",
                        );
                    }}
                  >
                    Borrar datos de ejemplo y reiniciar grupo
                  </button>
                )}
              </>
            )}
            <button
              className="outline"
              onClick={() => run(() => api("logout", {}), "Sesión cerrada")}
            >
              Cerrar sesión
            </button>
          </div>,
        );
      case "users":
        if (!d.accountManagement)
          return box(
            "Usuarios",
            <>
              <p>La edición de cuentas requiere actualizar la API.</p>
              {d.users.map((u) => (
                <p key={u.pid}>
                  {player(u.pid)?.name || "Perfil pendiente"} ·{" "}
                  {u.admin ? "Administrador" : "Jugador"}
                </p>
              ))}
            </>,
          );

        return box(
          "Administración de usuarios",
          <>
            <div className="userTools">
              <input
                aria-label="Buscar por nombre"
                type="search"
                placeholder="Buscar por nombre"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <button className="primary" onClick={() => open("create")}>
                <Plus />
                Crear
              </button>
            </div>
            {accounts.length === 0 && <p>No se encontraron usuarios.</p>}
            {accounts.map((u) => {
              const p = player(u.pid);
              return (
                <button
                  key={u.pid}
                  className="item accountRow"
                  onClick={() => open("usuario", u)}
                >
                  <Avatar p={p} />
                  <div>
                    {p?.name || "Perfil pendiente"}
                    {u.pid === me.pid ? " (vos)" : ""}
                    <small>{u.admin ? "Administrador" : "Jugador"}</small>
                    <small>#{u.pid.slice(0, 6)}</small>
                  </div>
                  {u.disabled ? (
                    <span className="inactive">Inactivo</span>
                  ) : null}
                  <ChevronRight />
                </button>
              );
            })}
          </>,
        );
      case "usuario": {
        const p = player(o.pid),
          own = o.pid === me.pid;
        return box(
          "Editar usuario",
          submit(
            "Guardar cambios",
            (v) => {
              const role = own ? "admin" : v.role,
                disabled = !own && v.status === "disabled";
              if (
                (disabled !== !!o.disabled ||
                  !!o.admin !== (role === "admin")) &&
                !confirm(
                  "¿Actualizar el acceso de esta cuenta? Se cerrarán sus sesiones abiertas.",
                )
              )
                return;
              run(
                () =>
                  api(
                    "users/" + o.pid,
                    {
                      ...v,
                      rev: modal.rev,
                      role,
                      disabled,
                      ...(!d.matchLineups
                        ? { team: p?.team || o.pendingTeam || "" }
                        : {}),
                    },
                    "PUT",
                  ),
                "Usuario actualizado",
              );
            },
            <>
              <div className="flex">
                <Avatar p={p} />
                <div>
                  <strong>{p?.name || "Perfil pendiente"}</strong>
                  <small>#{o.pid.slice(0, 6)}</small>
                </div>
              </div>
              {p ? (
                nameFields(p)
              ) : (
                <p>La persona completará su nombre y apellido al ingresar.</p>
              )}
              {own ? (
                <small>
                  Tu cuenta mantiene el rol de administrador y el acceso activo.
                </small>
              ) : (
                <>
                  {options(
                    "Rol",
                    "role",
                    [
                      { id: "player", name: "Jugador" },
                      { id: "admin", name: "Administrador" },
                    ],
                    o.admin ? "admin" : "player",
                  )}
                  {options(
                    "Estado",
                    "status",
                    [
                      { id: "enabled", name: "Habilitado" },
                      { id: "disabled", name: "Deshabilitado" },
                    ],
                    o.disabled ? "disabled" : "enabled",
                  )}
                  {link("Restablecer contraseña", () =>
                    open("resetPassword", o),
                  )}
                </>
              )}
              {link("Volver a usuarios", () => open("users"))}
            </>,
          ),
        );
      }
      case "editarPerfil":
        return box(
          "Editar mi perfil",
          submit(
            "Guardar perfil",
            (v) =>
              run(
                () => api("profile", { ...v, rev: modal.rev }, "PUT"),
                "Perfil actualizado",
              ),
            <>
              {nameFields(player(me.pid))}
              <small>
                El grupo verá tu nombre y apellido. Los equipos se arman en cada
                partido.
              </small>
            </>,
          ),
        );
      case "password":
      case "resetPassword": {
        const reset = k === "resetPassword";
        return box(
          reset ? "Restablecer contraseña" : "Cambiar contraseña",
          submit(
            reset ? "Guardar contraseña temporal" : "Guardar contraseña",
            (v) => {
              if (v.password !== v.confirmPassword)
                return fail("Las contraseñas no coinciden.");
              const data = reset
                ? { password: v.password, rev: modal.rev }
                : { currentPassword: v.currentPassword, password: v.password };
              run(
                () => api(reset ? "users/" + o.pid : "password", data, "PUT"),
                reset
                  ? "Contraseña temporal guardada"
                  : "Contraseña actualizada",
              );
            },
            <>
              {reset ? (
                <p>
                  Compartí la contraseña temporal en privado con{" "}
                  <strong>
                    {player(o.pid)?.name || "#" + o.pid.slice(0, 6)}
                  </strong>
                  . Sus sesiones se cerrarán y deberá cambiarla al ingresar.
                </p>
              ) : (
                <>
                  {me.mustChange && (
                    <p>
                      Ingresaste con una contraseña temporal. Elegí una nueva
                      para continuar.
                    </p>
                  )}
                  {field(
                    me.mustChange ? "Contraseña temporal" : "Contraseña actual",
                    "currentPassword",
                    "",
                    "password",
                    { autoComplete: "current-password" },
                  )}
                </>
              )}
              {field(
                reset
                  ? "Contraseña temporal (mínimo 8)"
                  : "Nueva contraseña (mínimo 8)",
                "password",
                "",
                "password",
                { minLength: 8, autoComplete: "new-password" },
              )}
              {field("Repetir contraseña", "confirmPassword", "", "password", {
                minLength: 8,
                autoComplete: "new-password",
              })}
              {me.mustChange &&
                link("Cerrar sesión", () =>
                  run(() => api("logout", {}), "Sesión cerrada"),
                )}
              {reset && link("Volver a usuarios", () => open("users"))}
            </>,
          ),
        );
      }
      case "login":
      case "setup":
      case "register":
      case "create": {
        const title = {
          login: "Ingresar",
          setup: "Configurar administrador",
          register: "Crear mi cuenta",
          create: "Crear usuario",
        }[k];
        return box(
          title,
          submit(
            title,
            (v) =>
              run(
                () => api("auth", { ...v, mode: k }),
                k === "login" ? "Sesión iniciada" : "Cuenta creada",
              ),
            <>
              {modal.reason && (
                <p>Ingresá como administrador para crear un partido.</p>
              )}
              {k === "setup" && field("Código de backend/setup.secret", "code")}
              {k === "create" && (
                <p>
                  La persona completará su nombre y apellido al ingresar por
                  primera vez.
                </p>
              )}
              {email}
              {field(
                "Contraseña (mínimo 8 caracteres)",
                "password",
                "",
                "password",
                { minLength: 8 },
              )}
              {k === "create" && (
                <>
                  {options("Rol", "role", [
                    { id: "player", name: "Jugador" },
                    { id: "admin", name: "Administrador" },
                  ])}
                </>
              )}
              {k === "login" ? (
                <>
                  {link("Crear mi cuenta", () => open("register"))}
                  {d.setup &&
                    link("Configurar primer administrador", () =>
                      open("setup"),
                    )}
                </>
              ) : (
                k !== "create" &&
                link("Ya tengo cuenta · Ingresar", () => open("login"))
              )}
            </>,
          ),
        );
      }
      case "asistencia":
        return box(
          "Confirmar asistencia",
          submit(
            "Guardar respuesta",
            (v) =>
              run(
                () =>
                  api("attendance", {
                    id: o.id,
                    email: v.email,
                    going: v.going === "yes",
                  }),
                v.going === "yes"
                  ? "Asistencia confirmada"
                  : "Asistencia cancelada",
              ),
            <>
              <p>
                {sideName(m, m.home)} vs. {sideName(m, m.away)} · {m.time} ·{" "}
                {m.place}
                <br />
                {m.attendees.length} de {m.limit} confirmados
              </p>
              {me ? <b>{player(me.pid)?.name}</b> : email}
              {options("Respuesta", "going", [
                { id: "yes", name: "Voy al partido" },
                { id: "no", name: "Cancelar mi asistencia" },
              ])}
              {!me &&
                link("¿No estás registrado? Creá tu cuenta", () =>
                  open("register"),
                )}
            </>,
          ),
        );
      case "lineup":
        return box(
          "Armar equipos",
          <Lineup
            match={o}
            teams={teams}
            cup={cups.find((c) => c.id === o.cup)}
            player={player}
            onSave={({ home, away, homeName, awayName, lineup }) =>
              run(
                () =>
                  api(
                    "matches/" + o.id + "/lineup",
                    {
                      home,
                      away,
                      homeName,
                      awayName,
                      lineup,
                      version: o.lineupVersion || 0,
                    },
                    "PUT",
                  ),
                "Equipos guardados",
              )
            }
            busy={busy}
          />,
        );
      case "detalle":
        return box(
          "Detalle del partido",
          <div className="stack">
            {game(m, true)}
            <b>
              {m.date.split("-").reverse().join("/")} · {m.time} ·{" "}
              {money(m.cost)} en total {m.round && "· " + m.round}
            </b>
            {admin && d.matchLineups && (
              <button className="outline" onClick={() => open("lineup", m)}>
                Armar equipos
              </button>
            )}
            <h3>Confirmados ({m.attendees.length})</h3>
            {!m.attendees.length && (
              <small>Cuando se anoten jugadores, vas a verlos acá.</small>
            )}
            {m.attendees.map((pid) => (
              <div className="row" key={pid}>
                <span>
                  {player(pid)?.name}
                  <small>
                    {m.lineup?.[pid]
                      ? sideName(m, m[m.lineup[pid]])
                      : "Sin asignar"}
                  </small>
                </span>
                {m.score && (
                  <small>
                    {m.stats[pid]?.[0] || 0} goles · {m.stats[pid]?.[1] || 0}{" "}
                    asist.
                  </small>
                )}
              </div>
            ))}
            {admin && (
              <>
                <button
                  className="primary"
                  onClick={() =>
                    open(
                      m.cup && m.home === "sideA" ? "lineup" : "resultado",
                      m,
                    )
                  }
                >
                  {m.cup && m.home === "sideA"
                    ? "Elegir equipos de la competencia"
                    : m.score
                      ? "Editar resultado"
                      : "Cargar resultado"}
                </button>
                <button className="outline" onClick={() => open("partido", m)}>
                  Editar partido y asistentes
                </button>
              </>
            )}
          </div>,
        );
      case "equipo":
        if (!admin)
          return box(o.name, games(teamMatches(id), "Partidos del equipo"));
        return box(
          o.id ? "Editar equipo" : "Nuevo equipo",
          submit(
            "Guardar equipo",
            (v) => save("teams", { id, ...v, style: +v.style }),
            <>
              {field("Nombre", "name", o.name)}
              {field("Color", "color", o.color || "#00afb6", "color")}
              {options(
                "Escudo",
                "style",
                ["Rayas", "Banda", "V", "Cruz"].map((name, id) => ({
                  id,
                  name,
                })),
                o.style,
              )}
            </>,
            "teams",
          ),
        );
      case "jugador":
        if (!admin) return box(o.name, <p>{gamesPlayed(o.id)} partidos</p>);
        return box(
          "Editar jugador",
          submit(
            "Guardar jugador",
            (v) => save("players", { ...o, ...v }),
            <>{field("Nombre", "name", o.name)}</>,
          ),
        );
      case "competencia":
        if (!admin)
          return box(
            o.name,
            <>
              {o.teams.map((t) => (
                <p key={t}>{team(t).name}</p>
              ))}
              {link("Ver posiciones", () => {
                choose(id);
                show(null);
              })}
            </>,
          );
        return box(
          o.id ? "Editar competencia" : "Nueva competencia",
          submit(
            "Guardar competencia",
            (v, f) => save("cups", { ...v, id, teams: f.getAll("teams") }),
            <>
              {field("Nombre", "name", o.name)}
              {options(
                "Formato",
                "type",
                ["Liga", "Torneo"].map((name) => ({ name, id: name })),
                o.type,
              )}
              <b>Equipos participantes</b>
              {picks(teams, o.teams || [], "teams")}
            </>,
            "cups",
          ),
        );
      case "partido":
        return box(
          o.id ? "Editar partido" : "Nuevo partido",
          !d.matchLineups && teams.length < 2 ? (
            <button className="primary" onClick={() => open("equipo")}>
              Crear equipo
            </button>
          ) : (
            submit(
              "Guardar partido",
              (v, f) => {
                const attendees = f.getAll("attendees");
                const lineup = Object.fromEntries(
                  Object.entries(o.lineup || {}).filter(([pid]) =>
                    attendees.includes(pid),
                  ),
                );
                const competition = cups.find((c) => c.id === v.cup);
                const resetSides =
                  competition &&
                  (!competition.teams.includes(o.home) ||
                    !competition.teams.includes(o.away));
                if (resetSides && o.score)
                  return fail(
                    "Elegí una competencia con los dos equipos del partido.",
                  );
                save("matches", {
                  score: null,
                  ...o,
                  ...v,
                  home: v.home || (!resetSides && o.home) || "sideA",
                  away: v.away || (!resetSides && o.away) || "sideB",
                  lineup,
                  homeName: (v.homeName ?? o.homeName)?.trim() || "Equipo 1",
                  awayName: (v.awayName ?? o.awayName)?.trim() || "Equipo 2",
                  id,
                  limit: +v.limit,
                  cost: +v.cost,
                  attendees,
                  stats: Object.fromEntries(
                    Object.entries(o.stats || {}).filter(([p]) =>
                      attendees.includes(p),
                    ),
                  ),
                });
              },
              <>
                {options("Competencia", "cup", cups, o.cup, "Amistoso")}
                {field("Jornada o fase (opcional)", "round", o.round, "text", {
                  required: false,
                  placeholder: "Fecha 1, semifinal, final…",
                  maxLength: 40,
                })}
                {d.matchLineups && (!o.id || o.home === "sideA") && (
                  <div className="pair">
                    {field("Equipo 1", "homeName", o.homeName || "", "text", {
                      required: false,
                      placeholder: "Equipo 1",
                      maxLength: 32,
                    })}
                    {field("Equipo 2", "awayName", o.awayName || "", "text", {
                      required: false,
                      placeholder: "Equipo 2",
                      maxLength: 32,
                    })}
                  </div>
                )}
                {!d.matchLineups && (
                  <div className="pair">
                    {options("Local", "home", teams, o.home)}
                    {options("Visitante", "away", teams, o.away || teams[1].id)}
                  </div>
                )}
                <div className="pair">
                  {field(
                    "Fecha",
                    "date",
                    o.date || new Date().toLocaleDateString("sv-SE"),
                    "date",
                  )}
                  {field("Hora", "time", o.time || "21:00", "time")}
                </div>
                {field("Cancha", "place", o.place, "text", { maxLength: 70 })}
                <div className="pair">
                  {field("Costo total ($)", "cost", o.cost ?? 0, "number")}
                  {field("Cupo", "limit", o.limit || 10, "number", { min: 2 })}
                </div>
                {o.id ? (
                  <>
                    <b>Asistentes</b>
                    {picks(players, o.attendees || [], "attendees")}
                  </>
                ) : (
                  <small>
                    Después de publicar, los jugadores se anotan. Desde el
                    detalle del partido podés armar los equipos con los
                    confirmados.
                  </small>
                )}
              </>,
              "matches",
            )
          ),
        );
      case "resultado":
        return box(
          "Resultado y estadísticas",
          submit(
            "Guardar resultado",
            (v) =>
              save("matches", {
                ...o,
                score: [+v.local, +v.visita],
                stats: Object.fromEntries(
                  o.attendees.map((p) => [p, [+v["g" + p], +v["a" + p]]]),
                ),
              }),
            <>
              <div className="pair">
                {field(
                  sideName(o, o.home),
                  "local",
                  o.score?.[0] || 0,
                  "number",
                )}
                {field(
                  sideName(o, o.away),
                  "visita",
                  o.score?.[1] || 0,
                  "number",
                )}
              </div>
              <p>Goles y asistencias de los participantes confirmados</p>
              {o.attendees.map((p) => (
                <div key={p} className="stat">
                  <b>
                    {player(p).name}
                    <small>
                      {o.lineup?.[p]
                        ? sideName(o, o[o.lineup[p]])
                        : "Sin asignar"}
                    </small>
                  </b>
                  {field("Goles", "g" + p, o.stats[p]?.[0] || 0, "number")}
                  {field("Asist.", "a" + p, o.stats[p]?.[1] || 0, "number")}
                </div>
              ))}
            </>,
          ),
        );
      case "install":
        return box(
          "Instalar Roja Directa NET",
          <>
            <p>
              En Android, abrí el menú de Chrome y elegí “Agregar a la pantalla
              principal” o “Instalar aplicación”.
            </p>
            <p>
              En iPhone, abrí Safari, tocá Compartir y después “Agregar a
              inicio”.
            </p>
            <p>Usá la dirección HTTPS del grupo.</p>
          </>,
        );
    }
  }
  return (
    <>
      <header>
        <div className="wrap">
          <button className="logo" onClick={() => navigate(0)}>
            <img src={import.meta.env.BASE_URL + "logo.svg"} />
            Roja Directa <em>NET</em>
          </button>
          {nav}
          <div className="flex">
            <button
              className="bell"
              aria-label="Notificaciones"
              title="Notificaciones"
              onClick={() => open("avisos")}
            >
              <Bell />
            </button>
            <button
              aria-label="Instalar aplicación"
              title="Instalar aplicación"
              className="install"
              onClick={() => open("install")}
            >
              <Download />
            </button>
            <button
              className="account"
              onClick={() => open(me ? "cuenta" : "login")}
            >
              {me ? <UserRound /> : <LogIn />}
              {me ? "Mi cuenta" : "Ingresar"}
            </button>
          </div>
        </div>
      </header>
      <main className="wrap">
        <div className="row title">
          <h1>{page ? pages[page] : "Resumen general"}</h1>
          {page <= 1 ? (
            <button className="primary" onClick={() => manage("partido")}>
              <Plus />
              Nuevo partido
            </button>
          ) : (
            page === 2 &&
            !me && (
              <button className="primary" onClick={() => open("register")}>
                Registrarme
              </button>
            )
          )}
        </div>
        {page === 0 ? (
          <div className="grid">
            <div className="stack">
              {next
                ? future.filter((m) => key(m) === key(next)).map((m) => game(m))
                : games([], "Próximos partidos")}
              {games(done.slice(0, 3), "Últimos resultados", true)}
            </div>
            <div className="stack">
              {board()}
              {ranking()}
            </div>
          </div>
        ) : page === 1 ? (
          <div className="stack">
            {tabs(["Programados", "Finalizados"], +past, (i) => filter(!!i))}
            {games(
              past ? done : future,
              past ? "Resultados" : "Próximos partidos",
            )}
          </div>
        ) : page === 2 ? (
          <div className="grid">
            {cards(teams, "Equipos", "equipo")}
            {cards(players, "Jugadores", admin ? "create" : "jugador")}
          </div>
        ) : page === 3 ? (
          <div className="grid">
            {board(true)}
            {cards(cups, "Ligas y torneos", "competencia")}
          </div>
        ) : (
          ranking(true)
        )}
      </main>
      {modal && (
        <div
          className="overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) show(null);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            key={modal.type}
            className="dialog"
          >
            {dialog()}
          </section>
        </div>
      )}
      {notice && <div className="toast">{notice}</div>}
    </>
  );
}
createRoot(document.querySelector("#root")).render(<App />);
