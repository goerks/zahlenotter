/* Zahlenotter – Otter-Uhr (Ticket 19): Darstellung als HTML-Text (ohne DOM, in Vitest testbar).
   Zifferblatt als SVG (viewBox −125 … 125, Blatt r = 100, aussen Platz für das Minutenband, immer reserviert).
   Farben nur über Klassen und die Tokens --uhr-… in style.css; hier steht kein Farbwert. Der Minutenzeiger liegt immer
   zuoberst (Bildschirm und Papier), Stunden- und Minutenzeiger unterscheiden sich in Länge, Breite und Form. */
import type { Level, Task } from "./logic";
import type { BrettOptionen, BrettZustand, SpielAnsicht } from "./spielansicht";
import type { UhrAufgabe, Zeit } from "./uhr";
import { bandKnopfKosten, bandSichtbar, fmtZeit, naechsteZahl, zeigerBeschreibung, zeigerWinkel } from "./uhr";
import { esc } from "./start";

const U = (t: Task): UhrAufgabe => t.uhr as UhrAufgabe;

// ---------- Zifferblatt ----------
/** Punkt auf dem Kreis mit Radius r beim Winkel deg (im Uhrzeigersinn ab der 12) */
const pt = (r: number, deg: number): [number, number] => {
  const a = (deg * Math.PI) / 180;
  return [+(r * Math.sin(a)).toFixed(2), +(-r * Math.cos(a)).toFixed(2)];
};
/** Bogen auf dem Band von a0 bis a1 (Grad, a1 > a0) */
const bogen = (r: number, a0: number, a1: number): string => {
  const [x0, y0] = pt(r, a0), [x1, y1] = pt(r, a1);
  return `M${x0} ${y0} A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1} ${y1}`;
};
const sektor = (r: number, a0: number, a1: number): string => `M0 0 L${bogen(r, a0, a1).slice(1)} Z`;
export const BAND_R = 112.5;
/** Pfade der Zeiger (nach oben gezeichnet, gedreht mit rotate): kurz, breit, rund bzw. lang, schmal, spitz.
    Der Minutenzeiger wird dort, wo die Zahlen stehen (r = 50 bis 78), zur dünnen Nadel (Breite 2), damit die Zahl
    darunter lesbar bleibt (Nachbesserung nach Review, 7. Dezember 2026); aussen kommt wieder die Spitze. */
export const ZEIGER_STUNDE = "M-6.5 12 L-6.5 -33 Q-6.5 -44 0 -47 Q6.5 -44 6.5 -33 L6.5 12 Z";
export const NADEL_VON = 50, NADEL_BIS = 78, NADEL_HALB = 1;
export const ZEIGER_MINUTE = `M-3.4 14 L-2.9 -46 L-${NADEL_HALB} -${NADEL_VON} L-${NADEL_HALB} -${NADEL_BIS} L-2.6 -80 L0 -86 L2.6 -80 L${NADEL_HALB} -${NADEL_BIS} L${NADEL_HALB} -${NADEL_VON} L2.9 -46 L3.4 14 Z`;

export interface UhrOptionen {
  /** Papierblatt: ohne Band, schwarz-weiss, Minutenzeiger weiss mit Umriss (über Stile) */
  druck?: boolean;
  /** Band mit den Minutenzahlen 0, 5 … 55 */
  band?: boolean;
  /** Hilfe Stufe 1: gelber Stundenzeiger, Feld zwischen den Zahlen, Ringe */
  stunde?: boolean;
  /** Hilfe Stufe 2: Fünferpunkte bis zum langen Zeiger (Ablesen) */
  fuenfer?: boolean;
  /** Zeitspanne: Bogen (von dieser Minute bis zum Zeiger) mit gestricheltem alten Zeiger; mit fuenfer die Punkte darauf */
  spanneVon?: number;
  /** Punkte erscheinen nacheinander (nur gleich nach «Hilfe») */
  frisch?: boolean;
  /** Beschriftung für den Bildschirmleser (Standard: Beschreibung der Zeiger) */
  label?: string;
}

