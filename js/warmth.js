/* ============================================================
   Hearth — Warmth Clock.
   Estimates how long a home stays above key temperatures when
   the heat goes out, using a simple first-order heat-loss model
   and the hourly outdoor forecast (or cached weather offline).
   It is a rough estimate, not a promise.
   ============================================================ */

(function () {
  "use strict";

  const KEY = "hearth.warmth.v1";
  const TARGETS = [60, 50, 40];
  const HOMES = {
    apartment: { label: "Apartment", tau: 15 },
    house: { label: "House", tau: 11 },
    older: { label: "Older house", tau: 7.5 }
  };
  const STAGE_INFO = {
    60: {
      color: "#ca8a04",
      text: "Put on layers and close off rooms you don’t use."
    },
    50: {
      color: "#ea580c",
      text: "Pipes can freeze and health risk rises — layer up and consider a warming place."
    },
    40: {
      color: "#dc2626",
      text: "Go to a warming place if you can — don’t wait."
    }
  };
  const FALLBACK_OUTDOOR_F = 20;
  const HORIZON_H = 120;

  let indoorF = 68;
  let homeType = "house";

  function $(id) {
    return document.getElementById(id);
  }

  function weather() {
    return window.HearthWeather || null;
  }

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY));
      if (saved && typeof saved.indoorF === "number" && isFinite(saved.indoorF)) {
        indoorF = Math.min(75, Math.max(45, saved.indoorF));
      }
      if (saved && HOMES[saved.home]) homeType = saved.home;
    } catch (e) {
      /* ignore */
    }
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({ indoorF: indoorF, home: homeType }));
    } catch (e) {
      /* ignore */
    }
  }

  function unitLabel() {
    return weather() && weather().getUnit ? weather().getUnit() : "F";
  }

  function fmtTempUnit(f) {
    if (weather() && weather().fmtTempF) {
      return weather().fmtTempF(f) + unitLabel();
    }
    return Math.round(f) + "°F";
  }

  function startOfDay(ts) {
    const d = new Date(ts);
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  }

  function fmtClock(ts) {
    const now = Date.now();
    const d = new Date(ts);
    const time = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    const diff = Math.round((startOfDay(ts) - startOfDay(now)) / 86400000);
    if (diff === 0) return time;
    if (diff === 1) return "tomorrow " + time;
    return d.toLocaleDateString([], { weekday: "short" }) + " " + time;
  }

  function fmtDuration(hours) {
    if (hours == null) return "—";
    if (hours < 0.25) return "under 15 min";
    if (hours < 1) return Math.max(5, Math.round((hours * 60) / 5) * 5) + " min";
    if (hours >= HORIZON_H) return "over 5 days";
    const totalMin = Math.round((hours * 60) / 10) * 10;
    let h = Math.floor(totalMin / 60);
    const m = totalMin % 60;
    if (h >= 24) {
      const d = Math.floor(h / 24);
      const rh = h % 24;
      return d + " day" + (d === 1 ? "" : "s") + (rh ? " " + rh + " hr" : "");
    }
    return h + " hr" + (m ? " " + m + " min" : "");
  }

  /* Outdoor temperature for each of the next HORIZON_H hours.
     Uses the hourly forecast when available, otherwise holds the
     current outdoor temperature steady. */
  function buildSeries(hourly, outdoorNowF) {
    const now = Date.now();
    const future = (hourly || []).filter(function (h) {
      return h.ts >= now - 30 * 60 * 1000;
    });
    const series = [];
    for (let k = 0; k < HORIZON_H; k++) {
      const target = now + k * 3600000;
      let best = null;
      let bestDiff = Infinity;
      for (let i = 0; i < future.length; i++) {
        const diff = Math.abs(future[i].ts - target);
        if (diff < bestDiff) {
          bestDiff = diff;
          best = future[i];
        }
      }
      if (best && bestDiff <= 90 * 60 * 1000) {
        series.push(best.tempF);
      } else {
        series.push(series.length ? series[series.length - 1] : outdoorNowF);
      }
    }
    return series;
  }

  /* Integrate Newton's law of cooling hour by hour. Returns, for each
     target temperature, the hours until the indoor temperature reaches
     it (0 if already at/below, null if not within 5 days). */
  function estimateReach(startF, tau, outdoorNowF, hourly) {
    const series = buildSeries(hourly, outdoorNowF);
    const result = {};
    let tin = startF;
    let elapsed = 0;
    TARGETS.forEach(function (target) {
      if (startF <= target) result[target] = 0;
    });
    while (elapsed < HORIZON_H) {
      const tout = series[Math.min(Math.floor(elapsed), HORIZON_H - 1)];
      TARGETS.forEach(function (target) {
        if (result[target] !== undefined) return;
        if (tin <= target) {
          result[target] = elapsed;
          return;
        }
        if (tout >= target) return; /* can't fall below the outdoor temperature */
        const need = tau * Math.log((tin - tout) / (target - tout));
        if (need >= 0 && need <= 1) result[target] = elapsed + need;
      });
      tin = tout + (tin - tout) * Math.exp(-1 / tau);
      elapsed += 1;
    }
    TARGETS.forEach(function (target) {
      if (result[target] === undefined) result[target] = null;
    });
    return result;
  }

  function update() {
    const w = weather();
    const snap = w && w.getSnapshot ? w.getSnapshot() : null;
    const outdoorF = snap ? snap.tempF : FALLBACK_OUTDOOR_F;
    const hourly = snap ? snap.hourly : [];
    const tau = HOMES[homeType].tau;
    const unit = unitLabel();

    const outside = $("warmth-outside");
    if (outside) {
      if (snap) {
        const ageMin = Math.round((Date.now() - snap.ts) / 60000);
        outside.textContent =
          "Outside " +
          fmtTempUnit(outdoorF) +
          (ageMin > 20 ? " · saved " + fmtClock(snap.ts) : " · live");
      } else {
        outside.textContent = "Outside —";
      }
    }

    const slider = $("warmth-indoor");
    if (slider) {
      if (unit === "F") {
        slider.min = "45";
        slider.max = "75";
        slider.step = "1";
        slider.value = String(Math.round(indoorF));
      } else {
        slider.min = "7";
        slider.max = "24";
        slider.step = "1";
        slider.value = String(Math.round(((indoorF - 32) * 5) / 9));
      }
    }
    const indoorVal = $("warmth-indoor-val");
    if (indoorVal) indoorVal.textContent = fmtTempUnit(indoorF);

    const typeButtons = document.querySelectorAll("[data-wt]");
    Array.prototype.forEach.call(typeButtons, function (btn) {
      const active = btn.dataset.wt === homeType;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    const times = estimateReach(indoorF, tau, outdoorF, hourly);
    const t50 = times[50];

    const big = $("warmth-big");
    const bigLabel = $("warmth-big-label");
    const note = $("warmth-note");

    if (big) {
      if (indoorF <= 50) {
        big.textContent = "Now";
        if (bigLabel) {
          bigLabel.textContent =
            "Your home is at or below " +
            fmtTempUnit(50) +
            " — bundle up and head somewhere warm.";
        }
        if (note) {
          note.textContent =
            "Check on anyone with you, and call 911 if someone is confused, very sleepy, or shivering uncontrollably.";
        }
      } else if (t50 === null) {
        big.textContent = "5+ days";
        if (bigLabel) {
          bigLabel.textContent =
            "Your home is likely to stay above " +
            fmtTempUnit(50) +
            " for at least 5 days at these temperatures.";
        }
        if (note) {
          note.textContent = snap
            ? "Outdoor air stays fairly mild in the 5-day outlook."
            : "Uses a typical " +
              fmtTempUnit(FALLBACK_OUTDOOR_F) +
              " winter day — connect once for a local estimate.";
        }
      } else {
        big.textContent = "≈ " + fmtDuration(t50);
        if (bigLabel) {
          bigLabel.textContent =
            "until your home reaches " +
            fmtTempUnit(50) +
            (t50 > 0.25
              ? " · about " + fmtClock(Date.now() + t50 * 3600000)
              : "");
        }
        if (note) {
          note.textContent = snap
            ? "Starts at " +
              fmtTempUnit(indoorF) +
              " inside and " +
              fmtTempUnit(outdoorF) +
              " outside, using the hourly forecast."
            : "No weather loaded yet, so this uses a typical " +
              fmtTempUnit(FALLBACK_OUTDOOR_F) +
              " winter day.";
        }
      }
    }

    const stages = $("warmth-stages");
    if (stages) {
      stages.textContent = "";
      TARGETS.forEach(function (target) {
        const info = STAGE_INFO[target];
        const li = document.createElement("li");
        li.className = "warmth-stage";
        li.style.setProperty("--stage", info.color);

        const dot = document.createElement("span");
        dot.className = "ws-dot";
        dot.setAttribute("aria-hidden", "true");

        const body = document.createElement("div");
        body.className = "ws-body";

        const head = document.createElement("div");
        head.className = "ws-head";
        const title = document.createElement("strong");
        title.textContent = fmtTempUnit(target);
        const when = document.createElement("span");
        when.className = "ws-time";
        const t = times[target];
        if (indoorF <= target) {
          when.textContent = "at or below this now";
          li.classList.add("is-now");
        } else if (t === null) {
          when.textContent = "won’t reach this in 5 days";
          li.classList.add("is-safe");
        } else if (t < 0.02) {
          when.textContent = "now";
        } else {
          when.textContent =
            "in ≈ " +
            fmtDuration(t) +
            " · " +
            fmtClock(Date.now() + t * 3600000);
        }
        head.append(title, when);

        const desc = document.createElement("p");
        desc.className = "ws-text";
        desc.textContent = info.text;

        body.append(head, desc);
        li.append(dot, body);
        stages.appendChild(li);
      });
    }
  }

  function bind() {
    const slider = $("warmth-indoor");
    if (slider) {
      slider.addEventListener("input", function () {
        const w = weather();
        indoorF =
          w && w.displayToF ? w.displayToF(slider.value) : Number(slider.value);
        save();
        update();
      });
    }

    const typeButtons = document.querySelectorAll("[data-wt]");
    Array.prototype.forEach.call(typeButtons, function (btn) {
      btn.addEventListener("click", function () {
        if (!HOMES[btn.dataset.wt]) return;
        homeType = btn.dataset.wt;
        save();
        update();
      });
    });

    window.addEventListener("hearth:weather", update);
  }

  function init() {
    load();
    bind();
    update();
  }

  window.HearthWarmth = { init: init };
})();
