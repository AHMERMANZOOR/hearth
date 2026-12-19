/* ============================================================
   Hearth — community hazard map.
   Prototype: reports live in localStorage. Map tiles need
   internet; the report list always works offline.
   ============================================================ */

(function () {
  "use strict";

  const KEY = "hearth.hazards.v1";
  const SEED_FLAG = "hearth.hazards.seeded.v1";
  const $ = function (id) {
    return document.getElementById(id);
  };

  let reports = [];
  let map = null;
  let mapFailed = false;
  const markers = new Map();

  function load() {
    try {
      const value = JSON.parse(localStorage.getItem(KEY));
      return Array.isArray(value) ? value : [];
    } catch (e) {
      return [];
    }
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(reports));
    } catch (e) {
      /* ignore storage errors */
    }
  }

  function getLoc() {
    if (window.HearthWeather && window.HearthWeather.getLocation) {
      return window.HearthWeather.getLocation();
    }
    try {
      const saved = JSON.parse(localStorage.getItem("hearth.location.v1"));
      if (saved && typeof saved.lat === "number") return saved;
    } catch (e) {
      /* ignore */
    }
    return { lat: 42.3601, lon: -71.0589, name: "Boston, MA" };
  }

  function seed(loc) {
    const now = Date.now();
    return [
      {
        id: "demo-ice",
        type: "ice",
        note: "Sheet ice on the sidewalk near the corner. Walk on the grass.",
        lat: loc.lat + 0.012,
        lng: loc.lon - 0.016,
        ts: now - 42 * 60 * 1000,
        demo: true
      },
      {
        id: "demo-line",
        type: "line",
        note: "Power line down across the road. Keep back and call the utility.",
        lat: loc.lat - 0.014,
        lng: loc.lon + 0.014,
        ts: now - 95 * 60 * 1000,
        demo: true
      },
      {
        id: "demo-warming",
        type: "warming",
        note: "Community library is open as a warming center until 9 PM.",
        lat: loc.lat + 0.004,
        lng: loc.lon + 0.022,
        ts: now - 150 * 60 * 1000,
        demo: true
      }
    ];
  }

  function buildOptions() {
    const select = $("report-type");
    if (!select) return;
    Object.keys(window.HearthData.hazardTypes).forEach(function (key) {
      const type = window.HearthData.hazardTypes[key];
      const option = document.createElement("option");
      option.value = key;
      option.textContent = type.icon + " " + type.label;
      select.appendChild(option);
    });
  }

  function addMarker(report) {
    if (!map || markers.has(report.id)) return;
    const type =
      window.HearthData.hazardTypes[report.type] || {
        label: "Hazard",
        icon: "⚠️",
        color: "#64748b"
      };
    const icon = window.L.divIcon({
      className: "hazard-pin-wrap",
      html:
        '<span class="hazard-pin" style="--pin:' +
        type.color +
        '">' +
        type.icon +
        "</span>",
      iconSize: [34, 34],
      iconAnchor: [17, 17],
      popupAnchor: [0, -18]
    });
    const marker = window.L.marker([report.lat, report.lng], {
      icon: icon,
      title: type.label
    }).addTo(map);
    const popup =
      "<strong>" +
      window.HearthUtil.esc(type.label) +
      "</strong>" +
      (report.note ? "<br>" + window.HearthUtil.esc(report.note) : "") +
      (report.demo ? "<br><em>Example report</em>" : "");
    marker.bindPopup(popup);
    markers.set(report.id, marker);
  }

  function renderList() {
    const list = $("hazard-list");
    if (!list) return;
    list.textContent = "";

    if (!reports.length) {
      const empty = document.createElement("li");
      empty.className = "empty";
      empty.textContent =
        "No reports yet. Add the first hazard to warn your neighbors.";
      list.appendChild(empty);
      return;
    }

    reports
      .slice()
      .sort(function (a, b) {
        return b.ts - a.ts;
      })
      .forEach(function (report) {
        const type =
          window.HearthData.hazardTypes[report.type] || {
            label: "Hazard",
            icon: "⚠️",
            color: "#64748b"
          };
        const li = document.createElement("li");
        li.className = "hazard-item";

        const icon = document.createElement("span");
        icon.className = "hz-ico";
        icon.style.setProperty("--hcolor", type.color);
        icon.setAttribute("aria-hidden", "true");
        icon.textContent = type.icon;

        const main = document.createElement("div");
        main.className = "hz-main";

        const heading = document.createElement("div");
        heading.className = "hz-type";
        heading.textContent = type.label;
        if (report.demo) {
          const badge = document.createElement("span");
          badge.className = "badge-demo";
          badge.textContent = "Example";
          heading.appendChild(badge);
        }
        main.appendChild(heading);

        if (report.note) {
          const note = document.createElement("p");
          note.className = "hz-note";
          note.textContent = report.note;
          main.appendChild(note);
        }

        const meta = document.createElement("div");
        meta.className = "hz-meta";
        meta.textContent = window.HearthUtil.timeAgo(report.ts);
        main.appendChild(meta);

        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "icon-btn";
        remove.setAttribute("aria-label", "Remove report");
        remove.title = "Remove report";
        remove.textContent = "✕";
        remove.addEventListener("click", function () {
          if (!window.confirm("Remove this report?")) return;
          reports = reports.filter(function (r) {
            return r.id !== report.id;
          });
          save();
          if (map && markers.has(report.id)) {
            map.removeLayer(markers.get(report.id));
          }
          markers.delete(report.id);
          renderList();
          if (window.Hearth && window.Hearth.toast) {
            window.Hearth.toast("Report removed.");
          }
        });

        li.append(icon, main, remove);
        list.appendChild(li);
      });
  }

  function initMap(loc) {
    const element = $("map");
    if (!element || map || mapFailed) return;
    if (typeof window.L === "undefined") {
      mapFailed = true;
      element.classList.add("map-fallback");
      element.textContent =
        "The map library could not load. Community reports are listed below.";
      return;
    }
    try {
      map = window.L.map(element, { scrollWheelZoom: false }).setView(
        [loc.lat, loc.lon],
        13
      );
      window.L
        .tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19,
          attribution:
            '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        })
        .addTo(map);
    } catch (e) {
      map = null;
      mapFailed = true;
      element.classList.add("map-fallback");
      element.textContent =
        "The map could not start. Community reports are listed below.";
      return;
    }
    reports.forEach(addMarker);

    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(function () {
        if (map) map.invalidateSize();
      });
      observer.observe(element);
    }
  }

  function updateOfflineUI() {
    const note = $("map-offline-note");
    if (note) note.hidden = navigator.onLine;
  }

  function bind() {
    const open = $("report-open");
    const form = $("report-form");
    const cancel = $("report-cancel");
    const select = $("report-type");
    const note = $("report-note");

    if (open && form) {
      open.addEventListener("click", function () {
        form.hidden = !form.hidden;
        if (!form.hidden) {
          select.focus();
          form.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
      });
    }

    if (cancel && form) {
      cancel.addEventListener("click", function () {
        form.hidden = true;
      });
    }

    if (form) {
      form.addEventListener("submit", function (event) {
        event.preventDefault();
        const loc = getLoc();
        let lat = loc.lat;
        let lng = loc.lon;
        if (map) {
          const center = map.getCenter();
          lat = center.lat;
          lng = center.lng;
        }
        const report = {
          id: "r-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6),
          type: select.value || "ice",
          note: note.value.trim(),
          lat: lat,
          lng: lng,
          ts: Date.now(),
          demo: false
        };
        reports.push(report);
        save();
        addMarker(report);
        renderList();
        form.reset();
        form.hidden = true;
        if (window.Hearth && window.Hearth.toast) {
          window.Hearth.toast("Report added — thanks for warning neighbors.");
        }
      });
    }

    window.addEventListener("hearth:location", function (event) {
      if (map) map.setView([event.detail.lat, event.detail.lng], 13);
    });
    window.addEventListener("online", updateOfflineUI);
    window.addEventListener("offline", updateOfflineUI);
  }

  function init() {
    reports = load();
    const loc = getLoc();

    if (!localStorage.getItem(SEED_FLAG)) {
      if (!reports.length) {
        reports = seed(loc);
        save();
      }
      try {
        localStorage.setItem(SEED_FLAG, "1");
      } catch (e) {
        /* ignore */
      }
    }

    buildOptions();
    renderList();
    bind();
    updateOfflineUI();

    /* If the map was already created before init finished, sync markers. */
    if (map) reports.forEach(addMarker);
  }

  function onShow() {
    /* Build the map only once its tab is visible, so Leaflet
       measures the real container size. */
    if (!map && !mapFailed) initMap(getLoc());
    if (map) {
      reports.forEach(addMarker);
      map.invalidateSize();
      setTimeout(function () {
        if (map) map.invalidateSize();
      }, 200);
    }
  }

  function getWarmingPlaces() {
    return reports
      .filter(function (report) {
        return report.type === "warming";
      })
      .slice()
      .sort(function (a, b) {
        return b.ts - a.ts;
      })
      .map(function (report) {
        return Object.assign({}, report);
      });
  }

  window.HearthHazards = {
    init: init,
    onShow: onShow,
    getWarmingPlaces: getWarmingPlaces
  };
})();
