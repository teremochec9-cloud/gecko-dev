/* Anon Control Panel — общие данные и хелперы (popup и panel) */

const ANON_PROXY_DEFAULTS = { host: "127.0.0.1", port: 9050 };

const ANON_SECTIONS = [
  { id: "net",    title: "Сеть и прокси" },
  { id: "webrtc", title: "WebRTC" },
  { id: "fp",     title: "Фингерпринтинг" },
  { id: "web",    title: "Cookies и трекеры" },
  { id: "data",   title: "Локальные данные" },
  { id: "perf",   title: "Оптимизация" },
  { id: "ui",     title: "Оформление" }
];

/* badge: "live" — применяется сразу через browser.* API; "profile" — попадает в user.js */
const ANON_TOGGLES = [
  // --- Сеть ---
  { id: "proxy_on", sec: "net", label: "Трафик через SOCKS5", badge: "live", hasCfg: true,
    desc: "Весь TCP и DNS идут через прокси. Fail-closed: прокси упал — сайты не грузятся, реальный IP не задействуется.",
    getLive: async () => {
      const v = await browser.browserSettings.proxyConfig.get({});
      return !!(v.value && v.value.proxyType === "manual");
    },
    setLive: async (on, cfg) => {
      await browser.browserSettings.proxyConfig.set({ value: on
        ? { proxyType: "manual", socks: cfg.host, socksPort: Number(cfg.port) || 9050,
            socksVersion: 5, proxyDNS: true }
        : { proxyType: "none" } });
    },
    profileLines: (on, cfg) => on ? [
      'user_pref("network.proxy.type", 1);',
      'user_pref("network.proxy.socks", "' + cfg.host + '");',
      'user_pref("network.proxy.socks_port", ' + (Number(cfg.port) || 9050) + ');',
      'user_pref("network.proxy.socks_version", 5);',
      'user_pref("network.proxy.socks_remote_dns", true);',
      'user_pref("network.proxy.allow_bypass", false);',
      'user_pref("network.trr.mode", 5);',
      'user_pref("network.dns.disablePrefetch", true);',
      'user_pref("network.connectivity-service.enabled", false);',
      'user_pref("network.captive-portal-service.enabled", false);'
    ] : [] },

  { id: "https_only", sec: "net", label: "HTTPS-Only", badge: "live",
    desc: "Незашифрованный http:// запрещён — меньше перехвата и даунгрейдов.",
    getLive: async () => (await browser.browserSettings.httpsOnlyMode.get({})).value === "always",
    setLive: async (on) => { await browser.browserSettings.httpsOnlyMode.set({ value: on ? "always" : "never" }); },
    profileLines: (on) => on ? ['user_pref("browser.https_only_mode", true);'] : [] },

  // --- WebRTC ---
  { id: "webrtc_kill", sec: "webrtc", label: "Выключить WebRTC полностью", badge: "live",
    desc: "Ни одного RTCPeerConnection: STUN/TURN и gathering IP невозможны в принципе.",
    getLive: async () => !(await browser.privacy.network.peerConnectionEnabled.get({})).value,
    setLive: async (on) => { await browser.privacy.network.peerConnectionEnabled.set({ value: !on }); },
    profileLines: (on) => on ? [
      'user_pref("media.peerconnection.enabled", false);',
      'user_pref("privacy.anonmode.disable_webrtc", true); // форк: guard в C++',
      'user_pref("media.getusermedia.browser.enabled", false);'
    ] : [] },

  { id: "webrtc_leakproof", sec: "webrtc", label: "WebRTC без утечек (если включён)", badge: "live",
    desc: "ICE видит только адрес прокси: local host-адреса скрыты, UDP мимо прокси запрещён.",
    getLive: async () => (await browser.privacy.network.webRTCIPHandlingPolicy.get({})).value === "disable_non_proxied_udp",
    setLive: async (on) => { await browser.privacy.network.webRTCIPHandlingPolicy.set({ value: on ? "disable_non_proxied_udp" : "default" }); },
    profileLines: (on) => on ? [
      'user_pref("media.peerconnection.ice.no_host", true);',
      'user_pref("media.peerconnection.ice.default_address_only", true);'
    ] : [] },

  // --- Фингерпринтинг ---
  { id: "rfp", sec: "fp", label: "Resist Fingerprinting", badge: "live",
    desc: "UTC-часовой пояс, канвас-шум, общие шрифты, единый User-Agent.",
    getLive: async () => (await browser.privacy.websites.resistFingerprinting.get({})).value,
    setLive: async (on) => { await browser.privacy.websites.resistFingerprinting.set({ value: on }); },
    profileLines: (on) => on ? ['user_pref("privacy.resistFingerprinting", true);'] : [] },

  { id: "fpi", sec: "fp", label: "First Party Isolation", badge: "live",
    desc: "Куки и хранилища изолируются по домену — трекеры не свяжут сайты между собой.",
    getLive: async () => (await browser.privacy.websites.firstPartyIsolate.get({})).value,
    setLive: async (on) => { await browser.privacy.websites.firstPartyIsolate.set({ value: on }); },
    profileLines: (on) => on ? ['user_pref("privacy.firstparty.isolate", true);'] : [] },

  { id: "letterbox", sec: "fp", label: "Letterboxing", badge: "profile",
    desc: "Окно даёт только «стандартные» размеры — разрешение окна уходит из отпечатка.",
    profileLines: (on) => on ? ['user_pref("privacy.resistFingerprinting.letterboxing", true);'] : [] },

  // --- Cookies и трекеры ---
  { id: "tp", sec: "web", label: "Блокировка трекеров везде", badge: "live",
    desc: "Tracking Protection активна и в обычных (не приватных) окнах.",
    getLive: async () => (await browser.privacy.websites.trackingProtectionMode.get({})).value === "always",
    setLive: async (on) => { await browser.privacy.websites.trackingProtectionMode.set({ value: on ? "always" : "private_browsing" }); },
    profileLines: (on) => on ? [
      'user_pref("privacy.trackingprotection.enabled", true);',
      'user_pref("privacy.trackingprotection.socialtracking.enabled", true);'
    ] : [] },

  { id: "cookie3", sec: "web", label: "Запрет сторонних cookies", badge: "live",
    desc: "Сторонние куки отклоняются — логины работают, кросс-доменный трекинг нет.",
    getLive: async () => (await browser.privacy.websites.cookieConfig.get({})).value.behavior === "reject_third_party",
    setLive: async (on) => { await browser.privacy.websites.cookieConfig.set({ value: { behavior: on ? "reject_third_party" : "accept_all", nonPersistentCookies: false } }); },
    profileLines: (on) => on ? ['user_pref("network.cookie.cookieBehavior", 5);'] : [] },

  { id: "clipboard", sec: "web", label: "Сайты не видят копипаст", badge: "profile",
    desc: "События clipboard отключены: сайт не узнает, что вы что-то скопировали.",
    profileLines: (on) => on ? ['user_pref("dom.event.clipboardevents.enabled", false);'] : [] },

  // --- Локальные данные ---
  { id: "pw_off", sec: "data", label: "Не сохранять пароли", badge: "live",
    desc: "Менеджер паролей не запоминает логины (в anon-режиме так безопаснее).",
    getLive: async () => (await browser.privacy.credentials.passwordSavingEnabled.get({})).value === false,
    setLive: async (on) => { await browser.privacy.credentials.passwordSavingEnabled.set({ value: !on }); },
    profileLines: (on) => on ? ['user_pref("signon.rememberSignons", false);'] : [] },

  { id: "af_addr", sec: "data", label: "Не сохранять адреса (автозаполнение)", badge: "live",
    desc: "Firefox не запоминает почтовые адреса и не подставляет их.",
    getLive: async () => (await browser.privacy.credentials.autofillAddresses.get({})).value === false,
    setLive: async (on) => { await browser.privacy.credentials.autofillAddresses.set({ value: !on }); },
    profileLines: (on) => on ? ['user_pref("extensions.formautofill.addresses.enabled", false);'] : [] },

  { id: "af_card", sec: "data", label: "Не сохранять карты (автозаполнение)", badge: "live",
    desc: "Данные банковских карт не запоминаются.",
    getLive: async () => (await browser.privacy.credentials.autofillCreditCards.get({})).value === false,
    setLive: async (on) => { await browser.privacy.credentials.autofillCreditCards.set({ value: !on }); },
    profileLines: (on) => on ? ['user_pref("extensions.formautofill.creditCards.enabled", false);'] : [] },

  { id: "history_off", sec: "data", label: "Не вести историю", badge: "profile",
    desc: "Журнал посещений не пишется.",
    profileLines: (on) => on ? ['user_pref("places.history.enabled", false);'] : [] },

  { id: "disk_cache_off", sec: "data", label: "Кэш только в RAM", badge: "profile",
    desc: "На диск ничего не пишется: ни кэш, ни превью страниц.",
    profileLines: (on) => on ? [
      'user_pref("browser.cache.disk.enable", false);',
      'user_pref("browser.pagethumbnails.capturing_disabled", true);'
    ] : [] },

  { id: "sb_off", sec: "data", label: "Не отправлять хэши в SafeBrowsing", badge: "profile",
    desc: "Google не получает хэши посещаемых вами адресов и загрузок.",
    profileLines: (on) => on ? [
      'user_pref("browser.safebrowsing.malware.enabled", false);',
      'user_pref("browser.safebrowsing.phishing.enabled", false);',
      'user_pref("browser.safebrowsing.downloads.enabled", false);'
    ] : [] },

  { id: "telemetry_off", sec: "data", label: "Телеметрия — выключена", badge: "profile",
    desc: "Ни отчётов, ни исследований, ни пингов Mozilla.",
    profileLines: (on) => on ? [
      'user_pref("toolkit.telemetry.enabled", false);',
      'user_pref("toolkit.telemetry.unified", false);',
      'user_pref("datareporting.healthreport.uploadEnabled", false);',
      'user_pref("app.shield.optoutstudies.enabled", false);',
      'user_pref("browser.ping-centre.telemetry", false);',
      'user_pref("browser.newtabpage.activity-stream.telemetry", false);',
      'user_pref("browser.discovery.enabled", false);'
    ] : [] },

  { id: "eme_off", sec: "data", label: "Отключить DRM (EME)", badge: "profile",
    desc: "Netflix и подобные не заработают — зато без proprietary-модуля Widevine.",
    profileLines: (on) => on ? ['user_pref("media.eme.enabled", false);'] : [] },

  // --- Оптимизация ---
  { id: "webrender", sec: "perf", label: "WebRender (GPU-композитинг)", badge: "profile",
    desc: "Рендер страницы на GPU вместо CPU — заметно плавнее на большинстве машин.",
    profileLines: (on) => on ? [
      'user_pref("gfx.webrender.all", true);',
      'user_pref("layers.gpu-process.enabled", true);'
    ] : [] },

  { id: "ss_slow", sec: "perf", label: "Реже писать сессию на диск", badge: "profile",
    desc: "Автосохранение сессии раз в 60 с вместо каждых 15 с — меньше IO на SSD.",
    profileLines: (on) => on ? ['user_pref("browser.sessionstore.interval", 60000);'] : [] },

  { id: "mem_cache", sec: "perf", label: "Увеличить RAM-кэш (500 МБ)", badge: "profile",
    desc: "Компенсация выключенного дискового кэша: повторные загрузки почти мгновенны.",
    profileLines: (on) => on ? [
      'user_pref("browser.cache.memory.capacity", 512000);',
      'user_pref("media.memory_cache_max_size", 65536);'
    ] : [] },

  { id: "tabs_unload", sec: "perf", label: "Выгружать фоновые вкладки при нехватке памяти", badge: "profile",
    desc: "Неактивные вкладки освобождают память, возвращаются мгновенной перезагрузкой.",
    profileLines: (on) => on ? ['user_pref("browser.tabs.unloadOnLowMemory", true);'] : [] },

  { id: "lazy_img", sec: "perf", label: "Ленивая загрузка картинок", badge: "profile",
    desc: "Изображения грузятся при приближении к ним — быстрее открытие страниц.",
    profileLines: (on) => on ? ['user_pref("dom.image.loading.enabled", true);'] : [] },

  // --- Оформление ---
  { id: "userchrome", sec: "ui", label: "Красивая тема (userChrome.css)", badge: "profile",
    desc: "Скруглённые вкладки, анимации, свечение адресной строки. Файл chrome/userChrome.css кладётся в профиль — start-anon делает это сам.",
    profileLines: (on) => on ? ['user_pref("toolkit.legacyUserProfileCustomizations.stylesheets", true);'] : [] }
];

