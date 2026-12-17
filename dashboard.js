const API_BASE = "https://structura-bot-6kn4.onrender.com";

let sessionToken = null;
let demoMode = false;
let activeGuildId = null;
let pendingCreatePreviewId = null;
let pendingEditPreviewId = null;
let lastAutomodCfg = {};

const AUTOMOD_KEYS = [
  "enabled", "anti_spam", "anti_invite", "anti_scam",
  "anti_mass_mention", "anti_caps", "anti_links", "anti_raid", "auto_escalate"
];

function showToast(msg) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = msg;
  el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 3200);
}

async function apiFetch(path, options = {}) {
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  if (sessionToken) headers["Authorization"] = `Bearer ${sessionToken}`;
  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}

function parseHashSession() {
  if (location.hash && location.hash.includes("session=")) {
    const match = location.hash.match(/session=([^&]+)/);
    if (match && match[1]) {
      const tok = decodeURIComponent(match[1]);
      localStorage.setItem("structura_session", tok);
      history.replaceState(null, "", location.pathname);
    }
  }
  sessionToken = localStorage.getItem("structura_session");
}

function renderAuthHeader(user) {
  const area = document.getElementById("auth-area");
  if (!area) return;
  area.innerHTML = `
    <span class="badge">${demoMode ? `👀 ${tr("dash.demo")}` : `👤 ${user.username}`}</span>
    <button id="logout-btn" class="btn btn-danger btn-sm">${tr("dash.logout")}</button>
  `;
  const logoutBtn = document.getElementById("logout-btn");
  if (logoutBtn) {
    logoutBtn.onclick = () => {
      localStorage.removeItem("structura_session");
      sessionToken = null;
      demoMode = false;
      location.reload();
    };
  }
}

function renderAutoModFields(cfg) {
  lastAutomodCfg = cfg || {};
  const wrap = document.getElementById("automod-toggles");
  if (!wrap) return;
  wrap.innerHTML = AUTOMOD_KEYS.map((key) => `
    <div class="toggle-row">
      <div><strong>${tr(`am.${key}.t`)}</strong><div style="font-size:0.82rem;color:var(--text-muted);">${tr(`am.${key}.d`)}</div></div>
      <label class="switch">
        <input type="checkbox" data-am-key="${key}" ${lastAutomodCfg[key] ? "checked" : ""} />
        <span class="slider"></span>
      </label>
    </div>
  `).join("");
  const badWordsEl = document.getElementById("am-bad-words");
  if (badWordsEl) badWordsEl.value = lastAutomodCfg.bad_words || "";
}

function renderOverview(data) {
  const g = data.guild;
  document.getElementById("active-guild-name").textContent = g.name;
  document.getElementById("active-guild-meta").textContent = `ID: ${g.id} • Font: ${g.font_style} • Sep: ${g.separator}`;
  document.getElementById("active-guild-badges").innerHTML = g.is_pro
    ? `<span class="badge">⭐ STRUCTURA PRO</span>`
    : `<span class="badge">🆓 FREE STARTER</span> <a href="https://buy.stripe.com/bJedR97PV6ypb5g0865wI01" target="_blank" class="btn btn-primary btn-sm">Pro</a>`;

  document.getElementById("ov-humans").textContent = g.real_humans;
  document.getElementById("ov-bots").textContent = `Bot: ${g.bots}`;
  document.getElementById("ov-sec-score").textContent = `${data.security.score}/100`;
  document.getElementById("ov-perf-score").textContent = `${data.perfection.score}%`;
  document.getElementById("ov-font").textContent = `Font: ${g.font_style}`;

  const fEl = document.getElementById("ov-findings");
  if (!data.security.findings.length) {
    fEl.innerHTML = `<div style="color:var(--success);font-weight:600;">${tr("dash.no_vuln")}</div>`;
  } else {
    fEl.innerHTML = data.security.findings.map((f) => `
      <div style="margin-bottom:10px;padding-bottom:10px;border-bottom:1px solid var(--border-soft);">
        <strong style="color:#fff;">[${f.severity.toUpperCase()}] ${f.title}</strong>
        <div>${f.detail}</div>
      </div>
    `).join("");
  }

  const sEl = document.getElementById("ov-structure");
  sEl.innerHTML = (data.categories || []).map((cat) => `
    <div style="margin-bottom:10px;">
      <strong style="color:#c4b5fd;">📁 ${cat.name}</strong>
      <div style="padding-left:14px;">${cat.channels.map((c) => `${c.type === "voice" ? "🔊" : "#"} ${c.name}`).join(" • ")}</div>
    </div>
  `).join("") || tr("dash.no_cats");

  renderAutoModFields(data.automod || {});
  const st = data.settings || {};
  document.getElementById("set-welcome-enabled").checked = Boolean(st.welcome_enabled);
  document.getElementById("set-welcome-text").value = st.welcome_text || "";
  document.getElementById("set-goodbye-enabled").checked = Boolean(st.goodbye_enabled);
  document.getElementById("set-goodbye-text").value = st.goodbye_text || "";
  document.getElementById("set-levels-enabled").checked = st.levels_enabled !== 0;
}

