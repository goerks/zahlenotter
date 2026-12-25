/* Zahlenotter – lokaler Speicher (Version 3) mit Migration aus den älteren Formaten (v2, v1).
   Alles bleibt nur auf dem Gerät. Die alten Schlüssel (v2, v1) werden nie verändert oder gelöscht,
   damit eine ältere Fassung der App ihren Stand weiter findet.
   Ticket 17: das Hunderter-Puzzle (H) kommt additiv in Version 3 dazu, ohne neuen Schlüssel. Fehlt H (jeder
   ältere Stand) oder ist es kaputt, wird es beim Laden leer ergänzt; Mauer und Reihe bleiben unberührt.
   Ticket 18: der Otter-Kiosk (K) kommt genauso additiv dazu (Version 3 bleibt, keine Migration nötig). Bekannte Grenze wie
   bei H: Eine ältere Fassung der App liest den Stand weiter, verwirft aber beim Speichern K.
   Ticket 19: die Otter-Uhr (U) kommt ebenso additiv dazu (Version 3, keine Migration); gleiche bekannte Grenze.
   Ticket 31: das Zauberquadrat (Z) kommt ebenso additiv dazu (Version 3, keine Migration); fehlt Z oder ist es kaputt, beginnt
   es bei 2a (erste Station, Klasse 1 ist leer). Gleiche bekannte Grenze. Vom Quadrat selbst wird nichts gespeichert.
   Ticket 39: die Zähler der Muschelsuche (`muschel`) kommen ebenso additiv dazu (Version 3, kein neuer Schlüssel, keine
   Migration); fehlt der Block oder ist er kaputt, ist er leer. Der Merker `fluss.offen` bleibt im Format gleich und bedeutet
   seither «ein Otter-Spiel ist offen» (Flussfahrt oder Muschelsuche). Gleiche bekannte Grenze: Eine ältere App verwirft
   beim Speichern `muschel` (nur Zähler der Elternseite). Vom Brett der Muschelsuche wird nichts gespeichert.
   Ticket 38: `fluss.kindTempo` (die letzte Wahl des Kindes vor «Los») kommt ebenso additiv dazu (Version 3, kein neuer Schlüssel);
   fehlt es oder ist es ungültig, ist es leer («noch nie gewählt»). `fluss.tempo` behält seine Werte und bedeutet seither «höchstes
   Tier, das die Eltern erlauben»; es wird nicht umgeschrieben, nur neu gelesen (`hoechstTier`). Gleiche bekannte Grenze: Eine ältere
   App verwirft beim Speichern `kindTempo` (nur die Vorwahl). Zusammenstösse, Stufen, Zeiten und Seeds werden nie gespeichert.
   Ticket 36: das Otter-Sudoku (S), die Fehlerart `doppelt` (in `stats.errors` und `results[].errs`) und die Zeichenwahl des Kindes
   (`anzeige`, zum Beispiel { "S": "otter" }) kommen ebenso additiv dazu (Version 3, kein neuer Schlüssel, keine Migration). Fehlt
   S, beginnt es bei 1a; fehlt `doppelt`, gilt 0; fehlt `anzeige` oder ist ein Wert unbekannt, gilt der erste Wert aus `anzeigen` im
   Register (Formen). Gleiche bekannte Grenze: Eine ältere App verwirft beim Speichern S, `anzeige` und die Zahlen `doppelt`.
   Vom Gitter (Lösung, Eingaben, Hilfen) wird nichts gespeichert. */
import type { ErrorKind, Level, TaskType } from "./logic";
import { STATIONS, TYPEN, standardStation, stationIndex } from "./logic";
import { NEUESTER_STAND, SPIELE } from "./spiele";
import type { Result } from "./progress";

export const KEY_V3 = "zahlenotter.v3";
export const KEY_V2 = "zahlenotter.v2";
export const KEY_V1 = "zahlenotter.proto.v1";
export const MAX_RESULTS = 200;

