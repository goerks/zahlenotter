// Ticket 28: Papierblätter ohne doppelte Aufgaben (Mauer, Reihe, Puzzle; Kiosk seit Ticket 18)
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import * as ZO from "../src/logic";
import * as QR from "../src/qr";

const ui = readFileSync(new URL("../src/ui.ts", import.meta.url), "utf8");
const seedOf = (k: number) => { const r = ZO.rngFrom("bl" + k); return Array.from({ length: 5 }, () => ZO.ALPHA[Math.floor(r() * ZO.ALPHA.length)]).join(""); };
const codeOf = (ty: ZO.TaskType, s: { level: ZO.Level; id: string }, k: number) => ZO.makeCode(ty, s.level, s.id).replace(/-.*/, "-" + seedOf(k));
const fnv = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(16).padStart(8, "0"); };
const bild = (t: ZO.Task) => t.sol.join(",") + "|" + t.given.map((x) => (x ? 1 : 0)).join("") + (t.type === "H" ? "|" + JSON.stringify(t.zellen) + JSON.stringify(t.tafel) : "");
const N = 300;
/** Blatt unverändert = jede Aufgabe kommt aus ihrem bisherigen Zufallsstart «Code/nr» */
const unveraendert = (sh: ZO.Sheet) => sh.tasks.every((t, i) => t.seed === sh.code + "/" + (i + 1));

// Auf main 70ad5ae (vor Ticket 28) berechnet: Fingerabdruck der Blätter OHNE Doppel unter den Codes «bl0» … «bl299» je Station,
// und wie viele dieser 300 Blätter ein Doppel hatten (genau diese ändern sich bewusst). Doppel heisst seit dem Entscheid von Michael
// (Ticket 28): gleiche Zahlen, auch wenn andere Felder gegeben sind (Schlüssel nur aus den Zahlen).
const SOLL_OHNE_DOPPEL: Record<string, string> = { M1a: "e9d771ab", M1b: "7d98c758", M2a: "abd4cd41", M2b: "97e127dc", M2c: "819ec2ff", M2d: "d0eec8bc", M3a: "f46a5e91", M3b: "8df9dcee", M3c: "2f8f8609", R1a: "19075882", R1b: "d8ca6e87", R1c: "3d4b4f66", R2a: "fd2108e5", R2b: "5d38773a", R2c: "f14237b0", R3a: "9f115db4", R3b: "cb0a4629", R3c: "4ad8741e", R3d: "7a7b06b1", H1a: "3924f77a", H1b: "3f710dde", H2a: "317e6407", H2b: "4c87a7ec", H2c: "62f1cfc0", H2d: "2d9a4636", H3a: "c6f7c1b6", H3b: "1eca60b7" };
const SOLL_MIT_DOPPEL: Record<string, number> = { M1a: 82, M1b: 7, M2a: 2, M2b: 8, M2c: 0, M2d: 0, M3a: 0, M3b: 0, M3c: 0, R1a: 174, R1b: 280, R1c: 174, R2a: 29, R2b: 16, R2c: 9, R3a: 17, R3b: 25, R3c: 9, R3d: 2, H1a: 263, H1b: 168, H2a: 118, H2b: 9, H2c: 6, H2d: 10, H3a: 3, H3b: 5 };

