# Hearth — Winter Emergency Companion

**Live winter risk, a power-outage Warmth Clock, a storm prep timeline, an
emergency kit, offline first aid, and a community hazard map — built to keep
working when the storm knocks out your connection.**

A [Hackstead: Winterfest](https://hackstead.devpost.com/) project for the
**Winter Emergency Services** theme. No framework, no build step, no API keys:
plain HTML/CSS/JavaScript, installable as a Progressive Web App.

![Hearth home screen](screenshots/home.jpeg)

## What it does

| | Feature |
|---|---|
| 🏠 | **Storm dashboard** — live local conditions, 7-day forecast, and city search (Boston is the demo location until you pick yours). |
| 🌡️ | **Winter Risk Meter** — turns wind chill into a plain-language risk level with frostbite timing ("Frostbite can happen in about 30 minutes"). |
| ⚠️ | **US weather alerts** — active alerts from the National Weather Service shown as banners; the last saved alerts are shown, clearly marked as saved, when a live check can't run. |
| 🕯️ | **Warmth Clock** — estimates how long your home stays above 60°F, 50°F, and 40°F if the heat goes out, using the hourly outdoor forecast, your indoor temperature, and your home type — with what to do at each stage. |
| 🧊 | **Before the freeze** — scans the next 7 days of hourly forecast for dangerous wind chill, freezing rain, and accumulating snow, then turns them into a timed checklist using your kit gaps and overdue neighbors. |
| 🎒 | **Emergency kit builder** — checklists for home, car, and pets with progress saved on your device and a printable list. |
| 🩹 | **First aid & safety cards** — hypothermia, frostbite, carbon monoxide, falls on ice, stranded in a car, power outage. Big steps for stressful moments. |
| 🗺️ | **Community hazard map** — report ice, downed lines, blocked hydrants, closed roads, warming centers, or a neighbor who needs help. Map plus an offline-friendly list. |
| 👥 | **Neighbor check-ins** — a private, on-device list of people to check on, with optional phone numbers, one-tap **Call / Text** links, "last checked" timestamps, and a flag for anyone not checked in for 24 hours. |
| 🚨 | **Emergency mode** — a full-screen, dark, giant-button screen: Call 911, Warmth Clock, First aid, Warming places (a saved offline list), My kit, Report hazard. Works offline. |
| 📴 | **Offline-first** — the app shell, kit, first aid, Warmth Clock, storm prep, and saved reports work with no connection; weather and alerts fall back to the last saved data. |
| 📲 | **Installable PWA** — install prompt in supported browsers, plus a short "Add to Home Screen" hint on iOS Safari. |
| ♿ | **Accessible** — keyboard-friendly tabs, visible focus, 44px+ targets, high contrast, ARIA live regions, reduced-motion support, plain-language copy. |

## Screenshots

| Warmth Clock | Before the freeze |
|---|---|
| ![Warmth Clock](screenshots/warmth.jpeg) | ![Storm prep timeline](screenshots/prep.jpeg) |

| Neighbor check-ins | Emergency mode |
|---|---|
| ![Neighbor check-ins](screenshots/neighbors.jpeg) | ![Emergency mode](screenshots/emergency.jpeg) |

| Warming places (offline list) | Community hazard map |
|---|---|
| ![Warming places in emergency mode](screenshots/emergency-warming.jpeg) | ![Hazard map](screenshots/map.jpeg) |

| Emergency kit | First aid |
|---|---|
| ![Kit checklist](screenshots/kit.jpeg) | ![First aid cards](screenshots/firstaid.jpeg) |

## Demo video

[![Hearth demo video — title card](demo/hearth-demo-poster.jpg)](demo/hearth-demo.mp4)

**▶ [Watch the 95-second narrated demo (1080p, captioned)](demo/hearth-demo.mp4)**

Recorded from the real app at 1920×1080, 30 fps, with voiceover, on-screen
captions, and a progress bar:

| Time | Beat |
|---|---|
| 0:00–0:08 | Title card and overview |
| 0:09–0:15 | Live conditions, Winter Risk Meter, and 7-day forecast |
| 0:16–0:27 | Warmth Clock — drag indoor temperature, try an older home |
| 0:28–0:45 | Before the freeze checklist → Neighbor check-ins → “Checked now” |
| 0:46–0:53 | Emergency kit — check off Food, switch to Pets |
| 0:54–1:01 | First aid — open the Hypothermia steps |
| 1:02–1:08 | Hazard map — zoom out, tour the pins, add an “Icy sidewalk” report |
| 1:09–1:19 | Emergency mode → Warming places → exit |
| 1:20–1:27 | Go offline and reload — cached forecast with the offline banner |
| 1:27–1:35 | Closing card |

Captions are also available as a subtitle file:
[hearth-demo-captions.srt](demo/hearth-demo-captions.srt). Reports, kit items,
and check-ins shown are demo data stored only on the device.

## Try it without a phone

### Run it locally

From this workspace, a local server may already be running at
**<http://localhost:8123>**. To start it yourself:

```bash
cd hearth
python3 -m http.server 8123
# then open http://localhost:8123
```

> Use the local server (or any HTTPS host) rather than double-clicking
> `index.html`. Service workers — which power offline mode — only run on
> `http://localhost` or HTTPS.

### Test in a desktop browser

1. Open <http://localhost:8123> in Chrome, Edge, or Firefox.
2. **Phone-sized view:** press `F12` (DevTools), then `Ctrl+Shift+M` to toggle
   device mode and pick "iPhone 12 Pro" or "Pixel 7". (You can also just drag the
   window narrow — the layout adapts below 720px.)
3. **Offline test:** in DevTools → **Network** tab, set throttling to
   **Offline**, then reload. The app still loads, first aid, kit, the Warmth
   Clock, and the storm prep checklist still work, and Home keeps showing the
   last saved weather and saved alerts with their timestamps. Without DevTools,
   stop the local server and reload — the service worker still serves the app.
4. **Demo flow:** Home → drag the Warmth Clock slider and switch home types →
   search a city → check items in Kit → open First aid → Map → "Report a
   hazard" → add a warming center → Neighbors → add someone with a phone →
   Emergency button → Warming places → Exit.

### What to look at first

- **Home:** live temperature, "Feels like", wind, the colour-coded risk card,
  and the 7-day forecast. Tap **Boston, MA ▾** to search your city or use your
  location. The `↻` button retries weather.
- **Risk card:** changes colour and message with wind chill. Thresholds follow
  NWS wind-chill guidance (see below).
- **Warmth Clock:** drag **Inside right now**, switch **Apartment / House /
  Older house**, and watch the big countdown and the three 60° / 50° / 40°
  stages update. The °F/°C toggle in the header converts everything. Your
  choices are saved on the device. **Warming places** jumps to the map.
- **Before the freeze:** shows **All clear**, **Heads up** (first event more
  than 24 hours away), or **Prep now** (within 24 hours), lists the next
  events with times, and gives a short checklist whose buttons jump to the
  right kit tab, the neighbor list, or the Warmth Clock. During a calm week it
  still points out gaps in your kit and neighbors who haven't been checked on.
- **Kit:** check items and watch the ring fill; progress survives reloads.
  **Print list** prints just the checklist.
- **First aid:** tap a card to expand the steps.
- **Map:** drag the map, then **Report a hazard** to drop a pin at the map
  centre. "Example" badges mark the three demo reports.
- **Neighbors:** add a name, optional phone and note. The **Call** and **Text**
  buttons open your phone or messaging app — Hearth never sends anything
  itself. Anyone with no check-in in the last 24 hours gets an **Overdue**
  flag, and the prep checklist calls them out.
- **Emergency:** the red button in the header opens the full-screen mode;
  **Warmth places** opens the offline list of saved warming centers, and
  **Warmth Clock** returns to the dashboard with the slider focused. `Esc`
  steps back, then closes the overlay.
- **Install hint:** in Chrome/Edge you may see a small "Install Hearth" banner;
  on iOS Safari it explains Share → Add to Home Screen. "Not now" remembers
  your choice.

### Deploy a working link (free, GitHub Pages)

All paths are relative, so the app works from any static host or subfolder.

1. Create a public GitHub repository (for example `hearth`).
2. Push the **contents of the `hearth/` folder** to the repo root on `main`.
3. Repo **Settings → Pages → Source: Deploy from a branch**, branch `main`,
   folder `/ (root)` → **Save**.
4. After a minute it is live at `https://<your-username>.github.io/hearth/`.
5. Open it on a phone and use the browser menu to **Install app** / **Add to
   Home Screen** — it launches full-screen like a native app.

No environment variables, keys, or build steps.

## Tech stack

- **No framework, no bundler.** Plain HTML, CSS, and classic deferred scripts.
  Each feature is a small IIFE that exposes one global (`HearthWeather`,
  `HearthKit`, `HearthFirstAid`, `HearthHazards`, `HearthNeighbors`,
  `HearthWarmth`, `HearthPrep`); `app.js` wires tabs, emergency mode, the
  install hint, offline banner, and the service worker. Modules stay in sync
  through `hearth:weather`, `hearth:kit`, and `hearth:neighbors` events on
  `window`.
- **Leaflet 1.9.4** (CDN) + **OpenStreetMap** tiles for the map.
- **Open-Meteo** forecast (current, hourly, daily) and geocoding APIs — free,
  keyless, CORS-enabled.
- **National Weather Service** alerts API (`api.weather.gov`, US only) — free,
  keyless.
- **localStorage** for everything personal; **service worker + web manifest**
  for offline and installability.
- Icons generated locally (SVG + PNG via Python/PIL). System fonts only, so
  text renders offline.

```
hearth/
├── index.html              # single page; five tab panels + emergency overlay
├── css/style.css           # design tokens, responsive layout, print styles
├── js/
│   ├── data.js             # kit items, first-aid content, hazard types, helpers
│   ├── weather.js          # forecast, hourly series, geocoding, wind chill, risk, alerts
│   ├── kit.js              # checklist + progress ring + localStorage
│   ├── firstaid.js         # renders the first-aid cards
│   ├── hazards.js          # Leaflet map, report form, list, demo seeds
│   ├── neighbors.js        # neighbor check-in list, Call/Text links, overdue flag
│   ├── warmth.js           # Warmth Clock cooling estimate
│   ├── prep.js             # 7-day storm event scan + timed checklist
│   └── app.js              # tabs, emergency mode, install hint, offline banner, SW
├── sw.js                   # service worker (cache version: hearth-v8)
├── manifest.webmanifest    # PWA manifest
├── icons/                  # icon.svg, icon-192.png, icon-512.png
├── screenshots/            # README images
├── LICENSE                 # MIT
└── README.md
```

### Offline behaviour

- **Precached:** `index.html`, CSS, all JS modules, manifest, icons.
- **Same-origin assets:** cache-first with a background update.
- **Navigations:** network-first, falling back to the cached `index.html`.
- **Leaflet CDN files:** stale-while-revalidate.
- **Weather / alerts / map tiles:** always network. The last good forecast —
  including its hourly series, which powers the Warmth Clock and Before the
  freeze — is kept in `localStorage` and shown with its timestamp when a
  request fails. Saved alerts are kept separately and rendered with
  "Saved alert · as of …" when live alerts can't be fetched. The hazard list
  still works when tiles can't load.
- **Updating a deployment:** edits to cached files only reach returning
  visitors after the service worker updates — bump `CACHE` in `sw.js`
  (`hearth-v8` → `hearth-v9`) whenever you ship changes.

### Local data keys

`hearth.location.v1`, `hearth.unit.v1`, `hearth.weather.v1`,
`hearth.alerts.v1`, `hearth.kit.v1`, `hearth.hazards.v1`,
`hearth.hazards.seeded.v1`, `hearth.neighbors.v1`, `hearth.warmth.v1`,
`hearth.install.dismissed.v1`.
Nothing is sent anywhere except the keyless weather/alert lookups; kit,
neighbors (including phone numbers), reports, and settings never leave the
device. Call and Text buttons are ordinary `tel:` / `sms:` links that hand off
to your own phone or messaging app.

### Winter risk thresholds

Computed with the NWS wind-chill formula when the air temperature is at or
below 50°F and wind is above 3 mph (otherwise air temperature is used):

| Effective temperature | Level | Guidance |
|---|---|---|
| ≥ 20°F | Low | Normal winter precautions |
| 0 to 20°F | Caution | Cover skin, limit time outside |
| −18 to 0°F | Danger | Frostbite possible in ~30 minutes |
| −37 to −18°F | Severe | Frostbite in ~10 minutes |
| < −37°F | Extreme | Frostbite in ~5 minutes — stay inside |

### Warmth Clock model

A deliberately simple first-order (Newton) cooling estimate, not a building
simulation:

- Indoor temperature cools toward the outdoor temperature each hour:
  `T_next = T_out + (T_in − T_out) · e^(−1/τ)`, using the next 120 hours of
  hourly outdoor temperatures (the last available hour is held beyond the
  forecast; with no saved forecast it assumes a typical 20°F winter day).
- Time constants: **Apartment 15 h**, **House 11 h**, **Older house 7.5 h**.
- Starting indoor temperature: slider from 45–75°F (7–24°C), default 68°F.
- It reports the estimated time to reach 60°F, 50°F, and 40°F, with the big
  countdown showing the 50°F mark ("over 5 days" if not reached within the
  120-hour horizon).
- Real homes vary with sunlight, wind, insulation, occupants, open doors, and
  plumbing. Use it to start thinking early — never run a generator, grill, or
  stove indoors, and head to a warming place if you can.

### Before the freeze triggers

Scans the next 7 days of hourly forecast from Open-Meteo:

- **Cold:** effective temperature (wind chill when applicable, otherwise air
  temperature) below 0°F. Labelled severe below −18°F and extreme below −37°F.
- **Ice:** freezing drizzle/rain weather codes, or rain/showers with
  precipitation ≥ 0.1 mm at or below 0°C.
- **Snow:** accumulating snowfall totaling at least 2.5 cm (about 1 inch);
  short gaps up to two hours are merged into one event.
- Events within the next 24 hours set the badge to **Prep now**; later events
  set it to **Heads up**; no events shows **All clear**; no hourly data saved
  shows **No data**. Up to three events are listed and the checklist is capped
  at five items. Forecasts change — check back before you travel.

## Accuracy, safety, and limits

- First-aid cards are **general educational information, not medical advice**.
  In an emergency, call 911. Content follows widely published Red Cross / CDC /
  NWS guidance; verify against local emergency guidance before relying on it.
- Risk levels, wind-chill timing, the Warmth Clock, and storm-prep triggers are
  approximations based on a single weather model and simple formulas; local
  conditions and individual homes vary.
- **Prototype limits:** community reports and neighbor check-ins are stored only
  on the device — there is no shared backend yet. Demo reports are labeled
  "Example". Warming centers are user-reported. Map tiles require internet.
  NWS alerts cover the US only. Call/Text links depend on a phone or messaging
  app being available. Install prompts vary by browser: Firefox and desktop
  Safari don't show one, and iOS Safari requires Share → Add to Home Screen.
- **Next steps:** a real backend with moderation for community reports,
  municipal open data for warming centers and road closures, web push for
  warnings, Spanish translation, a dedicated responder mode, shared household
  check-ins, and offline vector tiles.

## Credits

Weather and geocoding by [Open-Meteo](https://open-meteo.com/); alerts by the
[National Weather Service](https://www.weather.gov/documentation/services-web-api);
map tiles © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors,
rendered with [Leaflet](https://leafletjs.com/).

MIT licensed — see [LICENSE](LICENSE).
