// Pfeiltasten ↑ ↓ in allen Aufgaben (Ticket #24). Die Testnamen tragen die Nummern der Abnahmekriterien.
// Die Wirkung im Browser (Mauer, Reihe, Puzzle, Papierblatt) ist zusätzlich mit Playwright in der Sitzung geprüft (nicht in der Pipeline).
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { feldSenkrecht, type FeldLage } from "../src/navigation";
import * as ZO from "../src/logic";

// Felder als Gitter: Spalte c, Zeile r; Steine 60 breit und 50 hoch, Abstand 4 (wie die Mauer)
const H = 50, B = 64, Z = 54;
const feld = (key: string, x: number, y: number): FeldLage<string> => ({ key, x, y, h: H });
// Mauer mit n Reihen: Reihe r hat r+1 Steine, mittig versetzt
function mauer(n: number, offen: (r: number, i: number) => boolean = () => true): FeldLage<string>[] {
  const l: FeldLage<string>[] = [];
  for (let r = 0; r < n; r++) for (let i = 0; i <= r; i++) if (offen(r, i)) l.push(feld(`${r}/${i}`, 400 + (i - r / 2) * B, 100 + r * Z));
  return l;
}
const von = (l: FeldLage<string>[], key: string) => l.find((f) => f.key === key)!;
const ziel = (l: FeldLage<string>[], key: string, r: "auf" | "ab") => feldSenkrecht(l, von(l, key), r)?.key ?? null;

describe("AK-24.1 Pfeiltasten ↑ ↓: senkrecht nächste Zeile, dann waagrecht nächstes Feld", () => {
  it("↓ und ↑ wählen die nächste Zeile in der Richtung", () => {
    const l = [feld("a", 100, 100), feld("b", 100, 160), feld("c", 100, 220)];
    expect(ziel(l, "b", "ab")).toBe("c");
    expect(ziel(l, "b", "auf")).toBe("a");
  });
  it("In der nächsten Zeile gewinnt das waagrecht nächste Feld, nicht das erste", () => {
    const l = [feld("a", 100, 100), feld("o1", 20, 160), feld("o2", 110, 160), feld("o3", 300, 160)];
    expect(ziel(l, "a", "ab")).toBe("o2");
  });
  it("Senkrecht näher schlägt waagrecht näher", () => {
    const l = [feld("a", 100, 100), feld("nah", 400, 160), feld("fern", 100, 300)];
    expect(ziel(l, "a", "ab")).toBe("nah");
  });
  it("Gleichstand: das frühere Feld (links) gewinnt, auch bei kleinen Rundungen", () => {
    const l = [feld("a", 100, 100), feld("l", 68, 160), feld("r", 132.3, 160)];
    expect(ziel(l, "a", "ab")).toBe("l");
  });
  it("Kleiner Versatz innerhalb einer halben Feldhöhe zählt als gleiche Zeile", () => {
    const l = [feld("a", 100, 100), feld("x", 300, 160), feld("y", 110, 180)];
    expect(ziel(l, "a", "ab")).toBe("y");
  });
  it("Gibt es in der Richtung kein offenes Feld, bleibt das aktive (null)", () => {
    const l = [feld("a", 100, 100), feld("b", 200, 100)];
    expect(ziel(l, "a", "auf")).toBeNull();
    expect(ziel(l, "a", "ab")).toBeNull();
    expect(feldSenkrecht([feld("a", 1, 1)], feld("a", 1, 1), "ab")).toBeNull();
  });
});

describe("AK-24.2 Mustermauer: Reihe darüber und darunter, versetzt nächster Stein", () => {
  it("↓ geht vom Stein zum linken der beiden Steine darunter, ↑ zum Stein darüber", () => {
    const l = mauer(4);
    expect(ziel(l, "1/0", "ab")).toBe("2/0");
    expect(ziel(l, "1/1", "ab")).toBe("2/1");
    expect(ziel(l, "2/1", "auf")).toBe("1/0");
    expect(ziel(l, "2/2", "auf")).toBe("1/1");
    expect(ziel(l, "0/0", "auf")).toBeNull();
    expect(ziel(l, "3/0", "ab")).toBeNull();
  });
  it("Vorgegebene oder grüne Reihen werden übersprungen (sie sind keine offenen Felder)", () => {
    const l = mauer(5, (r) => r !== 2 && r !== 3);
    expect(ziel(l, "1/0", "ab")).toBe("4/1");
    expect(ziel(l, "4/4", "auf")).toBe("1/1");
  });
  it("Einzelne vorgegebene Steine: es zählt der nächste offene Stein der Reihe", () => {
    const l = mauer(4, (r, i) => !(r === 2 && i === 1));
    expect(ziel(l, "1/1", "ab")).toBe("2/2");
  });
});

