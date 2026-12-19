/* ============================================================
   Hearth — "Before the freeze" storm prep timeline.
   Scans the 7-day hourly forecast for dangerous wind chill,
   icing, or accumulating snow, then turns it into a short,
   timed checklist using the kit and neighbor lists.
   ============================================================ */

(function () {
  "use strict";

  const HOUR = 3600 * 1000;
  const MIN_SNOW_CM = 2.5; /* about 1 inch */
  const COLD_F = 0; /* danger threshold, matches the risk meter */
  const RAIN_CODES = [51, 53, 55, 61, 63, 65, 80, 81, 82];

  function $(id) {
    return document.getElementById(id);
  }

  function weather() {
    return window.HearthWeather || null;
  }

  function isUnitF() {
    const w = weather();
    return !w || !w.getUnit || w.getUnit() === "F";
  }

  function fmtTempUnit(f) {
    const w = weather();
    if (w && w.fmtTempF) return w.fmtTempF(f) + (w.getUnit ? w.getUnit() : "F");
    return Math.round(f) + "°F";
  }

  function fmtSnow(cm) {
    if (isUnitF()) {
      const inches = cm / 2.54;
      return (inches >= 10 ? Math.round(inches) : inches.toFixed(1)) + " in";
    }
    return (cm >= 10 ? Math.round(cm) : cm.toFixed(1)) + " cm";
  }

  function startOfDay(ts) {
    const d = new Date(ts);
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  }

  function fmtHour(ts) {
    return new Date(ts).toLocaleTimeString([], { hour: "numeric" });
  }

  function fmtDayWhen(ts, now) {
    const diff = Math.round((startOfDay(ts) - startOfDay(now)) / 86400000);
    if (diff <= 0) return "today " + fmtHour(ts);
    if (diff === 1) return "tomorrow " + fmtHour(ts);
    return (
      new Date(ts).toLocaleDateString([], { weekday: "short" }) + " " + fmtHour(ts)
    );
  }

  function fmtRange(start, end, now) {
    if (start <= now + 20 * 60 * 1000) {
      const endTxt =
        startOfDay(end) === startOfDay(now) ? fmtHour(end) : fmtDayWhen(end, now);
      return "now until about " + endTxt;
    }
    const startTxt = fmtDayWhen(start, now);
    const endTxt =
      startOfDay(end) === startOfDay(start) ? fmtHour(end) : fmtDayWhen(end, now);
    return startTxt + " – " + endTxt;
  }

  /* ---------- forecast analysis ---------- */

  function coldEvent(run) {
    let severity = "danger";
    if (run.minEffF < -37) severity = "extreme";
    else if (run.minEffF < -18) severity = "severe";
    return {
      type: "cold",
      start: run.start,
      end: run.end,
      minEffF: run.minEffF,
      severity: severity
    };
  }

  function snowEvent(run) {
    return {
      type: "snow",
      start: run.start,
      end: run.end,
      totalCm: run.totalCm,
      peakCm: run.peakCm,
      peakTs: run.peakTs
    };
  }

  function iceEvent(run) {
    return { type: "ice", start: run.start, end: run.end };
  }

  function isIce(hour) {
    if (hour.code === 56 || hour.code === 57 || hour.code === 66 || hour.code === 67) {
      return true;
    }
    return (
      hour.tempC <= 0 &&
      hour.precipMm >= 0.1 &&
      RAIN_CODES.indexOf(hour.code) !== -1
    );
  }

  function analyze(hourly) {
    const now = Date.now();
    const horizon = now + 7 * 24 * HOUR;
    const future = (hourly || []).filter(function (h) {
      return h.ts + HOUR > now && h.ts <= horizon;
    });
    const events = [];

    /* Dangerous wind chill runs (effective temp below 0°F). */
    let coldRun = null;
    future.forEach(function (h) {
      if (h.effF >= COLD_F) return;
      if (coldRun && h.ts - coldRun.lastTs <= 1.5 * HOUR) {
        coldRun.end = h.ts + HOUR;
        coldRun.lastTs = h.ts;
        if (h.effF < coldRun.minEffF) coldRun.minEffF = h.effF;
      } else {
        if (coldRun) events.push(coldEvent(coldRun));
        coldRun = {
          start: h.ts,
          end: h.ts + HOUR,
          lastTs: h.ts,
          minEffF: h.effF
        };
      }
    });
    if (coldRun) events.push(coldEvent(coldRun));

    /* Snow runs, merged across single-hour gaps. */
    let snowRun = null;
    future.forEach(function (h) {
      if (h.snowCm > 0.05) {
        if (snowRun && h.ts - snowRun.lastTs <= 2 * HOUR) {
          snowRun.end = h.ts + HOUR;
          snowRun.lastTs = h.ts;
          snowRun.totalCm += h.snowCm;
          if (h.snowCm > snowRun.peakCm) {
            snowRun.peakCm = h.snowCm;
            snowRun.peakTs = h.ts;
          }
        } else {
          if (snowRun && snowRun.totalCm >= MIN_SNOW_CM) {
            events.push(snowEvent(snowRun));
          }
          snowRun = {
            start: h.ts,
            end: h.ts + HOUR,
            lastTs: h.ts,
            totalCm: h.snowCm,
            peakCm: h.snowCm,
            peakTs: h.ts
          };
        }
      } else if (snowRun && h.ts - snowRun.lastTs > 2 * HOUR) {
        if (snowRun.totalCm >= MIN_SNOW_CM) events.push(snowEvent(snowRun));
        snowRun = null;
      }
    });
    if (snowRun && snowRun.totalCm >= MIN_SNOW_CM) {
      events.push(snowEvent(snowRun));
    }

    /* Freezing rain / freezing drizzle runs. */
    let iceRun = null;
    future.forEach(function (h) {
      if (!isIce(h)) return;
      if (iceRun && h.ts - iceRun.lastTs <= 1.5 * HOUR) {
        iceRun.end = h.ts + HOUR;
        iceRun.lastTs = h.ts;
      } else {
        if (iceRun) events.push(iceEvent(iceRun));
        iceRun = { start: h.ts, end: h.ts + HOUR, lastTs: h.ts };
      }
    });
    if (iceRun) events.push(iceEvent(iceRun));

    events.sort(function (a, b) {
      return a.start - b.start;
    });
    return events;
  }

  function eventView(ev) {
    const now = Date.now();
    const when = fmtRange(ev.start, ev.end, now);
    if (ev.type === "cold") {
      const title =
        ev.severity === "extreme"
          ? "Extreme cold"
          : ev.severity === "severe"
          ? "Severe wind chill"
          : "Dangerous wind chill";
      return {
        icon: "🥶",
        title: title + " — down to " + fmtTempUnit(ev.minEffF),
        meta: when,
        severe: ev.severity !== "danger"
      };
    }
    if (ev.type === "ice") {
      return {
        icon: "🧊",
        title: "Icy conditions — freezing rain possible",
        meta: when,
        severe: true
      };
    }
    return {
      icon: "❄️",
      title: "Snow — about " + fmtSnow(ev.totalCm),
      meta: when + " · heaviest around " + fmtHour(ev.peakTs),
      severe: ev.totalCm >= 10
    };
  }

  /* ---------- checklist ---------- */

  function buildChecklist(events, hasData) {
    const items = [];
    const kit =
      window.HearthKit && window.HearthKit.getSummary
        ? window.HearthKit.getSummary()
        : null;
    const nb =
      window.HearthNeighbors && window.HearthNeighbors.getSummary
        ? window.HearthNeighbors.getSummary()
        : null;

    const hasCold = events.some(function (e) {
      return e.type === "cold";
    });
    const hasSnowIce = events.some(function (e) {
      return e.type === "snow" || e.type === "ice";
    });

    if (hasData && events.length) {
      if (events[0].start <= Date.now() + 36 * HOUR) {
        items.push({
          icon: "🔋",
          text: "Charge phones, power banks, and any medical devices before the storm hits.",
          action: "Open kit",
          goto: "kit",
          kitTarget: "home"
        });
      }
      if (hasCold) {
        items.push({
          icon: "🧣",
          text: "Put warm layers, blankets, and a flashlight where you can find them in the dark — and check your Warmth Clock plan.",
          action: "Warmth Clock",
          goto: "home",
          scroll: "warmth-card"
        });
      }
      if (hasSnowIce) {
        items.push({
          icon: "🚗",
          text: "Stock the car — scraper, blanket, shovel, snacks — and travel before the snow or ice starts.",
          action: "Car kit",
          goto: "kit",
          kitTarget: "car"
        });
      }
    }

    if (nb && nb.overdue.length) {
      let text;
      if (nb.overdue.length === 1) {
        const first = nb.overdue[0];
        text = first.ts
          ? "Check on " +
            first.name +
            " — last checked " +
            window.HearthUtil.timeAgo(first.ts) +
            "."
          : "Check on " + first.name + " — no check-in logged yet.";
      } else {
        const names = nb.overdue
          .slice(0, 2)
          .map(function (p) {
            return p.name;
          })
          .join(", ");
        const rest = nb.overdue.length - 2;
        text =
          "Check on " +
          names +
          (rest > 0 ? " and " + rest + " more" : "") +
          " — no check-in in the last 24 hours.";
      }
      items.push({
        icon: "👥",
        text: text,
        action: "Neighbors",
        goto: "neighbors"
      });
    }

    if (kit) {
      if (kit.missing.length) {
        const labels = kit.missing.slice(0, 3).map(function (i) {
          return i.label;
        });
        items.push({
          icon: "🎒",
          text:
            kit.done +
            " of " +
            kit.total +
            " kit items packed. Start with " +
            labels.join(", ") +
            (kit.missing.length > 3 ? "…" : "") +
            ".",
          action: "Open kit",
          goto: "kit",
          kitTarget: "home"
        });
      } else if (!events.length) {
        items.push({
          icon: "✅",
          text: "Your emergency kit is fully packed — nice work. Keep it topped up.",
          action: "Review kit",
          goto: "kit",
          kitTarget: "home"
        });
      }
    }

    if (!events.length) {
      if (!nb || nb.total === 0) {
        items.push({
          icon: "👥",
          text: "Add a neighbor you’d check on during a storm — it takes ten seconds.",
          action: "Neighbors",
          goto: "neighbors"
        });
      }
      items.push({
        icon: "🕯️",
        text: "Walk through the Warmth Clock before you ever need it.",
        action: "Open",
        goto: "home",
        scroll: "warmth-card"
      });
    }

    return items.slice(0, 5);
  }

  function renderChecklist(items) {
    const list = $("prep-checklist");
    if (!list) return;
    list.textContent = "";
    items.forEach(function (item) {
      const li = document.createElement("li");
      li.className = "prep-item";

      const icon = document.createElement("span");
      icon.className = "pi-ico";
      icon.setAttribute("aria-hidden", "true");
      icon.textContent = item.icon;

      const text = document.createElement("span");
      text.className = "pi-text";
      text.textContent = item.text;

      li.append(icon, text);

      if (item.action && item.goto) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn small";
        btn.textContent = item.action;
        btn.dataset.goto = item.goto;
        if (item.scroll) btn.dataset.scroll = item.scroll;
        if (item.kitTarget) btn.dataset.kitTarget = item.kitTarget;
        li.appendChild(btn);
      }

      list.appendChild(li);
    });
  }

  /* ---------- render ---------- */

  function update() {
    const sub = $("prep-sub");
    const badge = $("prep-badge");
    const eventsList = $("prep-events");
    const foot = $("prep-foot");

    const w = weather();
    const snap = w && w.getSnapshot ? w.getSnapshot() : null;
    const hourly = snap ? snap.hourly : [];
    const hasData = Boolean(snap && hourly.length);
    const place =
      snap && snap.loc && snap.loc.name ? snap.loc.name : "your area";

    const events = hasData ? analyze(hourly) : [];
    const changeNote =
      "Based on the hourly forecast from Open-Meteo. Conditions can change — check back before you travel.";

    if (eventsList) {
      eventsList.textContent = "";
      eventsList.hidden = !events.length;
      events.slice(0, 3).forEach(function (ev) {
        const view = eventView(ev);
        const li = document.createElement("li");
        li.className = "prep-event" + (view.severe ? " is-severe" : "");

        const icon = document.createElement("span");
        icon.className = "pe-ico";
        icon.setAttribute("aria-hidden", "true");
        icon.textContent = view.icon;

        const body = document.createElement("div");
        body.className = "pe-body";
        const title = document.createElement("div");
        title.className = "pe-title";
        title.textContent = view.title;
        const meta = document.createElement("div");
        meta.className = "pe-meta";
        meta.textContent = view.meta;
        body.append(title, meta);

        li.append(icon, body);
        eventsList.appendChild(li);
      });
    }

    if (!hasData) {
      if (badge) {
        badge.textContent = "No data";
        badge.className = "prep-badge muted";
      }
      if (sub) {
        sub.textContent =
          "No hourly forecast saved yet. Connect once and the 7-day outlook is saved for offline — meanwhile, use the checklist below.";
      }
      if (foot) foot.textContent = "";
    } else if (!events.length) {
      if (badge) {
        badge.textContent = "All clear";
        badge.className = "prep-badge calm";
      }
      if (sub) {
        sub.textContent =
          "No dangerous wind chill, icing, or accumulating snow expected in " +
          place +
          " over the next 7 days.";
      }
      if (foot) foot.textContent = changeNote;
    } else {
      const soon = events[0].start <= Date.now() + 24 * HOUR;
      if (badge) {
        badge.textContent = soon ? "Prep now" : "Heads up";
        badge.className = "prep-badge " + (soon ? "now" : "watch");
      }
      if (sub) {
        sub.textContent =
          "What’s coming to " + place + ", and what to do before it hits.";
      }
      if (foot) {
        foot.textContent =
          events.length > 3
            ? "Showing the first 3 of " +
              events.length +
              " events in the next 7 days. " +
              changeNote
            : changeNote;
      }
    }

    renderChecklist(buildChecklist(events, hasData));
  }

  function init() {
    update();
    window.addEventListener("hearth:weather", update);
    window.addEventListener("hearth:kit", update);
    window.addEventListener("hearth:neighbors", update);
  }

  window.HearthPrep = { init: init };
})();