function punkt(k: number, nr: number, zahl: number, frisch: boolean): string {
  const [x, y] = pt(BAND_R, k * 30);
  return `<g class="u-punkt${frisch ? " zaehl" : ""}" style="--i:${nr}"><circle cx="${x}" cy="${y}" r="11.5"/><text x="${x}" y="${y + 0.5}">${zahl}</text></g>`;
}

/** Zifferblatt als SVG-Text */
export function uhrSvg(h: number, m: number, o: UhrOptionen = {}): string {
  const w = zeigerWinkel(h, m);
  const vb = o.druck ? "-104 -104 208 208" : "-125 -125 250 250";
  const label = o.label ?? "Uhr. " + zeigerBeschreibung(h, m);
  const band = !o.druck && (o.band || o.fuenfer);
  let s = `<svg class="uhr${o.druck ? " druck" : ""}" viewBox="${vb}" role="img" aria-label="${esc(label)}">`;
  if (band) s += `<circle class="u-band" r="${BAND_R}"/>`;
  // Fünferpunkte: hellgelbe Spur auf dem Band bis zum letzten Punkt
  const bis = Math.floor(m / 5);
  if (!o.druck && o.fuenfer && o.spanneVon == null && bis > 0) s += `<path class="u-spur" d="${bogen(BAND_R, 0, bis * 30)}"/>`;
  if (!o.druck && o.spanneVon != null && o.stunde) s += `<path class="u-spur" d="${bogen(BAND_R, o.spanneVon * 6, (o.spanneVon * 6 > w.minute ? w.minute + 360 : w.minute))}"/>`;
  s += `<circle class="u-blatt" r="100"/>`;
  if (!o.druck && o.stunde && o.spanneVon == null) {
    if (m > 0) s += `<path class="u-feld" d="${sektor(78, (h % 12) * 30, (h % 12) * 30 + 30)}"/>`;
    for (const n of m > 0 ? [h, naechsteZahl(h)] : [h]) { const [x, y] = pt(64, n * 30); s += `<circle class="u-ring" cx="${x}" cy="${y}" r="15"/>`; }
  }
  for (let i = 0; i < 60; i++) {
    const gross = i % 5 === 0, [x0, y0] = pt(92, i * 6), [x1, y1] = pt(gross ? 80 : 86.5, i * 6);
    s += `<line class="${gross ? "u-strich" : "u-strich-fein"}" x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}"/>`;
  }
  for (let n = 1; n <= 12; n++) { const [x, y] = pt(64, n * 30); s += `<text class="u-zahl" x="${x}" y="${y + 1}">${n}</text>`; }
  if (band) {
    // Punkte: Ablesen 5, 10 … bis zum langen Zeiger; Zeitspanne entlang des Bogens, gezählt ab der ersten Uhr
    const punkte = new Map<number, number>();
    if (o.fuenfer && o.spanneVon == null) for (let k = 1; k <= bis; k++) punkte.set(k % 12, k * 5);
    if (o.fuenfer && o.spanneVon != null) {
      const n = (((m - o.spanneVon) % 60) + 60) % 60 / 5;
      for (let k = 1; k <= n; k++) punkte.set((o.spanneVon / 5 + k) % 12, k * 5);
    }
    let nr = 0;
    for (let k = 0; k < 12; k++) {
      if (punkte.has(k)) continue;
      const [x, y] = pt(BAND_R, k * 30);
      s += `<text class="u-band-zahl" x="${x}" y="${y + 0.5}">${k * 5}</text>`;
    }
    for (const [k, zahl] of [...punkte.entries()].sort((a, b) => a[1] - b[1])) s += punkt(k, nr++, zahl, !!o.frisch);
  }
  const hilfeStunde = !o.druck && o.stunde && o.spanneVon == null;
  if (!o.druck && o.spanneVon != null && o.stunde) s += `<path class="u-zm alt" transform="rotate(${o.spanneVon * 6})" d="${ZEIGER_MINUTE}"/>`;
  s += `<path class="u-zh${hilfeStunde ? " hilfe" : ""}" transform="rotate(${w.stunde})" d="${ZEIGER_STUNDE}"/>`;
  s += `<path class="u-zm" transform="rotate(${w.minute})" d="${ZEIGER_MINUTE}"/>`;
  s += `<circle class="u-achse" r="8"/><circle class="u-achse-innen" r="3"/>`;
  return s + "</svg>";
}