async function selectGuild(guildId) {
  activeGuildId = guildId;
  document.querySelectorAll(".guild-item").forEach((el) => {
    el.classList.toggle("active", el.dataset.gid === guildId);
  });
  if (demoMode) {
    renderOverview({
      guild: { id: "940637233998860398", name: "Structura Community (Demo)", real_humans: 128, bots: 4, is_pro: true, font_style: "small_caps", separator: "・" },
      security: { score: 92, findings: [{ severity: "medium", title: "Explicit content filter disabled", detail: "Recommended: set to All Members." }] },
      perfection: { score: 88, checks: [] },
      categories: [
        { name: "📌・INFO", channels: [{ name: "welcome", type: "text" }, { name: "rules", type: "text" }] },
        { name: "💬・COMMUNITY", channels: [{ name: "general", type: "text" }, { name: "music-commands", type: "text" }, { name: "General Lounge", type: "voice" }] },
      ],
      automod: { enabled: 1, anti_spam: 1, anti_invite: 1, anti_scam: 1, anti_mass_mention: 1, anti_caps: 1, anti_links: 0, anti_raid: 1, auto_escalate: 1, bad_words: "" },
      settings: { welcome_enabled: 1, welcome_text: "Welcome {user} to {server}! Real member #{count}.", goodbye_enabled: 0, goodbye_text: "", levels_enabled: 1 },
    });
    return;
  }
  try {
    const data = await apiFetch(`/api/guild/${guildId}/overview`);
    renderOverview(data);
  } catch (err) {
    showToast(`❌ ${err.message}`);
  }
}

function renderGuildSidebar(guilds) {
  const list = document.getElementById("guild-list");
  if (!guilds.length) {
    list.innerHTML = `<div style="color:var(--text-muted);font-size:0.88rem;">${tr("dash.no_guilds")}</div>`;
    return;
  }
  list.innerHTML = guilds.map((g) => `
    <div class="guild-item" data-gid="${g.id}">
      ${g.icon ? `<img class="guild-avatar" src="${g.icon}" alt="" />` : `<div class="guild-avatar">${g.name.slice(0, 2).toUpperCase()}</div>`}
      <div style="overflow:hidden;">
        <div style="font-weight:700;font-size:0.92rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${g.name}</div>
        <div style="font-size:0.78rem;color:var(--text-muted);">${g.real_humans} • ${g.is_pro ? "⭐ PRO" : "FREE"}</div>
      </div>
    </div>
  `).join("");
  list.querySelectorAll(".guild-item").forEach((el) => {
    el.onclick = () => selectGuild(el.dataset.gid);
  });
  selectGuild(guilds[0].id);
}

function startDemoMode() {
  demoMode = true;
  document.getElementById("login-gate").style.display = "none";
  document.getElementById("dash-app").style.display = "grid";
  renderAuthHeader({ username: "Demo" });
  renderGuildSidebar([{ id: "940637233998860398", name: "Structura Community (Demo)", real_humans: 128, is_pro: true }]);
}

window.addEventListener("structura:langchange", () => {
  if (Object.keys(lastAutomodCfg).length) renderAutoModFields(lastAutomodCfg);
  if (demoMode) renderAuthHeader({ username: "Demo" });
});

