let STATE = null;

document.addEventListener("DOMContentLoaded", init);

async function init() {
  STATE = await anLoadState();
  render();
  bindCfg();
  await refreshLive();
  document.getElementById("gen").addEventListener("click", gen);
}

function toggleFor(id) {
  return ANON_TOGGLES.find((t) => t.id === id);
}

function render() {
  const main = document.getElementById("sections");
  let html = "";
  for (const sec of ANON_SECTIONS) {
    const ts = ANON_TOGGLES.filter((t) => t.sec === sec.id);
    if (!ts.length) continue;
    html += '<section><h2>' + sec.title + '</h2>';
    ts.forEach((t, i) => {
      const cfgHtml = t.hasCfg
        ? '<div class="cfg"><label>хост <input id="cfg-host" value="' + STATE.proxy.host + '"></label>' +
          '<label>порт <input id="cfg-port" value="' + STATE.proxy.port + '"></label></div>'
        : "";
      const on = !!STATE.toggles[t.id];
      const badgeCls = t.badge === "live" ? "live" : "profile";
      const badgeTxt = t.badge === "live" ? "live" : "профиль";
      html += '<div class="card" data-id="' + t.id + '" style="animation-delay:' + (i * 45) + 'ms">' +
        '<div class="txt"><div class="label">' + t.label +
        '<span class="badge ' + badgeCls + '">' + badgeTxt + '</span></div>' +
        '<div class="desc">' + (t.desc || "") + '</div>' + cfgHtml + '</div>' +
        '<div class="switch' + (on ? " on" : "") + '"></div></div>';
    });
    html += '</section>';
  }
  main.innerHTML = html;
  document.querySelectorAll(".card .switch").forEach((sw) => {
    sw.addEventListener("click", () => onToggle(sw.parentElement.dataset.id));
  });
}

function bindCfg() {
  const h = document.getElementById("cfg-host");
  const p = document.getElementById("cfg-port");
  if (!h) return;
  const save = async () => {
    STATE.proxy = { host: h.value.trim() || "127.0.0.1", port: parseInt(p.value, 10) || 9050 };
    await anSaveState(STATE);
  };
  h.addEventListener("change", save);
  p.addEventListener("change", save);
}

async function refreshLive() {
  for (const t of ANON_TOGGLES) {
    if (!t.getLive) continue;
    const v = await anGetLive(t, STATE.proxy);
    if (v !== null) { STATE.toggles[t.id] = v; setCardOn(t.id, v); }
  }
  await anSaveState(STATE);
  renderDots();
}

function setCardOn(id, on) {
  const card = document.querySelector('.card[data-id="' + id + '"]');
  if (card) card.querySelector(".switch").classList.toggle("on", !!on);
}

async function onToggle(id) {
  const t = toggleFor(id);
  const next = !STATE.toggles[id];
  let ok = true;
  if (t.setLive) {
    const r = await anSetLive(t, next, STATE.proxy);
    if (!r.ok) ok = false;
  }
  if (ok) {
    STATE.toggles[id] = next;
    await anSaveState(STATE);
    setCardOn(id, next);
    const sw = document.querySelector('.card[data-id="' + id + '"] .switch');
    if (sw) sw.classList.remove("err");
  } else {
    const sw = document.querySelector('.card[data-id="' + id + '"] .switch');
    if (sw) { sw.classList.add("err"); setTimeout(() => sw.classList.remove("err"), 1200); }
  }
  renderDots();
}

async function renderDots() {
  const map = { "proxy-status": "proxy_on", "webrtc-status": "webrtc_kill", "rfp-status": "rfp" };
  for (const [elId, tid] of Object.entries(map)) {
    const t = toggleFor(tid);
    let v = STATE.toggles[tid];
    if (t.getLive) {
      const live = await anGetLive(t, STATE.proxy);
      if (live !== null) v = live;
    }
    const el = document.getElementById(elId);
    if (el) el.classList.toggle("on", !!v);
  }
}

function gen() {
  const text = anBuildUserJs(STATE);
  const url = URL.createObjectURL(new Blob([text], { type: "text/javascript" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "user.js";
  a.click();
  document.getElementById("gen-note").textContent =
    "Файл положите в папку профиля (или замените kit/user.js) и перезапустите Firefox.";
}
