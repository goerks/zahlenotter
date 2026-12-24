/* Zahlenotter – Plitschs Muschelsuche: Bildschirm (Ticket 39).
   Die Spielregeln stehen in `muschel.ts`; hier nur Raster, Karten, Ufer, Fenster, Pause und Tastatur.
   Aufbau wie die Flussfahrt (Kopfleiste, Fenster mit Plitsch und Blasen). Farben und Masse nur als Variablen in
   `style.css` (Abschnitt «Muschelsuche (Ticket 39)»), die Spalten des Rasters nur im CSS (eine Quelle). */
import * as M from "./muschel";
import type { Tier } from "./muschel";
import { korbIcon, korbSatz, type Stimmung } from "./fluss-ui";
import { feldSenkrecht, type FeldLage } from "./navigation";

export interface MuschelOptionen {
  seed: string;
  /** Futterkorb beim Einstieg */
  futter: number;
  /** Gerät wünscht weniger Bewegung */
  wenigerBewegung: boolean;
  /** Plitsch als Bild (aus der Oberfläche) */
  plitsch: (stimmung: Stimmung, groesse: number) => string;
  /** «Los»: die Suche beginnt (Suchen +1, offenes Otter-Spiel geschlossen) */
  onStart: () => void;
  /** eine Runde ist beendet; gibt den neuen Korb und die gebuchte Zahl gegessener Fische zurück (schon gespeichert) */
  onRunde: (runde: number, von: number) => { korb: number; gegessen: number };
  onEnde: (e: { frueh: boolean }) => void;
  /** vor «Los»: zurück, das Otter-Spiel bleibt offen */
  onZurueck: () => void;
  onAufgaben: () => void;
  onStartseite: () => void;
  /** Testmodus über …/#muscheln: nichts wird gebucht, am Ende eine weitere Suche */
  test?: { wiederText: string; onWieder: () => void };
}
export type Zustand = "bereit" | "sucht" | "pause" | "runde" | "ende";
export interface MuschelSteuerung { stoppen: () => void; zustand: () => Zustand; suche: () => M.Suche | null }

/** Wartezeit nach dem letzten Paar, bevor das Fenster kommt (Sekunden); bei weniger Bewegung kürzer */
export const RUNDE_WARTE_S = 0.9;
export const RUNDE_WARTE_STILL_S = 0.3;

const fische = (n: number) => (n === 1 ? "1 Fisch" : n + " Fische");
const T = (t: Tier) => M.TIER_TEXT[t];

// ---------- Sätze von Plitsch (Detail-Design 4., Ich-Form, ein Gedanke je Blase) ----------
/** Startfenster; bei nur 1 Runde (Korb 1) zuerst der Satz zum Korb */
export function startSaetze(runden: number): string[] {
  return [
    runden < M.MAX_RUNDEN ? "Ich habe nur 1 Fisch im Korb. Das reicht für 1 Runde." : "",
    "Unter jeder Muschel wohnt ein Tier.",
    "Tippe zwei Muscheln an. Findest du zwei gleiche?",
    "Nach jeder Runde esse ich 1 Fisch aus dem Korb.",
  ].filter(Boolean);
}
export const LOS_SATZ = "Tippe auf eine Muschel.";
/** Beginn einer weiteren Runde: «12 Muscheln! Tippe auf eine Muschel.» */
export const rundeStartSatz = (muscheln: number): string => `${muscheln} Muscheln! ${LOS_SATZ}`;
export const ersteSatz = (t: Tier): string => `${T(t).ein} ${T(t).name}! Wo ist ${T(t).art} zweite?`;
export const paarSatz = (t: Tier): string => `Zwei ${T(t).viele}! Sie kommen zu mir.`;
export const ungleichSatz = (a: Tier, b: Tier): string => `${T(a).ein} ${T(a).name} und ${T(b).ein.toLowerCase()} ${T(b).name}. Merk dir, wo sie wohnen!`;
/** Rundenfenster: Paare der Runde, Futter (nur wenn wirklich gegessen), Ankündigung der nächsten Runde */
export function rundeSaetze(paare: number, gegessen: number, naechsteMuscheln: number): string[] {
  return [`Alle ${paare} Paare gefunden!`, gegessen > 0 ? `Mjam, ${fische(gegessen)} aus dem Korb. Danke!` : "", `Jetzt kommen ${naechsteMuscheln} Muscheln.`].filter(Boolean);
}
/** Endfenster: die Zahl ist die Summe der Paare aller beendeten Runden (UX-Nachtrag 3.), dazu das zuletzt gleich beim
    ersten Mal gefundene Paar und was Plitsch wirklich gegessen hat. */
