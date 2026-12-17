/* Zahlenotter – Startseite (Ticket 20): reine Funktionen, die HTML-Text liefern (ohne DOM, in Vitest testbar).
   Kopf mit Plitsch, Fischen, Geschenk und Futterkorb; Raster der Spielkarten aus dem Register; «Für Erwachsene». */
import type { Spiel } from "./spiele";
import { SPIELE } from "./spiele";

export interface StationAnzeige { nummer: number; von: number; name: string }

export interface StartDaten {
  fish: number;
  futter: number;
  /** ein Otter-Spiel ist offen (Name aus Ticket 13; der Knopf «Otter-Spiel» erscheint nur zusammen mit Futter im Korb, Ticket 39) */
  fahrtOffen: boolean;
  /** Satz in Plitschs Blase (Korb-Satz oder Gruss, wählt ui.ts) */
  gruss: string;
  /** Station eines Spiels mit Pfad, null ohne Pfad */
  station: (id: string) => StationAnzeige | null;
  /** SVG als Text aus ui.ts bzw. fluss-ui.ts */
  plitsch: string;
  fischBild: string;
  korbBild: string;
}

/** Ab so vielen gesammelten Fischen bekommt Plitsch das nächste Geschenk */
export const GESCHENK_STUFEN: readonly number[] = [0, 6, 15, 30];
export const GESCHENKE: readonly string[] = ["Schal", "Brille", "Krone"];
const GESCHENK_ZIEL = ["zum Schal", "zur Brille", "zur Krone"];

export const esc = (s: unknown): string =>
  String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] as string);

/** Ticket 39 (UX-Review K5): «Otter-Spiel», «Otter-Spiele», «Otter-Spielen» brechen nicht am Bindestrich um. Ein Span mit
    white-space:nowrap statt eines geschützten Bindestrichs, damit Vorlesen und Suche das normale Wort sehen. Erwartet maskierten Text. */
export const ganzeWoerter = (html: string): string => html.replace(/Otter-Spiel(?:en|e)?/g, '<span class="ganz">$&</span>');

const fische = (n: number): string => (n === 1 ? "1 Fisch" : `${n} Fische`);

/** Stufe der Geschenke: 0 (noch keins) bis 3 (alle) */
export const geschenkStufe = (fish: number): number => GESCHENK_STUFEN.reduce((s, th, i) => (fish >= th ? i : s), 0);

/** «Noch 3 Fische bis zum Schal», «Noch 1 Fisch bis zur Brille», am Ende «Plitsch hat alle Geschenke!» */
export function geschenkText(fish: number): string {
  const st = geschenkStufe(fish), next = GESCHENK_STUFEN[st + 1];
  if (next === undefined) return "Plitsch hat alle Geschenke!";
  return `Noch ${fische(Math.max(1, next - fish))} bis ${GESCHENK_ZIEL[st]}`;
}

/** Füllung des Geschenk-Balkens in ganzen Prozent */
export function geschenkAnteil(fish: number): number {
  const st = geschenkStufe(fish), next = GESCHENK_STUFEN[st + 1];
  if (next === undefined) return 100;
  return Math.max(0, Math.min(100, Math.round(((fish - GESCHENK_STUFEN[st]) / (next - GESCHENK_STUFEN[st])) * 100)));
}

/** Satz «Neu: …» für die Spiele, die seit dem Stand `gesehen` dazugekommen sind (Ticket 17); leer, wenn keins.
    Mehrere neue Spiele stehen in einem Satz: «Neu: das Hunderter-Puzzle und der Otter-Kiosk!» */
export function neuSatz(gesehen: number, spiele: readonly Spiel[] = SPIELE): string {
  const neu = spiele.filter((s) => s.seit > gesehen).map((s) => `${s.artikel} ${s.name}`);
  if (!neu.length) return "";
  const liste = neu.length === 1 ? neu[0] : neu.slice(0, -1).join(", ") + " und " + neu[neu.length - 1];
  return `Neu: ${liste}!`;
}

/** Füllung des Stationsbalkens in ganzen Prozent (Station k von n ergibt k / n) */
export function stationsAnteil(nummer: number, von: number): number {
  if (!(von > 0) || !Number.isFinite(nummer)) return 0;
  return Math.max(0, Math.min(100, Math.round((nummer / von) * 100)));
}

/** Eine Spielkarte: Bild, Name, Satz; mit Pfad zusätzlich Station, Balken und «Pfad ansehen». Die Karte selbst ist kein Knopf. */
export function spielKarte(s: Spiel, d: StartDaten): string {
  const id = esc(s.id), hid = `spiel-${id}`;
  const st = s.pfad ? d.station(s.id) : null;
  const station = st
    ? `<div class="station"><span class="chip">Station ${st.nummer} von ${st.von}</span><span class="stationsbalken" aria-hidden="true"><i style="width:${stationsAnteil(st.nummer, st.von)}%"></i></span></div>
      <div class="stname">${esc(st.name)}</div>`
    : "";
  const los = `<button class="btn" data-act="start" data-type="${id}" aria-describedby="${hid}">Los geht’s</button>`;
  const knoepfe = st
    ? `<div class="spiel-knoepfe"><button class="btn alt small" data-act="pfad" data-type="${id}" aria-describedby="${hid}">Pfad ansehen</button>${los}</div>`
    : `<div class="spiel-knoepfe allein">${los}</div>`;
  return `<li class="spiel" aria-labelledby="${hid}"><div class="spiel-kopf"><div class="ico">${s.bild}</div><div><h2 id="${hid}">${esc(s.name)}</h2><p>${esc(s.satz)}</p></div></div>
      ${station}${knoepfe}</li>`;
}

/** Die ganze Startseite: Kopf, Liste der Spiele (Reihenfolge des Registers), «Für Erwachsene» */
export function startHtml(d: StartDaten, spiele: readonly Spiel[] = SPIELE): string {
  const geschenk = geschenkText(d.fish);
  // Ticket 39: der Knopf öffnet die Wahl zwischen den Otter-Spielen (gleiche Lage und Bedingung wie früher «Flussfahrt»)
  const fahrt = d.fahrtOffen && d.futter > 0 ? `<button class="btn orange small fahrt noprint" data-act="otterWahl">${d.korbBild}<span class="ganz">Otter-Spiel</span></button>` : "";
  return `<header class="kopf">${d.plitsch}<div class="bubble">${ganzeWoerter(esc(d.gruss))}</div>
      <div class="werte"><span class="chip">${d.fischBild} ${fische(d.fish)} gesammelt</span>
      <div class="geschenk"><span class="geschenk-text">${esc(geschenk)}</span><div class="progress" aria-hidden="true"><i style="width:${geschenkAnteil(d.fish)}%"></i></div></div>
      <span class="chip korb noprint">${d.korbBild}<span>Im Futterkorb: ${d.futter}</span></span>${fahrt}</div></header>
      <ul class="spiele" aria-label="Spiele">${spiele.map((s) => spielKarte(s, d)).join("")}</ul>
      <nav class="erwachsene noprint" aria-label="Für Erwachsene"><h3>Für Erwachsene</h3><button class="btn alt small" data-act="go" data-to="sheets">Papierblatt erstellen</button><button class="btn alt small" data-act="go" data-to="code">Blatt prüfen (Code)</button><button class="btn alt small" data-act="go" data-to="parents">Eltern</button></nav>`;
}