describe("AK-24.3 Reihenpfad: eine Zeile, ↑ ↓ ohne Wirkung; mit Umbruch gilt AK-24.1", () => {
  it("Alle Felder auf einer Zeile: kein Ziel", () => {
    const l = Array.from({ length: 8 }, (_, i) => feld(`r${i}`, 50 + i * 70, 200));
    expect(ziel(l, "r3", "auf")).toBeNull();
    expect(ziel(l, "r3", "ab")).toBeNull();
  });
  it("Umbruch auf dem Natel (5 + 3 Felder): ↓ geht zum Feld darunter, ↑ zurück", () => {
    const l = Array.from({ length: 8 }, (_, i) => feld(`r${i}`, 40 + (i % 5) * 70, i < 5 ? 200 : 260));
    expect(ziel(l, "r1", "ab")).toBe("r6");
    expect(ziel(l, "r4", "ab")).toBe("r7");
    expect(ziel(l, "r6", "auf")).toBe("r1");
  });
});

describe("AK-24.5 Papierblatt prüfen: ↑ ↓ wechseln zur Aufgabe darüber bzw. darunter", () => {
  it("Von der untersten Reihe der Aufgabe 1 zur obersten offenen Reihe der Aufgabe 2 und zurück", () => {
    const a1 = mauer(3).map((f) => ({ ...f, key: "1:" + f.key }));
    const a2 = mauer(3).map((f) => ({ ...f, key: "2:" + f.key, y: f.y + 300 }));
    const l = [...a1, ...a2];
    expect(ziel(l, "1:2/1", "ab")).toBe("2:0/0");
    expect(ziel(l, "2:0/0", "auf")).toBe("1:2/1");
  });
  it("Reihenpfade untereinander: ↓ geht zur nächsten Aufgabe, an gleicher Stelle", () => {
    const l = [0, 1, 2].flatMap((a) => Array.from({ length: 8 }, (_, i) => feld(`${a}:${i}`, 50 + i * 70, 200 + a * 180)));
    expect(ziel(l, "0:4", "ab")).toBe("1:4");
    expect(ziel(l, "2:7", "auf")).toBe("1:7");
    expect(ziel(l, "2:7", "ab")).toBeNull();
  });
});

// Die Oberfläche (src/ui.ts) ist noch ungetypt und ohne DOM-Tests; diese Prüfungen halten die Verdrahtung im Quelltext fest.
const ui = readFileSync(new URL("../src/ui.ts", import.meta.url), "utf8");
const taste = ui.slice(ui.indexOf('document.addEventListener("keydown"'), ui.indexOf("function fromHash"));

// AK-24.4 hiess «Hunderter-Puzzle: ↑ ↓ wie bisher» (nur dieselbe Spalte). Auf Michaels Wunsch vom 4. Dezember 2026 bewusst
// geändert: Gibt es in der Spalte nichts, geht es im selben Puzzle in die nächste Zeile (wie AK-24.1), erst danach zur Aufgabe
// darüber bzw. darunter.
const puzzle = (id: string, k: number) => ZO.makeTask("H", ZO.stationInfo("H", id)!.level, "PF" + String(k).padStart(3, "0"), id);
const offen = (t: ZO.Task) => t.zellen!.map((_, j) => j).filter((j) => !t.given[j] && t.st[j] !== "ok");

