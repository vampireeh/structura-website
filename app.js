const API_BASE = "https://structura-bot-6kn4.onrender.com";
let lastStatsData = null;

function renderStats(data) {
  const dot = document.getElementById("status-dot");
  const txt = document.getElementById("status-text");
  if (dot && txt) {
    dot.classList.toggle("offline", !data.online);
    txt.textContent = data.online
      ? tr("hero.online", { v: data.version, ms: data.latency_ms })
      : tr("hero.restarting");
  }

  const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  const locale = getLang() === "it" ? "it-IT" : "en-US";
  set("stat-guilds", data.live_guilds ?? "—");
  set("stat-humans", (data.live_real_humans ?? 0).toLocaleString(locale));
  set("stat-bots", tr("stat.bots_sub", { n: data.live_bots ?? 0 }));
  set("stat-builds", ((data.builds_completed || 0) + (data.edits_completed || 0)).toLocaleString(locale));
  set("stat-latency", `${data.latency_ms ?? 0} ms`);
  set("stat-music", data.music_enabled ? tr("stat.music_on") : tr("stat.music_off"));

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

window.addEventListener("structura:langchange", () => {
  if (lastStatsData) renderStats(lastStatsData);
  else {
    const txt = document.getElementById("status-text");
    if (txt) txt.textContent = tr("hero.ready");
  }
});

document.addEventListener("DOMContentLoaded", () => {
  loadPublicStats();
  trackVisit();
});
