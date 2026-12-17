const API_BASE = "https://structura-bot-6kn4.onrender.com";
const sessionToken = localStorage.getItem("structura_session");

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

function loadLocalCms() {
  const saved = JSON.parse(localStorage.getItem("structura_site_cms") || "{}");
  document.getElementById("cms-banner").value = saved.banner || "";
  document.getElementById("cms-hero-sub").value = saved.hero_sub || "";
  document.getElementById("cms-price").value = saved.price || "€3,99";
  document.getElementById("cms-support").value = saved.support_url || "https://discord.gg/pHRpEdKsxp";
  document.getElementById("json-editor").value = JSON.stringify(saved, null, 2);
}

function saveLocalCms(obj) {
  localStorage.setItem("structura_site_cms", JSON.stringify(obj));
  document.getElementById("json-editor").value = JSON.stringify(obj, null, 2);
}

async function initAdmin() {
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.onclick = () => {
      document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
      document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById(`tab-${btn.dataset.tab}`).classList.add("active");
    };
  });

  if (!sessionToken) return;

  try {
    const me = await apiFetch("/api/auth/me");
    if (!me.authenticated || !me.user || !me.user.is_owner) {
      document.getElementById("admin-gate-msg").textContent = "Accesso negato: questo account Discord non è l'OWNER del bot.";
      return;
    }
    document.getElementById("admin-gate").style.display = "none";
    document.getElementById("admin-app").style.display = "block";
    document.getElementById("admin-user-badge").textContent = `👑 ${me.user.username}`;
    loadLocalCms();
  } catch (err) {
    document.getElementById("admin-gate-msg").textContent = `Sessione non valida: ${err.message}`;
    return;
  }

  document.getElementById("btn-save-cms").onclick = () => {
    const obj = {
      banner: document.getElementById("cms-banner").value.trim(),
      hero_sub: document.getElementById("cms-hero-sub").value.trim(),
      price: document.getElementById("cms-price").value.trim(),
      support_url: document.getElementById("cms-support").value.trim(),
    };
    saveLocalCms(obj);
    showToast("✅ Configurazione sito salvata!");
  };

  document.getElementById("btn-clear-banner").onclick = () => {
    const saved = JSON.parse(localStorage.getItem("structura_site_cms") || "{}");
    saved.banner = "";
    saveLocalCms(saved);
    document.getElementById("cms-banner").value = "";
    showToast("🗑️ Banner rimosso dal sito.");
  };

  document.getElementById("btn-apply-json").onclick = () => {
    try {
      const parsed = JSON.parse(document.getElementById("json-editor").value);
      saveLocalCms(parsed);
      loadLocalCms();
      showToast("✅ JSON valido applicato!");
    } catch (e) {
      showToast(`❌ JSON non valido: ${e.message}`);
    }
  };

  document.getElementById("btn-download-json").onclick = () => {
    const blob = new Blob([document.getElementById("json-editor").value], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "structura-site-config.json";
    a.click();
  };

  document.getElementById("btn-send-broadcast").onclick = async () => {
    const title = document.getElementById("bc-title").value.trim();
    const message = document.getElementById("bc-body").value.trim();
    if (!title || !message) return showToast("⚠️ Inserisci titolo e messaggio.");

    if (document.getElementById("bc-site-banner").checked) {
      const saved = JSON.parse(localStorage.getItem("structura_site_cms") || "{}");
      saved.banner = `${title} — ${message.slice(0, 120)}`;
      saveLocalCms(saved);
    }

    try {
      const res = await apiFetch("/api/owner/broadcast", {
        method: "POST",
        body: JSON.stringify({ title, message }),
      });
      showToast(`✅ Inviato a ${res.sent || 0} server (sicuro per Top.gg)!`);
    } catch (err) {
      showToast(`ℹ️ Banner sito salvato! Per l'invio Discord aggiungi /api/owner/broadcast in bot.py (${err.message})`);
    }
  };
}

document.addEventListener("DOMContentLoaded", initAdmin);
