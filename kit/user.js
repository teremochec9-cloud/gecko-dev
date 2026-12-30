// ============================================================
// ANON MODE — применяется при каждом запуске anon-профиля.
// Перекрывает prefs.js. Обычный профиль этот файл не читает.
//
// Принцип: fail-closed. Весь трафик через SOCKS5 (Tor по умолчанию),
// прямых соединений нет. Прокси упал — сайты не грузятся, но реальный
// IP нигде не используется.
//
// Тумблеры «на выбор» есть в расширении Anon Control Panel (ext/):
// оно применяет живые настройки сразу и умеет генерировать этот файл.
// ============================================================

// --- Маршрутизация: всё через SOCKS5, DNS тоже ---
user_pref("network.proxy.type", 1);
user_pref("network.proxy.socks", "__SOCKS_HOST__");
user_pref("network.proxy.socks_port", __SOCKS_PORT__);
user_pref("network.proxy.socks_version", 5);
user_pref("network.proxy.socks_remote_dns", true);   // DNS не уходит провайдеру
user_pref("network.proxy.allow_bypass", false);      // обход прокси запрещён
user_pref("network.trr.mode", 5);                    // DoH off: DNS уже в SOCKS
user_pref("network.dns.disablePrefetch", true);      // никаких запросов мимо прокси
user_pref("network.predictor.enabled", false);
user_pref("network.predictor.enable-prefetch", false);
user_pref("network.http.speculative-parallel-limit", 0);
user_pref("browser.urlbar.speculativeConnect.enabled", false);
user_pref("network.connectivity-service.enabled", false);
user_pref("network.captive-portal-service.enabled", false);

// --- WebRTC: главная дыра утечки IP ---
// (обе строки: одна работает на стоковом Firefox, вторая — на патченном форке)
user_pref("media.peerconnection.enabled", false);
user_pref("privacy.anonmode.disable_webrtc", true);
user_pref("media.getusermedia.browser.enabled", false);

// --- Геолокация ---
user_pref("geo.enabled", false);
user_pref("geo.provider.network.url", "");
user_pref("geo.provider.use_gpsd", false);
user_pref("geo.provider.use_corelocation", false);

// --- Сопротивление фингерпринтингу ---
user_pref("privacy.resistFingerprinting", true);          // UTC, канвас-шум, общие шрифты
user_pref("privacy.resistFingerprinting.letterboxing", true);
user_pref("privacy.firstparty.isolate", true);            // изоляция хранилищ по домену
user_pref("privacy.trackingprotection.enabled", true);
user_pref("privacy.trackingprotection.socialtracking.enabled", true);
user_pref("network.cookie.cookieBehavior", 5);            // сторонние трекеры — нет
user_pref("browser.https_only_mode", true);               // http:// запрещён

// --- Локальные следы (всё в RAM, на диск не пишем) ---
user_pref("browser.cache.disk.enable", false);
user_pref("places.history.enabled", false);
user_pref("browser.pagethumbnails.capturing_disabled", true);
user_pref("browser.formfill.enable", false);
user_pref("extensions.formautofill.addresses.enabled", false);
user_pref("extensions.formautofill.creditCards.enabled", false);
user_pref("signon.rememberSignons", false);
user_pref("pdfjs.enableScripting", false);

// --- Телеметрия / отчёты / исследования ---
user_pref("toolkit.telemetry.enabled", false);
user_pref("toolkit.telemetry.unified", false);
user_pref("datareporting.healthreport.uploadEnabled", false);
user_pref("datareporting.policy.dataSubmissionPolicyBypassNotification", true);
user_pref("browser.ping-centre.telemetry", false);
user_pref("browser.newtabpage.activity-stream.feeds.telemetry", false);
user_pref("browser.newtabpage.activity-stream.telemetry", false);
user_pref("app.shield.optoutstudies.enabled", false);
user_pref("browser.discovery.enabled", false);

// --- Прочие каналы утечки ---
user_pref("dom.event.clipboardevents.enabled", false);   // сайты не видят копипаст
user_pref("media.eme.enabled", false);                   // DRM off
user_pref("gfx.font_rendering.opentype_svg.enabled", false);
user_pref("browser.safebrowsing.malware.enabled", false); // хэши сайтов не идут в Google
user_pref("browser.safebrowsing.phishing.enabled", false);
user_pref("browser.safebrowsing.downloads.enabled", false);

// --- Оптимизация (прирост зависит от железа) ---
user_pref("gfx.webrender.all", true);            // GPU-композитинг вместо CPU
user_pref("layers.gpu-process.enabled", true);
user_pref("dom.image.loading.enabled", true);    // ленивая загрузка картинок
user_pref("browser.sessionstore.interval", 60000); // писать сессию раз в минуту, а не каждые 15 с
user_pref("browser.cache.memory.capacity", 512000); // RAM-кэш 500 МБ (дисковой кэш выключен)
user_pref("media.memory_cache_max_size", 65536);
user_pref("browser.tabs.unloadOnLowMemory", true); // фоновые вкладки освобождают память

// --- Оформление: включить userChrome.css ---
user_pref("toolkit.legacyUserProfileCustomizations.stylesheets", true);

// Для сборок Nightly/Dev/ESR и нашего форка: разрешить неподписанные
// расширения (на стоковом release этот преф игнорируется).
user_pref("xpinstall.signatures.required", false);

// Обновления Firefox НЕ выключены — они тоже пойдут через прокси.
// Сайтам и JS ничего не заблокировано сверх перечисленного: браузером
// пользоваться можно как обычно.
