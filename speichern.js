// ===== Chats speichern (nur wenn man auf 💾 klickt) =====
(function () {
  const SPEICHER = "schulKiChats";

  // --- Aussehen ---
  const style = document.createElement("style");
  style.textContent = `
    #ordnerBox { display: none; max-width: 900px; width: calc(100% - 24px); margin: 12px auto 0; padding: 16px; border-radius: 20px;
      background: rgba(255,255,255,.07); border: 1px solid rgba(255,255,255,.14); backdrop-filter: blur(16px); max-height: 45vh; overflow-y: auto; }
    #ordnerBox h2 { font-size: 1.05rem; margin-bottom: 12px; }
    .gespeichert { display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: 14px; margin-bottom: 8px;
      background: rgba(255,255,255,.05); border: 1px solid rgba(255,255,255,.1); }
    .gespeichert .info { flex: 1; min-width: 0; }
    .gespeichert .titel { font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .gespeichert .datum { font-size: .8rem; color: #a5a3c9; }
    .gespeichert .loeschen { background: rgba(239,68,68,.2); border-color: rgba(239,68,68,.5); }
    .leer { color: #a5a3c9; }
    #toast { position: fixed; bottom: 90px; left: 50%; transform: translateX(-50%); padding: 10px 18px; border-radius: 14px;
      background: linear-gradient(135deg, #22d3ee, #8b5cf6); color: white; font-weight: 700; opacity: 0; transition: .3s; pointer-events: none; z-index: 10; }
  `;
  document.head.appendChild(style);

  // --- Knöpfe in die Kopfzeile ---
  const header = document.querySelector("header");
  const keyKnopf = document.getElementById("keyBtn");
  const speichernBtn = document.createElement("button");
  speichernBtn.textContent = "💾";
  speichernBtn.title = "Chat speichern";
  const ordnerBtn = document.createElement("button");
  ordnerBtn.textContent = "📂";
  ordnerBtn.title = "Gespeicherte Chats";
  header.insertBefore(speichernBtn, keyKnopf);
  header.insertBefore(ordnerBtn, keyKnopf);

  // --- Liste der gespeicherten Chats ---
  const ordnerBox = document.createElement("div");
  ordnerBox.id = "ordnerBox";
  header.insertAdjacentElement("afterend", ordnerBox);

  const toast = document.createElement("div");
  toast.id = "toast";
  document.body.appendChild(toast);
  function meldung(text) {
    toast.textContent = text;
    toast.style.opacity = 1;
    setTimeout(() => (toast.style.opacity = 0), 2000);
  }

  function laden() {
    try { return JSON.parse(localStorage.getItem(SPEICHER)) || []; } catch { return []; }
  }
  function sichern(liste) {
    try { localStorage.setItem(SPEICHER, JSON.stringify(liste)); return true; }
    catch { meldung("Speicher ist voll – lösch alte Chats"); return false; }
  }

  // Text aus einer Nachricht holen (Bilder werden nicht gespeichert, die sind zu groß)
  function textVon(nachricht) {
    const bilderZahl = nachricht.parts.filter(p => p.inlineData).length;
    const text = nachricht.parts.filter(p => p.text).map(p => p.text).join("\n");
    return { text, bilderZahl };
  }

  speichernBtn.onclick = () => {
    if (!verlauf.length) { meldung("Noch nichts zum Speichern"); return; }
    const erste = textVon(verlauf[0]).text.replace(/\s+/g, " ").slice(0, 40);
    const titel = prompt("Wie soll der Chat heißen?", erste);
    if (titel === null) return; // Abbrechen
    const sauber = verlauf.map(n => {
      const { text, bilderZahl } = textVon(n);
      return { role: n.role, parts: [{ text: (bilderZahl ? `📷 ${bilderZahl} Bild(er)\n` : "") + text }] };
    });
    const liste = laden();
    liste.unshift({
      id: Date.now(),
      titel: titel.trim() || "Chat",
      datum: new Date().toLocaleString("de-DE"),
      fach: document.getElementById("fach").value,
      modus: document.getElementById("modus").value,
      verlauf: sauber
    });
    if (sichern(liste)) { meldung("✅ Chat gespeichert"); if (ordnerBox.style.display === "block") zeigeListe(); }
  };

  function zeigeListe() {
    const liste = laden();
    ordnerBox.innerHTML = "<h2>📂 Gespeicherte Chats</h2>";
    if (!liste.length) {
      ordnerBox.insertAdjacentHTML("beforeend", '<div class="leer">Noch keine Chats gespeichert. Klick auf 💾, um einen Chat zu speichern.</div>');
      return;
    }
    liste.forEach(c => {
      const zeile = document.createElement("div");
      zeile.className = "gespeichert";
      zeile.innerHTML = `<div class="info"><div class="titel"></div><div class="datum"></div></div>
        <button class="oeffnen">Öffnen</button><button class="loeschen">🗑️</button>`;
      zeile.querySelector(".titel").textContent = c.titel;
      zeile.querySelector(".datum").textContent = `${c.datum} · ${c.fach}`;
      zeile.querySelector(".oeffnen").onclick = () => oeffnen(c);
      zeile.querySelector(".loeschen").onclick = () => {
        if (!confirm(`„${c.titel}“ wirklich löschen?`)) return;
        sichern(laden().filter(x => x.id !== c.id));
        zeigeListe();
      };
      ordnerBox.appendChild(zeile);
    });
  }

  function oeffnen(c) {
    document.getElementById("fach").value = c.fach;
    document.getElementById("modus").value = c.modus;
    begruessung();
    chat.innerHTML = "";
    c.verlauf.forEach(n => zeige(n.parts[0].text, n.role === "user" ? "user" : "ai"));
    verlauf = JSON.parse(JSON.stringify(c.verlauf));
    ordnerBox.style.display = "none";
    meldung("Chat geöffnet – du kannst weiterschreiben");
  }

  ordnerBtn.onclick = () => {
    const auf = ordnerBox.style.display === "block";
    ordnerBox.style.display = auf ? "none" : "block";
    if (!auf) zeigeListe();
  };
})();
