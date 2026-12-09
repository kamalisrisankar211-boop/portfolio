// ===== Supabase values inga paste pannunga =====
const SUPABASE_URL = "https://zoopcxklqtupsndhwwda.supabase.co";
const SUPABASE_KEY = "sb_publishable_ndZMrYgPH8g3ZR3lvmsaBQ_QgPWRnhr";
const BUCKET = "videos";
const MAX_MB = 50;

let sb;
try {
  sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
} catch (e) {
  document.getElementById("grid").innerHTML =
    '<p style="color:#ff8080;padding:20px">Error: ' + e.message + '</p>';
  throw e;
}
const grid = document.getElementById("grid");
const film = '<svg viewBox="0 0 24 24"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M4 8h3M4 12h3M4 16h3M17 8h3M17 12h3M17 16h3"/></svg>';
const soonHTML = '<div class="soon">' + film + 'COMING SOON</div>';

let isOwner = false;
let config = { drive: "" };

const pubUrl = (name) => sb.storage.from(BUCKET).getPublicUrl(name).data.publicUrl;
const driveIdFrom = (t) => { const m = t.match(/\/d\/([\w-]+)/) || t.match(/[?&]id=([\w-]+)/); return m ? m[1] : ""; };

async function loadConfig() {
  try {
    const r = await fetch(pubUrl("config.json") + "?t=" + Date.now());
    if (r.ok) config = await r.json();
  } catch (e) {}
}

async function saveConfig() {
  const blob = new Blob([JSON.stringify(config)], { type: "application/json" });
  const { error } = await sb.storage.from(BUCKET).upload("config.json", blob, { upsert: true, contentType: "application/json" });
  if (error) alert(error.message);
}

function makeCard(n) {
  const card = document.createElement("div");
  card.className = "video";
  card.innerHTML = '<span class="num">0' + n + '</span>';
  return card;
}

function tool(label, fn) {
  const b = document.createElement("button");
  b.type = "button"; b.textContent = label; b.onclick = fn;
  return b;
}

function driveCard() {
  const card = makeCard(1);
  if (config.drive) {
    card.insertAdjacentHTML("beforeend",
      '<iframe src="https://drive.google.com/file/d/' + config.drive + '/preview" allow="autoplay" allowfullscreen loading="lazy" title="Video 1"></iframe>');
  } else {
    card.insertAdjacentHTML("beforeend", soonHTML);
  }
  if (isOwner) {
    const t = document.createElement("div"); t.className = "tools";
    const inp = document.createElement("input"); inp.type = "text"; inp.placeholder = "Google Drive link paste pannunga";
    t.append(inp, tool("Save", async () => {
      const id = driveIdFrom(inp.value);
      if (!id) return alert("Valid Google Drive link illa");
      config.drive = id; await saveConfig(); render();
    }));
    if (config.drive) t.append(tool("Remove", async () => { config.drive = ""; await saveConfig(); render(); }));
    card.append(t);
  }
  return card;
}

function uploadCard(n) {
  const name = "slot-" + n;
  const card = makeCard(n);
  const v = document.createElement("video");
  v.controls = true; v.playsInline = true; v.preload = "metadata";
  v.src = pubUrl(name) + "#t=0.1";
  v.addEventListener("error", () => { v.remove(); if (!card.querySelector(".soon")) card.insertAdjacentHTML("beforeend", soonHTML); });
  card.append(v);
  if (isOwner) {
    const t = document.createElement("div"); t.className = "tools";
    const file = document.createElement("input"); file.type = "file"; file.accept = "video/*"; file.hidden = true;
    file.onchange = async () => {
      const f = file.files[0]; if (!f) return;
      if (f.size > MAX_MB * 1024 * 1024) return alert("Video " + MAX_MB + " MB-ku kammiya irukkanum");
      btn.textContent = "Uploading...";
      const { error } = await sb.storage.from(BUCKET).upload(name, f, { upsert: true, contentType: f.type, cacheControl: "60" });
      if (error) alert(error.message);
      render();
    };
    const btn = tool("Upload video", () => file.click());
    t.append(file, btn, tool("Remove", async () => { await sb.storage.from(BUCKET).remove([name]); render(); }));
    card.append(t);
  }
  return card;
}

function render() {
  grid.innerHTML = "";
  grid.append(driveCard());
  for (let i = 2; i <= 5; i++) grid.append(uploadCard(i));
  document.getElementById("ownerBtn").textContent = isOwner ? "Logout" : "Owner login";
}

// ===== Owner login =====
const box = document.getElementById("loginBox");
document.getElementById("ownerBtn").onclick = async () => {
  if (isOwner) { await sb.auth.signOut(); isOwner = false; render(); }
  else box.showModal();
};
document.getElementById("cancelLogin").onclick = () => box.close();
document.getElementById("loginForm").onsubmit = async (e) => {
  e.preventDefault();
  const { error } = await sb.auth.signInWithPassword({
    email: document.getElementById("email").value,
    password: document.getElementById("password").value
  });
  if (error) { document.getElementById("loginErr").textContent = error.message; return; }
  isOwner = true; box.close(); render();
};

(async () => {
  document.getElementById("yr").textContent = new Date().getFullYear();
  const { data } = await sb.auth.getSession();
  isOwner = !!data.session;
  await loadConfig();
  render();
})();
