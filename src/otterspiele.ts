/* Zahlenotter – Register der Otter-Spiele (Ticket 39): Flussfahrt und Muschelsuche.
   Nach jeder fertigen Einheit wählt das Kind eines davon (Entscheid von Michael, 16. Dezember 2026). Eine Quelle für Name,
   Bild, Preis und die Sätze im Kasten der Abschlussübersicht und im Fenster «Otter-Spiel» der Startseite; dazu der Kopf der
   Elternseite. Nur Daten und reine Funktionen, die HTML-Text liefern (ohne DOM, in Vitest testbar). Ein weiteres Spiel
   kommt mit einem Eintrag dazu. */
import { esc, ganzeWoerter } from "./start";
import { muschelBild } from "./muschel-ui";
import { TEMPO_TIER_NAME, tempoTierBild } from "./fluss-ui";
import { TEMPI, hoechstTier, type Fluss } from "./storage";
import { MAX_ABSCHNITTE } from "./fluss";
import { MAX_RUNDEN } from "./muschel";

export type OtterSpielId = "fluss" | "muschel";
export interface OtterSpiel {
  id: OtterSpielId;
  /** «Flussfahrt», «Muschelsuche» */
  name: string;
  /** höchstens so viele Fische isst Plitsch: Abschnitte bzw. Runden */
  hoechstens: number;
  /** Einzahl und Mehrzahl der Einheit, für die Sätze bei wenig Futter */
  einheit: readonly [string, string];
  /** kleines Bild (SVG, Schmuck, 64 px über --wahl-bild) */
  bild: string;
}

const innen = (svg: string) => svg.replace(/<\/?svg[^>]*>/g, "");
const BILD_FLUSS = '<svg class="wahl-bild" viewBox="0 0 64 64" aria-hidden="true"><rect x="2" y="6" width="60" height="52" rx="14" fill="var(--river)"/><path d="M2 26 Q18 18 32 26 T62 26" stroke="var(--card)" stroke-width="3" fill="none"/><path d="M2 42 Q18 34 32 42 T62 42" stroke="var(--card)" stroke-width="3" fill="none"/><ellipse cx="32" cy="36" rx="9" ry="12" fill="var(--otter)"/><circle cx="32" cy="24" r="7" fill="var(--otter)"/></svg>';
const BILD_MUSCHEL = `<svg class="wahl-bild" viewBox="0 0 64 64" aria-hidden="true"><rect x="2" y="6" width="60" height="52" rx="14" fill="var(--sand)"/><g transform="translate(5 16) scale(.3)">${innen(muschelBild)}</g><g transform="translate(31 16) scale(.3)">${innen(muschelBild)}</g></svg>`;

export const OTTER_SPIELE: readonly OtterSpiel[] = [
  { id: "fluss", name: "Flussfahrt", hoechstens: MAX_ABSCHNITTE, einheit: ["Abschnitt", "Abschnitte"], bild: BILD_FLUSS },
  { id: "muschel", name: "Muschelsuche", hoechstens: MAX_RUNDEN, einheit: ["Runde", "Runden"], bild: BILD_MUSCHEL },
];
export const otterSpiel = (id: string): OtterSpiel | undefined => OTTER_SPIELE.find((s) => s.id === id);

const korbZahl = (futter: number): number => (typeof futter === "number" && Number.isFinite(futter) && futter > 0 ? Math.floor(futter) : 0);
/** Preis = so viele Fische isst Plitsch höchstens: kleinere Zahl von Höchstwert und Korb (gleich wie die Zahl der Abschnitte bzw. Runden). */
export const preis = (s: OtterSpiel, futter: number): number => Math.min(s.hoechstens, korbZahl(futter));

const fische = (n: number): string => (n === 1 ? "1 Fisch" : `${n} Fische`);

/** Zustand des Kastens: Plitsch fragt, nach «Später», Korb leer */
export type KastenZustand = "fragt" | "spaeter" | "leer";
/** Satz in Plitschs Blase (Detail-Design 3.) */
export function kastenSatz(futter: number, zustand: KastenZustand): string {
  const f = korbZahl(futter);
  if (zustand === "spaeter") return "Das Otter-Spiel wartet auf der Startseite.";
  if (zustand === "leer" || f <= 0) return "Mein Korb ist leer. Nach den nächsten Aufgaben habe ich wieder Futter.";
  if (f === 1) return "Ich habe nur 1 Fisch im Korb. Das reicht für 1 Abschnitt oder 1 Runde. Was spielen wir?";
  if (f < MAX_ABSCHNITTE) return `Ich habe nur ${f} Fische im Korb. Das reicht für ${f} Abschnitte. Was spielen wir?`;
  return "Ich habe Lust auf ein Otter-Spiel. Was spielen wir?";
}