export interface GameProgress {
  /** Die aktuelle (vorderste) Station */
  station: string;
  /** Stationen, die das Kind geschafft hat */
  geschafft: string[];
  results: Result[];
}
export interface Stats {
  solved: Record<TaskType, number>;
  errors: Record<ErrorKind, number>;
  hints: number;
}
/** Stand der Version 2 (so liegt er unter `zahlenotter.v2`). */
export interface StateV2 {
  version: 2;
  /** Automatisch weiterkommen (4 von 5 sicher). Aus: nur die Eltern legen die Station fest. */
  adaptive: boolean;
  fish: number;
  stats: Stats;
  baseUrl: string;
  M: GameProgress;
  R: GameProgress;
  /** Hunderter-Puzzle (Ticket 17); in echten v2-Ständen fehlt es und wird leer ergänzt */
  H: GameProgress;
  /** Otter-Kiosk (Ticket 18); in älteren Ständen fehlt er und wird leer ergänzt */
  K: GameProgress;
  /** Otter-Uhr (Ticket 19); in älteren Ständen fehlt sie und wird leer ergänzt */
  U: GameProgress;
  /** Zauberquadrat (Ticket 31); in älteren Ständen fehlt es und wird leer ergänzt (Station 2a) */
  Z: GameProgress;
  /** Otter-Sudoku (Ticket 36); in älteren Ständen fehlt es und wird leer ergänzt (Station 1a) */
  S: GameProgress;
}
/** Tier der Flussfahrt (Ticket 38; früher «Tempo»): Schildkröte = `gemuetlich`, Otter = `normal`, Fisch = `flott`, langsam nach schnell. */
export type Tempo = "gemuetlich" | "normal" | "flott";
export const TEMPI: Tempo[] = ["gemuetlich", "normal", "flott"];
/** Spiel der Einheit, die ein Otter-Spiel geöffnet hat; leer = keines offen (Name aus Ticket 13, seit Ticket 39 für alle Otter-Spiele). */
export type OffeneFahrt = "" | TaskType;
export interface Fluss {
  /** begonnene Fahrten (mit «Los») */
  fahrten: number;
  /** davon mit «Fertig für heute» früher beendet */
  frueh: number;
  /** Fische, die Plitsch aus dem Korb gegessen hat */
  gegessen: number;
  /** Fische, die Plitsch im Fluss entdeckt hat (nur Statistik, nie Futter) */
  entdeckt: number;
  /** Zählfragen am Ende, und wie viele davon richtig */
  gezaehlt: number;
  gezaehltRichtig: number;
  /** höchstens ein offenes Otter-Spiel (Flussfahrt oder Muschelsuche, Ticket 39), sammelt sich nicht an */
  offen: OffeneFahrt;
  /** Einstellung der Eltern: das höchste Tier, das das Kind wählen kann (Ticket 38; leer = alle drei); bleibt beim Zurücksetzen */
  tempo: Tempo | "";
  /** Ticket 38: die letzte Wahl des Kindes, gesetzt nur mit «Los»; leer = noch nie gewählt. Wird beim Zurücksetzen leer. */
  kindTempo: Tempo | "";
}
/** Muschelsuche (Ticket 39): nur Zähler für die Elternseite. */
export interface Muschel {
  /** begonnene Suchen (mit «Los») */
  spiele: number;
  /** davon mit «Fertig für heute» früher beendet (höchstens `spiele`) */
  frueh: number;
  /** Fische, die Plitsch in der Muschelsuche aus dem Korb gegessen hat */
  gegessen: number;
}
/** Merker für Sätze, die Plitsch nur einmal sagt. `spiele`: bis zu welchem Stand (Feld `seit` im Register) das Kind
    die neuen Spiele schon kennt; fehlt es oder ist es ungültig, gilt 1 (Mustermauer und Reihenpfad). */
