/* Zahlenotter – Vorschau erkennen (Ticket 13, Vorgabe von Michael vom 1. Dezember 2026:
   «im pr soll das spiel direkt spielbar sein ohne einschränkung»).
   Nur in den Vorschauen der Pull Requests (Render) und lokal für die Prüfungen gibt es den Testmodus der
   Flussfahrt. Auf GitHub Pages, wo das Kind spielt, nie. */

/** true für Render-Vorschauen (`….onrender.com`) und lokale Prüfungen (`localhost`, `127.0.0.1`). */
export function istVorschau(hostname: string): boolean {
  const h = String(hostname || "").toLowerCase().replace(/\.$/, "");
  if (h === "localhost" || h === "127.0.0.1") return true;
  return h.endsWith(".onrender.com");
}