export interface WahlDaten {
  futter: number;
  zustand: KastenZustand;
  /** Plitsch als SVG-Text (64 px) und das Korb-Symbol, aus der Oberfläche */
  plitsch: string;
  korbBild: string;
  /** im Fenster auf der Startseite: «Später» schliesst nur das Fenster, die Blase beschreibt das Fenster */
  fenster?: boolean;
}
/** Wahlknopf eines Spiels: Bild, Name, Preiszeile mit Korbsymbol; Vorlesename «Muschelsuche, Plitsch isst bis 2 Fische» */
export function wahlKnopf(s: OtterSpiel, futter: number, korbBild: string): string {
  const p = preis(s, futter);
  return `<button class="btn orange wahl" data-act="otterSpiel" data-v="${s.id}" aria-label="${esc(s.name)}, Plitsch isst bis ${fische(p)}">${s.bild}<span class="wahl-text"><span class="wahl-name">${esc(s.name)}</span><span class="wahl-preis">${korbBild}<span>${fische(p)}</span></span></span></button>`;
}
/** Inhalt des Kastens nach der Einheit und des Fensters «Otter-Spiel» (eine Quelle). Kein Knopf ist vorgewählt. */
export function wahlKastenHtml(d: WahlDaten): string {
  const f = korbZahl(d.futter);
  const zustand: KastenZustand = d.fenster ? (f > 0 ? "fragt" : "leer") : f > 0 ? d.zustand : "leer";
  const satz = kastenSatz(f, zustand);
  const korb = `<span class="chip korb">${d.korbBild}<span>Im Futterkorb: ${f}</span></span>`;
  let wahl = "", spaeter = "";
  if (zustand === "fragt") {
    wahl = `<div class="spielwahl" role="group" aria-label="Otter-Spiel wählen">${OTTER_SPIELE.map((s) => wahlKnopf(s, f, d.korbBild)).join("")}</div>`;
    spaeter = `<div class="row flusswahl"><button class="btn alt" data-act="${d.fenster ? "otterZu" : "flussSpaeter"}">Später</button></div>`;
  }
  const id = d.fenster ? ' id="otter-wahl-satz"' : "";
  return `<div class="row">${d.plitsch}<div class="bubble"${id}>${ganzeWoerter(esc(satz))}</div></div>${wahl}<div class="row spread wrap flussfuss">${korb}${spaeter}</div>`;
}

// ---------- Elternseite (Ticket 39): Kasten «Otter-Spiele» ----------
export const ELTERN_ABSATZ = "Nach jeder fertigen Einheit von 5 Aufgaben wählt dein Kind ein Otter-Spiel: die Flussfahrt (höchstens 2 Minuten) oder die Muschelsuche (2 Runden, ohne Zeitgrenze). Plitsch isst dabei Fische aus dem Futterkorb, 1 je Abschnitt oder Runde. Die gesammelten Fische und Geschenke bleiben.";
/** «3 Suchen (davon 1 früher beendet)», «1 Suche», «0 Suchen» */
export function suchenText(spiele: number, frueh: number): string {
  return `${spiele} ${spiele === 1 ? "Suche" : "Suchen"}${frueh ? ` (davon ${frueh} früher beendet)` : ""}`;
}
export interface ElternDaten {
  futter: number;
  /** gegessen in der Flussfahrt und in der Muschelsuche */
  flussGegessen: number;
  muschel: { spiele: number; frueh: number; gegessen: number };
  /** Teil «Flussfahrt» (Fahrten, Zählen, Höchstes Tempo), seit Ticket 38 aus `flussElternTeil` */
  flussTeil: string;
}
/** Ticket 38: Hinweis unter «Höchstes Tempo» (UX-Nachtrag vor dem Bau, 2., wörtlich). */
export const TEMPO_HINWEIS = "Dein Kind wählt vor jeder Fahrt ein Tier: Schildkröte (ruhig), Otter (mittel) oder Fisch (flott). Hier legst du fest, wie schnell es höchstens wählen kann. Unterwegs wird der Fluss je Abschnitt etwas schneller, höchstens eine Stufe. Nach Zusammenstössen wird er wieder ruhiger. Ist am Gerät «Bewegung reduzieren» eingeschaltet, bleibt das Tempo die ganze Fahrt gleich.";
/** Ticket 38: Teil «Flussfahrt» der Elternseite (zieht aus ui.ts hierher): Fahrten, Zählen und «Höchstes Tempo» mit drei Pillen mit
    Tierbild. Gewählt ist die Pille von `hoechstTier(tempo)` (leer = Fisch). Keine festen Stile, nur Klassen. */
export function flussElternTeil(f: Pick<Fluss, "fahrten" | "frueh" | "gezaehlt" | "gezaehltRichtig" | "tempo">): string {
  const t = hoechstTier(f.tempo);
  const pills = TEMPI.map((v) => `<button class="pill tempopille${t === v ? " on" : ""}" data-act="tempo" data-v="${v}" aria-pressed="${t === v}">${tempoTierBild(v, "tempopille-bild")}<span>${TEMPO_TIER_NAME[v]}</span></button>`).join("");
  return `<div class="grid2 otter-werte"><div class="stat"><b>${f.fahrten}</b>Fahrten${f.frueh ? ` (davon ${f.frueh} früher beendet)` : ""}</div><div class="stat"><b>${f.gezaehlt ? `${f.gezaehltRichtig} von ${f.gezaehlt} richtig` : "0"}</b>Fische gezählt</div></div>
      <b class="tempo-titel" id="fluss-tempo-titel">Höchstes Tempo</b><div class="seg tempo-seg" role="group" aria-labelledby="fluss-tempo-titel" aria-describedby="fluss-tempo-hinweis">${pills}</div>
      <p class="small muted tempo-hinweis" id="fluss-tempo-hinweis">${esc(TEMPO_HINWEIS)}</p>`;
}
export function otterElternHtml(d: ElternDaten): string {
  return `<div class="panel otter-eltern"><h3>Otter-Spiele</h3>
      <div class="grid2 otter-werte"><div class="stat"><b>${d.futter}</b>Im Futterkorb</div><div class="stat"><b>${d.flussGegessen + d.muschel.gegessen}</b>Gegessen insgesamt</div></div>
      <p class="small muted">${esc(ELTERN_ABSATZ)}</p>
      <h4>Flussfahrt</h4>${d.flussTeil}
      <h4>Muschelsuche</h4><p class="otter-zeile">${esc(suchenText(d.muschel.spiele, d.muschel.frueh))}</p></div>`;
}