describe("AK-28.1 Keine doppelten Aufgaben auf dem Blatt", () => {
  it("AK-28.1: gleiche Zahlen sind dieselbe Aufgabe, auch mit anderen gegebenen Feldern (Mauer, Reihe, Puzzle); andere Zahl nicht", () => {
    for (const ty of ["M", "R", "H"] as const) for (const lvl of [1, 2, 3] as const) {
      const t = ZO.makeTask(ty, lvl, "K7P2Q"), u = ZO.makeTask(ty, lvl, "K7P2Q");
      u.given = u.given.map((g) => !g);
      expect(ZO.aufgabenSchluessel(u), ty + lvl).toBe(ZO.aufgabenSchluessel(t));
      u.sol = u.sol.slice(); u.sol[u.sol.length - 1] += 1;
      expect(ZO.aufgabenSchluessel(u), ty + lvl).not.toBe(ZO.aufgabenSchluessel(t));
    }
    // Mauer und Reihe: die Lage der Zahlen zählt; Puzzle: Tafel und Zahlen der Kästchen ohne Reihenfolge
    const r = ZO.makeTask("R", 2, "K7P2Q"), q = ZO.makeTask("R", 2, "K7P2Q");
    q.sol = q.sol.slice().reverse();
    expect(ZO.aufgabenSchluessel(q)).not.toBe(ZO.aufgabenSchluessel(r));
    expect(ZO.aufgabenSchluessel(r)).toBe("R:" + r.sol.join(","));
    const h = ZO.makeTask("H", 2, "K7P2Q"), g = ZO.makeTask("H", 2, "K7P2Q");
    g.sol = g.sol.slice().reverse(); g.given = g.given.slice().reverse().map((x, i) => (i === 0 ? !x : x));
    expect(ZO.aufgabenSchluessel(g)).toBe(ZO.aufgabenSchluessel(h));
    expect(ZO.aufgabenSchluessel(h)).toBe("H:100:" + h.sol.slice().sort((a, b) => a - b).join(","));
  });
  it("AK-28.1: auch in den Stationen mit den wenigsten Zahlenfolgen ist jedes Blatt voll verschieden (Reihe 1b: 8 Folgen für 6 Aufgaben)", () => {
    for (const [ty, id] of [["R", "1b"], ["R", "1a"], ["H", "1a"], ["M", "1a"]] as const) for (let k = 0; k < 2000; k++) {
      const sh = ZO.makeSheet(codeOf(ty, ZO.stationInfo(ty, id)!, k))!;
      expect(new Set(sh.tasks.map(ZO.aufgabenSchluessel)).size, sh.code).toBe(ZO.BLATT_ANZAHL[ty]);
    }
  });
  it("AK-28.1: kein Blatt von Mauer, Reihe, Puzzle (und Kiosk, Uhr) enthält zwei gleiche Aufgaben, über 300 Codes je Station", () => {
    for (const ty of ZO.TYPEN) for (const s of ZO.STATIONS[ty]) for (let k = 0; k < N; k++) {
      const code = codeOf(ty, s, k);
      const sh = ZO.makeSheet(code)!;
      const ks = sh.tasks.map(ZO.aufgabenSchluessel);
      // Anzahl je Station über die Spiel-Logik (Uhr: Zeitspannen-Blatt 3c hat 3 Paare, sonst 6)
      expect(new Set(ks).size, code).toBe(ZO.LOGIK[ty]?.blattAnzahlFuer?.(s.id) ?? ZO.BLATT_ANZAHL[ty]);
    }
  });
  it("AK-28.1: Unter-Seeds «Code/nr», bei einem Doppel «Code/nr/2», «Code/nr/3» …; derselbe Code ergibt immer dasselbe Blatt", () => {
    for (const ty of ["M", "R", "H"] as const) for (const s of ZO.STATIONS[ty]) for (let k = 0; k < 60; k++) {
      const sh = ZO.makeSheet(codeOf(ty, s, k))!;
      sh.tasks.forEach((t, i) => expect(t.seed).toMatch(new RegExp("^" + sh.code + "/" + (i + 1) + "(/([2-9]|[1-4]\\d|50))?$")));
      expect(ZO.makeSheet(sh.code)!.tasks.map(bild)).toEqual(sh.tasks.map(bild));
    }
  });
  it("AK-28.1: Puzzle 1a (wenig Vielfalt, 8 Teile) und Reihe 1b: jede Aufgabe gültig und lösbar", () => {
    for (let k = 0; k < N; k++) {
      const h = ZO.makeSheet(codeOf("H", ZO.stationInfo("H", "1a")!, k))!;
      for (const t of h.tasks) { expect(t.station).toBe("1a"); expect(ZO.loesePuzzle(t)).toEqual(t.sol); }
      const r = ZO.makeSheet(codeOf("R", ZO.stationInfo("R", "1b")!, k))!;
      for (const t of r.tasks) { expect(t.station).toBe("1b"); expect(t.sol).toHaveLength(8); }
    }
  });
});

