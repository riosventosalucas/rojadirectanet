// El enlace compartido abre el partido. Los paneles privados solo se recuerdan
// en el historial de esta pestaña, sin guardar campos ni credenciales.
const sections = [
  "inicio",
  "partidos",
  "equipos",
  "competencias",
  "estadisticas",
];
const stats = ["goles", "asistencias", "presencias"];
const matchViews = ["detalle", "lineup", "resultado", "partido", "asistencia"];
export function readView() {
  const params = new URLSearchParams(location.search);
  return {
    page: Math.max(0, sections.indexOf(params.get("vista"))),
    past: params.get("estado") === "finalizados",
    tab: Math.max(0, stats.indexOf(params.get("tabla"))),
    cid: params.get("competencia") || "",
    matchId: params.get("partido"),
    panel: history.state?.roja,
  };
}
export function storeView({ page, past, tab, cid, dialog }) {
  const url = new URL(location.href);
  const param = (key, value) =>
    value ? url.searchParams.set(key, value) : url.searchParams.delete(key);
  param("vista", page ? sections[page] : null);
  param("estado", page === 1 && past ? "finalizados" : null);
  param("tabla", page === 4 && tab ? stats[tab] : null);
  param("competencia", [0, 3].includes(page) ? cid : null);
  const type = dialog?.type;
  const id = dialog?.obj?.id || dialog?.obj?.pid;
  param("partido", matchViews.includes(type) ? id : null);
  history.replaceState(
    { ...history.state, roja: type ? { type, id } : null },
    "",
    url,
  );
}
export function restoreDialog(view, state) {
  const { me, rev } = state;
  const admin = me?.admin;
  const { type, id } = view.panel || {};
  const open = (type, obj = {}) => ({ type, obj, rev });
  if (view.matchId) {
    const match = state.matches.find((m) => m.id === view.matchId);
    if (!match) return null;
    const same = id === match.id && matchViews.includes(type);
    return open(
      same && (admin || (type === "asistencia" && !match.score))
        ? type
        : "detalle",
      match,
    );
  }
  if (["avisos", "install"].includes(type)) return open(type);
  if (me && ["cuenta", "editarPerfil"].includes(type)) return open(type);
  if (!me && ["login", "register"].includes(type)) return open(type);
  if (admin && ["users", "create"].includes(type)) return open(type);
  if (admin && type === "usuario") {
    const user = state.users.find((u) => u.pid === id);
    if (user) return open(type, user);
  }
  if (["equipo", "competencia", "jugador"].includes(type)) {
    const collection = {
      equipo: state.teams,
      competencia: state.cups,
      jugador: state.players,
    }[type];
    const obj = collection.find((o) => o.id === id);
    if (obj) return open(type, obj);
  }
  if (admin && !id && ["partido", "equipo", "competencia"].includes(type))
    return open(type);
  return null;
}
