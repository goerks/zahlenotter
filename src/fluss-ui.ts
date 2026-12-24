/* Zahlenotter – Plitschs Flussfahrt: Bildschirm mit Zeichenfläche (Ticket 13).
   Die Spielregeln stehen in `fluss.ts`; hier nur Zeichnen, Eingabe, Pause und die Fenster.
   Farben kommen aus den Variablen in `style.css` (`:root`), nicht als Einzelwerte.
   Ticket 38: Im Startfenster wählt das Kind ein Tier (Schildkröte, Otter, Fisch); Antippen wählt nur, gestartet wird mit «Los».
   Ufer und Wellen ziehen im Tempo des Flusses, Wellen und Bugwelle werden mit der Stufe länger. Keine Zahl, kein Ton, keine Ansage. */
import * as F from "./fluss";
import type { Tempo } from "./storage";

export type Stimmung = "happy" | "cheer" | "think";
export interface FlussOptionen {
  seed: string;
  /** Futterkorb beim Einstieg */
  futter: number;
  /** Ticket 38: höchstes Tier, das die Eltern erlauben (darüber fehlen die Tiere ganz) */
  hoechst: Tempo;
  /** Ticket 38: vorgewähltes Tier (aus `tierVorwahl`) */
  vorwahl: Tempo;
  /** Ticket 38: der Fluss darf unterwegs schneller werden (nicht bei «Bewegung reduzieren») */
  steigt: boolean;
  /** Gerät wünscht weniger Bewegung */
  wenigerBewegung: boolean;
  /** Satz «Die Fische im Fluss gehören dem Fluss …» nur beim ersten Mal */
  ersteFahrt: boolean;
  /** Geschenke von Plitsch: 0 keine, 1 Schal, 2 Brille, 3 Krone */
  geschenke: number;
  /** Plitsch als Bild für die Fenster (aus der Oberfläche) */
  plitsch: (stimmung: Stimmung, groesse: number) => string;
  /** «Los»: die Fahrt beginnt (Fahrten +1, offene Fahrt geschlossen). `wahl`: das gewählte Tier, leer, wenn keine Wahl zu sehen war */
  onStart: (wahl: Tempo | "") => void;
  /** ein Abschnitt ist beendet; gibt den neuen Korb und die gebuchte Zahl gegessener Fische zurück (schon gespeichert) */
  onAbschnitt: (nr: number, von: number) => { korb: number; gegessen: number };
  onEnde: (e: { entdeckt: number; frueh: boolean }) => void;
  onGezaehlt: (richtig: boolean) => void;
  /** vor «Los»: zurück, die Fahrt bleibt offen */
  onZurueck: () => void;
  onAufgaben: () => void;
  onStartseite: () => void;
  /** Testmodus über …/#fluss (Ticket 13): nichts wird gebucht, am Ende eine weitere Fahrt (seit Ticket 38 mit der normalen Tierwahl) */
  test?: { wiederText: string; onWieder: () => void };
}
export type Zustand = "bereit" | "faehrt" | "pause" | "ende";
export interface FlussSteuerung { stoppen: () => void; zustand: () => Zustand; fahrt: () => F.Fahrt | null }

const ZUSAMMENSTOSS = ["Hoppla!", "Uff, weiter geht’s!", "Autsch, nicht schlimm!"];
const fische = (n: number) => (n === 1 ? "1 Fisch" : n + " Fische");
/** So lange steht ein Satz im Fluss (Sekunden): 3 s voll sichtbar, damit auch langsame Leserinnen ihn schaffen,
    danach blendet er in gut 0,3 s aus. */
export const SATZ_S = 3.35;
/** Kleinste Schrift der Sätze im Fluss (px). */
export const SATZ_PX = 18;

/** Satz nach Abschnitt `k` von `a` (nicht nach dem letzten). «Die Hälfte» nur, wenn sie wirklich erreicht ist. */
export function satzNachAbschnitt(k: number, a: number): string {
  if (k === 1) return "Mjam, ein Fisch aus dem Korb!";
  if (k === a - 1) return "Gleich geschafft!";
  if (2 * k === a) return "Schon die Hälfte!";
  if (k === 2) return "Schon 2 geschafft!";
  return "Bald bin ich zu Hause!";
}
/** Ansage bei wenig Futter (1 bis 4 Fische), sonst leer. Vor «Los» ohne die Frage, denn der Knopf heisst «Los». */
export function wenigFutterSatz(futter: number, frage = true): string {
  if (futter >= 5 || futter <= 0) return "";
  const satz = futter === 1
    ? "Ich habe nur 1 Fisch im Korb. Das reicht für 1 Abschnitt."
    : `Ich habe nur ${futter} Fische im Korb. Das reicht für ${futter} Abschnitte.`;
  return frage ? satz + " Fahren wir?" : satz;
}
/** Sätze im Startfenster, durchgehend in Plitschs Ich-Form. */
export function startSaetze(futter: number, ersteFahrt: boolean): string[] {
  return [
    wenigFutterSatz(futter, false),
    "Tippe links oder rechts. Dann schwimme ich zur Seite.",
    "Ich suche Fische im Fluss. Zu Hause zählen wir sie.",
    ersteFahrt ? "Die Fische im Fluss gehören dem Fluss. Aus deinem Korb esse ich nur einen pro Abschnitt." : "",
  ].filter(Boolean);
}
// ---------- Tierwahl im Startfenster (Ticket 38) ----------
const TIERE: readonly Tempo[] = ["gemuetlich", "normal", "flott"];
/** Sichtbare Namen der Tiere (Speicher-Kennungen bleiben `gemuetlich`, `normal`, `flott`). */
export const TEMPO_TIER_NAME: Record<Tempo, string> = { gemuetlich: "Schildkröte", normal: "Otter", flott: "Fisch" };
/** Name der Gruppe und Frage von Plitsch */
export const TEMPO_FRAGE = "Wie schnell schwimmen wir?";
export const TEMPO_ANSTIEG = "Unterwegs wird der Fluss etwas schneller.";
/** Tiere bis zur Grenze der Eltern, langsam nach schnell. Darüber fehlen sie ganz (Entscheid von Michael 17.12.2026). */
export function erlaubteTiere(hoechst: Tempo): Tempo[] {
  const i = TIERE.indexOf(hoechst);
  return TIERE.slice(0, (i < 0 ? TIERE.length - 1 : i) + 1);
}
/** Blase zum Tempo (UX-Nachtrag 2.): `anzahl` Tiere im Fenster, `schneller` = `wirdSchneller(steigt, abschnitte)`.
    Leer heisst: keine Blase. */