describe("AK-28.2 Blätter ohne Doppel bleiben gleich", () => {
  it("AK-28.2: Fingerabdruck der unveränderten Blätter wie auf main 70ad5ae; geändert sind genau die Blätter, die ein Doppel hatten", () => {
    const fp: Record<string, string> = {}, geaendert: Record<string, number> = {};
    for (const ty of ["M", "R", "H"] as const) for (const s of ZO.STATIONS[ty]) {
      let b = "", d = 0;
      for (let k = 0; k < N; k++) {
        const sh = ZO.makeSheet(codeOf(ty, s, k))!;
        if (unveraendert(sh)) b += sh.code + ":" + sh.tasks.map(bild).join("/") + ";"; else d++;
      }
      fp[ty + s.id] = fnv(b); geaendert[ty + s.id] = d;
    }
    expect(fp).toEqual(SOLL_OHNE_DOPPEL);
    expect(geaendert).toEqual(SOLL_MIT_DOPPEL);
  });
  it("AK-28.2: in einem geänderten Blatt wird eine Aufgabe nur ersetzt, wenn sie eine frühere des Blatts wiederholen würde", () => {
    for (const ty of ["M", "R", "H"] as const) for (const s of ZO.STATIONS[ty]) for (let k = 0; k < 100; k++) {
      const sh = ZO.makeSheet(codeOf(ty, s, k))!;
      const vorher: string[] = [];
      sh.tasks.forEach((t, i) => {
        const roh = ZO.makeTask(ty, sh.level, sh.code + "/" + (i + 1), t.station);
        if (t.seed === roh.seed) expect(bild(t)).toBe(bild(roh));
        else expect(vorher).toContain(ZO.aufgabenSchluessel(roh));
        vorher.push(ZO.aufgabenSchluessel(t));
      });
    }
  });
  it("AK-28.2: bewusst geändert: H1-K7P2Q hatte zweimal «9, 19, 8»; Teil 4 und 6 sind neu, die anderen bleiben", () => {
    const sh = ZO.makeSheet("H1-K7P2Q")!;
    expect(sh.tasks.map((t) => t.seed)).toEqual(["H1-K7P2Q/1", "H1-K7P2Q/2", "H1-K7P2Q/3", "H1-K7P2Q/4/3", "H1-K7P2Q/5", "H1-K7P2Q/6/2", "H1-K7P2Q/7", "H1-K7P2Q/8"]);
    expect(ZO.aufgabenSchluessel(ZO.makeTask("H", 1, "H1-K7P2Q/4", "1b"))).toBe(ZO.aufgabenSchluessel(sh.tasks[2]));
    expect(sh.tasks.map(ZO.aufgabenSchluessel)).toEqual(["H:20:8,18,19", "H:20:4,14,15", "H:20:8,9,19", "H:20:9,19,20", "H:20:7,8,17", "H:20:5,6,16", "H:20:1,11,12", "H:20:10,19,20"]);
  });
  it("AK-28.2: bewusst geändert seit dem Entscheid «gleiche Zahlen»: R1B-K7P2Q hatte in Teil 3 und 6 eine frühere Reihe mit anderen Lücken", () => {
    const sh = ZO.makeSheet("R1B-K7P2Q")!;
    expect(sh.tasks.map((t) => t.seed)).toEqual(["R1B-K7P2Q/1", "R1B-K7P2Q/2", "R1B-K7P2Q/3/2", "R1B-K7P2Q/4", "R1B-K7P2Q/5/2", "R1B-K7P2Q/6/3"]);
    const roh = sh.tasks.map((_, i) => ZO.makeTask("R", 1, sh.code + "/" + (i + 1), "1b"));
    for (const i of [2, 5]) {
      // die bisherige Aufgabe hätte dieselben Zahlen wie eine frühere des Blatts, aber andere gegebene Felder
      const frueher = sh.tasks.slice(0, i).find((t) => t.sol.join() === roh[i].sol.join());
      expect(frueher, "Teil " + (i + 1)).toBeDefined();
      expect(frueher!.given, "Teil " + (i + 1)).not.toEqual(roh[i].given);
    }
    expect(new Set(sh.tasks.map(ZO.aufgabenSchluessel)).size).toBe(6);
  });
});

