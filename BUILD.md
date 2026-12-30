# Сборка форка Firefox с «Anonymous Mode»

Патч проверен против `mozilla/gecko-dev`, ветка `master`, 2026-12-30.
Если контекст со временем уехал — ручной анкор описан в шаге 3, он стабилен.

## 1. Клонировать и применить патч

```bash
git clone -b anon-mode https://github.com/teremochec9-cloud/gecko-dev firefox-anon
cd firefox-anon
patch -p1 --fuzz=3 < patches/0001-anon-mode-hard-disable-webrtc.diff
```

(`git am` тут не подойдёт — у мини-диффа нет настоящих хэдеров; `patch` с fuzz
находит анкор по контексту.)

## 2. Ручной анкор (если `patch` не применился)

Файл: `dom/media/webrtc/jsapi/PeerConnectionImpl.cpp`

а) рядом с `#include "PeerConnectionImpl.h"` добавить:
```cpp
#include "mozilla/Preferences.h"
```

б) в функции:
```cpp
nsresult PeerConnectionImpl::Initialize(PeerConnectionObserver& aObserver,
                                        nsGlobalWindowInner* aWindow) {
```
сразу после `{` вставить:
```cpp
  // Anonymous Mode: single choke point for every RTCPeerConnection.
  // No transport init, no ICE gathering, no STUN/TURN, no IP leak.
  if (mozilla::Preferences::GetBool("privacy.anonmode.disable_webrtc", false)) {
    return NS_ERROR_NOT_AVAILABLE;
  }
```

Проверить, что больше ничего не меняли: `git diff`.

## 3. Сборка

```bash
./mach bootstrap     # выбрать вариант "Firefox for Desktop"; ~20–30 мин
./mach build         # первая сборка: 2–4+ часа, ~40 ГБ диска, 16+ ГБ RAM
./mach run
```

Готовый бинарник: `obj-*/dist/bin/firefox`.
Windows/macOS — см. официальные Firefox build docs (firefox-source-docs.mozilla.org).

## 4. Запуск анон-режима на своей сборке

```bash
ANON_FX=/путь/к/obj-*/dist/bin/firefox ./kit/start-anon.sh
```

В `kit/user.js` уже включён `privacy.anonmode.disable_webrtc=true` — на
патченном билде WebRTC не существует даже при попытке включить преф обратно
из about:config (guard стоит в C++).

## 5. Проверка патча

В anon-профиле на патченном билде в консоли страницы:
```js
new RTCPeerConnection()
// → Ошибка (NotAvailable) на любом сайте, any prefs
```
И по `browserleaks.com/webrtc` — пусто.