describe("AK-24.4 Hunderter-Puzzle (geändert): zuerst dieselbe Spalte, sonst die nächste Zeile im selben Puzzle", () => {
  it("AK-24.4: Kreuz: aus 46 und 48 (keine offene Zelle in der Spalte) springt ↑ zur 37 und ↓ zur 57", () => {
    for (let k = 0; k < 3000; k++) {
      const t = puzzle("2a", k);
      if (t.sol[t.given.indexOf(true)] !== 47) continue;
      const i = (n: number) => t.sol.indexOf(n);
      for (const seite of [46, 48]) {
        expect(ZO.nachbarSenkrecht(t, i(seite), "auf")).toBeNull(); // so blieb es vor der Nachbesserung stehen
        expect(ZO.nachbarPuzzle(t, i(seite), "auf")).toBe(i(37));
        expect(ZO.nachbarPuzzle(t, i(seite), "ab")).toBe(i(57));
      }
      expect(ZO.nachbarPuzzle(t, i(37), "ab")).toBe(i(57)); // dieselbe Spalte geht vor (über die gegebene 47 hinweg)
      expect(ZO.nachbarPuzzle(t, i(37), "auf")).toBeNull(); // oben im Puzzle: weiter zur Aufgabe darüber (AK-24.5)
      t.st[i(37)] = "ok";
      expect(ZO.nachbarPuzzle(t, i(46), "auf")).toBeNull(); // grün zählt nicht als offen
      return;
    }
    throw new Error("kein Kreuz um 47");
  });
  it("AK-24.4/AK-24.1: in jeder Station und von jedem offenen Kästchen aus: gibt es darüber bzw. darunter eine offene Zeile, springt ↑ bzw. ↓ in die nächste, waagrecht nächste Zelle", () => {
    let geprueft = 0;
    for (const s of ZO.STATIONS.H) for (let k = 0; k < 40; k++) {
      const t = puzzle(s.id, k), z = t.zellen!, o = offen(t);
      for (const i of o) for (const r of ["auf", "ab"] as const) {
        const weiter = o.filter((j) => (r === "auf" ? z[j].r < z[i].r : z[j].r > z[i].r));
        const j = ZO.nachbarPuzzle(t, i, r);
        if (!weiter.length) { expect(j).toBeNull(); continue; }
        geprueft++;
        expect(j).not.toBeNull();
        const spalte = weiter.filter((q) => z[q].c === z[i].c);
        if (spalte.length) { expect(j).toBe(ZO.nachbarSenkrecht(t, i, r)); continue; }
        const zeile = r === "auf" ? Math.max(...weiter.map((q) => z[q].r)) : Math.min(...weiter.map((q) => z[q].r));
        expect(z[j!].r).toBe(zeile);
        const naechst = Math.min(...weiter.filter((q) => z[q].r === zeile).map((q) => Math.abs(z[q].c - z[i].c)));
        expect(Math.abs(z[j!].c - z[i].c)).toBe(naechst);
        // Gleichstand: die linke Zelle
        const links = weiter.filter((q) => z[q].r === zeile && Math.abs(z[q].c - z[i].c) === naechst).map((q) => z[q].c);
        expect(z[j!].c).toBe(Math.min(...links));
      }
    }
    expect(geprueft).toBeGreaterThan(100);
  });
  it("AK-24.4: Die Oberfläche fragt im Puzzle zuerst nachbarPuzzle; die Lage auf dem Bildschirm dient nur für andere Aufgaben des Blatts", () => {
    const i = taste.indexOf("ZO.nachbarPuzzle(t, a.i, richtung)");
    expect(i).toBeGreaterThan(0);
    expect(i).toBeLessThan(taste.indexOf("feldSenkrecht("));
    expect(taste).toContain('t.type === "H" ? felder.filter((f) => f.t !== a.t || f === aktiv) : felder');
  });
});

describe("AK-24.6 ← → Tab wie bisher; keine Wirkung in Eingabefeldern, bei offenem Fenster und in der Flussfahrt", () => {
  it("Eingabefelder, Fenster und andere Bildschirme kommen vor den Pfeiltasten", () => {
    const pfeil = taste.indexOf('e.key === "ArrowUp" || e.key === "ArrowDown"');
    for (const vorher of ['e.target.tagName === "TEXTAREA" || e.target.tagName === "SELECT" || e.target.isContentEditable', 'e.target.tagName === "INPUT"', 'if (S.screen !== "play" && S.screen !== "check") return;', "if (S.overlay)", "if (S.copyFail)"]) {
      expect(taste.indexOf(vorher)).toBeGreaterThan(-1);
      expect(taste.indexOf(vorher)).toBeLessThan(pfeil);
    }
    expect(taste).toContain('if (!S.angebot) pfeilSenkrecht(');
    expect(taste).toContain('else if (e.key === "ArrowRight" || e.key === "Tab") { e.preventDefault(); act("next", {}); }');
    expect(taste).toContain('else if (e.key === "ArrowLeft") act("prev", {});');
  });
});

describe("AK-24.7 Die Seite scrollt nicht mit, das aktive Feld bleibt sichtbar", () => {
  it("preventDefault bei ↑ ↓ und scrollIntoView nur so weit wie nötig", () => {
    expect(taste).toMatch(/e\.key === "ArrowDown"\) \{\s*\/\/[^\n]*\n\s*e\.preventDefault\(\);/);
    expect(taste).toContain('el.scrollIntoView({ block: "nearest", inline: "nearest" })');
  });
});

describe("AK-24.8 Bestehendes bleibt", () => {
  it("Felder kommen aus den offenen Knöpfen der Bretter (vorgegebene und grüne Felder sind keine Knöpfe)", () => {
    expect(taste).toContain(`$app.querySelectorAll('[data-act="cell"]')`);
    expect(ui).toContain("interactive = st !== \"ok\";");
  });
});
