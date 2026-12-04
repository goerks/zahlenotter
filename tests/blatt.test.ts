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
// und wie viele dieser 300 Blätter ein Doppel hatten (genau diese ändern sich bewusst).
const SOLL_OHNE_DOPPEL: Record<string, string> = { M1a: "166848b8", M1b: "9e366d52", M2a: "abd4cd41", M2b: "e6987e93", M2c: "819ec2ff", M2d: "d0eec8bc", M3a: "f46a5e91", M3b: "8df9dcee", M3c: "2f8f8609", R1a: "2b746e73", R1b: "fbab2a14", R1c: "b448de1f", R2a: "cd2af1ad", R2b: "50cde4b9", R2c: "a69ca16a", R3a: "b4b4912b", R3b: "91ddd4c5", R3c: "f0aa3512", R3d: "bec14c03", H1a: "3924f77a", H1b: "3f710dde", H2a: "317e6407", H2b: "c0517bb5", H2c: "3b5ff3df", H2d: "6dfeee03", H3a: "ad6fba4f", H3b: "1f68a1a2" };
const SOLL_MIT_DOPPEL: Record<string, number> = { M1a: 28, M1b: 4, M2a: 2, M2b: 3, M2c: 0, M2d: 0, M3a: 0, M3b: 0, M3c: 0, R1a: 78, R1b: 159, R1c: 68, R2a: 6, R2b: 7, R2c: 3, R3a: 6, R3b: 6, R3c: 5, R3d: 1, H1a: 263, H1b: 168, H2a: 118, H2b: 5, H2c: 2, H2d: 1, H3a: 1, H3b: 3 };

describe("AK-28.1 Keine doppelten Aufgaben auf dem Blatt", () => {
  it("AK-28.1: kein Blatt von Mauer, Reihe, Puzzle (und Kiosk) enthält zwei gleiche Aufgaben, über 300 Codes je Station", () => {
    for (const ty of ZO.TYPEN) for (const s of ZO.STATIONS[ty]) for (let k = 0; k < N; k++) {
      const code = codeOf(ty, s, k);
      const sh = ZO.makeSheet(code)!;
      const ks = sh.tasks.map(ZO.aufgabenSchluessel);
      expect(new Set(ks).size, code).toBe(ZO.BLATT_ANZAHL[ty]);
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
    expect(sh.tasks.map(ZO.aufgabenSchluessel)).toEqual(["H:20:18,_19,_8", "H:20:14,_15,_4", "H:20:9,_19,_8", "H:20:19,_20,_9", "H:20:7,_17,_8", "H:20:6,_16,_5", "H:20:11,_1,_12", "H:20:20,_10,_19"]);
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
    expect(ZO.BLATT_ANZAHL).toEqual({ M: 4, R: 6, H: 8, K: 6 });
    expect(ui).toContain('case "genSheet": S.sheet = ZO.makeSheet(ZO.makeCode(S.sheetType, S.sheetLevel));');
    expect(ui.slice(ui.indexOf("  function openCheck(code) {"), ui.indexOf("  function openCheck(code) {") + 80)).toContain("const sh = ZO.makeSheet(code);");
    const html = ui.slice(ui.indexOf("  function sheetHtml(sheet, sol) {"), ui.indexOf("  function sheetsHtml() {"));
    expect(html).toContain('const url = baseUrl() + "#" + sheet.code;');
    expect(html).toContain("sheet.tasks.map((t, i) =>");
  });
});