export function endeSaetze(paare: number, ersterGriff: Tier | null, gegessen: number): string[] {
  return [`Du hast alle ${paare} Paare gefunden.` + (ersterGriff ? ` ${T(ersterGriff).paar} hast du gleich beim ersten Mal gefunden.` : ""), korbSatz(gegessen)];
}
/** Früh fertig: zwei Blasen, ein Gedanke je Blase (UX-Review K1 und K2, Ticket 39). Wer früh aufhört, hat noch Futter im Korb
    (bei 1 gegessenen Fisch waren es 2 Runden, also mindestens 2 Fische); «Der Rest» passt für 1 und mehr. */
export function fruehSaetze(gegessen: number): string[] {
  return ["Danke fürs Suchen!", gegessen === 0 ? "Aus dem Korb habe ich nichts gegessen." : `Ich habe nur ${fische(gegessen)} aus dem Korb gegessen. Der Rest bleibt im Korb.`];
}
export const FREUNDE_SATZ = "Das sind meine Freunde vom Ufer:";
export const PAUSE_SATZ = "Ich warte auf dich.";
export const TEST_HINWEIS = "Testspiel: nichts wird gespeichert";
/** Vorlesename einer Muschel; `i` ist der Index ab 0 */
export function muschelName(i: number, n: number, k: Pick<M.Karte, "tier" | "offen" | "gefunden">): string {
  const vor = `Muschel ${i + 1} von ${n}, `;
  return vor + (k.gefunden ? `${T(k.tier).name}, gefunden` : k.offen ? T(k.tier).name : "zu");
}
export const rundeText = (runde: number, von: number): string => `Runde ${runde} von ${von}`;

