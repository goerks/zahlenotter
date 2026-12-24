/* Zahlenotter – Darstellung je Spiel (Ticket 18): reine Funktionen, die HTML-Text liefern (ohne DOM, wie start.ts).
   ui.ts fragt je Weiche zuerst ANSICHT[t.type]; Mauer, Reihe und Puzzle laufen noch über die bisherigen Weichen
   (Umstellen ist ein Folgeticket nach Ticket 19). logic.ts importiert nie Oberfläche. */
import type { Level, Task } from "./logic";
import { KIOSK_ANSICHT } from "./kiosk-ui";
import { UHR_ANSICHT } from "./uhr-ui";
import { ZAUBER_ANSICHT } from "./zauber-ui";
import { SUDOKU_ANSICHT } from "./sudoku-ui";
import type { Taste } from "./leiste";

export interface BrettOptionen { static?: boolean; sol?: boolean }
/** Aktives Feld und Feld mit Hinweis in dieser Aufgabe (null = keins); frisch: Hilfe oder Werkzeug wurde eben benutzt,
    nur dieses eine Zeichnen (Kiosk: Zählchips leuchten einmal auf, das Band «Weg» wird einmal angesagt) */
export interface BrettZustand {
  aktiv: number | null; hinweis: number | null; frisch?: boolean;
  /** nach dem Lösen, bevor das Fenster kommt (Ticket 31: die Linien leuchten nacheinander auf); sonst der Endstand ohne Bewegung */
  leuchten?: boolean;
}

export interface SpielAnsicht {
  /** Spielbrett mit Antwortfeldern; static = Papierblatt (sol: mit Lösung für die Eltern) */
  brett(t: Task, ti: number, o: BrettOptionen, z: BrettZustand): string;
  /** freier Platz über dem Brett */
  platz(t: Task): string;
  /** Auftrag im Banner */
  auftrag(t: Task): string;
  /** Werkzeugknopf (ein und aus), leer = keiner */
  werkzeugKnopf(t: Task): string;
  /** Sätze von Plitsch über Schlüssel (leer, fast, knapp, tippen, blatt und die Schlüssel aus vorpruefung und befund) */
  saetze: Record<string, string>;
  /** Satz am Anfang der k-ten Aufgabe einer Einheit */
  startSatz(t: Task, k: number): string;
  /** Satz beim Wechsel ins Feld `nach` (null = keiner) */
  wechselSatz(t: Task, nach: number): string | null;
  /** Zeile im Fenster nach dem Lösen (HTML, Werte schon maskiert) */
  fensterZeile(t: Task): string;
  /** Anleitung oben auf dem Papierblatt */
  blattAnleitung(sheet: { level: Level; station: string }): string;
  /** Satz im Fuss des Papierblatts */
  blattFuss: string;
  /** Kachel auf der Elternseite, zum Beispiel «Kiosk-Aufgaben gelöst» */
  geloest: string;
  /** Wahl im Bildschirm «Papierblatt», zum Beispiel «Otter-Kiosk (6 Aufgaben)» */
  blattWahl: string;
  /** Satz mit Zahlen aus der Aufgabe zu einem Schlüssel (Otter-Uhr: «… noch nicht bei der 4.»); null = der Satz aus saetze */
  satz?(t: Task, key: string): string | null;
  /** Tasten, die ins nächste offene Feld derselben Aufgabe springen (Otter-Uhr: «:» und «.», wer «3:15» tippt, landet richtig) */
  trennTasten?: readonly string[];
  /** Satz von Plitsch nach dem Lösen (Zauberquadrat: «Alle 8 Linien geben 27. Du hast gezaubert!»); fehlt = die bisherigen Sätze */
  geloestSatz?(t: Task): string;
  /** Wartezeit in ms nach dem Lösen, bevor das Fenster mit den Sternen kommt (Zauberquadrat: Leuchten der Linien);
      fehlt oder 0 = Fenster sofort */
  nachLoesenMs?(t: Task, wenigerBewegung: boolean): number;
  /** Ticket 36, alle freiwillig (fehlt = bisheriges Verhalten): eigene Tasten der Leiste statt 1 … 9, 0 (im Spiel und im Prüfmodus) */
  tasten?(t: Task): readonly Taste[] | null;
  /** HTML rechts im Auftrag (Otter-Sudoku: die Zeichenwahl in 1a bis 1c); leer = nichts. Nur im Spiel, bei offenem Fenster inert. */
  bannerZusatz?(t: Task): string;
  /** Satz nach dem Umschalten der Darstellung auf `wert`; null = Plitsch schweigt (zum Beispiel wenn die Aufgabe gelöst ist) */
  anzeigeSatz?(t: Task, wert: string): string | null;
  /** Satz beim Tippen eines Zeichens: i = aktives offenes Feld (null = keins), gefuellt = ein leeres Feld wurde eben gefüllt;
      null = Plitsch schweigt */
  eingabeSatz?(t: Task, i: number | null, gefuellt: boolean): string | null;
  /** Satz im Fuss des Papierblatts je Blatt (Otter-Sudoku: mit oder ohne Kästchen); fehlt = blattFuss */
  blattFussFuer?(sheet: { level: Level; station: string }): string;
}

export const ANSICHT: Partial<Record<string, SpielAnsicht>> = { K: KIOSK_ANSICHT, U: UHR_ANSICHT, Z: ZAUBER_ANSICHT, S: SUDOKU_ANSICHT };
/** Spiele, die noch über die bisherigen Weichen in ui.ts laufen (Wächter-Test) */
export const ALTE_WEICHEN: readonly string[] = ["M", "R", "H"];
