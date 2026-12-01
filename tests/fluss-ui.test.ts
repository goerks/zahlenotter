// Plitschs Flussfahrt (Ticket 13): Texte, Einstieg, Bedienung und Bedienhilfen der Oberfläche.
// Die Bedienung im Browser ist zusätzlich mit Playwright in der Sitzung geprüft (nicht in der Pipeline).
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import * as U from "../src/fluss-ui";

const ui = readFileSync(new URL("../src/ui.ts", import.meta.url), "utf8");
const fui = readFileSync(new URL("../src/fluss-ui.ts", import.meta.url), "utf8");

describe("AK-13.5 Kasten in der Abschlussübersicht", () => {
  it("AK-13.5: Einladung, Knöpfe «Ja, fahren» und «Später», Satz nach «Später» (Texte exakt)", () => {
    expect(ui).toContain("Ich habe Lust auf eine Flussfahrt. Ich esse dabei 5 Fische aus deinem Korb. Fahren wir?");
    expect(ui).toContain('data-act="flussJa">Ja, fahren</button>');
    expect(ui).toContain('data-act="flussSpaeter">Später</button>');
    expect(ui).toContain("Die Flussfahrt wartet auf der Startseite.");
  });
  it("AK-13.5: Texte für wenig und kein Futter", () => {
    expect(U.wenigFutterSatz(3)).toBe("Ich habe nur 3 Fische im Korb. Das reicht für 3 Abschnitte. Fahren wir?");
    expect(U.wenigFutterSatz(1)).toBe("Ich habe nur 1 Fisch im Korb. Das reicht für 1 Abschnitt. Fahren wir?");
    expect(U.wenigFutterSatz(5)).toBe("");
    expect(U.wenigFutterSatz(0)).toBe("");
    expect(ui).toContain("Mein Korb ist leer. Nach den nächsten Aufgaben habe ich wieder Futter.");
  });
  it("AK-13.5: der Fokus springt nicht auf «Ja, fahren»; andere Knöpfe sind ausgeblendet, solange Plitsch fragt", () => {
    const kasten = ui.slice(ui.indexOf("function flussKastenHtml"), ui.indexOf("function summaryHtml"));
    expect(kasten).not.toMatch(/autofocus|\.focus\(/);
    const summary = ui.slice(ui.indexOf("function summaryHtml"), ui.indexOf("function baseUrl"));
    expect(summary).toContain('${fragt ? "" :');
  });
});

describe("AK-13.6 Startseite", () => {
  it("AK-13.6: «N Fische gesammelt», Korb-Chip «Im Futterkorb: N», Knopf «Flussfahrt» nur mit offener Fahrt und Futter", () => {
    expect(ui).toContain('" Fische"} gesammelt');
    expect(ui).toContain("Im Futterkorb: ${S.futter}");
    expect(ui).toContain('S.fluss.offen && S.futter > 0 ? `<button class="btn alt small" data-act="fluss">Flussfahrt</button>`');
  });
  it("AK-13.6: der Satz zum neuen Korb erscheint einmal und wird gemerkt", () => {
    expect(ui).toContain("Neu: mein Futterkorb! Die Fische darin esse ich auf der Flussfahrt. Deine gesammelten Fische bleiben immer.");
    expect(ui).toContain("if (!S.hinweise.korb && S.futter > 0) { S.korbSatz = true; S.hinweise.korb = true; save(); }");
  });
});

describe("AK-13.9 und AK-13.13 Sätze von Plitsch", () => {
  it("AK-13.9: Zusammenstoss nur mit kurzen Sätzen, nichts wird gezählt oder angezeigt", () => {
    expect(fui).toContain('["Hoppla!", "Uff, weiter geht’s!", "Autsch, nicht schlimm!"]');
    expect(fui).not.toMatch(/Zusammenstösse|Treffer|Leben|Punkte:/);
  });
  it("AK-13.9: Sätze nach den Abschnitten (5 Abschnitte wie im Entwurf, weniger Abschnitte sinngemäss)", () => {
    expect([1, 2, 3, 4].map((k) => U.satzNachAbschnitt(k, 5))).toEqual(["Mjam, ein Fisch aus dem Korb!", "Schon die Hälfte!", "Bald bin ich zu Hause!", "Gleich geschafft!"]);
    expect([1, 2].map((k) => U.satzNachAbschnitt(k, 3))).toEqual(["Mjam, ein Fisch aus dem Korb!", "Gleich geschafft!"]);
    expect([1, 2, 3].map((k) => U.satzNachAbschnitt(k, 4))).toEqual(["Mjam, ein Fisch aus dem Korb!", "Schon die Hälfte!", "Gleich geschafft!"]);
  });
  it("AK-13.13: Ende mit Zählen: Frage, richtig, falsch, keine Fische, Korb, früher beendet (Texte exakt)", () => {
    expect(fui).toContain("Zu Hause! Diese Fische habe ich unterwegs entdeckt. Wie viele sind es?");
    expect(U.zaehlAntwort(9, true)).toBe("Genau, 9 Fische! In Fünferreihen kann man gut zählen.");
    expect(U.zaehlAntwort(9, false)).toBe("Zählen wir zusammen: 5 und 4. Es sind 9 Fische.");
    expect(U.zaehlAntwort(12, false)).toBe("Zählen wir zusammen: 5 und 5 und 2. Es sind 12 Fische.");
    expect(fui).toContain("Heute habe ich keine Fische entdeckt. Macht nichts!");
    expect(U.korbSatz(5)).toBe("Aus dem Korb habe ich 5 Fische gegessen. Danke!");
    expect(U.korbSatz(1)).toBe("Aus dem Korb habe ich 1 Fisch gegessen. Danke!");
    expect(U.fruehSatz(2)).toBe("Danke fürs Mitfahren! Ich habe nur 2 Fische aus dem Korb gegessen. Die anderen bleiben drin.");
    expect(U.fruehSatz(0)).toBe("Danke fürs Mitfahren! Aus dem Korb habe ich nichts gegessen.");
    expect(fui).toContain(">Noch 5 Aufgaben</button>");
    expect(fui).toContain(">Zurück zum Start</button>");
    expect(fui).toContain("Der Fluss trägt mich jetzt nach Hause.");
  });
  it("AK-13.13: richtig grün mit Haken, falsch orange, kein zweiter Versuch; keine Frage bei 0 Fischen und «Fertig für heute»", () => {
    expect(fui).toContain('b.classList.add("ok"); b.insertAdjacentHTML("beforeend", hakenIcon)');
    expect(fui).toContain('b.classList.add("falsch")');
    expect(fui).toContain("if (!frage || beantwortet) return;");
    const frueh = fui.slice(fui.indexOf("function zeigeFrueh"), fui.indexOf("// ---------- Ablauf"));
    expect(frueh).not.toContain("zaehlFrage");
  });
});

describe("AK-13.11 Steuerung", () => {
  it("AK-13.11: Tippen auf die Hälfte des ganzen Felds (mit Ufer), Pfeiltasten; Halten wiederholt nichts", () => {
    expect(fui).toContain('feld.addEventListener("pointerdown", onPointer)');
    expect(fui).toContain("tippen(e.clientX < r.left + r.width / 2 ? -1 : 1)");
    expect(fui).toContain('if (e.key === "ArrowLeft") { e.preventDefault(); if (!e.repeat) tippen(-1); }');
    expect(fui).toContain('else if (e.key === "ArrowRight") { e.preventDefault(); if (!e.repeat) tippen(1); }');
    expect(fui).not.toMatch(/pointermove|touchmove|setInterval/);
  });
});

describe("AK-13.12 Pause", () => {
  it("AK-13.12: Knopf, Leertaste, Esc und von selbst bei Hintergrund, Fokusverlust und Drehen", () => {
    expect(fui).toContain('else if (istLeer(e) || e.key === "Escape") { e.preventDefault(); if (!e.repeat) pauseAn(); }');
    expect(fui).toContain('document.addEventListener("visibilitychange", onSichtbar)');
    expect(fui).toContain('window.addEventListener("blur", onBlur)');
    expect(fui).toContain("if (q !== quer) { quer = q; pauseAn(); }");
    expect(fui).toContain('blase("Ich warte auf dich.")');
    expect(fui).toContain('data-fl="weiter">Weiter fahren</button>');
    expect(fui).toContain('data-fl="fertig">Fertig für heute</button>');
  });
  it("AK-13.12: die Leertaste löst in der Pause keinen Knopf zusätzlich aus", () => {
    expect(fui).toContain("e.preventDefault(); e.stopPropagation(); if (!e.repeat) pauseAus();");
    expect(fui).toContain('document.addEventListener("keyup", onKeyUp, true)');
  });
});

describe("AK-13.16 Bedienhilfen", () => {
  it("AK-13.16: Vorlesebereich höflich mit «Abschnitt n von m» und Plitschs Sätzen", () => {
    expect(fui).toContain('class="sr-only" aria-live="polite"');
    expect(fui).toContain("sag(`Abschnitt 1 von ${f.abschnitte}`, false)");
    expect(fui).toContain("`Abschnitt ${n} von ${f.abschnitte}`");
  });
  it("AK-13.16: Ziffern 1 bis 3 wählen beim Zählen; Fokus auf dem Hauptknopf, nach dem Fenster zurück aufs Spielfeld", () => {
    expect(fui).toContain("/^[1-3]$/.test(e.key)");
    expect(fui).toContain('\'[data-fl="los"]\'');
    expect(fui).toContain('\'[data-fl="weiter"]\'');
    expect(fui).toContain("function fensterZu() { ov.hidden = true; ov.innerHTML = \"\"; feld.focus(); }");
  });
  it("AK-13.15: bei weniger Bewegung kein Drehen, kein springender Fisch, stilles Wasser", () => {
    expect(fui).toContain("spin = weniger ? 0 : 0.7");
    expect(fui).toContain("if (!weniger) sprung = 0;");
    expect(fui).toContain("const scroll = weniger ? 0 :");
  });
});
