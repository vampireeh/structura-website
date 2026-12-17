const API_BASE = "https://structura-bot-6kn4.onrender.com";
let lastStatsData = null;

const SIM_DATA = {
  create: {
    cmd: "/crea descrizione: Server Gaming & Community con VIP, Ticket e Musica",
    title: "📐 Blueprint Structura AI — Neon Gaming Hub",
    body: "Generati 7 ruoli con permessi granulari, 5 categorie e 21 canali con font Small Caps, pannello Ticket Multi-Categoria e Auto-Mod pronto.",
    tags: ["👑 Founder", "🛡️ Staff", "⭐ VIP", "🎫 5 Cat. Ticket", "🎵 Music Ready"]
  },
  music: {
    cmd: "/riproduci brano: Visione Notturna (Bonus) - Faneto",
    title: "🎵 In Riproduzione — Structura Audio Engine",
    body: "Connesso a 🔊・LOUNGE-GENERALE • Streaming alta qualità attivo (YouTube & SoundCloud) con coda, loop, shuffle e controllo volume.",
    tags: ["⏯️ Pausa", "⏭️ Salta", "🔁 Loop", "🔀 Shuffle", "🔊 75%"]
  },
  audit: {
    cmd: "/analizza",
    title: "🛡️ Audit Sicurezza — Punteggio: 64/100 → 100/100",
    body: "Rilevati 2 canali Staff esposti e 1 conflitto ruoli sovrapposti (Allow > Deny). Risolti automaticamente in 1 clic con Auto-Fix!",
    tags: ["✅ @everyone sicuro", "✅ Anti-Raid HIGH", "✅ Captcha attivo", "✨ 100% Completo"]
  }
};

function renderSim(key) {
  const el = document.getElementById("sim-content");
  if (!el) return;
  const item = SIM_DATA[key] || SIM_DATA.create;
  el.innerHTML = `
    <div class="sim-cmd">⚡ ${item.cmd}</div>
    <div class="sim-embed">
      <h4>${item.title}</h4>
      <p>${item.body}</p>
      <div class="sim-tags">${item.tags.map((t) => `<span class="sim-tag">${t}</span>`).join("")}</div>
    </div>
  `;
}

function animateNumber(el, target, locale) {
  if (!el || isNaN(target)) return;
  const duration = 700;
  const start = performance.now();
  function step(now) {
    const p = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - p, 3);
    el.textContent = Math.round(target * eased).toLocaleString(locale);
    if (p < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

function renderStats(data) {
  const dot = document.getElementById("status-dot");
  const txt = document.getElementById("status-text");
  if (dot && txt) {
    dot.classList.toggle("offline", !data.online);
    txt.textContent = data.online
      ? tr("hero.online", { v: data.version, ms: data.latency_ms })
      : tr("hero.restarting");
  }

  const locale = getLang() === "it" ? "it-IT" : "en-US";
  animateNumber(document.getElementById("stat-guilds"), data.live_guilds ?? 0, locale);
  animateNumber(document.getElementById("stat-humans"), data.live_real_humans ?? 0, locale);
  animateNumber(document.getElementById("stat-builds"), (data.builds_completed || 0) + (data.edits_completed || 0), locale);

  const botsEl = document.getElementById("stat-bots");
  if (botsEl) botsEl.textContent = tr("stat.bots_sub", { n: data.live_bots ?? 0 });
  const latEl = document.getElementById("stat-latency");
  if (latEl) latEl.textContent = `${data.latency_ms ?? 0} ms`;
  const musEl = document.getElementById("stat-music");
  if (musEl) musEl.textContent = data.music_enabled ? tr("stat.music_on") : tr("stat.music_off");

  if (data.invite_url) {
    ["nav-invite-btn", "hero-invite-btn"].forEach((id) => {
      const a = document.getElementById(id);
      if (a) a.href = data.invite_url;
    });
  }
}

async function loadPublicStats() {
  try {
    const res = await fetch(`${API_BASE}/api/public-stats`);
    if (!res.ok) throw new Error("API offline");
    lastStatsData = await res.json();
    renderStats(lastStatsData);
  } catch (err) {
    const txt = document.getElementById("status-text");
    if (txt) txt.textContent = tr("hero.ready");
  }
}

function trackVisit() {
  fetch(`${API_BASE}/api/track-visit`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ page: location.pathname || "/", referrer: document.referrer || "" }),
  }).catch(() => {});
}

function initEffects() {
  // Interactive Simulator tabs
  document.querySelectorAll(".sim-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".sim-tab").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      renderSim(btn.dataset.sim);
    });
  });
  renderSim("create");

  // Bento Card Mouse Spotlight
  document.querySelectorAll(".bento-card").forEach((card) => {
    card.addEventListener("mousemove", (e) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${e.clientX - rect.left}px`);
      card.style.setProperty("--my", `${e.clientY - rect.top}px`);
    });
  });

  // Scroll Reveal Observer
  const obs = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  document.querySelectorAll(".reveal").forEach((el) => obs.observe(el));
}

window.addEventListener("structura:langchange", () => {
  if (lastStatsData) renderStats(lastStatsData);
  else {
    const txt = document.getElementById("status-text");
    if (txt) txt.textContent = tr("hero.ready");
  }
});

document.addEventListener("DOMContentLoaded", () => {
  initEffects();
  loadPublicStats();
  trackVisit();
});