export interface Hinweise { korb: boolean; ersteFahrt: boolean; spiele: number }
/** Stand der Version 3: alles aus Version 2, dazu Futterkorb, Flussfahrt und Merker. */
export interface State extends Omit<StateV2, "version"> {
  version: 3;
  /** Futterkorb: Zahl ≥ 0, sinkt beim Fahren. `fish` (gesammelt) sinkt nie. */
  futter: number;
  fluss: Fluss;
  /** Muschelsuche (Ticket 39); in älteren Ständen fehlt sie und wird leer ergänzt */
  muschel: Muschel;
  hinweise: Hinweise;
  /** Darstellung, die das Kind je Spiel gewählt hat (Ticket 36, Otter-Sudoku: "formen" oder "otter"); fehlt = erster Wert aus
      `anzeigen` im Register. Wird beim Zurücksetzen leer. */
  anzeige: Anzeige;
}
/** Zeichenwahl je Spiel (Ticket 36): nur Spiele mit `anzeigen` im Register, nur deren Werte */
export type Anzeige = Record<string, string>;
export interface StorageLike { getItem(key: string): string | null; setItem(key: string, value: string): void }

const KINDS: ErrorKind[] = ["zehner", "knapp", "dreher", "andere", "doppelt"];
const num = (v: unknown, d = 0): number => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.floor(v) : d);
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

const proTyp = <T>(f: (t: TaskType) => T): Record<TaskType, T> => Object.fromEntries(TYPEN.map((t) => [t, f(t)])) as Record<TaskType, T>;
export const emptyStats = (): Stats => ({ solved: proTyp(() => 0), errors: { zehner: 0, knapp: 0, dreher: 0, andere: 0, doppelt: 0 }, hints: 0 });
export const emptyGame = (type: TaskType): GameProgress => ({ station: STATIONS[type][0].id, geschafft: [], results: [] });
export const emptyFluss = (tempo: Tempo | "" = ""): Fluss => ({ fahrten: 0, frueh: 0, gegessen: 0, entdeckt: 0, gezaehlt: 0, gezaehltRichtig: 0, offen: "", tempo, kindTempo: "" });
export const emptyMuschel = (): Muschel => ({ spiele: 0, frueh: 0, gegessen: 0 });
export const emptyHinweise = (): Hinweise => ({ korb: false, ersteFahrt: false, spiele: 1 });
const emptyStateV2 = (): StateV2 => ({ version: 2, adaptive: true, fish: 0, stats: emptyStats(), baseUrl: "", ...proTyp(emptyGame) });
/** Leerer Stand (neues Kind, Zurücksetzen): kennt schon alle Spiele, sieht also keinen Satz «Neu: …». */
export const emptyState = (): State => ({ ...migrateV2(emptyStateV2()), hinweise: { ...emptyHinweise(), spiele: NEUESTER_STAND } });

function cleanStats(raw: unknown): Stats {
  const s = emptyStats();
  if (!isObj(raw)) return s;
  if (isObj(raw.solved)) { const solved = raw.solved; for (const t of TYPEN) s.solved[t] = num(solved[t]); }
  if (isObj(raw.errors)) for (const k of KINDS) s.errors[k] = num(raw.errors[k]);
  s.hints = num(raw.hints);
  return s;
}
function cleanResult(raw: unknown, type: TaskType): Result | null {
  if (!isObj(raw)) return null;
  const stars = raw.stars;
  if (stars !== 1 && stars !== 2 && stars !== 3) return null;
  if (typeof raw.station !== "string" || stationIndex(type, raw.station) < 0) return null;
  const errs: Result["errs"] = {};
  if (isObj(raw.errs)) for (const k of KINDS) { const n = num(raw.errs[k]); if (n) errs[k] = n; }
  return { day: num(raw.day), stars, errs, revealed: raw.revealed === true, station: raw.station };
}
function cleanGame(raw: unknown, type: TaskType): GameProgress {
  const g = emptyGame(type);
  if (!isObj(raw)) return g;
  const ids = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && stationIndex(type, x) >= 0) : []);
  if (typeof raw.station === "string" && stationIndex(type, raw.station) >= 0) g.station = raw.station;
  g.geschafft = ids(raw.geschafft);
  g.results = (Array.isArray(raw.results) ? raw.results : []).map((r) => cleanResult(r, type)).filter((r): r is Result => r !== null).slice(-MAX_RESULTS);
  return g;
}