// ---------- Antwortfelder (Muster wie die Felder im Kiosk) ----------
const iconStunde = '<svg class="zeiger-icon" width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><rect class="u-zh" x="7.5" y="5" width="7" height="13" rx="3.5"/></svg>';
const iconMinute = '<svg class="zeiger-icon" width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><path class="u-zm" d="M9.6 21 L10 4 L11 1 L12 4 L12.4 21Z"/></svg>';
const FELD_NAME = ["Stunde", "Minuten"];
/** Text im Feld: nach «richtig» die Minuten immer zweistellig («3 : 05»), die Stunde wie eingetippt */
export const feldText = (t: Task, i: number): string => (t.st[i] === "ok" && U(t).art === "ablesen" && i === 1 ? t.val[i].padStart(2, "0") : t.val[i]);
function feldHtml(t: Task, ti: number, i: number, z: BrettZustand, name: string): string {
  const st = t.st[i];
  let cls = "cell blank" + (st === "ok" ? " ok" : st === "bad" ? " bad" : "");
  if (z.aktiv === i) cls += " active";
  if (z.hinweis === i) cls += " hint";
  const txt = esc(feldText(t, i));
  return st === "ok"
    ? `<div class="${cls}" role="img" aria-label="${name}: ${txt}">${txt}</div>`
    : `<button class="${cls}" data-act="cell" data-t="${ti}" data-i="${i}" aria-label="${name}">${txt}</button>`;
}
function antwortHtml(t: Task, ti: number, z: BrettZustand): string {
  if (U(t).art === "spanne") {
    return `<div class="uhr-antwort" role="group" aria-label="Wie viele Minuten"><div class="uhr-feld">${feldHtml(t, ti, 0, z, "Minuten")}</div><span class="uhr-einheit" aria-hidden="true">Minuten</span></div>`;
  }
  return `<div class="uhr-antwort" role="group" aria-label="Deine Zeit">
    <div class="uhr-feld">${feldHtml(t, ti, 0, z, FELD_NAME[0])}<span class="uhr-lbl" aria-hidden="true">${iconStunde}Stunde</span></div>
    <span class="uhr-dp" aria-hidden="true">:</span>
    <div class="uhr-feld">${feldHtml(t, ti, 1, z, FELD_NAME[1])}<span class="uhr-lbl" aria-hidden="true">${iconMinute}Minuten</span></div></div>`;
}
/** Zwei Uhren «von» und «bis» mit den Zeiten in Ziffern darunter */
function paarHtml(u: UhrAufgabe, druck: boolean, z: BrettZustand | null): string {
  const von = u.von as Zeit, bis = u.bis as Zeit, h = u.hilfe;
  const fig = (zeit: Zeit, wort: string, svg: string) => `<figure><div class="uhr-rahmen">${svg}</div><figcaption><span>${wort}</span>${fmtZeit(zeit.h, zeit.m)}</figcaption></figure>`;
  const erste = uhrSvg(von.h, von.m, { druck, band: !druck && bandSichtbar0(u), label: "Erste Uhr. " + zeigerBeschreibung(von.h, von.m) });
  const zweite = uhrSvg(bis.h, bis.m, {
    druck, band: !druck && bandSichtbar0(u), stunde: !druck && h.stunde, fuenfer: !druck && h.fuenfer, spanneVon: druck || !h.stunde ? undefined : von.m,
    frisch: !!z?.frisch, label: "Zweite Uhr. " + zeigerBeschreibung(bis.h, bis.m),
  });
  return `<div class="uhr-paar">${fig(von, "von", erste)}${fig(bis, "bis", zweite)}</div>`;
}
const bandSichtbar0 = (u: UhrAufgabe): boolean => u.hilfe.band || u.hilfe.fuenfer;