// ---------- Bilder (SVG im Code, Farben nur über --tier-…) ----------
export const muschelBild = '<svg class="muschel-bild" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 90 L14 46 Q12 18 50 12 Q88 18 86 46 Z" fill="var(--muschel-d)" stroke="var(--muschel-rille)" stroke-width="3" stroke-linejoin="round"/><path d="M50 88 L30 22 M50 88 L42 14 M50 88 L58 14 M50 88 L70 22 M50 88 L20 38 M50 88 L80 38" stroke="var(--muschel-rille)" stroke-width="3" stroke-linecap="round"/><path d="M38 90 H62 L58 80 H42Z" fill="var(--muschel-rille)"/></svg>';
const U = "var(--tier-umriss)";
const TIER_BILD: Readonly<Record<Tier, string>> = {
  ente: `<ellipse cx="30" cy="42" rx="22" ry="14" fill="var(--tier-ente)" stroke="${U}" stroke-width="2"/><circle cx="44" cy="22" r="11" fill="var(--tier-ente)" stroke="${U}" stroke-width="2"/><path d="M54 21 L63 25 L54 29Z" fill="var(--tier-ente-schnabel)" stroke="${U}" stroke-width="1.5" stroke-linejoin="round"/><circle cx="46" cy="19" r="2.4" fill="${U}"/><path d="M16 40 Q26 34 36 42" stroke="${U}" stroke-width="2" fill="none"/>`,
  biber: `<ellipse cx="50" cy="54" rx="11" ry="6" fill="var(--tier-biber)" stroke="${U}" stroke-width="2" transform="rotate(-20 50 54)"/><circle cx="16" cy="14" r="6" fill="var(--tier-biber)" stroke="${U}" stroke-width="2"/><circle cx="48" cy="14" r="6" fill="var(--tier-biber)" stroke="${U}" stroke-width="2"/><circle cx="32" cy="32" r="21" fill="var(--tier-biber)" stroke="${U}" stroke-width="2"/><ellipse cx="32" cy="40" rx="12" ry="9" fill="var(--tier-biber-bauch)"/><circle cx="24" cy="26" r="3" fill="${U}"/><circle cx="40" cy="26" r="3" fill="${U}"/><ellipse cx="32" cy="35" rx="5" ry="3.5" fill="${U}"/><rect x="27" y="42" width="10" height="10" rx="1.5" fill="var(--tier-biber-zahn)" stroke="${U}" stroke-width="1.5"/><path d="M32 42 V52" stroke="${U}" stroke-width="1.5"/>`,
  libelle: `<g fill="var(--tier-libelle-fluegel)" stroke="var(--tier-libelle)" stroke-width="2"><ellipse cx="18" cy="20" rx="16" ry="7" transform="rotate(-20 18 20)"/><ellipse cx="46" cy="20" rx="16" ry="7" transform="rotate(20 46 20)"/><ellipse cx="19" cy="33" rx="14" ry="6" transform="rotate(15 19 33)"/><ellipse cx="45" cy="33" rx="14" ry="6" transform="rotate(-15 45 33)"/></g><rect x="29" y="18" width="6" height="43" rx="3" fill="var(--tier-libelle)" stroke="${U}" stroke-width="1.5"/><circle cx="32" cy="14" r="6.5" fill="var(--tier-libelle)" stroke="${U}" stroke-width="1.5"/>`,
  schwan: `<path d="M8 44 Q10 58 34 58 Q56 58 58 42 Q46 48 38 42 Q30 36 20 40 Q12 42 8 44Z" fill="var(--tier-schwan)" stroke="var(--tier-schwan-rand)" stroke-width="2.5" stroke-linejoin="round"/><path d="M40 44 Q30 30 36 18 Q40 8 48 12" stroke="var(--tier-schwan-rand)" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M40 44 Q30 30 36 18 Q40 8 48 12" stroke="var(--tier-schwan)" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M50 11 L58 15 L50 17Z" fill="var(--tier-ente-schnabel)" stroke="${U}" stroke-width="1.2" stroke-linejoin="round"/><circle cx="46" cy="12.5" r="1.8" fill="${U}"/>`,
  schnecke: `<path d="M6 52 Q20 56 54 52 Q60 50 58 44 L50 30 Q48 26 50 20" stroke="${U}" stroke-width="2" fill="var(--tier-schnecke-koerper)"/><path d="M50 21 L46 8 M54 22 L58 10" stroke="${U}" stroke-width="2.2" stroke-linecap="round"/><circle cx="46" cy="8" r="2.4" fill="${U}"/><circle cx="58" cy="10" r="2.4" fill="${U}"/><circle cx="28" cy="34" r="19" fill="var(--tier-schnecke)" stroke="${U}" stroke-width="2"/><path d="M31 34 a3 3 0 1 1 -3 -3 a6 6 0 1 1 -6 6 a10 10 0 1 1 10 10" stroke="var(--tier-hell)" stroke-width="2.6" fill="none" stroke-linecap="round"/>`,
  maus: `<path d="M50 46 Q62 50 58 60" stroke="${U}" stroke-width="2.5" fill="none" stroke-linecap="round"/><ellipse cx="32" cy="44" rx="20" ry="14" fill="var(--tier-maus)" stroke="${U}" stroke-width="2"/><circle cx="18" cy="16" r="10" fill="var(--tier-maus)" stroke="${U}" stroke-width="2"/><circle cx="46" cy="16" r="10" fill="var(--tier-maus)" stroke="${U}" stroke-width="2"/><circle cx="18" cy="16" r="5.5" fill="var(--tier-maus-ohr)"/><circle cx="46" cy="16" r="5.5" fill="var(--tier-maus-ohr)"/><circle cx="32" cy="30" r="14" fill="var(--tier-maus)" stroke="${U}" stroke-width="2"/><circle cx="27" cy="28" r="2.4" fill="${U}"/><circle cx="37" cy="28" r="2.4" fill="${U}"/><circle cx="32" cy="35" r="2.8" fill="var(--tier-maus-ohr)" stroke="${U}" stroke-width="1"/>`,
  marienkaefer: `<circle cx="32" cy="16" r="9" fill="var(--tier-kaefer-punkt)"/><path d="M27 9 L22 3 M37 9 L42 3" stroke="var(--tier-kaefer-punkt)" stroke-width="2.4" stroke-linecap="round"/><circle cx="32" cy="38" r="22" fill="var(--tier-kaefer)" stroke="${U}" stroke-width="2"/><path d="M32 16 V60" stroke="var(--tier-kaefer-punkt)" stroke-width="2.4"/><g fill="var(--tier-kaefer-punkt)"><circle cx="21" cy="30" r="4"/><circle cx="43" cy="30" r="4"/><circle cx="20" cy="45" r="4"/><circle cx="44" cy="45" r="4"/></g>`,
  fledermaus: `<path d="M32 22 Q20 14 4 20 Q10 26 8 34 Q14 30 18 36 Q22 30 28 36 L32 40 L36 36 Q42 30 46 36 Q50 30 56 34 Q54 26 60 20 Q44 14 32 22Z" fill="var(--tier-fledermaus)" stroke="var(--tier-fledermaus-d)" stroke-width="2" stroke-linejoin="round"/><ellipse cx="32" cy="34" rx="7" ry="11" fill="var(--tier-fledermaus-d)"/><path d="M26 22 L27 14 L30 20 M38 22 L37 14 L34 20" fill="var(--tier-fledermaus-d)" stroke="var(--tier-fledermaus-d)" stroke-width="2" stroke-linejoin="round"/><circle cx="29.5" cy="27" r="1.8" fill="var(--tier-hell)"/><circle cx="34.5" cy="27" r="1.8" fill="var(--tier-hell)"/>`,
  regenwurm: `<path d="M8 50 Q16 36 26 46 Q36 56 42 40 Q46 28 52 22" stroke="var(--tier-wurm-d)" stroke-width="15" fill="none" stroke-linecap="round"/><path d="M8 50 Q16 36 26 46 Q36 56 42 40 Q46 28 52 22" stroke="var(--tier-wurm)" stroke-width="11" fill="none" stroke-linecap="round"/><path d="M18 42 l3 6 M30 46 l5 3 M39 40 l6 2" stroke="var(--tier-wurm-d)" stroke-width="1.8" stroke-linecap="round"/><circle cx="50" cy="21" r="1.9" fill="${U}"/><circle cx="55" cy="24" r="1.9" fill="${U}"/>`,
};
/** Bild eines Tiers als SVG (Schmuck; der Name steht immer daneben oder im Vorlesenamen) */
export const tierBild = (t: Tier, klasse = "tier-bild"): string => `<svg class="${klasse}" viewBox="0 0 64 64" aria-hidden="true">${TIER_BILD[t]}</svg>`;
const hakenIcon = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 13l4 4L19 7"/></svg>';
const zurueckIcon = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';