const ANON_FOOTER = [
  '',
  '// --- База (всегда) ---',
  'user_pref("pdfjs.enableScripting", false);',
  'user_pref("gfx.font_rendering.opentype_svg.enabled", false);',
  '',
  '// Обновления Firefox не выключены — они идут через прокси.',
  '// После правки user.js перезапустите Firefox.'
];

/* --- хелперы --- */

async function anGetLive(t, cfg) {
  if (!t.getLive) return null;
  try { return await t.getLive(cfg); } catch (e) { return null; }
}

async function anSetLive(t, on, cfg) {
  if (!t.setLive) return { ok: true, live: false };
  try { await t.setLive(on, cfg); return { ok: true, live: true }; }
  catch (e) { return { ok: false, error: String(e && e.message || e), live: true }; }
}

async function anLoadState() {
  const st = { toggles: {}, proxy: Object.assign({}, ANON_PROXY_DEFAULTS) };
  try {
    const d = await browser.storage.local.get(["anon"]);
    if (d && d.anon) {
      st.toggles = d.anon.toggles || {};
      st.proxy = Object.assign({}, ANON_PROXY_DEFAULTS, d.anon.proxy || {});
    }
  } catch (e) { /* нет API или первый запуск */ }
  for (const t of ANON_TOGGLES) {
    if (typeof st.toggles[t.id] !== "boolean") st.toggles[t.id] = true; // рекомендованные значения
  }
  return st;
}

async function anSaveState(st) {
  try { await browser.storage.local.set({ anon: st }); } catch (e) { /* demo */ }
}

function anBuildUserJs(st) {
  const L = [];
  L.push('// user.js — сгенерирован Anon Control Panel (' + new Date().toISOString().slice(0, 10) + ')');
  L.push('// Положите в папку профиля рядом с prefs.js и перезапустите Firefox.');
  L.push('// Принцип anon-режима: fail-closed. Прокси упал — сайты не грузятся,');
  L.push('// но реальный IP нигде не используется.');
  L.push('');
  for (const t of ANON_TOGGLES) {
    if (!st.toggles[t.id]) continue;
    const lines = t.profileLines ? t.profileLines(true, st.proxy) : [];
    if (!lines.length) continue;
    L.push('// ' + t.label);
    L.push.apply(L, lines);
    L.push('');
  }
  L.push.apply(L, ANON_FOOTER);
  return L.join('\n') + '\n';
}