/** Papierblatt: Schreiblinien «____ : ____» mit «Stunde» und «Minuten» bzw. «____ Minuten», mit Lösung für die Eltern */
function linienHtml(t: Task, sol: boolean): string {
  const l = (v: number | string) => `<i>${sol ? `<b class="sol">${v}</b>` : ""}</i>`;
  if (U(t).art === "spanne") return `<div class="ulinie">${l(t.sol[0])} Minuten</div>`;
  return `<div class="ulinie">${l(t.sol[0])}<span aria-hidden="true">:</span>${l(String(t.sol[1]).padStart(2, "0"))}</div><div class="ulbl"><span>Stunde</span><span>Minuten</span></div>`;
}

export function brettHtml(t: Task, ti: number, o: BrettOptionen, z: BrettZustand): string {
  const u = U(t);
  if (o.static) {
    const bild = u.art === "spanne" ? paarHtml(u, true, null) : `<div class="uhr-rahmen">${uhrSvg(u.h, u.m, { druck: true })}</div>`;
    return `<div class="uhr-blatt${u.art === "spanne" ? " paar" : ""}">${bild}${linienHtml(t, !!o.sol)}</div>`;
  }
  const bild = u.art === "spanne" ? paarHtml(u, false, z)
    : `<div class="uhr-rahmen">${uhrSvg(u.h, u.m, { band: bandSichtbar(t), stunde: u.hilfe.stunde, fuenfer: u.hilfe.fuenfer, frisch: !!z.frisch })}</div>`;
  return `<div class="uhr-buehne">${bild}</div>${antwortHtml(t, ti, z)}`;
}

// ---------- Werkzeug, Sätze ----------
const bandIcon = '<svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><circle cx="13" cy="13" r="8"/><circle cx="13" cy="13" r="11.5" stroke-dasharray="2 3.4"/></svg>';
/** Schild am Knopf, gleiches Muster wie costBadge in ui.ts */
export const kostenSchild = (cost: 0 | 1): string => `<span class="badge${cost ? " cost" : ""}">${cost ? "1 Hilfepunkt" : "gratis"}</span>`;
export function werkzeugKnopf(t: Task): string {
  return bandSichtbar(t)
    ? `<button class="btn alt on" data-act="werkzeug" aria-pressed="true">${bandIcon}<span>Minuten ausblenden</span></button>`
    : `<button class="btn alt" data-act="werkzeug" aria-pressed="false">${bandIcon}<span>Minuten zeigen</span>${kostenSchild(bandKnopfKosten(t))}</button>`;
}