export function tempoSatz(anzahl: number, schneller: boolean): string {
  if (anzahl >= 2) return schneller ? `${TEMPO_FRAGE} ${TEMPO_ANSTIEG}` : TEMPO_FRAGE;
  return schneller ? TEMPO_ANSTIEG : "";
}
/** Tierbilder als SVG im Code, Farben nur über Variablen: Schildkröte grün, Otter wie Plitsch, Fisch blau wie der Sammelfisch. */
export function tempoTierBild(t: Tempo, klasse = "tempotier-bild"): string {
  const k = `class="${klasse}" viewBox="0 0 64 64" aria-hidden="true"`;
  if (t === "gemuetlich") return `<svg ${k}><path d="M9 40 L2 43 L9 45Z" fill="var(--tempo-kroete)"/><ellipse cx="17" cy="45" rx="5" ry="4" fill="var(--tempo-kroete)"/><ellipse cx="41" cy="45" rx="5" ry="4" fill="var(--tempo-kroete)"/><circle cx="53" cy="35" r="7" fill="var(--tempo-kroete)"/><circle cx="55.5" cy="33" r="1.5" fill="var(--ink)"/><path d="M7 43 C8 20 48 20 49 43 Z" fill="var(--tempo-kroete-panzer)" stroke="var(--tempo-kroete-d)" stroke-width="2" stroke-linejoin="round"/><path d="M19 34 L28 28 L37 34 L34 41 L22 41 Z" fill="var(--tempo-kroete)" stroke="var(--tempo-kroete-d)" stroke-width="1.5" stroke-linejoin="round"/></svg>`;
  if (t === "normal") return `<svg ${k}><circle cx="16" cy="18" r="7" fill="var(--otter)"/><circle cx="48" cy="18" r="7" fill="var(--otter)"/><circle cx="16" cy="18" r="3.2" fill="var(--otter-belly)"/><circle cx="48" cy="18" r="3.2" fill="var(--otter-belly)"/><circle cx="32" cy="35" r="20" fill="var(--otter)"/><ellipse cx="32" cy="43" rx="11" ry="8" fill="var(--otter-belly)"/><circle cx="24" cy="31" r="2.6" fill="var(--ink)"/><circle cx="40" cy="31" r="2.6" fill="var(--ink)"/><ellipse cx="32" cy="39" rx="3.6" ry="2.6" fill="var(--maul)"/><path d="M28 45 Q32 48 36 45" fill="none" stroke="var(--maul)" stroke-width="1.8" stroke-linecap="round"/></svg>`;
  return `<svg ${k}><path d="M5 32 Q25 13 43 30 L58 20 V44 L43 34 Q25 51 5 32Z" fill="var(--sammelfisch)" stroke="var(--sammelfisch-d)" stroke-width="2" stroke-linejoin="round"/><circle cx="15" cy="30" r="3" fill="var(--card)"/><circle cx="15" cy="30" r="1.4" fill="var(--ink)"/></svg>`;
}
const hakenKlein = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 13l4 4L19 7"/></svg>';
/** Tierknöpfe (mindestens zwei Tiere, sonst keine Gruppe). Gewählt: Klasse `on`, `aria-pressed`, Haken (nur Bild). */
export function tierWahlHtml(tiere: readonly Tempo[], gewaehlt: Tempo): string {
  if (tiere.length < 2) return "";
  const knoepfe = tiere.map((t, i) => {
    const on = t === gewaehlt;
    return `<button class="tempotier${on ? " on" : ""}" data-fl="tier" data-v="${t}" aria-pressed="${on}" aria-label="${TEMPO_TIER_NAME[t]}, Taste ${i + 1}">${tempoTierBild(t)}<span class="tempotier-wort">${TEMPO_TIER_NAME[t]}</span><span class="tempotier-haken" aria-hidden="true">${hakenKlein}</span></button>`;
  }).join("");
  return `<div class="tempotiere${tiere.length === 2 ? " zwei" : ""}" role="group" aria-label="${TEMPO_FRAGE}">${knoepfe}</div>`;
}
export interface StartFenster {
  /** Plitsch als SVG-Text */
  plitsch: string;
  /** bisherige Sätze aus `startSaetze` */
  saetze: string[];
  tiere: readonly Tempo[];
  gewaehlt: Tempo;
  /** `wirdSchneller(steigt, abschnitte)` */
  schneller: boolean;
  /** Testmodus: Zeile «Testfahrt: nichts wird gespeichert» ganz oben */
  test: boolean;
}
const blasenHtml = (t: string) => `<div class="bubble fluss-blase">${t}</div>`;
/** Inhalt des Startfensters: (Testzeile), Plitsch, bisherige Blasen, Blase zum Tempo, Tierknöpfe, «Los». */
export function startFensterHtml(d: StartFenster): string {
  const satz = tempoSatz(d.tiere.length, d.schneller);
  return `${d.test ? '<span class="badge-test">Testfahrt: nichts wird gespeichert</span>' : ""}${d.plitsch}${d.saetze.map((x) => blasenHtml(x)).join("")}${satz ? blasenHtml(satz) : ""}${tierWahlHtml(d.tiere, d.gewaehlt)}<div class="fluss-knoepfe"><button class="btn orange" data-fl="los">Los</button></div>`;
}
/** Ansage beim Öffnen: die bisherigen Sätze, dann die Blase zum Tempo, falls es sie gibt. */
export function startAnsage(saetze: readonly string[], anzahl: number, schneller: boolean): string {
  return [...saetze, tempoSatz(anzahl, schneller)].filter(Boolean).join(" ");
}

// ---------- Wellen und Bugwelle (Ticket 38) ----------
/** Halbe Länge einer Welle in CSS-Pixeln, Deckkraft und Bugwelle (Länge bei Stufe 1 geteilt durch Länge bei Stufe 0). */
export const WELLE_HALB = { grund: 14, hoechst: 24 } as const;
export const WELLE_DECKKRAFT = { grund: 0.35, hoechst: 0.45 } as const;
export const BUGWELLE_FAKTOR = 2;
/** Länge der Bugwelle im Grundtempo als Anteil an Plitschs Grösse (UX: «kurz», eine Stufe schneller etwa doppelt so lang). */
export const BUGWELLE_GRUND = 0.8;
/** Wellen und Bugwelle zum Versatz `stufe` (0 bis 1, sonst begrenzt; NaN ergibt 0), linear, auf 3 Stellen gerundet. */
export function wellenBild(stufe: number): { halb: number; deckkraft: number; bug: number } {
  const s = Number.isFinite(stufe) ? Math.max(0, Math.min(1, stufe)) : 0;
  const r = (x: number) => Math.round(x * 1000) / 1000;
  return {
    halb: r(WELLE_HALB.grund + (WELLE_HALB.hoechst - WELLE_HALB.grund) * s),
    deckkraft: r(WELLE_DECKKRAFT.grund + (WELLE_DECKKRAFT.hoechst - WELLE_DECKKRAFT.grund) * s),
    bug: r(1 + (BUGWELLE_FAKTOR - 1) * s),
  };
}

export function korbSatz(gegessen: number): string {
  return gegessen === 0 ? "Aus dem Korb habe ich nichts gegessen." : `Aus dem Korb habe ich ${fische(gegessen)} gegessen. Danke!`;
}
export function fruehSatz(gegessen: number): string {
  return gegessen === 0
    ? "Danke fürs Mitfahren! Aus dem Korb habe ich nichts gegessen."
    : `Danke fürs Mitfahren! Ich habe nur ${fische(gegessen)} aus dem Korb gegessen. Die anderen bleiben drin.`;
}
/** Antwort auf die Zählfrage. Falsch: bis 5 Fische zählt Plitsch einzeln vor, darüber in Fünfern. */
export function zaehlAntwort(n: number, richtig: boolean): string {
  if (richtig) return `Genau, ${fische(n)}! In Fünferreihen kann man gut zählen.`;
  if (n === 1) return "Schau: 1 Fisch.";
  const zaehlen = n <= 5 ? Array.from({ length: n }, (_, i) => i + 1).join(", ") : F.fuenferReihen(n).join(" und ");
  return `Zählen wir zusammen: ${zaehlen}. Es sind ${n} Fische.`;
}
// ---------- Plitschs Bewegung (Rückmeldung von Michael, 1. Dezember 2026) ----------
/** Plitschs Haltung in einem Moment. Winkel in Grad (positiv = nach rechts geneigt), Längen in Vielfachen seiner
    Grösse. Alles hängt nur von der Spielzeit ab (steht in der Pause still, unabhängig von der Bildrate). */