/** Prüft und bereinigt gespeicherte Daten der Version 2. Gibt null zurück, wenn es keine sind. */
export function validateV2(raw: unknown): StateV2 | null {
  if (!isObj(raw) || raw.version !== 2) return null;
  return {
    version: 2,
    adaptive: raw.adaptive !== false,
    fish: num(raw.fish),
    stats: cleanStats(raw.stats),
    baseUrl: typeof raw.baseUrl === "string" ? raw.baseUrl : "",
    ...proTyp((t) => cleanGame(raw[t], t)),
  };
}

/** Wandelt den alten Speicher (Version 1) in Version 2 um. Nichts geht verloren: Fische, Statistik,
    Einstellungen und der Verlauf bleiben, die Stufe wird zur Standard-Station. */
export function migrateV1(raw: unknown): StateV2 {
  const st = emptyStateV2();
  if (!isObj(raw)) return st;
  st.adaptive = raw.adaptive !== false;
  st.fish = num(raw.fish);
  st.stats = cleanStats(raw.stats);
  st.baseUrl = typeof raw.baseUrl === "string" ? raw.baseUrl : "";
  const levels = isObj(raw.levels) ? raw.levels : {};
  const hist = isObj(raw.hist) ? raw.hist : {};
  // Version 1 kannte nur Mauer und Reihe; das Puzzle bleibt leer.
  for (const type of ["M", "R"] as const) {
    const lv = num(levels[type], 1);
    const level = (lv >= 1 && lv <= 3 ? lv : 1) as Level;
    const station = isObj(raw.levels) && levels[type] !== undefined ? standardStation(type, level)!.id : STATIONS[type][0].id;
    const g = st[type];
    g.station = station;
    const h = Array.isArray(hist[type]) ? (hist[type] as unknown[]) : [];
    g.results = h
      .filter((s): s is 1 | 2 | 3 => s === 1 || s === 2 || s === 3)
      .slice(-5)
      .map((stars) => ({ day: 0, stars, errs: {}, revealed: false, station }));
  }
  return st;
}

const storageOrNull = (): StorageLike | null => {
  try { return typeof localStorage !== "undefined" ? localStorage : null; } catch { return null; }
};

/** Wandelt Version 2 in Version 3 um. Alle Werte bleiben gleich; der Futterkorb startet mit den
    gesammelten Fischen (Entscheid von Michael, 27. November 2026), keine Fahrt ist offen. */
export function migrateV2(v2: StateV2): State {
  const { version: _v, ...rest } = v2;
  return { ...rest, version: 3, futter: v2.fish, fluss: emptyFluss(), muschel: emptyMuschel(), hinweise: emptyHinweise(), anzeige: {} };
}