/** Die Freunde vom Ufer am Ende: alle gefundenen Tiere in der Reihenfolge des Vorrats */
export const freunde = (gefunden: readonly Tier[]): Tier[] => M.TIERE.filter((t) => gefunden.includes(t));

export function starteMuschel(root: HTMLElement, o: MuschelOptionen): MuschelSteuerung {
  const suche = M.neueSuche(o.seed, o.futter);
  if (!suche) { o.onZurueck(); return { stoppen: () => {}, zustand: () => "ende", suche: () => null }; }
  const s: M.Suche = suche;
  const test = o.test;
  const weniger = o.wenigerBewegung;
  let zustand: Zustand = "bereit";
  let korb = o.futter, gegessen = 0, fokus = 0, spalten = 0, beendet = 0, laufend = true;
  let warte: ReturnType<typeof setTimeout> | null = null;

  root.className = "muschel noprint" + (weniger ? " still" : "");
  root.innerHTML = `<div class="topbar m-leiste">
      <button class="btn alt small" data-ms="zurueck">${zurueckIcon} Zurück</button>
      <div class="m-kopfmitte"><b class="m-titel">Muschelsuche</b><div class="dots ring" role="img" aria-label="${rundeText(1, s.runden)}"></div><span class="m-runde" aria-hidden="true">${rundeText(1, s.runden)}</span></div>
      <span class="chip korb" data-ms-korb aria-label="Im Futterkorb: ${korb}">${korbIcon}<span><span class="m-korb-lang">Im Futterkorb: </span><span data-ms-korbzahl>${korb}</span></span></span></div>
    <div class="m-coach"><span data-ms-plitsch>${o.plitsch("happy", 56)}</span><div class="bubble m-blase" aria-live="polite" data-ms-satz></div></div>
    <div class="m-feld">
      <div class="m-raster" role="group" aria-label="Muscheln"></div>
      <div class="m-ufer" role="group" aria-label="Bei Plitsch am Ufer"><span class="m-ufer-lbl" aria-hidden="true">Bei Plitsch:</span><span class="m-ufer-tiere"></span></div>
    </div>
    <div class="fluss-ov" hidden></div>
    <div class="sr-only" aria-live="polite" data-ms-ansage></div>`;
  const $ = <E extends Element>(sel: string) => root.querySelector(sel) as E;
  const links = $<HTMLButtonElement>('[data-ms="zurueck"]');
  const dots = $<HTMLElement>(".dots");
  const rundeEl = $<HTMLElement>(".m-runde");
  const korbChip = $<HTMLElement>("[data-ms-korb]");
  const korbZahl = $<HTMLElement>("[data-ms-korbzahl]");
  const satzEl = $<HTMLElement>("[data-ms-satz]");
  const plitschEl = $<HTMLElement>("[data-ms-plitsch]");
  const raster = $<HTMLElement>(".m-raster");
  const ufer = $<HTMLElement>(".m-ufer-tiere");
  const ov = $<HTMLElement>(".fluss-ov");
  const ansage = $<HTMLElement>("[data-ms-ansage]");

  const setZustand = (z: Zustand) => { zustand = z; root.dataset.zustand = z; root.dataset.runde = String(s.runde); };
  let ansageWechsel = false;
  function vorlesen(text: string) { ansageWechsel = !ansageWechsel; ansage.textContent = text + (ansageWechsel ? "" : " "); }
  function sag(text: string, stimmung: Stimmung = "happy") {
    satzEl.textContent = text;
    plitschEl.innerHTML = o.plitsch(stimmung, 56);
  }
  function kopf() {
    const n = Math.min(s.runde, s.runden);
    dots.innerHTML = Array.from({ length: s.runden }, (_, i) => `<span class="dot${i < beendet ? " done" : i === s.runde - 1 && zustand !== "ende" ? " now" : ""}"></span>`).join("");
    dots.setAttribute("aria-label", rundeText(n, s.runden));
    rundeEl.textContent = rundeText(n, s.runden);
  }
  function korbZeigen() {
    korbZahl.textContent = String(korb);
    korbChip.setAttribute("aria-label", "Im Futterkorb: " + korb);
    if (!weniger) { korbChip.classList.remove("hupf"); void korbChip.offsetWidth; korbChip.classList.add("hupf"); }
  }

  // ---------- Raster ----------
  function brettZeigen() {
    raster.className = "m-raster r" + s.runde;
    raster.innerHTML = s.karten.map((k, i) => `<button class="mkarte" data-i="${i}" tabindex="${i === 0 ? 0 : -1}"><span class="innen"><span class="seite zu">${muschelBild}</span><span class="seite auf">${tierBild(k.tier)}<span class="m-name">${M.trennName(k.tier)}</span></span><span class="m-haken">${hakenIcon}</span></span></button>`).join("");
    s.karten.forEach((_, i) => karteZeigen(i));
    ufer.innerHTML = "";
    fokus = 0;
    masse();
  }
  const knopf = (i: number) => raster.children[i] as HTMLButtonElement | undefined;
  function karteZeigen(i: number) {
    const k = s.karten[i], b = knopf(i);
    if (!b) return;
    b.classList.toggle("offen", k.offen);
    b.classList.toggle("gefunden", k.gefunden);
    b.setAttribute("aria-label", muschelName(i, s.karten.length, k));
    if (k.gefunden) b.setAttribute("aria-disabled", "true"); else b.removeAttribute("aria-disabled");
  }
  /** Spaltenzahl aus dem berechneten Stil des Rasters (eine Quelle: das CSS); daraus die Seitenlänge der Muscheln */
  function spaltenIst(): number {
    return getComputedStyle(raster).gridTemplateColumns.split(" ").filter((x) => x && x !== "none").length;
  }
  function masse(): number {
    const cs = getComputedStyle(raster);
    const c = spaltenIst();
    if (!c) return 0;
    const r = Math.ceil(s.karten.length / c);
    const g = parseFloat(cs.columnGap) || 0, rg = parseFloat(cs.rowGap) || g;
    const W = raster.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
    const H = raster.clientHeight - (parseFloat(cs.paddingTop) || 0) - (parseFloat(cs.paddingBottom) || 0);
    const max = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--muschel-max")) || Infinity;
    const seite = Math.floor(Math.min((W - (c - 1) * g) / c, (H - (r - 1) * rg) / r, max));
    if (seite > 0) raster.style.setProperty("--m", seite + "px");
    spalten = c;
    return c;
  }
  function fokusAuf(i: number, setzen: boolean) {
    fokus = i;
    Array.from(raster.children).forEach((b, j) => { (b as HTMLElement).tabIndex = j === i ? 0 : -1; });
    if (setzen) knopf(i)?.focus();
  }
  function fokusInsRaster() {
    let i = fokus;
    if (!s.karten[i] || s.karten[i].gefunden) i = M.naechsteMuschel(s, -1, "anfang") ?? 0;
    fokusAuf(i, true);
  }
  function uferTier(t: Tier) {
    ufer.insertAdjacentHTML("beforeend", `<span class="m-ufer-tier${weniger ? "" : " neu"}" role="img" aria-label="${M.TIER_TEXT[t].name}">${tierBild(t)}</span>`);
  }

  // ---------- Fenster ----------
  function fenster(html: string, fokusSel?: string, klasse = "") {
    ov.innerHTML = `<div class="modal fluss-modal${klasse ? " " + klasse : ""}" role="dialog" aria-modal="true" tabindex="-1">${html}</div>`;
    ov.hidden = false;
    const el = fokusSel ? ov.querySelector<HTMLElement>(fokusSel) : null;
    (el || ov.querySelector<HTMLElement>(".modal"))?.focus();
  }
  function fensterZu() { ov.hidden = true; ov.innerHTML = ""; }
  const blase = (t: string) => `<div class="bubble fluss-blase">${t}</div>`;
  const endKnoepfe = () => `<div class="fluss-knoepfe"><button class="btn" data-ms="aufgaben">Noch 5 Aufgaben</button><button class="btn alt" data-ms="start">Zurück zum Start</button>${test ? `<button class="btn alt" data-ms="wieder">${test.wiederText}</button>` : ""}</div>`;
  function freundeHtml(): string {
    const f = freunde(s.gefunden);
    if (!f.length) return "";
    return `<p class="m-freunde-satz">${FREUNDE_SATZ}</p><div class="m-freunde">${f.map((t) => `<figure>${tierBild(t)}<figcaption>${M.trennName(t)}</figcaption></figure>`).join("")}</div>`;
  }
  function zeigeBereit() {
    const saetze = startSaetze(s.runden);
    const hinweis = test ? `<span class="badge-test">${TEST_HINWEIS}</span>` : "";
    fenster(`${o.plitsch("happy", 96)}${hinweis}${saetze.map(blase).join("")}<div class="fluss-knoepfe"><button class="btn orange" data-ms="los">Los</button></div>`, '[data-ms="los"]');
    vorlesen(saetze.join(" "));
  }
  function zeigePause() {
    fenster(`${o.plitsch("happy", 84)}${blase(PAUSE_SATZ)}<div class="fluss-knoepfe"><button class="btn orange" data-ms="weiter">Weiter suchen</button><button class="btn alt" data-ms="fertig">Fertig für heute</button></div>`, '[data-ms="weiter"]');
    vorlesen(PAUSE_SATZ);
  }
  function zeigeRunde() {
    const naechste = 2 * M.PAARE[s.runde];
    const saetze = rundeSaetze(M.PAARE[s.runde - 1], gegessen, naechste);
    fenster(`${o.plitsch("cheer", 84)}${saetze.map(blase).join("")}<div class="fluss-knoepfe"><button class="btn orange" data-ms="weiter">Weiter: ${naechste} Muscheln</button><button class="btn alt" data-ms="fertig">Fertig für heute</button></div>`, '[data-ms="weiter"]');
    vorlesen(saetze.join(" "));
  }
  function zeigeEnde() {
    const saetze = endeSaetze(s.gefunden.length, s.ersterGriff, gegessen);
    fenster(`${o.plitsch("cheer", 72)}${saetze.map(blase).join("")}${freundeHtml()}${endKnoepfe()}`, '[data-ms="aufgaben"]', "m-ende");
    vorlesen(saetze.join(" ") + (s.gefunden.length ? " " + FREUNDE_SATZ + " " + freunde(s.gefunden).map((t) => M.TIER_TEXT[t].name).join(", ") : ""));
  }
  function zeigeFrueh() {
    const saetze = fruehSaetze(gegessen);
    fenster(`${o.plitsch("happy", 72)}${saetze.map(blase).join("")}${freundeHtml()}${endKnoepfe()}`, '[data-ms="aufgaben"]', "m-ende");
    vorlesen(saetze.join(" "));
  }

  // ---------- Ablauf ----------
  function los() {
    if (zustand !== "bereit") return;
    o.onStart();
    setZustand("sucht");
    links.innerHTML = "Pause";
    links.dataset.ms = "pause";
    fensterZu();
    kopf();
    sag(LOS_SATZ);
    fokusAuf(0, true);
  }
  function pauseAn() {
    if (zustand !== "sucht") return;
    M.pause(s, true);
    setZustand("pause");
    zeigePause();
  }
  function pauseAus() {
    if (zustand !== "pause") return;
    M.pause(s, false);
    setZustand("sucht");
    fensterZu();
    fokusInsRaster();
  }
  function fertigFuerHeute() {
    if (zustand !== "pause" && zustand !== "runde") return;
    if (warte) { clearTimeout(warte); warte = null; }
    if (!M.beenden(s)) return;
    setZustand("ende");
    kopf();
    links.style.visibility = "hidden";
    o.onEnde({ frueh: true });
    zeigeFrueh();
  }
  function naechsteRunde() {
    if (zustand !== "runde" || !M.weiter(s)) return;
    setZustand("sucht");
    fensterZu();
    brettZeigen();
    kopf();
    sag(rundeStartSatz(s.karten.length));
    fokusAuf(0, true);
  }
  function tippe(i: number) {
    if (zustand !== "sucht") return;
    const ev = M.aufdecken(s, i);
    if (!ev.length) return;
    fokusAuf(i, false);
    for (const e of ev) {
      if (e.art === "erste") { s.karten.forEach((_, j) => karteZeigen(j)); sag(ersteSatz(e.tier)); }
      else if (e.art === "ungleich") { karteZeigen(e.i); karteZeigen(e.j); sag(ungleichSatz(e.a, e.b)); }
      else if (e.art === "paar") {
        karteZeigen(e.i); karteZeigen(e.j); uferTier(e.tier); sag(paarSatz(e.tier), "cheer");
        const nx = M.naechsteMuschel(s, i, "vor") ?? M.naechsteMuschel(s, i, "anfang");
        if (nx !== null) fokusAuf(nx, document.activeElement === knopf(i));
      } else if (e.art === "runde") {
        // gebucht wird sofort, nicht erst mit dem Fenster (AK-39.5)
        const b = o.onRunde(e.runde, e.von);
        korb = b.korb; gegessen += b.gegessen; beendet++;
        korbZeigen();
        setZustand("runde");
        kopf();
        const ende = ev.some((x) => x.art === "ende");
        if (ende) { setZustand("ende"); o.onEnde({ frueh: false }); }
        links.style.visibility = ende ? "hidden" : "";
        warte = setTimeout(() => { warte = null; if (!laufend) return; if (ende) zeigeEnde(); else zeigeRunde(); }, (weniger ? RUNDE_WARTE_STILL_S : RUNDE_WARTE_S) * 1000);
      }
    }
  }

  // ---------- Eingabe ----------
  const onKlick = (e: MouseEvent) => {
    const t = e.target as Element;
    const karte = t.closest<HTMLElement>(".mkarte");
    if (karte && raster.contains(karte)) { tippe(Number(karte.dataset.i)); return; }
    const b = t.closest<HTMLElement>("[data-ms]");
    if (!b || !root.contains(b)) return;
    const a = b.dataset.ms;
    if (a === "zurueck") { if (zustand === "bereit") o.onZurueck(); }
    else if (a === "pause") { if (zustand === "sucht") pauseAn(); }
    else if (a === "los") los();
    else if (a === "weiter") { if (zustand === "pause") pauseAus(); else naechsteRunde(); }
    else if (a === "fertig") fertigFuerHeute();
    else if (a === "aufgaben") o.onAufgaben();
    else if (a === "start") o.onStartseite();
    else if (a === "wieder" && test) test.onWieder();
  };
  const PFEILE: Record<string, "vor" | "zurueck" | "anfang" | "ende"> = { ArrowRight: "vor", ArrowLeft: "zurueck", Home: "anfang", End: "ende" };
  const lage = (i: number): FeldLage<number> => { const r = knopf(i)!.getBoundingClientRect(); return { key: i, x: r.left + r.width / 2, y: r.top + r.height / 2, h: r.height }; };
  const onKey = (e: KeyboardEvent) => {
    if (!root.isConnected) return;
    if (e.key === "Escape") {
      // Esc: vor «Los» wie «Zurück» (UX-Nachtrag 4.), im Spiel Pause an und aus; im Runden- und Endfenster nichts
      if (zustand === "bereit") { e.preventDefault(); if (!e.repeat) o.onZurueck(); }
      else if (zustand === "sucht") { e.preventDefault(); if (!e.repeat) pauseAn(); }
      else if (zustand === "pause") { e.preventDefault(); e.stopPropagation(); if (!e.repeat) pauseAus(); }
      return;
    }
    if (zustand !== "sucht") return;
    const akt = document.activeElement as HTMLElement | null;
    if (!akt || !raster.contains(akt) || !akt.classList.contains("mkarte")) return;
    const i = Number(akt.dataset.i);
    let ziel: number | null = null;
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      // ↑/↓ nach Lage auf dem Bildschirm wie in allen Aufgaben (AK-24.1); gefundene zählen nicht, ohne Ziel bleibt der Fokus
      const felder = s.karten.map((k, j) => (k.gefunden && j !== i ? null : lage(j))).filter((f): f is FeldLage<number> => f !== null);
      const z = feldSenkrecht(felder, lage(i), e.key === "ArrowUp" ? "auf" : "ab");
      ziel = z ? z.key : null;
    } else if (PFEILE[e.key]) ziel = M.naechsteMuschel(s, i, PFEILE[e.key]);
    else return;
    e.preventDefault();
    if (ziel !== null) fokusAuf(ziel, true);
  };
  const onSichtbar = () => { if (document.visibilityState === "hidden") pauseAn(); };
  // Drehen: Pause nur, wenn sich die Spaltenzahl ändert (Handy 3 × 4 ↔ 6 × 2); auf dem iPad bleibt das Raster
  const onGroesse = () => {
    const vorher = spalten;
    const nachher = masse();
    if (vorher && nachher && vorher !== nachher) pauseAn();
  };
  root.addEventListener("click", onKlick);
  document.addEventListener("keydown", onKey, true);
  document.addEventListener("visibilitychange", onSichtbar);
  window.addEventListener("resize", onGroesse);
  window.addEventListener("orientationchange", onGroesse);

  setZustand("bereit");
  kopf();
  brettZeigen();
  sag("Unter jeder Muschel wohnt ein Tier.");
  zeigeBereit();
  // Rückfall: misst das Raster beim ersten Aufruf noch 0 (Safari), im nächsten Bild erneut messen
  requestAnimationFrame(() => { if (laufend) masse(); });

  return {
    stoppen() {
      laufend = false;
      if (warte) { clearTimeout(warte); warte = null; }
      root.removeEventListener("click", onKlick);
      document.removeEventListener("keydown", onKey, true);
      document.removeEventListener("visibilitychange", onSichtbar);
      window.removeEventListener("resize", onGroesse);
      window.removeEventListener("orientationchange", onGroesse);
    },
    zustand: () => zustand,
    suche: () => s,
  };
}
