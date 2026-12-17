/* Zahlenotter – Plitschs Muschelsuche: reine Spiel-Logik ohne Oberfläche (Ticket 39).
   Ein Merkspiel mit Tierpaaren. Eine Suche ist Seed + Runde: Der Seed mischt den Vorrat von 9 Tieren (Namensraum «MS:»),
   Runde 1 nimmt die ersten 3, Runde 2 die übrigen 6; die Lage der Paare je Runde kommt ebenfalls aus dem Seed.
   Kein Zufall im Spiel, keine Uhr, keine Zähler für Züge oder Zeit (keine Dark Patterns). */
import { rngFrom, type Rng } from "./logic";

export type Tier = "ente" | "biber" | "libelle" | "schwan" | "schnecke" | "maus" | "marienkaefer" | "fledermaus" | "regenwurm";
/** Der Tiervorrat in fester Reihenfolge (Detail-Design 2.) */
export const TIERE: readonly Tier[] = ["ente", "biber", "libelle", "schwan", "schnecke", "maus", "marienkaefer", "fledermaus", "regenwurm"];

export interface TierText {
  /** Name, zum Beispiel «Ente» */
  name: string;
  /** unbestimmter Artikel am Satzanfang */
  ein: "Ein" | "Eine";
  /** bestimmter Artikel («Wo ist die zweite?») */
  art: "der" | "die";
  /** Mehrzahl («Zwei Enten!») */
  viele: string;
  /** Paarname («Das Entenpaar») */
  paar: string;
  /** Trennstelle an der Wortfuge (Index im Namen), null = nicht trennen */
  trenn: number | null;
}
export const TIER_TEXT: Readonly<Record<Tier, TierText>> = {
  ente: { name: "Ente", ein: "Eine", art: "die", viele: "Enten", paar: "Das Entenpaar", trenn: null },
  biber: { name: "Biber", ein: "Ein", art: "der", viele: "Biber", paar: "Das Biberpaar", trenn: null },
  libelle: { name: "Libelle", ein: "Eine", art: "die", viele: "Libellen", paar: "Das Libellenpaar", trenn: null },
  schwan: { name: "Schwan", ein: "Ein", art: "der", viele: "Schwäne", paar: "Das Schwanenpaar", trenn: null },
  schnecke: { name: "Schnecke", ein: "Eine", art: "die", viele: "Schnecken", paar: "Das Schneckenpaar", trenn: null },
  maus: { name: "Maus", ein: "Eine", art: "die", viele: "Mäuse", paar: "Das Mäusepaar", trenn: null },
  marienkaefer: { name: "Marienkäfer", ein: "Ein", art: "der", viele: "Marienkäfer", paar: "Das Marienkäferpaar", trenn: 6 },
  fledermaus: { name: "Fledermaus", ein: "Eine", art: "die", viele: "Fledermäuse", paar: "Das Fledermauspaar", trenn: 6 },
  regenwurm: { name: "Regenwurm", ein: "Ein", art: "der", viele: "Regenwürmer", paar: "Das Regenwurmpaar", trenn: 5 },
};

/** Paare je Runde (Runde 1: 6 Muscheln, Runde 2: 12 Muscheln) */
export const PAARE: readonly number[] = [3, 6];
export const MAX_RUNDEN = 2;

const mischen = <T>(a: readonly T[], r: Rng): T[] => {
  const b = a.slice();
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
};

/** Die 9 Tiere in der Reihenfolge des Seeds (Namensraum «MS:»). */
export function tierFolge(seed: string): Tier[] {
  return mischen(TIERE, rngFrom("MS:" + seed));
}

/** Das Brett einer Runde: jedes Tier genau zweimal, Lage aus dem Seed. Runde 1 die ersten 3 Tiere der Folge, Runde 2 die übrigen 6. */
export function brett(seed: string, runde: number): Tier[] {
  const folge = tierFolge(seed);
  const tiere = runde === 1 ? folge.slice(0, PAARE[0]) : folge.slice(PAARE[0], PAARE[0] + PAARE[1]);
  return mischen([...tiere, ...tiere], rngFrom("MS:" + seed + ":" + runde));
}

export interface Karte {
  tier: Tier;
  offen: boolean;
  gefunden: boolean;
  /** schon einmal offen gewesen */
  gesehen: boolean;
  /** beim letzten Aufdecken zum ersten Mal offen (für «gleich beim ersten Mal») */
  neu: boolean;
}
export type SuchZustand = "sucht" | "runde" | "ende";
export interface Suche {
  seed: string;
  /** 1 oder 2 (kleinere Zahl von 2 und Korb) */
  runden: number;
  /** laufende Runde, ab 1 */
  runde: number;
  karten: Karte[];
  /** offene, nicht gefundene Karten (höchstens 2: ein ungleiches Paar) */
  offen: number[];
  /** gefundene Tiere aller Runden, in der Reihenfolge des Findens */
  gefunden: Tier[];
  /** das zuletzt gleich beim ersten Mal gefundene Paar, oder null */
  ersterGriff: Tier | null;
  pausiert: boolean;
  zustand: SuchZustand;
  /** mit «Fertig für heute» beendet */
  frueh: boolean;
}
export type Ereignis =
  | { art: "erste"; i: number; tier: Tier }
  | { art: "paar"; i: number; j: number; tier: Tier; ersterGriff: boolean }
  | { art: "ungleich"; i: number; j: number; a: Tier; b: Tier }
  | { art: "runde"; runde: number; von: number }
  | { art: "ende" };