function cleanFluss(raw: unknown): Fluss {
  const f = emptyFluss();
  if (!isObj(raw)) return f;
  f.fahrten = num(raw.fahrten); f.frueh = Math.min(num(raw.frueh), f.fahrten);
  f.gegessen = num(raw.gegessen); f.entdeckt = num(raw.entdeckt);
  f.gezaehlt = num(raw.gezaehlt); f.gezaehltRichtig = Math.min(num(raw.gezaehltRichtig), f.gezaehlt);
  f.offen = TYPEN.includes(raw.offen as TaskType) ? (raw.offen as TaskType) : "";
  f.tempo = TEMPI.includes(raw.tempo as Tempo) ? (raw.tempo as Tempo) : "";
  // Ticket 38: fehlt in jedem älteren Stand; fehlend oder ungültig ergibt leer
  f.kindTempo = TEMPI.includes(raw.kindTempo as Tempo) ? (raw.kindTempo as Tempo) : "";
  return f;
}
/** Ganze Zahl ≥ 0, sonst 0 (negativ, Bruch, Text, fehlend). */
const zaehler = (v: unknown): number => (typeof v === "number" && Number.isInteger(v) && v >= 0 ? v : 0);
/** Ticket 39: Zähler der Muschelsuche; kaputt oder fehlend ergibt den leeren Block. */
export function cleanMuschel(raw: unknown): Muschel {
  const m = emptyMuschel();
  if (!isObj(raw)) return m;
  m.spiele = zaehler(raw.spiele); m.frueh = Math.min(zaehler(raw.frueh), m.spiele); m.gegessen = zaehler(raw.gegessen);
  return m;
}
/** Erlaubte Werte der Zeichenwahl je Spiel aus dem Register (Feld `anzeigen`) */
const anzeigenVon = (typ: string): readonly string[] => SPIELE.find((s) => s.id === typ)?.anzeigen ?? [];
/** Ticket 36: Zeichenwahl bereinigen; unbekannte Spiele und Werte fallen weg, kaputt ergibt leer */
export function cleanAnzeige(raw: unknown): Anzeige {
  const a: Anzeige = {};
  if (!isObj(raw)) return a;
  for (const [typ, wert] of Object.entries(raw)) if (typeof wert === "string" && anzeigenVon(typ).includes(wert)) a[typ] = wert;
  return a;
}
/** Ticket 36: die Darstellung eines Spiels: die Wahl des Kindes, sonst der erste Wert aus `anzeigen` (Formen); ohne Wahl im
    Register leer. Wirft nie. */
export function anzeigeVon(stand: { anzeige?: unknown }, typ: string): string {
  const erlaubt = anzeigenVon(typ);
  const w = isObj(stand.anzeige) ? stand.anzeige[typ] : undefined;
  return typeof w === "string" && erlaubt.includes(w) ? w : erlaubt[0] ?? "";
}
/** Ticket 36: einziger Weg, die Zeichenwahl zu schreiben; ein unbekannter Wert ändert nichts */
export function anzeigeWaehlen<T extends { anzeige: Anzeige }>(stand: T, typ: string, wert: unknown): T {
  if (typeof wert !== "string" || !anzeigenVon(typ).includes(wert)) return { ...stand, anzeige: { ...stand.anzeige } };
  return { ...stand, anzeige: { ...stand.anzeige, [typ]: wert } };
}
function cleanHinweise(raw: unknown): Hinweise {
  const h = emptyHinweise();
  if (!isObj(raw)) return h;
  h.korb = raw.korb === true; h.ersteFahrt = raw.ersteFahrt === true;
  h.spiele = typeof raw.spiele === "number" && Number.isInteger(raw.spiele) && raw.spiele >= 1 ? raw.spiele : 1;
  return h;
}

/** Prüft und bereinigt gespeicherte Daten der Version 3. Gibt null zurück, wenn es keine sind. */
export function validateV3(raw: unknown): State | null {
  if (!isObj(raw) || raw.version !== 3) return null;
  const base = validateV2({ ...raw, version: 2 });
  if (!base) return null;
  const st = migrateV2(base);
  st.futter = num(raw.futter);
  st.fluss = cleanFluss(raw.fluss);
  st.muschel = cleanMuschel(raw.muschel);
  st.hinweise = cleanHinweise(raw.hinweise);
  st.anzeige = cleanAnzeige(raw.anzeige);
  return st;
}

/** Lädt den Stand: Version 3, sonst Version 2 (migriert), sonst Version 1 (über Version 2 migriert),
    sonst leer. Wirft nie. */
export function load(storage: StorageLike | null = storageOrNull()): State {
  if (!storage) return emptyState();
  try {
    const v3 = storage.getItem(KEY_V3);
    if (v3) {
      const ok = validateV3(JSON.parse(v3));
      if (ok) return ok;
    }
  } catch { /* defekte Daten: weiter mit Version 2 */ }
  try {
    const v2 = storage.getItem(KEY_V2);
    if (v2) {
      const ok = validateV2(JSON.parse(v2));
      if (ok) return migrateV2(ok);
    }
  } catch { /* defekte Daten: weiter mit dem alten Stand */ }
  try {
    const v1 = storage.getItem(KEY_V1);
    if (v1) return migrateV2(migrateV1(JSON.parse(v1)));
  } catch { /* defekt oder nicht lesbar */ }
  return emptyState();
}