export interface OtterPose {
  /** Neigung von Kopf und Körper */
  neigung: number;
  /** Ausschlag des Schwanzes */
  schwanz: number;
  /** Paddeln der Vorderpfoten, −1 … 1 (links und rechts gegengleich) */
  pfote: number;
  /** leichtes Auf und Ab */
  auf: number;
  /** Kopfruck nach vorn beim Zuschnappen, 0 … 1 */
  kopf: number;
  /** Maul offen, 0 … 1 */
  maul: number;
  /** Rückstoss nach einem Zusammenstoss, nach hinten (weg vom Hindernis), in Vielfachen seiner Grösse */
  rueck: number;
  /** leichte Drehung beim Rückstoss (Grad) */
  dreh: number;
  /** Augen kurz zugekniffen */
  augenZu: boolean;
}
/** Zusammenstoss: Rückstoss in 0,15 s, dann gedämpft zurück bis 0,6 s */
export const STOSS_AN_S = 0.15;
export const STOSS_S = 0.6;
export const STOSS_RUECK = 0.08;
export const STOSS_DREH_GRAD = 18;
/** Augen zu (bei weniger Bewegung als Standbild etwas kürzer) */
export const AUGEN_ZU_S = 0.4;
export const STOSS_STILL_S = 0.3;
/** Spritzer und Wellenring an der Kontaktstelle; das getroffene Hindernis wackelt kurz */
export const SPRITZ_S = 0.5;
export const WACKEL_S = 0.3;

/** Verlauf des Rückstosses, 0 … 1: schnell weg (Sinus), dann gedämpft zurück (ease-out), ab STOSS_S genau 0. */
export function stossKurve(dt: number): number {
  if (!(dt >= 0) || dt >= STOSS_S) return 0;
  if (dt < STOSS_AN_S) return Math.sin((dt / STOSS_AN_S) * (Math.PI / 2));
  const u = (dt - STOSS_AN_S) / (STOSS_S - STOSS_AN_S);
  return (1 - u) * (1 - u);
}
export const SCHAUKEL_HZ = 0.6;
export const SCHAUKEL_GRAD = 3;
export const SCHWANZ_GRAD = 8;
export const WECHSEL_GRAD = 12;
export const WECHSEL_SCHWANZ_GRAD = 18;
/** Spurwechsel: kurz neigen (bis 0,08 s), dann gedämpft aufrichten; nach 0,4 s wieder aufrecht */
export const WECHSEL_S = 0.4;
/** Zuschnappen: Maul auf und zu in 0,25 s */
export const BISS_S = 0.25;
/** bei weniger Bewegung: Maul als Standbild so lange offen */
export const BISS_STILL_S = 0.2;
/** Glitzern und Blasen am Maul */
export const GLITZER_S = 0.6;

/** Verlauf der Neigung beim Spurwechsel, 0 … 1 mit kleinem Nachschwingen (höchstens etwa 10 %), danach 0. */
export function wechselKurve(dt: number): number {
  if (!(dt >= 0) || dt >= WECHSEL_S) return 0;
  const an = 0.08;
  if (dt < an) return Math.sin((dt / an) * (Math.PI / 2));
  const u = (dt - an) / (WECHSEL_S - an);
  return (1 - u) * (1 - u) * Math.cos(u * Math.PI * 1.2);
}
/** Plitschs Haltung zur Spielzeit `t`. `wechsel`: letzter Spurwechsel (Zeit und Richtung), `biss`: Zeit des letzten
    gefangenen Fischs. Bei weniger Bewegung kein Schaukeln, keine Neigung; der Biss als kurzes Standbild. */
export function otterPose(
  t: number, wechsel: { t0: number; dir: -1 | 1 } | null, biss: number | null, wenigBewegung: boolean,
  stoss: { t0: number; dir: -1 | 1 } | null = null,
): OtterPose {
  const db = biss === null ? -1 : t - biss;
  const ds = stoss ? t - stoss.t0 : -1;
  if (wenigBewegung) {
    return { neigung: 0, schwanz: 0, pfote: 0, auf: 0, kopf: 0, maul: db >= 0 && db < BISS_STILL_S ? 1 : 0, rueck: 0, dreh: 0, augenZu: ds >= 0 && ds < STOSS_STILL_S };
  }
  const ks = stossKurve(ds);
  const w = 2 * Math.PI * SCHAUKEL_HZ;
  const dw = wechsel ? t - wechsel.t0 : -1, dir = wechsel ? wechsel.dir : 1;
  const k = wechselKurve(dw), kNach = wechselKurve(dw - 0.05);
  const biss01 = db >= 0 && db < BISS_S ? Math.sin((db / BISS_S) * Math.PI) : 0;
  return {
    neigung: SCHAUKEL_GRAD * Math.sin(w * t) + WECHSEL_GRAD * dir * k,
    schwanz: SCHWANZ_GRAD * Math.sin(w * t - Math.PI / 2) - WECHSEL_SCHWANZ_GRAD * dir * kNach,
    pfote: Math.sin(2 * w * t),
    auf: 0.03 * Math.sin(2 * w * t + 0.6),
    kopf: biss01,
    maul: biss01,
    rueck: STOSS_RUECK * ks + 0,
    dreh: STOSS_DREH_GRAD * (stoss ? stoss.dir : 1) * ks + 0, // «+ 0» macht aus −0 eine 0
    augenZu: ds >= 0 && ds < AUGEN_ZU_S,
  };
}

/** Höhe einer Reihe im Bild: bei `vor` = Sichtzeit liegt ihre Mitte am oberen Bildrand (dann ist sie schon halb
    zu sehen), bei `vor` = 0 auf Plitschs Höhe `yP`. So ist jede Reihe mindestens die Sichtzeit lang zu sehen. */
export const reiheY = (vor: number, sicht: number, yP: number): number => yP - (vor / sicht) * yP;
/** Ab diesem Vorlauf wird eine Reihe gezeichnet: sie gleitet ganz von oberhalb des Rands (Höhe `rand`) herein. */
export const zeichenVorlauf = (sicht: number, yP: number, rand: number): number => (sicht * (yP + rand)) / yP;
/** Wie lange ein Hindernis mit halber Höhe `h` vor dem Erreichen von Plitsch zu sehen ist (Sekunden). */
export const sichtbarVorher = (sicht: number, yP: number, h: number): number => (sicht * (yP + h)) / yP;

