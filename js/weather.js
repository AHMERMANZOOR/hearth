/* ============================================================
   Hearth — live weather, wind chill, and winter risk.
   Data: Open-Meteo (keyless) + NWS alerts (US only).
   ============================================================ */

(function () {
  "use strict";

  const LS_LOC = "hearth.location.v1";
  const LS_UNIT = "hearth.unit.v1";
  const LS_WEATHER = "hearth.weather.v1";
  const LS_ALERTS = "hearth.alerts.v1";

  const DEFAULT_LOC = {
    lat: 42.3601,
    lon: -71.0589,
    name: "Boston, MA",
    demo: true
  };

  let loc = DEFAULT_LOC;
  let unit = "F";
  let lastData = null;
  let toastOnce = false;

  const $ = function (id) {
    return document.getElementById(id);
  };

  /* ---------- helpers ---------- */

  function loadJSON(key) {
    try {
      return JSON.parse(localStorage.getItem(key));
    } catch (e) {
      return null;
    }
  }

  function cToF(c) {
    return (c * 9) / 5 + 32;
  }

  function kmhToMph(k) {
    return k * 0.621371;
  }

  function displayTemp(celsius) {
    return unit === "F" ? cToF(celsius) : celsius;
  }

  function fmtTempFromF(f) {
    return Math.round(unit === "F" ? f : ((f - 32) * 5) / 9) + "°";
  }

  function fmtWind(kmh) {
    return unit === "F"
      ? Math.round(kmhToMph(kmh)) + " mph"
      : Math.round(kmh) + " km/h";
  }

  function fmtTime(ts) {
    const d = new Date(ts);
    const opts = { hour: "numeric", minute: "2-digit" };
    if (d.toDateString() !== new Date().toDateString()) {
      opts.month = "short";
      opts.day = "numeric";
    }
    return d.toLocaleString([], opts);
  }

  function timeoutSignal(ms) {
    if (typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function") {
      return AbortSignal.timeout(ms);
    }
    const controller = new AbortController();
    setTimeout(function () {
      controller.abort();
    }, ms);
    return controller.signal;
  }

  function samePlace(a, b) {
    if (!a || !b) return false;
    return Math.abs(a.lat - b.lat) < 0.05 && Math.abs(a.lon - b.lon) < 0.05;
  }

  function isUS(lat, lon) {
    return lat >= 24 && lat <= 50 && lon >= -125 && lon <= -66;
  }

  /* ---------- winter risk ---------- */

  function windChillF(tempF, windMph) {
    if (tempF > 50 || windMph <= 3) return null;
    const v = Math.pow(windMph, 0.16);
    return 35.74 + 0.6215 * tempF - 35.75 * v + 0.4275 * tempF * v;
  }

  function riskFor(f) {
    if (f >= 20) {
      return {
        key: "low",
        badge: "LOW",
        label: "Low risk",
        msg: "No frostbite risk right now. Dress for the cold and keep an eye on the forecast."
      };
    }
    if (f >= 0) {
      return {
        key: "caution",
        badge: "CAUTION",
        label: "Caution",
        msg: "Cover exposed skin and limit time outside. Watch for numbness in fingers and toes."
      };
    }
    if (f >= -18) {
      return {
        key: "danger",
        badge: "DANGER",
        label: "Danger",
        msg: "Frostbite can happen in about 30 minutes. Keep skin covered and take warm-up breaks."
      };
    }
    if (f >= -37) {
      return {
        key: "severe",
        badge: "SEVERE",
        label: "Severe",
        msg: "Frostbite can happen in about 10 minutes. Stay inside if you can."
      };
    }
    return {
      key: "extreme",
      badge: "EXTREME",
      label: "Extreme",
      msg: "Frostbite can happen in about 5 minutes. Stay inside and check on neighbors."
    };
  }

  function codeInfo(code, isDay) {
    const map = {
      0: [isDay === 0 ? "🌙" : "☀️", isDay === 0 ? "Clear night" : "Clear sky"],
      1: ["🌤️", "Mostly clear"],
      2: ["⛅", "Partly cloudy"],
      3: ["☁️", "Overcast"],
      45: ["🌫️", "Fog"],
      48: ["🌫️", "Freezing fog"],
      51: ["🌦️", "Light drizzle"],
      53: ["🌦️", "Drizzle"],
      55: ["🌦️", "Heavy drizzle"],
      56: ["🌧️", "Freezing drizzle"],
      57: ["🌧️", "Freezing drizzle"],
      61: ["🌧️", "Light rain"],
      63: ["🌧️", "Rain"],
      65: ["🌧️", "Heavy rain"],
      66: ["🧊", "Freezing rain"],
      67: ["🧊", "Heavy freezing rain"],
      71: ["🌨️", "Light snow"],
      73: ["🌨️", "Snow"],
      75: ["❄️", "Heavy snow"],
      77: ["❄️", "Snow grains"],
      80: ["🌦️", "Rain showers"],
      81: ["🌦️", "Rain showers"],
      82: ["⛈️", "Heavy showers"],
      85: ["🌨️", "Snow showers"],
      86: ["❄️", "Heavy snow showers"],
      95: ["⛈️", "Thunderstorm"],
      96: ["⛈️", "Storm with hail"],
      99: ["⛈️", "Storm with hail"]
    };
    const value = map[code] || ["🌡️", "Winter weather"];
    return { icon: value[0], label: value[1] };
  }

  /* ---------- location UI ---------- */

  function applyLocUI() {
    const nameEl = $("loc-name");
    if (nameEl) nameEl.textContent = loc.name;
    const chip = $("demo-chip");
    if (chip) chip.hidden = !loc.demo;
  }

  function openPanel(open) {
    const panel = $("loc-panel");
    const btn = $("loc-btn");
    if (!panel || !btn) return;
    panel.hidden = !open;
    btn.setAttribute("aria-expanded", String(open));
    if (open) {
      const input = $("city-input");
      if (input) input.focus();
    }
  }

  function setLocation(next) {
    loc = {
      lat: Number(next.lat),
      lon: Number(next.lon),
      name: next.name || "My location",
      demo: Boolean(next.demo)
    };
    localStorage.setItem(LS_LOC, JSON.stringify(loc));
    lastData = null;
    hideAlerts();
    openPanel(false);
    applyLocUI();
    window.dispatchEvent(new CustomEvent("hearth:weather"));
    loadWeather();
    window.dispatchEvent(new CustomEvent("hearth:location", { detail: Object.assign({}, loc) }));
    if (window.Hearth && window.Hearth.toast) {
      window.Hearth.toast("Location set to " + loc.name);
    }
  }

  async function searchCity(query) {
    const results = $("city-results");
    if (!results) return;
    results.textContent = "";
    const hint = document.createElement("li");
    hint.className = "city-hint";
    hint.textContent = "Searching…";
    results.appendChild(hint);

    try {
      const url =
        "https://geocoding-api.open-meteo.com/v1/search?name=" +
        encodeURIComponent(query) +
        "&count=5&language=en&format=json";
      const res = await fetch(url, { signal: timeoutSignal(8000) });
      if (!res.ok) throw new Error("geocoding failed");
      const json = await res.json();
      const list = json.results || [];
      results.textContent = "";

      if (!list.length) {
        const empty = document.createElement("li");
        empty.className = "city-hint";
        empty.textContent = "No matches. Try a nearby larger city.";
        results.appendChild(empty);
        return;
      }

      list.forEach(function (place) {
        const li = document.createElement("li");
        const button = document.createElement("button");
        button.type = "button";
        let label = place.name;
        if (place.admin1) label += ", " + place.admin1;
        if (place.country_code && place.country_code !== "US") {
          label += " · " + place.country_code;
        }
        button.textContent = label;
        button.addEventListener("click", function () {
          setLocation({
            lat: place.latitude,
            lon: place.longitude,
            name: place.name + (place.admin1 ? ", " + place.admin1 : ""),
            demo: false
          });
        });
        li.appendChild(button);
        results.appendChild(li);
      });
    } catch (e) {
      results.textContent = "";
      const fail = document.createElement("li");
      fail.className = "city-hint";
      fail.textContent = "Search failed — check your connection.";
      results.appendChild(fail);
    }
  }

  function useMyLocation() {
    const btn = $("geo-btn");
    if (!navigator.geolocation) {
      if (window.Hearth && window.Hearth.toast) {
        window.Hearth.toast("Location is not available — search for your city.");
      }
      return;
    }
    const original = btn.textContent;
    btn.textContent = "Finding you…";
    btn.disabled = true;
    navigator.geolocation.getCurrentPosition(
      function (pos) {
        btn.textContent = original;
        btn.disabled = false;
        setLocation({
          lat: pos.coords.latitude,
          lon: pos.coords.longitude,
          name: "My location",
          demo: false
        });
      },
      function () {
        btn.textContent = original;
        btn.disabled = false;
        if (window.Hearth && window.Hearth.toast) {
          window.Hearth.toast("Couldn’t get your location — search for your city instead.");
        }
      },
      { timeout: 8000, maximumAge: 600000 }
    );
  }

  /* ---------- weather fetch ---------- */

  async function loadWeather() {
    try {
      const params = new URLSearchParams({
        latitude: String(loc.lat),
        longitude: String(loc.lon),
        current:
          "temperature_2m,apparent_temperature,wind_speed_10m,weather_code,precipitation,is_day",
        hourly:
          "temperature_2m,wind_speed_10m,precipitation,precipitation_probability,snowfall,weather_code",
        daily:
          "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",
        timezone: "auto",
        forecast_days: "7"
      });
      const res = await fetch(
        "https://api.open-meteo.com/v1/forecast?" + params.toString(),
        { signal: timeoutSignal(9000) }
      );
      if (!res.ok) throw new Error("weather request failed");
      const data = await res.json();
      lastData = { data: data, ts: Date.now(), loc: Object.assign({}, loc) };
      try {
        localStorage.setItem(LS_WEATHER, JSON.stringify(lastData));
      } catch (e) {
        /* storage may be full or blocked — not critical */
      }
      renderWeather();
      loadAlerts();
    } catch (e) {
      const cached = loadJSON(LS_WEATHER);
      if (cached && cached.data && samePlace(cached.loc, loc)) {
        lastData = cached;
        renderWeather();
        if (navigator.onLine && !toastOnce && window.Hearth && window.Hearth.toast) {
          toastOnce = true;
          window.Hearth.toast("Live weather didn’t load — showing saved conditions.");
        }
      } else {
        renderError();
      }
      showCachedAlerts();
    }
  }

  /* ---------- rendering ---------- */

  function renderWeather() {
    if (!lastData || !lastData.data) return;
    const data = lastData.data;
    const cur = data.current || {};
    if (typeof cur.temperature_2m !== "number") return;

    const tempC = cur.temperature_2m;
    const tempF = cToF(tempC);
    const windKmh = cur.wind_speed_10m || 0;
    const windMph = kmhToMph(windKmh);
    const feelsC =
      typeof cur.apparent_temperature === "number" ? cur.apparent_temperature : tempC;
    const info = codeInfo(cur.weather_code, cur.is_day);
    const wc = windChillF(tempF, windMph);
    const effectiveF = wc === null ? tempF : wc;
    const risk = riskFor(effectiveF);

    $("cur-temp").textContent = String(Math.round(displayTemp(tempC)));
    $("cur-icon").textContent = info.icon;
    $("cur-cond").textContent = info.label;
    $("cur-feels").textContent = fmtTempFromF(cToF(feelsC));
    $("cur-wind").textContent = fmtWind(windKmh);
    $("cur-updated").textContent = "Updated " + fmtTime(lastData.ts);

    const card = $("risk-card");
    card.classList.remove(
      "risk-low",
      "risk-caution",
      "risk-danger",
      "risk-severe",
      "risk-extreme",
      "risk-unknown"
    );
    card.classList.add("risk-" + risk.key);
    $("risk-badge").textContent = risk.badge;
    $("risk-level").textContent = risk.label;
    $("risk-msg").textContent = risk.msg;
    $("risk-foot").textContent =
      wc === null
        ? "Air temperature " + fmtTempFromF(tempF)
        : "Wind chill " + fmtTempFromF(effectiveF);
    const pct = Math.max(0, Math.min(100, ((40 - effectiveF) / 80) * 100));
    $("risk-marker").style.left = pct + "%";

    const daily = data.daily || {};
    const todayCode = (daily.weather_code || [])[0];
    const todayProb = (daily.precipitation_probability_max || [])[0];
    let travel = "";
    if (todayCode === 66 || todayCode === 67) {
      travel = "🧊 Freezing rain possible today";
    } else if ([71, 73, 75, 77, 85, 86].indexOf(todayCode) !== -1) {
      travel = "❄️ Snow expected today";
    } else if (typeof todayProb === "number" && todayProb >= 60) {
      travel = "🌨️ " + todayProb + "% chance of precipitation";
    }
    const travelChip = $("travel-chip");
    travelChip.hidden = !travel;
    travelChip.textContent = travel;

    renderForecast(daily);
    window.dispatchEvent(new CustomEvent("hearth:weather"));
  }

  function renderForecast(daily) {
    const strip = $("forecast-strip");
    if (!strip) return;
    strip.textContent = "";
    const times = daily.time || [];
    const codes = daily.weather_code || [];
    const highs = daily.temperature_2m_max || [];
    const lows = daily.temperature_2m_min || [];
    const probs = daily.precipitation_probability_max || [];

    times.slice(0, 7).forEach(function (date, i) {
      const day = document.createElement("div");
      day.className = "forecast-day" + (i === 0 ? " is-today" : "");

      const name = document.createElement("div");
      name.className = "fd-name";
      name.textContent =
        i === 0
          ? "Today"
          : new Date(date + "T12:00:00").toLocaleDateString([], { weekday: "short" });

      const icon = document.createElement("div");
      icon.className = "fd-ico";
      icon.textContent = codeInfo(codes[i]).icon;

      const temps = document.createElement("div");
      temps.className = "fd-temp";
      const hi = Math.round(displayTemp(highs[i]));
      const lo = Math.round(displayTemp(lows[i]));
      temps.textContent = hi + "° ";
      const low = document.createElement("span");
      low.className = "lo";
      low.textContent = "/ " + lo + "°";
      temps.appendChild(low);

      const precip = document.createElement("div");
      precip.className = "fd-precip";
      if (typeof probs[i] === "number" && probs[i] >= 30) {
        precip.textContent = probs[i] + "%";
      }

      day.append(name, icon, temps, precip);
      strip.appendChild(day);
    });
  }

  function renderError() {
    $("cur-temp").textContent = "–";
    $("cur-icon").textContent = "📡";
    $("cur-cond").textContent = "Weather unavailable";
    $("cur-feels").textContent = "—";
    $("cur-wind").textContent = "—";
    $("cur-updated").textContent = "No saved weather yet";
    $("travel-chip").hidden = true;

    const card = $("risk-card");
    card.classList.remove(
      "risk-low",
      "risk-caution",
      "risk-danger",
      "risk-severe",
      "risk-extreme",
      "risk-unknown"
    );
    card.classList.add("risk-unknown");
    $("risk-badge").textContent = "UNKNOWN";
    $("risk-level").textContent = "Conditions unknown";
    $("risk-msg").textContent =
      "We couldn’t load live weather. Your kit and first-aid tools still work offline.";
    $("risk-foot").textContent = "Try again when you’re back online.";
    $("risk-marker").style.left = "0%";

    const strip = $("forecast-strip");
    strip.textContent = "";
    const note = document.createElement("p");
    note.className = "micro-note";
    note.textContent = "No forecast available right now.";
    strip.appendChild(note);
    window.dispatchEvent(new CustomEvent("hearth:weather"));
  }

  /* ---------- alerts ---------- */

  function hideAlerts() {
    const box = $("alerts");
    if (!box) return;
    box.textContent = "";
    box.hidden = true;
  }

  function renderAlerts(list, meta) {
    const box = $("alerts");
    if (!box) return;
    box.textContent = "";
    if (!list.length) {
      box.hidden = true;
      return;
    }
    list.forEach(function (alert) {
      const banner = document.createElement("div");
      const severity = (alert.severity || "").toLowerCase();
      banner.className =
        "alert-banner" +
        (severity === "severe"
          ? " sev-severe"
          : severity === "extreme"
          ? " sev-extreme"
          : "");

      const icon = document.createElement("span");
      icon.className = "alert-ico";
      icon.textContent = "⚠️";

      const body = document.createElement("div");
      const event = document.createElement("div");
      event.className = "alert-event";
      event.textContent = alert.event || "Weather alert";
      const headline = document.createElement("div");
      headline.className = "alert-headline";
      headline.textContent =
        alert.headline ||
        (alert.description ? alert.description.slice(0, 140) : "Active weather alert");
      body.append(event, headline);

      if (meta && meta.ts) {
        const saved = document.createElement("div");
        saved.className = "alert-saved";
        saved.textContent = "Saved alert · as of " + fmtTime(meta.ts) + " — live alerts paused";
        body.appendChild(saved);
      }

      banner.append(icon, body);
      box.appendChild(banner);
    });
    box.hidden = false;
  }

  function saveAlertsCache(place, alerts) {
    try {
      localStorage.setItem(
        LS_ALERTS,
        JSON.stringify({
          ts: Date.now(),
          loc: { lat: place.lat, lon: place.lon },
          alerts: alerts
        })
      );
    } catch (e) {
      /* storage may be full or blocked — not critical */
    }
  }

  function showCachedAlerts() {
    if (!isUS(loc.lat, loc.lon)) {
      hideAlerts();
      return;
    }
    const cached = loadJSON(LS_ALERTS);
    if (
      cached &&
      Array.isArray(cached.alerts) &&
      cached.alerts.length &&
      samePlace(cached.loc, loc)
    ) {
      renderAlerts(cached.alerts, { ts: cached.ts });
    } else {
      hideAlerts();
    }
  }

  async function loadAlerts() {
    if (!isUS(loc.lat, loc.lon)) {
      hideAlerts();
      return;
    }
    try {
      const url =
        "https://api.weather.gov/alerts/active?point=" +
        loc.lat.toFixed(4) +
        "," +
        loc.lon.toFixed(4);
      const res = await fetch(url, {
        headers: { Accept: "application/geo+json" },
        signal: timeoutSignal(8000)
      });
      if (!res.ok) throw new Error("alerts request failed");
      const json = await res.json();
      const alerts = (json.features || [])
        .map(function (feature) {
          return feature.properties;
        })
        .filter(function (props) {
          return props && props.event;
        })
        .slice(0, 3);
      saveAlertsCache(loc, alerts);
      renderAlerts(alerts);
    } catch (e) {
      showCachedAlerts();
    }
  }

  /* ---------- hourly data & snapshot (for Warmth Clock / Storm Prep) ---------- */

  function localTimeToTs(str, offsetSeconds) {
    const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(str || "");
    if (!m) return NaN;
    const asUtc = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
    return asUtc - (Number(offsetSeconds) || 0) * 1000;
  }

  function buildHourly(data) {
    const h = data.hourly || {};
    const times = h.time || [];
    const out = [];
    if (!times.length) return out;
    const offset =
      typeof data.utc_offset_seconds === "number" ? data.utc_offset_seconds : 0;
    for (let i = 0; i < times.length; i++) {
      const ts = localTimeToTs(times[i], offset);
      if (!isFinite(ts)) continue;
      const tempC = h.temperature_2m ? h.temperature_2m[i] : null;
      if (typeof tempC !== "number") continue;
      const windKmh = (h.wind_speed_10m && h.wind_speed_10m[i]) || 0;
      const tempF = cToF(tempC);
      const windMph = kmhToMph(windKmh);
      const wc = windChillF(tempF, windMph);
      out.push({
        ts: ts,
        tempC: tempC,
        tempF: tempF,
        windKmh: windKmh,
        windMph: windMph,
        windChillF: wc,
        effF: wc === null ? tempF : wc,
        precipMm: (h.precipitation && h.precipitation[i]) || 0,
        prob: (h.precipitation_probability && h.precipitation_probability[i]) || 0,
        snowCm: (h.snowfall && h.snowfall[i]) || 0,
        code: (h.weather_code && h.weather_code[i]) || 0
      });
    }
    return out;
  }

  function getSnapshot() {
    if (!lastData || !lastData.data) return null;
    const d = lastData.data;
    const cur = d.current || {};
    if (typeof cur.temperature_2m !== "number") return null;
    const tempC = cur.temperature_2m;
    const tempF = cToF(tempC);
    const windKmh = cur.wind_speed_10m || 0;
    const windMph = kmhToMph(windKmh);
    const wc = windChillF(tempF, windMph);
    return {
      ts: lastData.ts,
      loc: Object.assign({}, lastData.loc || loc),
      tempC: tempC,
      tempF: tempF,
      windKmh: windKmh,
      windMph: windMph,
      windChillF: wc,
      effectiveF: wc === null ? tempF : wc,
      code: cur.weather_code,
      isDay: cur.is_day,
      hourly: buildHourly(d),
      daily: d.daily || {}
    };
  }

  /* ---------- init ---------- */

  function updateUnitBtn() {
    const btn = $("unit-toggle");
    if (!btn) return;
    btn.textContent = unit === "F" ? "°F" : "°C";
    btn.setAttribute(
      "aria-label",
      unit === "F" ? "Switch to Celsius" : "Switch to Fahrenheit"
    );
  }

  function bind() {
    const locBtn = $("loc-btn");
    if (locBtn) {
      locBtn.addEventListener("click", function () {
        const panel = $("loc-panel");
        openPanel(panel.hidden);
      });
    }

    const locForm = $("loc-form");
    if (locForm) {
      locForm.addEventListener("submit", function (event) {
        event.preventDefault();
        const input = $("city-input");
        const query = input.value.trim();
        if (query.length < 2) {
          if (window.Hearth && window.Hearth.toast) {
            window.Hearth.toast("Type a city name first.");
          }
          input.focus();
          return;
        }
        searchCity(query);
      });
    }

    const geoBtn = $("geo-btn");
    if (geoBtn) geoBtn.addEventListener("click", useMyLocation);

    const unitBtn = $("unit-toggle");
    if (unitBtn) {
      unitBtn.addEventListener("click", function () {
        unit = unit === "F" ? "C" : "F";
        localStorage.setItem(LS_UNIT, unit);
        updateUnitBtn();
        if (lastData) renderWeather();
      });
    }

    const refreshBtn = $("weather-refresh");
    if (refreshBtn) {
      refreshBtn.addEventListener("click", function () {
        refreshBtn.classList.add("is-spinning");
        loadWeather().then(function () {
          setTimeout(function () {
            refreshBtn.classList.remove("is-spinning");
          }, 400);
        });
      });
    }

    window.addEventListener("online", function () {
      if (!lastData || Date.now() - lastData.ts > 5 * 60 * 1000) {
        loadWeather();
      }
    });
  }

  function init() {
    const savedUnit = localStorage.getItem(LS_UNIT);
    if (savedUnit === "C" || savedUnit === "F") unit = savedUnit;
    updateUnitBtn();

    const savedLoc = loadJSON(LS_LOC);
    if (
      savedLoc &&
      typeof savedLoc.lat === "number" &&
      typeof savedLoc.lon === "number"
    ) {
      loc = savedLoc;
    }
    applyLocUI();

    const cached = loadJSON(LS_WEATHER);
    if (cached && cached.data && samePlace(cached.loc, loc)) {
      lastData = cached;
      renderWeather();
    }

    bind();
    loadWeather();
  }

  window.HearthWeather = {
    init: init,
    refresh: loadWeather,
    getLocation: function () {
      return Object.assign({}, loc);
    },
    getUnit: function () {
      return unit;
    },
    getSnapshot: getSnapshot,
    fmtTempF: fmtTempFromF,
    displayToF: function (value) {
      return unit === "F" ? Number(value) : (Number(value) * 9) / 5 + 32;
    },
    formatWind: fmtWind
  };
})();