/** Speichert Version 3 unter `zahlenotter.v3`. Die alten Schlüssel bleiben unverändert. Wirft nie. */
export function save(state: State, storage: StorageLike | null = storageOrNull()): boolean {
  if (!storage) return false;
  try {
    const trimmed: State = { ...state, ...proTyp((t) => ({ ...state[t], results: state[t].results.slice(-MAX_RESULTS) })) };
    storage.setItem(KEY_V3, JSON.stringify(trimmed));
    return true;
  } catch { return false; }
}

// ---------- Futterkorb und Flussfahrt (reine Funktionen, damit ui.ts nichts vergisst) ----------

const ganz = (n: unknown): number => (typeof n === "number" && Number.isInteger(n) && n > 0 ? n : 0);

/** Jeder verdiente Fisch zählt doppelt: bei den gesammelten Fischen (Geschenke) und im Futterkorb. */
export function fischeVerdienen<T extends { fish: number; futter: number }>(stand: T, n: unknown): T {
  const k = ganz(n);
  if (!k) return { ...stand };
  return { ...stand, fish: stand.fish + k, futter: stand.futter + k };
}

/** Eine fertige Einheit öffnet ein Otter-Spiel (höchstens eines; die jüngste Einheit bestimmt das Spiel der Aufgaben danach).
    Ticket 39: der Merker gilt für Flussfahrt und Muschelsuche. */
export function spielOeffnen(fluss: Fluss, spiel: TaskType): Fluss {
  return { ...fluss, offen: spiel };
}
/** Früherer Name (Ticket 13), bleibt als Alias. */
export const fahrtOeffnen = spielOeffnen;

/** «Los»: die Fahrt beginnt, die offene Fahrt ist damit gefahren. Ticket 38: `wahl` ist das gewählte Tier, wenn eine Wahl zu
    sehen war (mindestens zwei Tiere); sonst (leer oder ungültig) bleibt die frühere Wahl stehen. */
export function fahrtBeginnt(fluss: Fluss, wahl: Tempo | "" = ""): Fluss {
  const kindTempo = TEMPI.includes(wahl as Tempo) ? (wahl as Tempo) : fluss.kindTempo;
  return { ...fluss, fahrten: fluss.fahrten + 1, offen: "", kindTempo };
}

/** Ein Abschnitt ist beendet: Plitsch isst 1 Fisch aus dem Korb. Der Korb wird nie negativ. */
export function abschnittGegessen<T extends { futter: number; fluss: Fluss }>(stand: T): T {
  if (stand.futter <= 0) return { ...stand, futter: 0 };
  return { ...stand, futter: stand.futter - 1, fluss: { ...stand.fluss, gegessen: stand.fluss.gegessen + 1 } };
}

/** «Los» in der Muschelsuche (Ticket 39): das offene Otter-Spiel ist damit gespielt, die Suche zählt. */
export function sucheBeginnt<T extends { fluss: Fluss; muschel: Muschel }>(stand: T): T {
  return { ...stand, fluss: { ...stand.fluss, offen: "" }, muschel: { ...stand.muschel, spiele: stand.muschel.spiele + 1 } };
}

/** Eine Runde der Muschelsuche ist beendet (Ticket 39): Plitsch isst 1 Fisch aus dem Korb. Der Korb wird nie negativ.
    Gibt den neuen Stand, den Korb und die wirklich gegessene Zahl zurück (0 bei leerem Korb, z. B. in einem zweiten Tab geleert). */
export function rundeGegessen<T extends { futter: number; muschel: Muschel }>(stand: T): { stand: T; korb: number; gegessen: number } {
  if (stand.futter <= 0) return { stand: { ...stand, futter: 0 }, korb: 0, gegessen: 0 };
  const neu = { ...stand, futter: stand.futter - 1, muschel: { ...stand.muschel, gegessen: stand.muschel.gegessen + 1 } };
  return { stand: neu, korb: neu.futter, gegessen: 1 };
}