export const korbIcon = '<svg class="korb-ico" width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10 Q12 2 17 10" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M3 10h18l-2.2 9.2a2 2 0 0 1-2 1.6H7.2a2 2 0 0 1-2-1.6Z" fill="currentColor"/><path d="M8 13.5v4M12 13.5v4M16 13.5v4" stroke="var(--korb)" stroke-width="1.8" stroke-linecap="round"/></svg>';
const fischIcon = '<svg class="zfisch" viewBox="0 0 32 20" aria-hidden="true"><path d="M2 10 Q12 1 22 10 L30 4 V16 L22 10 Q12 19 2 10Z" fill="var(--gold)" stroke="var(--fisch-rand)" stroke-width="1.2"/><circle cx="8" cy="8.6" r="1.6" fill="var(--ink)"/></svg>';
const hakenIcon = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 13l4 4L19 7"/></svg>';
const zurueckIcon = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
const pfeil = (d: string) => `<svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;

interface Farben { [k: string]: string }
const FARBEN = ["water", "bank", "bank-d", "stone", "stone-l", "log", "log-l", "leaf", "leaf-l", "hindernis-rand", "gold", "fisch-rand", "otter", "otter-d", "otter-belly", "ink", "card", "schal", "korb-ink", "maul", "glitzer", "blase", "spritzer"];

export function starteFluss(root: HTMLElement, o: FlussOptionen): FlussSteuerung {
  // Ticket 38: Tiere bis zur Grenze der Eltern; die Vorwahl liegt immer darin
  const tiere = erlaubteTiere(o.hoechst);
  let wahl: Tempo = tiere.includes(o.vorwahl) ? o.vorwahl : tiere[tiere.length - 1];
  const fahrt = F.neueFahrt(o.seed, o.futter, wahl, o.steigt);
  if (!fahrt) { o.onZurueck(); return { stoppen: () => {}, zustand: () => "ende", fahrt: () => null }; }
  // Die Fahrt wird beim Antippen eines Tiers aus demselben Seed neu gebaut (vor «Los»; die Zahl der Abschnitte bleibt)
  let f: F.Fahrt = fahrt;
  const test = o.test;
  let zustand: Zustand = "bereit";
  let korb = o.futter, gegessen = 0, raf = 0, last = 0, laufend = true;
  let frage: F.ZaehlFrage | null = null, beantwortet = false;
  let vx = F.START_SPUR as number, satz = "", satzZeit = 0, sprung = -1, stossNr = 0;
  // Bewegung von Plitsch: letzter Spurwechsel und letzter gefangener Fisch (Spielzeit)
  let wechsel: { t0: number; dir: -1 | 1 } | null = null;
  let biss: { t0: number; x: number } | null = null;
  // letzter Zusammenstoss: Zeit, Drehrichtung, getroffene Reihe und Spur (für Spritzer und Wackeln)
  let stoss: { t0: number; dir: -1 | 1; reihe: number; spur: number } | null = null;
  let quer = window.innerWidth > window.innerHeight;
  const weniger = o.wenigerBewegung;

  root.className = "fluss noprint";
  root.innerHTML = `<div class="topbar fluss-leiste">
      <button class="btn alt small" data-fl="links">${zurueckIcon} Zurück</button>
      <div class="dots ring" role="img" aria-label="Abschnitt 1 von ${f.abschnitte}">${Array.from({ length: f.abschnitte }, () => '<span class="dot"></span>').join("")}</div>
      <span class="chip korb" data-fl-korb aria-label="Im Futterkorb: ${korb}">${korbIcon}<span>${korb}</span></span></div>
    <div class="fluss-feld" tabindex="0" aria-label="Spielfeld: Plitsch im Fluss. Tippe links oder rechts.">
      <div class="fluss-wasser"><canvas aria-hidden="true"></canvas></div>
      <div class="fluss-pfeil links" aria-hidden="true">${pfeil("M15 5l-7 7 7 7")}</div>
      <div class="fluss-pfeil rechts" aria-hidden="true">${pfeil("M9 5l7 7-7 7")}</div>
      <div class="fluss-ov"></div>
    </div>
    <div class="sr-only" aria-live="polite" data-fl-ansage></div>`;
  const $ = <T extends Element>(s: string) => root.querySelector(s) as T;
  const leiste = $<HTMLButtonElement>('[data-fl="links"]');
  const dots = $<HTMLElement>(".dots");
  const korbChip = $<HTMLElement>("[data-fl-korb]");
  const feld = $<HTMLElement>(".fluss-feld");
  const wasser = $<HTMLElement>(".fluss-wasser");
  const cv = $<HTMLCanvasElement>("canvas");
  const pl = $<HTMLElement>(".fluss-pfeil.links"), pr = $<HTMLElement>(".fluss-pfeil.rechts");
  const ov = $<HTMLElement>(".fluss-ov");
  const ansage = $<HTMLElement>("[data-fl-ansage]");
  const ctx = cv.getContext("2d");
  const farbe: Farben = {};
  const css = getComputedStyle(document.documentElement);
  for (const k of FARBEN) farbe[k] = css.getPropertyValue("--" + k).trim() || "gray";
  const schrift = getComputedStyle(document.body).fontFamily || "sans-serif";

  let W = 0, H = 0;
  const setZustand = (z: Zustand) => { zustand = z; root.dataset.zustand = z; };
  setZustand("bereit");
  root.dataset.spur = String(f.spur);
  // Testanker (nicht sichtbar): gewähltes Tier und Versatz des laufenden Abschnitts
  root.dataset.tier = wahl;
  root.dataset.stufe = "0";

  let ansageWechsel = false;
  function sag(text: string, aufBild = true) {
    ansageWechsel = !ansageWechsel;
    ansage.textContent = text + (ansageWechsel ? "" : " ");
    if (aufBild) { satz = text; satzZeit = SATZ_S; }
  }
  function punkte() {
    const n = Math.min(f.abschnitt + 1, f.abschnitte);
    dots.querySelectorAll(".dot").forEach((d, i) => { d.className = "dot" + (i < f.abschnitt ? " done" : i === f.abschnitt && zustand !== "ende" ? " now" : ""); });
    dots.setAttribute("aria-label", `Abschnitt ${n} von ${f.abschnitte}`);
  }
  function korbZeigen() {
    korbChip.querySelector("span")!.textContent = String(korb);
    korbChip.setAttribute("aria-label", "Im Futterkorb: " + korb);
    if (!weniger) { korbChip.classList.remove("hupf"); void korbChip.offsetWidth; korbChip.classList.add("hupf"); }
  }

  // ---------- Fenster ----------
  /** `start`: Startfenster (Ticket 38, UX-Nachtrag 3.): öffnet oben, der Fokus liegt auf «Los», ohne mitzuscrollen. */
  function fenster(html: string, fokus?: string, start = false) {
    ov.innerHTML = `<div class="modal fluss-modal${start ? " fluss-start" : ""}" role="dialog" aria-modal="true">${html}</div>`;
    ov.hidden = false;
    const el = fokus ? ov.querySelector<HTMLElement>(fokus) : null;
    if (start) { ov.scrollTop = 0; (el || ov.querySelector<HTMLElement>(".modal"))?.focus({ preventScroll: true }); return; }
    (el || ov.querySelector<HTMLElement>(".modal"))?.focus();
  }
  function fensterZu() { ov.hidden = true; ov.innerHTML = ""; feld.focus(); }
  const blase = (t: string) => `<div class="bubble fluss-blase">${t}</div>`;

  // Ticket 38: der Satz zum Anstieg nur, wenn der Fluss wirklich schneller werden kann
  const schneller = F.wirdSchneller(o.steigt, f.abschnitte);
  function zeigeBereit() {
    const saetze = startSaetze(o.futter, o.ersteFahrt);
    fenster(startFensterHtml({ plitsch: o.plitsch("happy", 96), saetze, tiere, gewaehlt: wahl, schneller, test: !!test }), '[data-fl="los"]', true);
    sag(startAnsage(saetze, tiere.length, schneller), false);
  }
  /** Antippen, Taste oder Pfeil: wählt nur. Kein Start, nichts gespeichert, das Fenster bleibt, der Fokus bleibt, wo er ist. */
  function waehle(t: Tempo) {
    if (zustand !== "bereit" || tiere.length < 2 || !tiere.includes(t) || t === wahl) return;
    const neu = F.neueFahrt(o.seed, o.futter, t, o.steigt);
    if (!neu) return;
    wahl = t; f = neu;
    root.dataset.tier = wahl;
    ov.querySelectorAll<HTMLElement>('[data-fl="tier"]').forEach((b) => {
      const on = b.dataset.v === wahl;
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", String(on));
    });
    zeichne();
  }
  function zeigePause() {
    fenster(`${o.plitsch("happy", 84)}${blase("Ich warte auf dich.")}<div class="fluss-knoepfe"><button class="btn orange" data-fl="weiter">Weiter fahren</button><button class="btn alt" data-fl="fertig">Fertig für heute</button></div>`, '[data-fl="weiter"]');
    sag("Ich warte auf dich.", false);
  }
  function fischBloecke(n: number) {
    const bl: string[] = [];
    for (let i = 0; i < n; i += 10) {
      const k = Math.min(10, n - i);
      const reihen = F.fuenferReihen(k).map((r) => `<div class="frow">${fischIcon.repeat(r)}</div>`).join("");
      bl.push(`<div class="fblock">${reihen}</div>`);
    }
    return `<div class="fische" role="img" aria-label="${fische(n)} in Fünferreihen">${bl.join("")}</div>`;
  }
  const endKnoepfe = `<div class="fluss-knoepfe"><button class="btn" data-fl="aufgaben">Noch 5 Aufgaben</button><button class="btn alt" data-fl="start">Zurück zum Start</button>${test ? `<button class="btn alt" data-fl="wieder">${test.wiederText}</button>` : ""}</div>`;
  function zeigeEnde(sicherung: boolean) {
    const n = f.entdeckt;
    const vorweg = sicherung ? blase("Der Fluss trägt mich jetzt nach Hause.") : "";
    frage = F.zaehlFrage(o.seed, n);
    if (!frage) {
      fenster(`${o.plitsch("cheer", 84)}${vorweg}${blase("Heute habe ich keine Fische entdeckt. Macht nichts!")}${blase(korbSatz(gegessen))}${endKnoepfe}`, '[data-fl="aufgaben"]');
      sag((sicherung ? "Der Fluss trägt mich jetzt nach Hause. " : "") + "Heute habe ich keine Fische entdeckt. Macht nichts! " + korbSatz(gegessen), false);
      return;
    }
    const q = frage;
    fenster(`${o.plitsch("cheer", 84)}${vorweg}<div data-fl-frage>${blase("Zu Hause! Diese Fische habe ich unterwegs entdeckt. Wie viele sind es?")}</div>${fischBloecke(n)}
      <div class="zahlen" role="group" aria-label="Wie viele Fische?">${q.optionen.map((v, i) => `<button class="zahl" data-fl="zahl" data-v="${v}" aria-label="${v}, Taste ${i + 1}"><span>${v}</span></button>`).join("")}</div><div data-fl-nach></div>`);
    sag((sicherung ? "Der Fluss trägt mich jetzt nach Hause. " : "") + "Zu Hause! Diese Fische habe ich unterwegs entdeckt. Wie viele sind es? Tippe eine Zahl oder drücke 1, 2 oder 3.", false);
  }
  function antworten(v: number) {
    if (!frage || beantwortet) return;
    beantwortet = true;
    const richtig = v === frage.richtig;
    o.onGezaehlt(richtig);
    ov.querySelectorAll<HTMLButtonElement>(".zahl").forEach((b) => {
      const w = Number(b.dataset.v);
      b.setAttribute("aria-disabled", "true");
      if (w === frage!.richtig) { b.classList.add("ok"); b.insertAdjacentHTML("beforeend", hakenIcon); b.setAttribute("aria-label", w + ", richtig"); }
      else if (w === v) { b.classList.add("falsch"); b.setAttribute("aria-label", w + ", gewählt"); }
    });
    const t = zaehlAntwort(frage.richtig, richtig);
    ov.querySelector("[data-fl-frage]")!.innerHTML = blase(t);
    ov.querySelector("[data-fl-nach]")!.innerHTML = `${blase(korbSatz(gegessen))}${endKnoepfe}`;
    ov.querySelector<HTMLElement>('[data-fl="aufgaben"]')?.focus();
    sag(t + " " + korbSatz(gegessen), false);
  }
  function zeigeFrueh() {
    fenster(`${o.plitsch("happy", 84)}${blase(fruehSatz(gegessen))}${endKnoepfe}`, '[data-fl="aufgaben"]');
    sag(fruehSatz(gegessen), false);
  }

  // ---------- Ablauf ----------
  function los() {
    if (zustand !== "bereit") return;
    o.onStart(tiere.length >= 2 ? wahl : "");
    setZustand("faehrt");
    leiste.innerHTML = "Pause";
    leiste.dataset.fl = "pause";
    fensterZu();
    punkte();
    sag(`Abschnitt 1 von ${f.abschnitte}`, false);
    last = 0;
  }
  function pauseAn() {
    if (zustand !== "faehrt") return;
    F.pause(f, true);
    setZustand("pause");
    zeigePause();
  }
  function pauseAus() {
    if (zustand !== "pause") return;
    F.pause(f, false);
    setZustand("faehrt");
    last = 0;
    fensterZu();
  }
  function fertigFuerHeute() {
    if (zustand !== "pause" && zustand !== "faehrt") return;
    F.beenden(f);
    ende(false, true);
  }
  function ende(sicherung: boolean, frueh: boolean) {
    setZustand("ende");
    sprung = -1; satzZeit = 0;
    leiste.style.visibility = "hidden";
    punkte();
    o.onEnde({ entdeckt: f.entdeckt, frueh });
    if (frueh) zeigeFrueh(); else zeigeEnde(sicherung);
    zeichne();
  }
  function ereignisse(ev: F.Ereignis[]) {
    for (const e of ev) {
      if (e.art === "zusammenstoss") {
        // Drehrichtung fest aus der Reihe (kein Zufall): abwechselnd links und rechts
        stoss = { t0: e.t, dir: e.reihe % 2 ? 1 : -1, reihe: e.reihe, spur: f.spur };
        sag(ZUSAMMENSTOSS[stossNr++ % 3]);
      }
      else if (e.art === "fisch") { const r = f.plan.reihen[e.reihe]; biss = { t0: e.t, x: r && r.fisch !== null ? r.fisch : f.spur }; }
      else if (e.art === "abschnitt") {
        const b = o.onAbschnitt(e.nr, e.von); korb = b.korb; gegessen += b.gegessen;
        korbZeigen(); punkte();
        if (!weniger) sprung = 0;
        if (e.nr < e.von) { sag(satzNachAbschnitt(e.nr, e.von)); setTimeout(() => { if (laufend && zustand === "faehrt") sag(`Abschnitt ${e.nr + 1} von ${e.von}`, false); }, 1500); }
      } else if (e.art === "ziel") ende(e.sicherung, false);
    }
  }
  function schleife(ts: number) {
    if (!laufend) return;
    // die ganze Zeit seit dem letzten Bild geht an die Fahrt (sie teilt sie selbst in Teilschritte);
    // die Bewegungen der Zeichnung rechnen mit höchstens DT_SPRUNG
    const roh = last ? Math.max(0, (ts - last) / 1000) : 0;
    const dt = Math.min(F.DT_SPRUNG, roh);
    last = ts;
    if (!W || !H) masse(); // Feld war beim Start noch nicht gemessen (Rückfall, Safari)
    if (zustand === "faehrt") {
      ereignisse(F.schritt(f, roh));
      root.dataset.spur = String(f.spur);
      root.dataset.abschnitt = String(f.abschnitt);
      root.dataset.stufe = String(f.stufen[f.stufen.length - 1]);
      vx += (f.spur - vx) * Math.min(1, dt * 12);
      satzZeit = Math.max(0, satzZeit - dt);
      if (sprung >= 0) { sprung += dt / 0.8; if (sprung >= 1) sprung = -1; }
      if (zustand === "faehrt") zeichne();
    }
    raf = requestAnimationFrame(schleife);
  }

  // ---------- Eingabe ----------
  function tippen(dir: -1 | 1) {
    if (zustand !== "faehrt") return;
    const vor = f.spur;
    F.tippen(f, dir);
    if (f.spur !== vor) wechsel = { t0: f.t, dir };
    root.dataset.spur = String(f.spur);
  }
  const onPointer = (e: PointerEvent) => {
    // jede Berührung ist ein Spurwechsel, auch ein zweiter Finger; bei der Maus nur die linke Taste
    if (zustand !== "faehrt") return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if ((e.target as Element).closest(".fluss-ov")) return;
    e.preventDefault();
    const r = feld.getBoundingClientRect();
    tippen(e.clientX < r.left + r.width / 2 ? -1 : 1);
  };
  const onKlick = (e: MouseEvent) => {
    const b = (e.target as Element).closest<HTMLElement>("[data-fl]");
    if (!b || !root.contains(b)) return;
    const a = b.dataset.fl;
    if (a === "links") o.onZurueck();
    else if (a === "pause") { if (zustand === "faehrt") pauseAn(); else pauseAus(); }
    else if (a === "los") los();
    else if (a === "weiter") pauseAus();
    else if (a === "fertig") fertigFuerHeute();
    else if (a === "zahl") antworten(Number(b.dataset.v));
    else if (a === "aufgaben") o.onAufgaben();
    else if (a === "start") o.onStartseite();
    else if (a === "wieder" && test) test.onWieder();
    else if (a === "tier") waehle(b.dataset.v as Tempo);
  };
  const istLeer = (e: KeyboardEvent) => e.key === " " || e.key === "Spacebar";
  const onKey = (e: KeyboardEvent) => {
    if (!root.isConnected) return;
    if (zustand === "faehrt") {
      if (e.key === "ArrowLeft") { e.preventDefault(); if (!e.repeat) tippen(-1); }
      else if (e.key === "ArrowRight") { e.preventDefault(); if (!e.repeat) tippen(1); }
      else if (istLeer(e) || e.key === "Escape") { e.preventDefault(); if (!e.repeat) pauseAn(); }
    } else if (zustand === "pause") {
      // Leertaste und Esc schliessen die Pause und lösen keinen Knopf aus; Enter wählt den Knopf mit Fokus
      if (istLeer(e) || e.key === "Escape") { e.preventDefault(); e.stopPropagation(); if (!e.repeat) pauseAus(); }
      else if (e.key === "ArrowLeft" || e.key === "ArrowRight") e.preventDefault();
    } else if (zustand === "ende" && frage && !beantwortet && /^[1-3]$/.test(e.key)) {
      e.preventDefault();
      antworten(frage.optionen[Number(e.key) - 1]);
    } else if (zustand === "bereit" && /^[1-3]$/.test(e.key)) {
      // Ticket 38: Tasten 1 bis 3 wählen Schildkröte, Otter, Fisch (nur, wenn es das Tier gibt); kein Start
      e.preventDefault();
      if (!e.repeat) waehle(tiere[Number(e.key) - 1]);
    } else if (zustand === "bereit" && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
      // Pfeile wählen das langsamere oder schnellere Tier; am Ende der Reihe bleibt die Wahl stehen (kein Umlauf)
      e.preventDefault();
      if (!e.repeat) waehle(tiere[Math.max(0, Math.min(tiere.length - 1, tiere.indexOf(wahl) + (e.key === "ArrowLeft" ? -1 : 1)))]);
    } else if (e.key === "ArrowLeft" || e.key === "ArrowRight") e.preventDefault();
  };
  const onKeyUp = (e: KeyboardEvent) => { if (istLeer(e) && (zustand === "faehrt" || zustand === "pause")) e.preventDefault(); };
  const onSichtbar = () => { if (document.visibilityState === "hidden") pauseAn(); };
  const onBlur = () => pauseAn();
  const onGroesse = () => {
    const q = window.innerWidth > window.innerHeight;
    if (q !== quer) { quer = q; pauseAn(); }
    masse();
  };
  feld.addEventListener("pointerdown", onPointer);
  root.addEventListener("click", onKlick);
  document.addEventListener("keydown", onKey, true);
  document.addEventListener("keyup", onKeyUp, true);
  document.addEventListener("visibilitychange", onSichtbar);
  window.addEventListener("blur", onBlur);
  window.addEventListener("resize", onGroesse);
  window.addEventListener("orientationchange", onGroesse);
  const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => masse()) : null;
  ro?.observe(feld);

  // ---------- Masse und Zeichnen ----------
  // Die Grösse rechnet das Spiel selbst aus dem Feld (nicht über Prozent-Höhe und aspect-ratio im CSS):
  // Safari löst «height:100%» in einem Flex-Kind nicht immer auf, dann wäre das Wasser 0 × 0 und nichts zu sehen.
  function masse(): boolean {
    const FH = feld.clientHeight, FW = feld.clientWidth;
    if (!FW || !FH) return false;
    const nH = FH, nW = Math.min(FW, Math.floor((FH * 3) / 4));
    if (wasser.style.width !== nW + "px") wasser.style.width = nW + "px";
    if (wasser.style.height !== nH + "px") wasser.style.height = nH + "px";
    const r = wasser.getBoundingClientRect(), fr = feld.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = nW; H = nH;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cv.style.width = W + "px"; cv.style.height = H + "px";
    ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    // Im Querformat stehen die Pfeile auf dem Ufer neben dem Wasser, auf Höhe von Plitsch. Im Hochformat
    // (im Wasser am Rand) stehen sie unter Plitsch, damit sie die äusseren Spuren beim Ausweichen nicht verdecken.
    const p = pl.offsetWidth || 64, rand = 12;
    const ufer = r.left - fr.left;
    const innen = ufer < p + 2 * rand;
    const unter = Math.max(H * 0.74 + W * 0.075 * 2.2, H * 0.88 - p / 2);
    const top = r.top - fr.top + (innen ? Math.min(H - p - rand, unter) : H * 0.74 - p / 2);
    pl.style.left = (innen ? ufer + rand : ufer - p - Math.min(24, (ufer - p) / 2)) + "px";
    pr.style.left = (innen ? ufer + W - p - rand : ufer + W + Math.min(24, (ufer - p) / 2)) + "px";
    pl.style.top = pr.style.top = Math.max(rand, top) + "px";
    root.classList.toggle("ufer-pfeile", !innen);
    zeichne();
    return true;
  }
  const bankW = () => W * 0.09;
  const spurX = (l: number) => { const b = bankW(); return b + ((W - 2 * b) * (l * 2 + 1)) / 6; };
  const yP = () => H * 0.74;
  function rr(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function fisch(c: CanvasRenderingContext2D, x: number, y: number, s: number) {
    c.fillStyle = farbe.gold; c.strokeStyle = farbe["fisch-rand"]; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(x - s, y); c.quadraticCurveTo(x - s * 0.2, y - s * 0.7, x + s * 0.6, y); c.quadraticCurveTo(x - s * 0.2, y + s * 0.7, x - s, y); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(x + s * 0.5, y); c.lineTo(x + s * 1.05, y - s * 0.45); c.lineTo(x + s * 1.05, y + s * 0.45); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = farbe.ink; c.beginPath(); c.arc(x - s * 0.55, y - s * 0.1, s * 0.12, 0, 7); c.fill();
  }
  // Hindernisse mit dunklem Rand: mindestens 3 : 1 Helligkeitskontrast zum Wasser, nicht nur der Farbton
  function hindernis(c: CanvasRenderingContext2D, art: F.Art, x: number, y: number, s: number) {
    c.strokeStyle = farbe["hindernis-rand"]; c.lineWidth = Math.max(2.5, s * 0.09); c.lineJoin = "round";
    if (art === "stein") {
      c.fillStyle = farbe.stone; c.beginPath(); c.ellipse(x, y, s, s * 0.78, 0, 0, 7); c.fill(); c.stroke();
      c.fillStyle = farbe["stone-l"]; c.beginPath(); c.ellipse(x - s * 0.25, y - s * 0.25, s * 0.45, s * 0.3, 0, 0, 7); c.fill();
    } else if (art === "ast") {
      c.fillStyle = farbe.log; rr(c, x - s * 1.25, y - s * 0.38, s * 2.5, s * 0.76, s * 0.38); c.fill(); c.stroke();
      c.fillStyle = farbe["log-l"]; c.beginPath(); c.ellipse(x + s * 1.05, y, s * 0.2, s * 0.33, 0, 0, 7); c.fill();
    } else {
      c.fillStyle = farbe.leaf; c.beginPath(); c.ellipse(x, y, s * 0.95, s * 0.7, 0.4, 0, 7); c.fill(); c.stroke();
      c.fillStyle = farbe["leaf-l"]; c.beginPath(); c.ellipse(x + s * 0.2, y - s * 0.1, s * 0.5, s * 0.35, -0.5, 0, 7); c.fill();
    }
  }
  const GRAD = Math.PI / 180;
  function plitsch(c: CanvasRenderingContext2D, x: number, y: number) {
    const s = W * 0.075;
    const pose = otterPose(f.t, wechsel, biss ? biss.t0 : null, weniger, stoss);
    c.save(); c.translate(x, y + (pose.auf + pose.rueck) * s);
    c.rotate((pose.neigung + pose.dreh) * GRAD);
    // Schwanz pendelt um seinen Ansatz am Körper
    c.save(); c.translate(0, s * 1.05); c.rotate(pose.schwanz * GRAD);
    c.fillStyle = farbe["otter-d"]; c.beginPath(); c.ellipse(0, s * 0.5, s * 0.28, s * 0.6, 0, 0, 7); c.fill();
    c.restore();
    c.fillStyle = farbe.otter; c.beginPath(); c.ellipse(0, s * 0.55, s * 0.78, s * 1.05, 0, 0, 7); c.fill();
    c.fillStyle = farbe["otter-belly"]; c.beginPath(); c.ellipse(0, s * 0.6, s * 0.48, s * 0.72, 0, 0, 7); c.fill();
    // Vorderpfoten paddeln abwechselnd
    c.fillStyle = farbe["otter-d"]; for (const d of [-1, 1]) { c.beginPath(); c.ellipse(d * s * 0.72, s * 0.15 + d * pose.pfote * s * 0.08, s * 0.2, s * 0.14, d * pose.pfote * 0.25, 0, 7); c.fill(); }
    // Kopf: ruckt beim Zuschnappen kurz nach vorn
    c.save(); c.translate(0, -pose.kopf * s * 0.14);
    c.fillStyle = farbe.otter; c.beginPath(); c.arc(0, -s * 0.55, s * 0.62, 0, 7); c.fill();
    for (const d of [-1, 1]) { c.beginPath(); c.arc(d * s * 0.48, -s * 1.02, s * 0.17, 0, 7); c.fill(); }
    c.fillStyle = farbe["otter-belly"]; c.beginPath(); c.ellipse(0, -s * 0.38, s * 0.3, s * 0.22, 0, 0, 7); c.fill();
    // Augen: Punkte, beim Zusammenstoss kurz zugekniffen (Striche)
    if (pose.augenZu) { c.strokeStyle = farbe.ink; c.lineWidth = s * 0.07; c.lineCap = "round"; c.lineJoin = "round"; for (const d of [-1, 1]) { const ax = d * s * 0.22; c.beginPath(); c.moveTo(ax + d * s * 0.1, -s * 0.76); c.lineTo(ax - d * s * 0.08, -s * 0.68); c.lineTo(ax + d * s * 0.1, -s * 0.6); c.stroke(); } }
    else { c.fillStyle = farbe.ink; for (const d of [-1, 1]) { c.beginPath(); c.arc(d * s * 0.22, -s * 0.68, s * 0.08, 0, 7); c.fill(); } }
    c.fillStyle = farbe.ink;
    c.beginPath(); c.arc(0, -s * 0.44, s * 0.08, 0, 7); c.fill();
    if (pose.maul > 0.05) { c.fillStyle = farbe.maul; c.beginPath(); c.ellipse(0, -s * 0.27, s * 0.17, s * 0.13 * pose.maul, 0, 0, 7); c.fill(); }
    if (o.geschenke >= 1) { c.strokeStyle = farbe.schal; c.lineWidth = s * 0.16; c.lineCap = "round"; c.beginPath(); c.moveTo(-s * 0.45, -s * 0.05); c.quadraticCurveTo(0, s * 0.12, s * 0.45, -s * 0.05); c.stroke(); }
    if (o.geschenke >= 2) { c.strokeStyle = farbe.ink; c.lineWidth = s * 0.06; for (const d of [-1, 1]) { c.beginPath(); c.arc(d * s * 0.22, -s * 0.68, s * 0.16, 0, 7); c.stroke(); } }
    if (o.geschenke >= 3) { c.fillStyle = farbe.gold; c.beginPath(); c.moveTo(-s * 0.32, -s * 1.08); c.lineTo(-s * 0.22, -s * 1.38); c.lineTo(0, -s * 1.18); c.lineTo(s * 0.22, -s * 1.38); c.lineTo(s * 0.32, -s * 1.08); c.closePath(); c.fill(); }
    c.restore(); // Kopf
    c.restore();
    c.strokeStyle = farbe.card; c.globalAlpha = 0.55; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y + s * 0.4, s * 1.15, s * 1.5, 0, 0, 7); c.stroke(); c.globalAlpha = 1;
  }
  // Der gefangene Fisch wird kleiner und verschwindet im Maul; dazu Glitzern und zwei, drei Blasen (kein Zähler).
  function schnappen(c: CanvasRenderingContext2D, b: { t0: number; x: number }, s: number) {
    const dt = f.t - b.t0;
    if (!(dt >= 0) || dt > GLITZER_S) return;
    const so = W * 0.075, pose = otterPose(f.t, wechsel, b.t0, weniger, stoss);
    const mx = spurX(vx), my = yP() + pose.auf * so - so * 0.27 - pose.kopf * so * 0.14;
    if (dt < BISS_S * 0.8) {
      const u = weniger ? 0 : dt / (BISS_S * 0.8);
      const fx = spurX(b.x) + (mx - spurX(b.x)) * u, fy = yP() + (my - yP()) * u;
      if (!weniger || dt < BISS_STILL_S * 0.5) fisch(c, fx, fy, s * 0.55 * (1 - 0.85 * u));
    }
    const a = 1 - dt / GLITZER_S;
    c.globalAlpha = Math.max(0, a);
    const steig = weniger ? 0 : dt * so * 1.6;
    c.strokeStyle = farbe.blase; c.lineWidth = 2;
    for (const [ox, oy, r] of [[-0.55, -0.1, 0.12], [0.6, -0.25, 0.09], [0.15, -0.55, 0.07]]) {
      c.beginPath(); c.arc(mx + ox * so, my + oy * so - steig, r * so, 0, 7); c.stroke();
    }
    c.fillStyle = farbe.glitzer;
    for (const [ox, oy, r] of [[-0.35, -0.45, 0.16], [0.45, -0.6, 0.12]]) {
      const gx = mx + ox * so, gy = my + oy * so - steig * 0.5, g = r * so * (weniger ? 1 : 0.6 + 0.4 * Math.sin(dt * 20));
      c.beginPath(); c.moveTo(gx, gy - g); c.lineTo(gx + g * 0.3, gy - g * 0.3); c.lineTo(gx + g, gy); c.lineTo(gx + g * 0.3, gy + g * 0.3); c.lineTo(gx, gy + g); c.lineTo(gx - g * 0.3, gy + g * 0.3); c.lineTo(gx - g, gy); c.lineTo(gx - g * 0.3, gy - g * 0.3); c.closePath(); c.fill();
    }
    c.globalAlpha = 1;
  }
  /** Versatz des getroffenen Hindernisses: wackelt kurz ein paar Pixel (nicht bei weniger Bewegung). */
  function wackeln(i: number): number {
    if (weniger || !stoss || stoss.reihe !== i) return 0;
    const dt = f.t - stoss.t0;
    return dt >= 0 && dt < WACKEL_S ? 3 * Math.sin(dt * 55) * (1 - dt / WACKEL_S) : 0;
  }
  // Spritzer an der Kontaktstelle: 5 Tropfen fliegen auseinander, ein Wellenring breitet sich aus; beides verblasst.
  function spritzen(c: CanvasRenderingContext2D, st: { t0: number; spur: number }) {
    const dt = f.t - st.t0;
    const dauer = weniger ? STOSS_STILL_S : SPRITZ_S;
    if (!(dt >= 0) || dt >= dauer) return;
    const so = W * 0.075, cx = spurX(st.spur), cy = yP() - so * 1.15;
    const u = weniger ? 0.5 : dt / SPRITZ_S;
    c.globalAlpha = weniger ? 0.9 : 1 - u;
    c.strokeStyle = farbe.blase; c.lineWidth = 2.5;
    c.beginPath(); c.ellipse(cx, cy, so * (0.4 + 1.2 * u), so * (0.25 + 0.7 * u), 0, 0, 7); c.stroke();
    c.fillStyle = farbe.spritzer;
    for (let k = 0; k < 5; k++) {
      const a = -Math.PI / 2 + (k - 2) * 0.55, r = so * (0.3 + 1.1 * u);
      c.beginPath(); c.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.8, so * (0.11 - 0.04 * u), 0, 7); c.fill();
    }
    c.globalAlpha = 1;
  }
  // Bugwelle (Ticket 38): zwei feine Striche in V-Form hinter Plitsch, mit der Stufe länger; nicht bei weniger Bewegung
  function bugwelle(c: CanvasRenderingContext2D, x: number, y: number, wb: { deckkraft: number; bug: number }) {
    if (weniger || zustand === "ende") return;
    const so = W * 0.075, len = wb.bug * BUGWELLE_GRUND * so, y0 = y + so * 1.25;
    c.strokeStyle = farbe.card; c.globalAlpha = Math.min(1, wb.deckkraft + 0.25); c.lineWidth = 2; c.lineCap = "round";
    for (const d of [-1, 1]) { c.beginPath(); c.moveTo(x + d * so * 0.45, y0); c.lineTo(x + d * (so * 0.45 + len * 0.45), y0 + len); c.stroke(); }
    c.globalAlpha = 1;
  }
  function zeichne() {
    const c = ctx;
    if (!c || !W || !H) return;
    const b = bankW(), s = W * 0.085;
    // Ticket 38: Ufer und Wellen ziehen im Tempo des Flusses (Weg in geschlossener Form aus Spielzeit und Stufen)
    const scroll = weniger ? 0 : ((F.uferWeg(f) * yP()) % 60);
    const wb = wellenBild(weniger ? 0 : F.bildStufe(f));
    c.fillStyle = farbe.water; c.fillRect(0, 0, W, H);
    c.fillStyle = farbe.bank; c.fillRect(0, 0, b, H); c.fillRect(W - b, 0, b, H);
    c.fillStyle = farbe["bank-d"];
    for (let y = -60 + scroll; y < H + 60; y += 60) { c.beginPath(); c.arc(b * 0.45, y, b * 0.32, 0, 7); c.fill(); c.beginPath(); c.arc(W - b * 0.5, y + 30, b * 0.3, 0, 7); c.fill(); }
    c.strokeStyle = farbe.card; c.globalAlpha = wb.deckkraft; c.lineWidth = 2; c.lineCap = "round";
    for (let y = -60 + scroll; y < H + 60; y += 60) for (let l = 0; l < 3; l++) { const x = spurX(l) + (l - 1) * 6, yy = y + ((l * 17) % 60); c.beginPath(); c.moveTo(x - wb.halb, yy); c.quadraticCurveTo(x, yy - 6, x + wb.halb, yy); c.stroke(); }
    c.globalAlpha = 1;
    // Plitschs Bau in den letzten Sekunden
    const rest = f.plan.dauer - f.t;
    if (rest < 4 && zustand !== "bereit") {
      const y = yP() - (rest / 4) * H * 0.9 - W * 0.2;
      c.fillStyle = farbe.log; c.beginPath(); c.ellipse(W / 2, y, W * 0.3, W * 0.12, 0, Math.PI, 0); c.fill();
      c.fillStyle = farbe["otter-d"]; c.beginPath(); c.ellipse(W / 2, y, W * 0.1, W * 0.07, 0, Math.PI, 0); c.fill();
    }
    // Reihen: von oben her bis zu Plitsch und darüber hinaus, jede mit ihrem eigenen, festen Vorlauf (Ticket 38)
    const yp = yP(), ueberRand = s * 1.4;
    const vorFaktor = zeichenVorlauf(1, yp, ueberRand), nachFaktor = (H - yp + ueberRand) / yp;
    for (const { reihe, i, vor, sicht } of F.sichtbar(f, vorFaktor, nachFaktor)) {
      const y = reiheY(vor, sicht, yp);
      if (F.aktiv(reihe, f.dichte) || vor < 0 && f.getroffen.includes(i)) reihe.gesperrt.forEach((sp, k) => hindernis(c, reihe.art[k], spurX(sp) + wackeln(i), y, s));
      if (reihe.fisch !== null && !f.gefangen.includes(i)) fisch(c, spurX(reihe.fisch), y, s * 0.55);
    }
    bugwelle(c, spurX(vx), yP(), wb);
    plitsch(c, spurX(vx), yP());
    if (biss) schnappen(c, biss, s);
    if (stoss) spritzen(c, stoss);
    // ein Fisch springt aus dem Korb zu Plitsch (nicht bei weniger Bewegung)
    if (sprung >= 0) {
      const k = sprung, x = W - b + (spurX(vx) - (W - b)) * k, y = 10 + (yP() - 10) * k - Math.sin(k * Math.PI) * H * 0.12;
      fisch(c, x, y, s * 0.5);
    }
    if (satzZeit > 0 && satz) {
      c.font = `700 ${Math.max(SATZ_PX, Math.round(W * 0.04))}px ${schrift}`; c.textAlign = "center"; c.textBaseline = "middle";
      const mw = Math.min(W - 24, c.measureText(satz).width + 28), mh = Math.max(SATZ_PX * 2, W * 0.075), my = yP() - W * 0.075 * 2.7;
      const mx = Math.max(12 + mw / 2, Math.min(W - 12 - mw / 2, spurX(vx)));
      c.globalAlpha = Math.min(1, satzZeit * 3); rr(c, mx - mw / 2, my - mh / 2, mw, mh, mh / 2); c.fillStyle = farbe.card; c.fill();
      c.fillStyle = farbe.ink; c.fillText(satz, mx, my + 1); c.globalAlpha = 1;
    }
  }

  masse();
  // Rückfall: misst das Feld beim ersten Aufruf noch 0, im nächsten Bild und nach dem Laden der Schriften erneut messen
  requestAnimationFrame(() => { if (laufend) masse(); });
  document.fonts?.ready?.then(() => { if (laufend) masse(); }).catch(() => {});
  punkte();
  zeigeBereit();
  raf = requestAnimationFrame(schleife);

  return {
    stoppen() {
      laufend = false;
      cancelAnimationFrame(raf);
      feld.removeEventListener("pointerdown", onPointer);
      root.removeEventListener("click", onKlick);
      document.removeEventListener("keydown", onKey, true);
      document.removeEventListener("keyup", onKeyUp, true);
      document.removeEventListener("visibilitychange", onSichtbar);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("resize", onGroesse);
      window.removeEventListener("orientationchange", onGroesse);
      ro?.disconnect();
    },
    zustand: () => zustand,
    fahrt: () => f,
  };
}