describe("AK-28.3 Prüfen am Tablet und Druck wie bisher", () => {
  const geaenderteBlaetter = () => {
    const out = [ZO.makeSheet("H1-K7P2Q")!];
    for (const [ty, id] of [["R", "1b"], ["H", "1a"], ["M", "1a"]] as const) {
      for (let k = 0; k < N; k++) { const sh = ZO.makeSheet(codeOf(ty, ZO.stationInfo(ty, id)!, k))!; if (!unveraendert(sh)) { out.push(sh); break; } }
    }
    return out;
  };
  it("AK-28.3: Code der Adresse (QR) ergibt dasselbe geänderte Blatt, auch in Kleinschreibung", () => {
    const blaetter = geaenderteBlaetter();
    expect(blaetter).toHaveLength(4);
    for (const sh of blaetter) {
      const url = "https://goerks.github.io/zahlenotter/#" + sh.code;
      expect(QR.svg(url)).toContain("<svg");
      const aus = ZO.makeSheet(decodeURIComponent(url.split("#")[1]))!;
      expect(aus.tasks.map(bild)).toEqual(sh.tasks.map(bild));
      expect(ZO.makeSheet(sh.code.toLowerCase())!.tasks.map(bild)).toEqual(sh.tasks.map(bild));
    }
  });
  it("AK-28.3: Prüfen eines geänderten Blatts: alles richtig grün, ein Zehnerfehler macht genau dieses Feld orange", () => {
    for (const vorlage of geaenderteBlaetter()) {
      const sh = ZO.makeSheet(vorlage.code)!;
      sh.tasks.forEach((t) => ZO.blanksOf(t).forEach((i) => (t.val[i] = String(t.sol[i]))));
      const ersetzt = sh.tasks.findIndex((t, i) => t.seed !== sh.code + "/" + (i + 1));
      const f = ZO.blanksOf(sh.tasks[ersetzt])[0];
      sh.tasks[ersetzt].val[f] = String(sh.tasks[ersetzt].sol[f] + 10);
      const r = sh.tasks.map((t) => ZO.checkTask(t));
      expect(r.map((x) => x.status)).toEqual(sh.tasks.map((_, i) => (i === ersetzt ? "wrong" : "ok")));
      expect(r[ersetzt].errs).toEqual(["zehner"]);
      expect(sh.tasks[ersetzt].st.filter((x) => x === "bad")).toHaveLength(1);
    }
  });
  it("AK-28.3: Druck und Prüfen holen das Blatt weiter nur über makeSheet(code); Anzahl je Blatt unverändert", () => {
    expect(ZO.BLATT_ANZAHL).toEqual({ M: 4, R: 6, H: 8, K: 6, U: 6, Z: 6, S: 4 }); // Z ab Ticket 31, S ab Ticket 36
    expect(ui).toContain('case "genSheet": S.sheet = ZO.makeSheet(ZO.makeCode(S.sheetType, S.sheetLevel));');
    expect(ui.slice(ui.indexOf("  function openCheck(code) {"), ui.indexOf("  function openCheck(code) {") + 80)).toContain("const sh = ZO.makeSheet(code);");
    const html = ui.slice(ui.indexOf("  function sheetHtml(sheet, sol) {"), ui.indexOf("  function sheetsHtml() {"));
    expect(html).toContain('const url = baseUrl() + "#" + sheet.code;');
    expect(html).toContain("sheet.tasks.map((t, i) =>");
  });
});