/** Ende einer Muschelsuche: «Fertig für heute» merken (Ticket 39). */
export function sucheEnde(muschel: Muschel, frueh: boolean): Muschel {
  return { ...muschel, frueh: Math.min(muschel.spiele, muschel.frueh + (frueh ? 1 : 0)) };
}

/** Ende einer Fahrt: entdeckte Fische zählen (nur Statistik), «Fertig für heute» merken. */
export function fahrtEnde(fluss: Fluss, entdeckt: number, frueh: boolean): Fluss {
  return { ...fluss, entdeckt: fluss.entdeckt + ganz(entdeckt), frueh: fluss.frueh + (frueh ? 1 : 0) };
}

/** Antwort auf die Zählfrage am Ende. */
export function gezaehlt(fluss: Fluss, richtig: boolean): Fluss {
  return { ...fluss, gezaehlt: fluss.gezaehlt + 1, gezaehltRichtig: fluss.gezaehltRichtig + (richtig ? 1 : 0) };
}

/** Ticket 38 (ersetzt das frühere «wirksame Tempo»): das höchste Tier, das die Eltern erlauben. Leer oder ungültig = alle drei (Fisch). */
export function hoechstTier(tempo: unknown): Tempo {
  return TEMPI.includes(tempo as Tempo) ? (tempo as Tempo) : "flott";
}
/** Ticket 38: vorgewähltes Tier im Startfenster: die letzte Wahl des Kindes; ohne frühere Wahl der Otter, bei «Bewegung reduzieren»
    die Schildkröte; liegt die Wahl über der Grenze der Eltern, das schnellste erlaubte Tier. Der gespeicherte Wert bleibt unberührt. */
export function tierVorwahl(kindTempo: unknown, hoechst: unknown, wenigerBewegung: boolean): Tempo {
  const grenze = hoechstTier(hoechst);
  const wahl: Tempo = TEMPI.includes(kindTempo as Tempo) ? (kindTempo as Tempo) : wenigerBewegung ? "gemuetlich" : "normal";
  return TEMPI.indexOf(wahl) > TEMPI.indexOf(grenze) ? grenze : wahl;
}

/** Der Zustand der Oberfläche, aus dem der Speicherstand gebaut wird. */
export interface UiZustand {
  adaptive: boolean; fish: number; futter: number; stats: Stats; baseUrl: string;
  game: Record<TaskType, GameProgress>; fluss: Fluss; muschel: Muschel; hinweise: Hinweise;
  /** Ticket 36: Zeichenwahl des Kindes; fehlt = leer (Formen) */
  anzeige?: Anzeige;
}
/** Baut den Speicherstand (Version 3) aus dem Zustand der Oberfläche. Einziger Weg zum Speichern. */
export function zustandAus(S: UiZustand): State {
  return {
    version: 3, adaptive: S.adaptive, fish: S.fish, futter: S.futter, stats: S.stats, baseUrl: S.baseUrl,
    ...proTyp((t) => S.game[t]), fluss: { ...S.fluss }, muschel: { ...S.muschel }, hinweise: { ...S.hinweise }, anzeige: cleanAnzeige(S.anzeige),
  };
}

/** Elternseite «Fortschritt zurücksetzen»: Fortschritt, Korb, Fahrten, Suchen (Ticket 39) und Merker auf Anfang.
    Das Tempo ist eine Einstellung der Eltern und bleibt, ebenso «Automatisch weiterkommen» und die Adresse. Die Wahl des Kindes
    (`kindTempo`) wird leer (Ticket 38, Entscheid von Michael 20.12.2026), ebenso die Zeichenwahl `anzeige` (zurück auf Formen;
    Ticket 36, Entscheid von Michael 24.12.2026; emptyState hat sie leer). */
export function zuruecksetzen(st: State): State {
  const e = emptyState();
  return { ...e, adaptive: st.adaptive, baseUrl: st.baseUrl, fluss: emptyFluss(st.fluss.tempo) };
}
