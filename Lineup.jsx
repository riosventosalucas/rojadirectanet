import React, { useState } from "react";

export const sides = [
  { id: "sideA", name: "Equipo 1", style: 0, color: "#04b5ba" },
  { id: "sideB", name: "Equipo 2", style: 1, color: "#fa394f" },
];

export function Lineup({ match, teams, cup, player, onSave, busy }) {
  const [lineup, set] = useState(match.lineup || {});
  const choices = cup ? teams.filter((t) => cup.teams.includes(t.id)) : teams;
  const [home, setHome] = useState(match.home);
  const [away, setAway] = useState(match.away);
  const [one, renameOne] = useState(match.homeName || "");
  const [two, renameTwo] = useState(match.awayName || "");
  const title = (id) =>
    id === "sideA"
      ? one.trim() || "Equipo 1"
      : id === "sideB"
        ? two.trim() || "Equipo 2"
        : teams.find((t) => t.id === id)?.name;
  const counts = (side) =>
    match.attendees.filter((id) => lineup[id] === side).length;
  const invalid = home === away || (home === "sideA") !== (away === "sideB");
  function assign(pid, side) {
    const next = { ...lineup };
    if (side) next[pid] = side;
    else delete next[pid];
    set(next);
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!invalid)
          onSave({
            ...match,
            home,
            away,
            lineup,
            homeName: one.trim() || "Equipo 1",
            awayName: two.trim() || "Equipo 2",
          });
      }}
    >
      <small>
        Solo para este partido. Podés modificar los equipos a medida que se
        anoten más jugadores.
      </small>
      {choices.length >= 2 && (
        <div className="pair">
          {["home", "away"].map((side, i) => (
            <label key={side}>
              {i ? "Visitante" : "Local"}
              <select
                value={i ? away : home}
                name={side}
                onChange={(e) => (i ? setAway : setHome)(e.target.value)}
              >
                {(!cup || !match.score) && (
                  <option value={sides[i].id}>{sides[i].name}</option>
                )}
                {choices.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
      )}
      {home === "sideA" && away === "sideB" && (
        <div className="pair">
          <label>
            Equipo 1
            <input
              name="homeName"
              maxLength={32}
              value={one}
              placeholder="Equipo 1"
              onChange={(e) => renameOne(e.target.value)}
            />
          </label>
          <label>
            Equipo 2
            <input
              name="awayName"
              maxLength={32}
              value={two}
              placeholder="Equipo 2"
              onChange={(e) => renameTwo(e.target.value)}
            />
          </label>
        </div>
      )}
      {invalid && (
        <small role="alert" className="error">
          Elegí dos equipos registrados distintos o usá Equipo 1 y Equipo 2.
        </small>
      )}
      {cup && home === "sideA" && (
        <small>
          Antes de cargar el resultado, elegí dos equipos de {cup.name}.
        </small>
      )}
      <div className="pair">
        {["home", "away"].map((side, i) => (
          <div className={"sideSummary " + side} key={side}>
            <b>{title(i ? away : home)}</b>
            <strong>{counts(side)}</strong>
          </div>
        ))}
      </div>
      <small>
        Usá 1 o 2 para asignar y – para dejar al jugador sin equipo.
      </small>
      <b>
        Por asignar · {match.attendees.length - counts("home") - counts("away")}
      </b>
      <div className="lineupPlayers">
        {match.attendees.map((pid) => (
          <div key={pid} className="row lineupPlayer">
            <span>{player(pid)?.name}</span>
            <div className="flex">
              {["home", "", "away"].map((side, i) => (
                <button
                  key={i}
                  className={side}
                  type="button"
                  aria-pressed={(lineup[pid] || "") === side}
                  aria-label={
                    player(pid)?.name +
                    " · " +
                    (side
                      ? title(side === "home" ? home : away)
                      : "Sin asignar")
                  }
                  onClick={() => assign(pid, side)}
                >
                  {["1", "–", "2"][i]}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      <button type="submit" className="primary" disabled={busy || invalid}>
        Guardar equipos
      </button>
    </form>
  );
}