export const UHR_SAETZE: Record<string, string> = {
  leer: "Fülle erst beide Felder aus, dann prüfe ich.",
  leer1: "Fülle erst beide Felder aus, dann prüfe ich.",
  leer2: "Fülle erst beide Felder aus, dann prüfe ich.",
  leerSpanne: "Schreib zuerst die Minuten ins Feld.",
  minutenZuGross: "Eine Stunde hat nur 60 Minuten.",
  stundeZuGross: "So viele Stunden hat ein Tag nicht.",
  stunde24: "Nach 23 Uhr kommt 0 Uhr. Schreib 12 oder 0.",
  fast: "Fast! Die orangen Felder stimmen noch nicht.",
  knapp: " Ganz knapp daneben. Schau den Zeiger nochmals genau an.",
  tippen: "Trage die Zeiten von deinem Papierblatt ein. Tippe ein leeres Feld an.",
  blatt: "Tippe ein leeres Feld an und gib deine Zeit vom Papier ein.",
  vertauscht: "Schau nochmals: Der kurze Zeiger zeigt die Stunde, der lange die Minuten.",
  stundeZuWeit: "Die Minuten stimmen! Der kurze Zeiger ist noch nicht bei der nächsten Zahl. Welche Zahl hat er schon geschafft?",
  zahlStattMinuten: "Der lange Zeiger zeigt auf eine Zahl. Jede Zahl sind 5 Minuten. Wie viele Minuten sind das?",
  sonst: "Fast! Schau den Zeiger nochmals genau an.",
  spanne: "Noch nicht. Zähl in Fünfern von der ersten Uhr bis zur zweiten.",
  wechsel: "Jetzt der lange Zeiger: Wie viele Minuten sind das?",
};
/** Sätze mit Zahlen aus der Aufgabe (Detail-Design); die übrigen kommen aus UHR_SAETZE */
export function satz(t: Task, key: string): string | null {
  const u = U(t);
  if (key === "stundeZuWeit") return `Die Minuten stimmen! Der kurze Zeiger ist noch nicht bei der ${naechsteZahl(u.h)}. Welche Zahl hat er schon geschafft?`;
  if (key === "zahlStattMinuten") { const z = u.m / 5; return `Der lange Zeiger zeigt auf die ${z}. ${z === 1 ? "Das ist ein Fünfer." : `Das sind ${z} Fünfer.`} Wie viele Minuten sind das?`; }
  return UHR_SAETZE[key] ?? null;
}

export const auftrag = (t: Task): string => (U(t).art === "spanne" ? "Wie lange dauert es?" : "Wie spät ist es?");
const START_ABLESEN = ["Schau zuerst den kurzen Zeiger an. Er zeigt die Stunde.", "Der kurze Zeiger zeigt die Stunde, der lange die Minuten.", "Wie spät ist es? Du schaffst das!"];
export function startSatz(t: Task, k: number): string {
  return U(t).art === "spanne" ? "Der lange Zeiger wandert von der ersten Uhr zur zweiten. Wie viele Minuten sind das?" : START_ABLESEN[k % 3];
}
/** Zeile im Fenster nach dem Lösen: nur Ziffern, keine Sprechweise; die Stunde immer 1 bis 12 */
export function fensterZeile(t: Task): string {
  const u = U(t);
  if (u.art === "spanne") return `Von ${fmtZeit(u.von!.h, u.von!.m)} bis ${fmtZeit(u.bis!.h, u.bis!.m)} sind es <b>${t.sol[0]} Minuten</b>.`;
  return `<b class="uhr-zeit">${fmtZeit(u.h, u.m)}</b>`;
}
export function blattAnleitung(sheet: { level: Level; station: string }): string {
  const text = sheet.station === "3d" ? "1 bis 4: Wie spät ist es? Schreibe die Zeit unter die Uhr. 5 und 6: Wie lange dauert es?"
    : sheet.station === "3c" ? "Wie lange dauert es? Schreibe die Minuten auf die Linie."
    : "Wie spät ist es? Schreibe die Zeit unter jede Uhr.";
  return `<p class="instr">${text}</p>`;
}

export const UHR_ANSICHT: SpielAnsicht = {
  brett: brettHtml,
  platz: () => "",
  auftrag,
  werkzeugKnopf,
  saetze: UHR_SAETZE,
  satz,
  startSatz,
  // Wechsel ins Feld «Minuten», wenn die Stunde schon dasteht
  wechselSatz: (t, nach) => (U(t).art === "ablesen" && nach === 1 && t.val[0] !== "" && t.st[1] !== "ok" ? UHR_SAETZE.wechsel : null),
  fensterZeile,
  blattAnleitung,
  blattFuss: "Fertig? Prüfe deine Zeiten!",
  geloest: "Uhr-Aufgaben gelöst",
  blattWahl: "Otter-Uhr (6 Uhren)",
  trennTasten: [":", "."],
};
