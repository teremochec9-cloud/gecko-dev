let STATE = null;

document.addEventListener("DOMContentLoaded", init);

async function init() {
  STATE = await anLoadState();
  document.getElementById("master").addEventListener("click", enableAll);
  document.getElementById("open").addEventListener("click", () => {
    if (typeof browser !== "undefined" && browser.runtime) browser.runtime.openOptionsPage();
    else window.close();
  });
  document.getElementById("dl").addEventListener("click", dl);
  renderDots();
}

async function enableAll() {
  let fails = 0;
  for (const t of ANON_TOGGLES) {
    STATE.toggles[t.id] = true;
    if (t.setLive) {
      const r = await anSetLive(t, true, STATE.proxy);
      if (!r.ok) fails++;
    }
  }
  await anSaveState(STATE);
  document.getElementById("note").textContent = fails
    ? "✓ Включено (часть live-тумблеров недоступна)"
    : "✓ Анон-режим включён";
  renderDots();
}

async function renderDots() {
  const map = { "d-proxy": "proxy_on", "d-webrtc": "webrtc_kill", "d-rfp": "rfp" };
  for (const [elId, tid] of Object.entries(map)) {
    const t = ANON_TOGGLES.find((x) => x.id === tid);
    let v = STATE.toggles[tid];
    if (t.getLive) {
      const live = await anGetLive(t, STATE.proxy);
      if (live !== null) v = live;
    }
    document.getElementById(elId).classList.toggle("on", !!v);
  }
}

async function dl() {
  const text = anBuildUserJs(STATE);
  const url = URL.createObjectURL(new Blob([text], { type: "text/javascript" }));
  if (typeof browser !== "undefined" && browser.downloads) {
    await browser.downloads.download({ url, filename: "user.js", saveAs: true });
  } else {
    const a = document.createElement("a");
    a.href = url;
    a.download = "user.js";
    a.click();
  }
}