const karten = (seed: string, runde: number): Karte[] => brett(seed, runde).map((tier) => ({ tier, offen: false, gefunden: false, gesehen: false, neu: false }));

/** Neue Suche. Korb 0 oder ungültig (negativ, Text, NaN): keine Suche (null). Sonst so viele Runden wie Fische, höchstens 2. */
export function neueSuche(seed: string, futter: number): Suche | null {
  const f = typeof futter === "number" && Number.isFinite(futter) ? Math.floor(futter) : 0;
  if (f <= 0) return null;
  return { seed, runden: Math.min(MAX_RUNDEN, f), runde: 1, karten: karten(seed, 1), offen: [], gefunden: [], ersterGriff: null, pausiert: false, zustand: "sucht", frueh: false };
}

const gueltig = (s: Suche, i: number): boolean => Number.isInteger(i) && i >= 0 && i < s.karten.length;

/** Tippen auf Muschel `i`. Ein ungleiches Paar bleibt offen bis zum nächsten Tipp (keine Uhr): Ein Tipp auf eine andere
    Muschel deckt beide zu und öffnet die neue; ein Tipp auf eine der beiden deckt die andere zu, diese zählt als erste.
    Gefundene, die eine offene, ungültige Indizes, Pause und Ende: keine Wirkung. */
export function aufdecken(s: Suche, i: number): Ereignis[] {
  if (s.zustand !== "sucht" || s.pausiert || !gueltig(s, i)) return [];
  const k = s.karten[i];
  if (k.gefunden) return [];
  if (s.offen.length === 2) {
    if (s.offen.includes(i)) {
      for (const j of s.offen) if (j !== i) s.karten[j].offen = false;
      s.offen = [i];
      return [{ art: "erste", i, tier: k.tier }];
    }
    for (const j of s.offen) s.karten[j].offen = false;
    s.offen = [];
  }
  if (k.offen) return [];
  k.neu = !k.gesehen; k.gesehen = true; k.offen = true;
  s.offen.push(i);
  if (s.offen.length === 1) return [{ art: "erste", i, tier: k.tier }];
  const [a, b] = s.offen, A = s.karten[a], B = s.karten[b];
  if (A.tier !== B.tier) return [{ art: "ungleich", i: a, j: b, a: A.tier, b: B.tier }];
  A.gefunden = B.gefunden = true; A.offen = B.offen = false; s.offen = [];
  const erster = A.neu && B.neu;
  s.gefunden.push(A.tier);
  if (erster) s.ersterGriff = A.tier;
  const ev: Ereignis[] = [{ art: "paar", i: a, j: b, tier: A.tier, ersterGriff: erster }];
  if (s.karten.every((x) => x.gefunden)) {
    s.zustand = "runde";
    ev.push({ art: "runde", runde: s.runde, von: s.runden });
    if (s.runde >= s.runden) { s.zustand = "ende"; ev.push({ art: "ende" }); }
  }
  return ev;
}

/** Nächste Runde (nach dem Rundenfenster). Gibt false zurück, wenn es keine gibt. */
export function weiter(s: Suche): boolean {
  if (s.zustand !== "runde" || s.runde >= s.runden) return false;
  s.runde++;
  s.karten = karten(s.seed, s.runde);
  s.offen = []; s.pausiert = false; s.zustand = "sucht";
  return true;
}

/** Pause an oder aus (nur während des Suchens). Offene und gefundene Karten bleiben. */
export function pause(s: Suche, an: boolean): void {
  if (s.zustand !== "sucht") return;
  s.pausiert = an;
}

/** «Fertig für heute»: beendet die Suche; die angefangene Runde zählt nicht. true nur beim ersten Mal. */
export function beenden(s: Suche): boolean {
  if (s.zustand === "ende") return false;
  s.zustand = "ende"; s.frueh = true; s.pausiert = false;
  return true;
}

/** Nächste nicht gefundene Muschel in Lesereihenfolge (Index), über das Zeilenende hinweg, oder null. */
export function naechsteMuschel(s: Suche, i: number, richtung: "vor" | "zurueck" | "anfang" | "ende"): number | null {
  const n = s.karten.length;
  const frei = (j: number) => !s.karten[j].gefunden;
  if (richtung === "anfang") { for (let j = 0; j < n; j++) if (frei(j)) return j; return null; }
  if (richtung === "ende") { for (let j = n - 1; j >= 0; j--) if (frei(j)) return j; return null; }
  if (richtung === "vor") { for (let j = i + 1; j < n; j++) if (frei(j)) return j; return null; }
  for (let j = i - 1; j >= 0; j--) if (frei(j)) return j;
  return null;
}

/** Name mit Trennstelle an der Wortfuge (weiches Trennzeichen), für die Karte und das Endfenster. */
export const trennName = (t: Tier): string => {
  const x = TIER_TEXT[t];
  return x.trenn === null ? x.name : x.name.slice(0, x.trenn) + "\u00AD" + x.name.slice(x.trenn);
};
