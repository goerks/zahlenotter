/* Zahlenotter – Plitschs Flussfahrt: Bildschirm mit Zeichenfläche (Ticket 13).
   Die Spielregeln stehen in `fluss.ts`; hier nur Zeichnen, Eingabe, Pause und die Fenster.
   Farben kommen aus den Variablen in `style.css` (`:root`), nicht als Einzelwerte. */
import * as F from "./fluss";
import type { Tempo } from "./storage";

export type Stimmung = "happy" | "cheer" | "think";
export interface FlussOptionen {
  seed: string;
  /** Futterkorb beim Einstieg */
  futter: number;
  tempo: Tempo;
  /** Gerät wünscht weniger Bewegung */
  wenigerBewegung: boolean;
  /** Satz «Die Fische im Fluss gehören dem Fluss …» nur beim ersten Mal */
  ersteFahrt: boolean;
  /** Geschenke von Plitsch: 0 keine, 1 Schal, 2 Brille, 3 Krone */
  geschenke: number;
  /** Plitsch als Bild für die Fenster (aus der Oberfläche) */
  plitsch: (stimmung: Stimmung, groesse: number) => string;
  /** «Los»: die Fahrt beginnt (Fahrten +1, offene Fahrt geschlossen) */
  onStart: () => void;
  /** ein Abschnitt ist beendet; gibt den neuen Korb zurück (schon gespeichert) */
  onAbschnitt: (nr: number, von: number) => number;
  onEnde: (e: { entdeckt: number; frueh: boolean }) => void;
  onGezaehlt: (richtig: boolean) => void;
  /** vor «Los»: zurück, die Fahrt bleibt offen */
  onZurueck: () => void;
  onAufgaben: () => void;
  onStartseite: () => void;
}
export type Zustand = "bereit" | "faehrt" | "pause" | "ende";
export interface FlussSteuerung { stoppen: () => void; zustand: () => Zustand; fahrt: () => F.Fahrt | null }

const ZUSAMMENSTOSS = ["Hoppla!", "Uff, weiter geht’s!", "Autsch, nicht schlimm!"];
const NACH_ABSCHNITT_5 = ["Mjam, ein Fisch aus dem Korb!", "Schon die Hälfte!", "Bald bin ich zu Hause!", "Gleich geschafft!"];
const fische = (n: number) => (n === 1 ? "1 Fisch" : n + " Fische");

/** Satz nach Abschnitt `k` von `a` (nicht nach dem letzten). Bei 5 Abschnitten wie im UX-Entwurf. */
export function satzNachAbschnitt(k: number, a: number): string {
  if (a === 5) return NACH_ABSCHNITT_5[k - 1];
  if (k === 1) return NACH_ABSCHNITT_5[0];
  if (k === a - 1) return NACH_ABSCHNITT_5[3];
  if (2 * k === a) return NACH_ABSCHNITT_5[1];
  return NACH_ABSCHNITT_5[2];
}
/** Ansage vor «Los» bei wenig Futter (1 bis 4 Fische), sonst leer. */
export function wenigFutterSatz(futter: number): string {
  if (futter >= 5 || futter <= 0) return "";
  return futter === 1
    ? "Ich habe nur 1 Fisch im Korb. Das reicht für 1 Abschnitt. Fahren wir?"
    : `Ich habe nur ${futter} Fische im Korb. Das reicht für ${futter} Abschnitte. Fahren wir?`;
}
export function korbSatz(gegessen: number): string {
  return gegessen === 0 ? "Aus dem Korb habe ich nichts gegessen." : `Aus dem Korb habe ich ${fische(gegessen)} gegessen. Danke!`;
}
export function fruehSatz(gegessen: number): string {
  return gegessen === 0
    ? "Danke fürs Mitfahren! Aus dem Korb habe ich nichts gegessen."
    : `Danke fürs Mitfahren! Ich habe nur ${fische(gegessen)} aus dem Korb gegessen. Die anderen bleiben drin.`;
}
export function zaehlAntwort(n: number, richtig: boolean): string {
  if (richtig) return `Genau, ${fische(n)}! In Fünferreihen kann man gut zählen.`;
  return `Zählen wir zusammen: ${F.fuenferReihen(n).join(" und ")}. ${n === 1 ? "Es ist 1 Fisch." : `Es sind ${n} Fische.`}`;
}