async function initDashboard() {
  parseHashSession();
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.onclick = () => {
      document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
      document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById(`tab-${btn.dataset.tab}`).classList.add("active");
    };
  });

  const demoBtn = document.getElementById("demo-btn");
  const gateDemoBtn = document.getElementById("gate-demo-btn");
  if (demoBtn) demoBtn.onclick = startDemoMode;
  if (gateDemoBtn) gateDemoBtn.onclick = startDemoMode;

  document.getElementById("btn-autofix").onclick = async () => {
    if (demoMode) return showToast("🛠️ Demo Auto-Fix: 100/100!");
    try {
      const res = await apiFetch(`/api/guild/${activeGuildId}/audit/autofix`, { method: "POST" });
      showToast(`✅ ${res.old_score} → ${res.new_score}/100`);
      selectGuild(activeGuildId);
    } catch (err) { showToast(`❌ ${err.message}`); }
  };

  document.getElementById("btn-preview-create").onclick = async () => {
    const description = document.getElementById("create-desc").value.trim();
    if (!description) return showToast("⚠️ Enter a server description.");
    if (demoMode) {
      document.getElementById("create-preview-box").style.display = "block";
      document.getElementById("create-preview-box").textContent = "📐 Demo Blueprint Ready!\n• 6 roles • 5 categories • 18 channels • Tickets + Music Bot enabled.";
      return;
    }
    try {
      showToast("⏳ Generating AI blueprint...");
      const data = await apiFetch(`/api/guild/${activeGuildId}/preview-create`, {
        method: "POST",
        body: JSON.stringify({
          description,
          style: document.getElementById("create-style").value,
          font: document.getElementById("create-font").value,
          wipe_old: document.getElementById("create-wipe").checked,
        }),
      });
      pendingCreatePreviewId = data.preview_id;
      const bp = data.blueprint;
      const box = document.getElementById("create-preview-box");
      box.style.display = "block";
      box.textContent = `📐 ${bp.server_theme} (Font: ${bp.font_style})\nRoles: ${bp.roles.map((r) => r.name).join(", ")}\n\n` +
        bp.categories.map((c) => `📁 ${c.name}\n  ` + c.channels.map((ch) => `${ch.type === "voice" ? "🔊" : "#"}${ch.name}`).join(", ")).join("\n\n");
      document.getElementById("btn-apply-create").style.display = "inline-flex";
    } catch (err) { showToast(`❌ ${err.message}`); }
  };

  document.getElementById("btn-apply-create").onclick = async () => {
    if (!pendingCreatePreviewId) return;
    try {
      showToast("🏗️ Building server...");
      const res = await apiFetch(`/api/guild/${activeGuildId}/apply-create`, {
        method: "POST",
        body: JSON.stringify({ preview_id: pendingCreatePreviewId }),
      });
      pendingCreatePreviewId = null;
      document.getElementById("btn-apply-create").style.display = "none";
      showToast(`✅ Created ${res.roles_created} roles & ${res.channels_created} channels!`);
      selectGuild(activeGuildId);
    } catch (err) { showToast(`❌ ${err.message}`); }
  };

  document.getElementById("btn-preview-edit").onclick = async () => {
    const request = document.getElementById("edit-req").value.trim();
    if (!request) return showToast("⚠️ Enter your edit request.");
    if (demoMode) {
      document.getElementById("edit-preview-box").style.display = "block";
      document.getElementById("edit-preview-box").textContent = "🛠️ Demo Plan (Font kept: small_caps)\n• New VIP Lounge category + 2 voice channels.";
      return;
    }
    try {
      showToast("⏳ Analyzing AI edits...");
      const data = await apiFetch(`/api/guild/${activeGuildId}/preview-edit`, {
        method: "POST",
        body: JSON.stringify({ request }),
      });
      pendingEditPreviewId = data.preview_id;
      const box = document.getElementById("edit-preview-box");
      box.style.display = "block";
      box.textContent = `🛠️ ${data.plan.summary}\nFont: ${data.effective_font}`;
      document.getElementById("btn-apply-edit").style.display = "inline-flex";
    } catch (err) { showToast(`❌ ${err.message}`); }
  };

  document.getElementById("btn-apply-edit").onclick = async () => {
    if (!pendingEditPreviewId) return;
    try {
      showToast("🛠️ Applying edits...");
      await apiFetch(`/api/guild/${activeGuildId}/apply-edit`, {
        method: "POST",
        body: JSON.stringify({ preview_id: pendingEditPreviewId }),
      });
      pendingEditPreviewId = null;
      document.getElementById("btn-apply-edit").style.display = "none";
      showToast("✅ Edits applied!");
      selectGuild(activeGuildId);
    } catch (err) { showToast(`❌ ${err.message}`); }
  };

  document.getElementById("btn-save-automod").onclick = async () => {
    if (demoMode) return showToast("✅ Auto-Mod saved (Demo)!");
    const payload = { bad_words: document.getElementById("am-bad-words").value.trim() };
    document.querySelectorAll("[data-am-key]").forEach((inp) => {
      payload[inp.dataset.amKey] = inp.checked ? 1 : 0;
    });
    try {
      await apiFetch(`/api/guild/${activeGuildId}/automod`, { method: "POST", body: JSON.stringify(payload) });
      showToast("✅ Auto-Mod saved!");
    } catch (err) { showToast(`❌ ${err.message}`); }
  };

  document.getElementById("btn-save-settings").onclick = async () => {
    if (demoMode) return showToast("✅ Settings saved (Demo)!");
    try {
      await apiFetch(`/api/guild/${activeGuildId}/settings`, {
        method: "POST",
        body: JSON.stringify({
          welcome_enabled: document.getElementById("set-welcome-enabled").checked ? 1 : 0,
          welcome_text: document.getElementById("set-welcome-text").value.trim(),
          goodbye_enabled: document.getElementById("set-goodbye-enabled").checked ? 1 : 0,
          goodbye_text: document.getElementById("set-goodbye-text").value.trim(),
          levels_enabled: document.getElementById("set-levels-enabled").checked ? 1 : 0,
        }),
      });
      showToast("✅ Settings saved!");
    } catch (err) { showToast(`❌ ${err.message}`); }
  };

  if (!sessionToken) return;

  try {
    const me = await apiFetch("/api/auth/me");
    if (!me.authenticated) return;
    document.getElementById("login-gate").style.display = "none";
    document.getElementById("dash-app").style.display = "grid";
    renderAuthHeader(me.user);
    const gData = await apiFetch("/api/guilds");
    renderGuildSidebar(gData.guilds || []);
  } catch (err) {
    localStorage.removeItem("structura_session");
    sessionToken = null;
    showToast(`❌ Sessione scaduta: ${err.message}`);
  }
}

document.addEventListener("DOMContentLoaded", initDashboard);