export const korbIcon = '<svg class="korb-ico" width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10 Q12 2 17 10" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M3 10h18l-2.2 9.2a2 2 0 0 1-2 1.6H7.2a2 2 0 0 1-2-1.6Z" fill="currentColor"/><path d="M8 13.5v4M12 13.5v4M16 13.5v4" stroke="var(--korb)" stroke-width="1.8" stroke-linecap="round"/></svg>';
const fischIcon = '<svg width="26" height="18" viewBox="0 0 32 20" aria-hidden="true"><path d="M2 10 Q12 1 22 10 L30 4 V16 L22 10 Q12 19 2 10Z" fill="var(--gold)" stroke="var(--fisch-rand)" stroke-width="1.2"/><circle cx="8" cy="8.6" r="1.6" fill="var(--ink)"/></svg>';
const hakenIcon = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 13l4 4L19 7"/></svg>';
const zurueckIcon = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
const pfeil = (d: string) => `<svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;

interface Farben { [k: string]: string }
const FARBEN = ["water", "water-d", "bank", "bank-d", "stone", "stone-l", "log", "log-l", "leaf", "leaf-l", "gold", "fisch-rand", "otter", "otter-d", "otter-belly", "ink", "card", "orange", "korb-ink"];

export function starteFluss(root: HTMLElement, o: FlussOptionen): FlussSteuerung {
  const fahrt = F.neueFahrt(o.seed, o.futter, o.tempo);
  if (!fahrt) { o.onZurueck(); return { stoppen: () => {}, zustand: () => "ende", fahrt: () => null }; }
  const f: F.Fahrt = fahrt;
  const sicht = F.SICHT[o.tempo];
  let zustand: Zustand = "bereit";
  let korb = o.futter, gegessen = 0, raf = 0, last = 0, laufend = true;
  let frage: F.ZaehlFrage | null = null, beantwortet = false;
  let vx = F.START_SPUR as number, spin = 0, satz = "", satzZeit = 0, sprung = -1, stossNr = 0;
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

  let W = 300, H = 400;
  const setZustand = (z: Zustand) => { zustand = z; root.dataset.zustand = z; };
  setZustand("bereit");
  root.dataset.spur = String(f.spur);

  let ansageWechsel = false;
  function sag(text: string, aufBild = true) {
    ansageWechsel = !ansageWechsel;
    ansage.textContent = text + (ansageWechsel ? "" : " ");
    if (aufBild) { satz = text; satzZeit = 1.8; }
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
  function fenster(html: string, fokus?: string) {
    ov.innerHTML = `<div class="modal fluss-modal" role="dialog" aria-modal="true">${html}</div>`;
    ov.hidden = false;
    const el = fokus ? ov.querySelector<HTMLElement>(fokus) : null;
    (el || ov.querySelector<HTMLElement>(".modal"))?.focus();
  }
  function fensterZu() { ov.hidden = true; ov.innerHTML = ""; feld.focus(); }
  const blase = (t: string) => `<div class="bubble fluss-blase">${t}</div>`;

  function zeigeBereit() {
    const saetze = [wenigFutterSatz(o.futter), "Tippe links oder rechts. Dann schwimmt Plitsch zur Seite.", o.ersteFahrt ? "Die Fische im Fluss gehören dem Fluss. Aus deinem Korb esse ich nur einen pro Abschnitt." : ""].filter(Boolean);
    fenster(`${o.plitsch("happy", 96)}${saetze.map((s) => blase(s)).join("")}<div class="fluss-knoepfe"><button class="btn orange" data-fl="los">Los</button></div>`, '[data-fl="los"]');
    sag(saetze.join(" "), false);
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
  const endKnoepfe = '<div class="fluss-knoepfe"><button class="btn" data-fl="aufgaben">Noch 5 Aufgaben</button><button class="btn alt" data-fl="start">Zurück zum Start</button></div>';
  function zeigeEnde(sicherung: boolean) {
    const n = f.entdeckt;
    const vorweg = sicherung ? blase("Der Fluss trägt mich jetzt nach Hause.") : "";
    frage = F.zaehlFrage(o.seed, n);
    if (!frage) {
      fenster(`${o.plitsch("cheer", 84)}${vorweg}${blase("Heute habe ich keine Fische entdeckt. Macht nichts!")}<p class="fluss-korbsatz">${korbSatz(gegessen)}</p>${endKnoepfe}`, '[data-fl="aufgaben"]');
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
    ov.querySelector("[data-fl-nach]")!.innerHTML = `<p class="fluss-korbsatz">${korbSatz(gegessen)}</p>${endKnoepfe}`;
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
    o.onStart();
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
      if (e.art === "zusammenstoss") { spin = weniger ? 0 : 0.7; sag(ZUSAMMENSTOSS[stossNr++ % 3]); }
      else if (e.art === "abschnitt") {
        korb = o.onAbschnitt(e.nr, e.von); gegessen++;
        korbZeigen(); punkte();
        if (!weniger) sprung = 0;
        if (e.nr < e.von) { sag(satzNachAbschnitt(e.nr, e.von)); setTimeout(() => { if (laufend && zustand === "faehrt") sag(`Abschnitt ${e.nr + 1} von ${e.von}`, false); }, 1500); }
      } else if (e.art === "ziel") ende(e.sicherung, false);
    }
  }
  function schleife(ts: number) {
    if (!laufend) return;
    const dt = last ? Math.min(0.1, (ts - last) / 1000) : 0;
    last = ts;
    if (zustand === "faehrt") {
      ereignisse(F.schritt(f, dt));
      root.dataset.spur = String(f.spur);
      root.dataset.abschnitt = String(f.abschnitt);
      vx += (f.spur - vx) * Math.min(1, dt * 12);
      spin = Math.max(0, spin - dt);
      satzZeit = Math.max(0, satzZeit - dt);
      if (sprung >= 0) { sprung += dt / 0.8; if (sprung >= 1) sprung = -1; }
      if (zustand === "faehrt") zeichne();
    }
    raf = requestAnimationFrame(schleife);
  }

  // ---------- Eingabe ----------
  function tippen(dir: -1 | 1) {
    if (zustand !== "faehrt") return;
    F.tippen(f, dir);
    root.dataset.spur = String(f.spur);
  }
  const onPointer = (e: PointerEvent) => {
    if (zustand !== "faehrt" || !e.isPrimary) return;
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
  ro?.observe(wasser);

  // ---------- Masse und Zeichnen ----------
  function masse() {
    const r = wasser.getBoundingClientRect(), fr = feld.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = r.width; H = r.height;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    // Pfeile auf Höhe von Plitsch; im Querformat auf dem Ufer neben dem Wasser, sonst im Wasser am Rand
    const p = pl.offsetWidth || 64, rand = 12;
    const ufer = r.left - fr.left;
    const top = r.top - fr.top + H * 0.74 - p / 2;
    const innen = ufer < p + 2 * rand;
    pl.style.left = (innen ? ufer + rand : ufer - p - Math.min(24, (ufer - p) / 2)) + "px";
    pr.style.left = (innen ? ufer + W - p - rand : ufer + W + Math.min(24, (ufer - p) / 2)) + "px";
    pl.style.top = pr.style.top = Math.max(rand, top) + "px";
    root.classList.toggle("ufer-pfeile", !innen);
    zeichne();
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
  function hindernis(c: CanvasRenderingContext2D, art: F.Art, x: number, y: number, s: number) {
    if (art === "stein") {
      c.fillStyle = farbe.stone; c.beginPath(); c.ellipse(x, y, s, s * 0.78, 0, 0, 7); c.fill();
      c.fillStyle = farbe["stone-l"]; c.beginPath(); c.ellipse(x - s * 0.25, y - s * 0.25, s * 0.45, s * 0.3, 0, 0, 7); c.fill();
    } else if (art === "ast") {
      c.fillStyle = farbe.log; rr(c, x - s * 1.25, y - s * 0.38, s * 2.5, s * 0.76, s * 0.38); c.fill();
      c.fillStyle = farbe["log-l"]; c.beginPath(); c.ellipse(x + s * 1.05, y, s * 0.2, s * 0.33, 0, 0, 7); c.fill();
    } else {
      c.fillStyle = farbe.leaf; c.beginPath(); c.ellipse(x, y, s * 0.95, s * 0.7, 0.4, 0, 7); c.fill();
      c.fillStyle = farbe["leaf-l"]; c.beginPath(); c.ellipse(x + s * 0.2, y - s * 0.1, s * 0.5, s * 0.35, -0.5, 0, 7); c.fill();
    }
  }
  function plitsch(c: CanvasRenderingContext2D, x: number, y: number) {
    const s = W * 0.075;
    c.save(); c.translate(x, y); c.rotate(spin > 0 ? ((0.7 - spin) / 0.7) * Math.PI * 2 : 0);
    c.fillStyle = farbe["otter-d"]; c.beginPath(); c.ellipse(0, s * 1.55, s * 0.28, s * 0.6, 0, 0, 7); c.fill();
    c.fillStyle = farbe.otter; c.beginPath(); c.ellipse(0, s * 0.55, s * 0.78, s * 1.05, 0, 0, 7); c.fill();
    c.fillStyle = farbe["otter-belly"]; c.beginPath(); c.ellipse(0, s * 0.6, s * 0.48, s * 0.72, 0, 0, 7); c.fill();
    c.fillStyle = farbe["otter-d"]; for (const d of [-1, 1]) { c.beginPath(); c.ellipse(d * s * 0.72, s * 0.15, s * 0.2, s * 0.14, 0, 0, 7); c.fill(); }
    c.fillStyle = farbe.otter; c.beginPath(); c.arc(0, -s * 0.55, s * 0.62, 0, 7); c.fill();
    for (const d of [-1, 1]) { c.beginPath(); c.arc(d * s * 0.48, -s * 1.02, s * 0.17, 0, 7); c.fill(); }
    c.fillStyle = farbe["otter-belly"]; c.beginPath(); c.ellipse(0, -s * 0.38, s * 0.3, s * 0.22, 0, 0, 7); c.fill();
    c.fillStyle = farbe.ink; for (const d of [-1, 1]) { c.beginPath(); c.arc(d * s * 0.22, -s * 0.68, s * 0.08, 0, 7); c.fill(); }
    c.beginPath(); c.arc(0, -s * 0.44, s * 0.08, 0, 7); c.fill();
    if (o.geschenke >= 1) { c.strokeStyle = farbe.orange; c.lineWidth = s * 0.16; c.lineCap = "round"; c.beginPath(); c.moveTo(-s * 0.45, -s * 0.05); c.quadraticCurveTo(0, s * 0.12, s * 0.45, -s * 0.05); c.stroke(); }
    if (o.geschenke >= 2) { c.strokeStyle = farbe.ink; c.lineWidth = s * 0.06; for (const d of [-1, 1]) { c.beginPath(); c.arc(d * s * 0.22, -s * 0.68, s * 0.16, 0, 7); c.stroke(); } }
    if (o.geschenke >= 3) { c.fillStyle = farbe.gold; c.beginPath(); c.moveTo(-s * 0.32, -s * 1.08); c.lineTo(-s * 0.22, -s * 1.38); c.lineTo(0, -s * 1.18); c.lineTo(s * 0.22, -s * 1.38); c.lineTo(s * 0.32, -s * 1.08); c.closePath(); c.fill(); }
    c.restore();
    c.strokeStyle = farbe.card; c.globalAlpha = 0.55; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y + s * 0.4, s * 1.15, s * 1.5, 0, 0, 7); c.stroke(); c.globalAlpha = 1;
  }
  function zeichne() {
    const c = ctx;
    if (!c) return;
    const b = bankW(), s = W * 0.085;
    const scroll = weniger ? 0 : ((f.t * H * 0.2) % 60);
    c.fillStyle = farbe.water; c.fillRect(0, 0, W, H);
    c.fillStyle = farbe.bank; c.fillRect(0, 0, b, H); c.fillRect(W - b, 0, b, H);
    c.fillStyle = farbe["bank-d"];
    for (let y = -60 + scroll; y < H + 60; y += 60) { c.beginPath(); c.arc(b * 0.45, y, b * 0.32, 0, 7); c.fill(); c.beginPath(); c.arc(W - b * 0.5, y + 30, b * 0.3, 0, 7); c.fill(); }
    c.strokeStyle = farbe.card; c.globalAlpha = 0.35; c.lineWidth = 2; c.lineCap = "round";
    for (let y = -60 + scroll; y < H + 60; y += 60) for (let l = 0; l < 3; l++) { const x = spurX(l) + (l - 1) * 6, yy = y + ((l * 17) % 60); c.beginPath(); c.moveTo(x - 14, yy); c.quadraticCurveTo(x, yy - 6, x + 14, yy); c.stroke(); }
    c.globalAlpha = 1;
    // Plitschs Bau in den letzten Sekunden
    const rest = f.plan.dauer - f.t;
    if (rest < 4 && zustand !== "bereit") {
      const y = yP() - (rest / 4) * H * 0.9 - W * 0.2;
      c.fillStyle = farbe.log; c.beginPath(); c.ellipse(W / 2, y, W * 0.3, W * 0.12, 0, Math.PI, 0); c.fill();
      c.fillStyle = farbe["otter-d"]; c.beginPath(); c.ellipse(W / 2, y, W * 0.1, W * 0.07, 0, Math.PI, 0); c.fill();
    }
    // Reihen: von oben her mit gleichem Tempo bis zu Plitsch und darüber hinaus
    const strecke = yP() + s * 1.4;
    const nach = (sicht * (H - yP() + s * 1.4)) / strecke;
    for (const { reihe, i, vor } of F.sichtbar(f, sicht, nach)) {
      const y = yP() - (vor / sicht) * strecke;
      if (F.aktiv(reihe, f.dichte) || vor < 0 && f.getroffen.includes(i)) reihe.gesperrt.forEach((sp, k) => hindernis(c, reihe.art[k], spurX(sp), y, s));
      if (reihe.fisch !== null && !f.gefangen.includes(i)) fisch(c, spurX(reihe.fisch), y, s * 0.55);
    }
    plitsch(c, spurX(vx), yP());
    // ein Fisch springt aus dem Korb zu Plitsch (nicht bei weniger Bewegung)
    if (sprung >= 0) {
      const k = sprung, x = W - b + (spurX(vx) - (W - b)) * k, y = 10 + (yP() - 10) * k - Math.sin(k * Math.PI) * H * 0.12;
      fisch(c, x, y, s * 0.5);
    }
    if (satzZeit > 0 && satz) {
      c.font = `700 ${Math.max(15, Math.round(W * 0.034))}px "Trebuchet MS", system-ui, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle";
      const mw = Math.min(W - 24, c.measureText(satz).width + 28), mh = Math.max(32, W * 0.07), my = yP() - W * 0.075 * 2.7;
      const mx = Math.max(12 + mw / 2, Math.min(W - 12 - mw / 2, spurX(vx)));
      c.globalAlpha = Math.min(1, satzZeit * 3); rr(c, mx - mw / 2, my - mh / 2, mw, mh, mh / 2); c.fillStyle = farbe.card; c.fill();
      c.fillStyle = farbe.ink; c.fillText(satz, mx, my + 1); c.globalAlpha = 1;
    }
  }

  masse();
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
