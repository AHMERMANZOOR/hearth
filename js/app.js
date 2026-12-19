/* ============================================================
   Hearth — tabs, emergency mode, install hint, offline banner,
   and PWA hookup.
   ============================================================ */

(function () {
  "use strict";

  const $ = function (id) {
    return document.getElementById(id);
  };

  window.Hearth = window.Hearth || {};
  let toastTimer = null;
  let lastFocus = null;

  window.Hearth.toast = function (message) {
    const toast = $("toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("show");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toast.classList.remove("show");
    }, 3400);
  };

  function tabButtons() {
    return Array.prototype.slice.call(document.querySelectorAll('[role="tab"]'));
  }

  function showTab(name, options) {
    options = options || {};
    const tabs = tabButtons();
    const valid = tabs.map(function (tab) {
      return tab.dataset.tab;
    });
    if (valid.indexOf(name) === -1) name = "home";

    tabs.forEach(function (tab) {
      const active = tab.dataset.tab === name;
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
    });

    const panels = document.querySelectorAll(".tab-panel");
    Array.prototype.forEach.call(panels, function (panel) {
      panel.hidden = panel.id !== "panel-" + name;
    });

    if (name === "map" && window.HearthHazards) {
      window.HearthHazards.onShow();
    }

    try {
      history.replaceState(null, "", "#" + name);
    } catch (e) {
      /* ignore */
    }

    if (options.focus) {
      const target = $("tab-" + name);
      if (target) target.focus();
    }
  }

  function initTabs() {
    const tabs = tabButtons();
    tabs.forEach(function (tab, index) {
      tab.addEventListener("click", function () {
        showTab(tab.dataset.tab);
      });
      tab.addEventListener("keydown", function (event) {
        if (
          event.key !== "ArrowRight" &&
          event.key !== "ArrowLeft" &&
          event.key !== "Home" &&
          event.key !== "End"
        ) {
          return;
        }
        event.preventDefault();
        let next;
        if (event.key === "Home") {
          next = tabs[0];
        } else if (event.key === "End") {
          next = tabs[tabs.length - 1];
        } else {
          const direction = event.key === "ArrowRight" ? 1 : -1;
          next = tabs[(index + direction + tabs.length) % tabs.length];
        }
        showTab(next.dataset.tab, { focus: true });
      });
    });

    const initial = (location.hash || "").replace("#", "");
    const valid = tabs.map(function (tab) {
      return tab.dataset.tab;
    });
    showTab(valid.indexOf(initial) !== -1 ? initial : "home");

    window.addEventListener("hashchange", function () {
      const name = (location.hash || "").replace("#", "");
      const names = tabButtons().map(function (tab) {
        return tab.dataset.tab;
      });
      if (names.indexOf(name) !== -1) showTab(name);
    });
  }

  /* ---------- emergency mode ---------- */

  function showBlackoutHome() {
    const home = $("blackout-home");
    const panel = $("blackout-warming");
    const overlay = $("blackout");
    if (home) home.hidden = false;
    if (panel) panel.hidden = true;
    if (overlay) overlay.setAttribute("aria-labelledby", "blackout-title");
  }

  function openBlackout() {
    const overlay = $("blackout");
    if (!overlay || !overlay.hidden) return;
    lastFocus = document.activeElement;
    showBlackoutHome();
    overlay.hidden = false;
    document.body.classList.add("no-scroll");
    const close = $("blackout-close");
    if (close) close.focus();
  }

  function closeBlackout() {
    const overlay = $("blackout");
    if (!overlay || overlay.hidden) return;
    overlay.hidden = true;
    document.body.classList.remove("no-scroll");
    showBlackoutHome();
    if (lastFocus && typeof lastFocus.focus === "function") {
      lastFocus.focus();
    }
  }

  function renderWarmingList() {
    const list = $("blackout-warming-list");
    const locEl = $("blackout-warming-loc");
    if (!list) return;
    list.textContent = "";

    const loc =
      window.HearthWeather && window.HearthWeather.getLocation
        ? window.HearthWeather.getLocation()
        : { name: "" };
    const places =
      window.HearthHazards && window.HearthHazards.getWarmingPlaces
        ? window.HearthHazards.getWarmingPlaces()
        : [];

    if (locEl) {
      locEl.textContent = places.length
        ? places.length +
          " saved " +
          (places.length === 1 ? "place" : "places") +
          (loc.name ? " · " + loc.name : "")
        : loc.name || "Saved on this device";
    }

    if (!places.length) {
      const li = document.createElement("li");
      li.className = "bo-warming-empty";
      li.textContent =
        "No warming places saved yet. Open the map and add one with “Warming center open”. This list works offline — map tiles need internet.";
      list.appendChild(li);
      return;
    }

    places.forEach(function (place) {
      const li = document.createElement("li");
      const icon = document.createElement("span");
      icon.className = "bow-ico";
      icon.setAttribute("aria-hidden", "true");
      icon.textContent = "🔥";
      const body = document.createElement("div");
      const note = document.createElement("div");
      note.className = "bow-note";
      note.textContent = place.note || "Warming center open";
      const meta = document.createElement("div");
      meta.className = "bow-meta";
      meta.textContent =
        "Reported " +
        window.HearthUtil.timeAgo(place.ts) +
        (place.demo ? " · Example" : "");
      body.append(note, meta);
      li.append(icon, body);
      list.appendChild(li);
    });
  }

  function openWarmingPanel() {
    const home = $("blackout-home");
    const panel = $("blackout-warming");
    const overlay = $("blackout");
    if (!home || !panel) return;
    renderWarmingList();
    home.hidden = true;
    panel.hidden = false;
    if (overlay) overlay.setAttribute("aria-labelledby", "bo-warming-title");
    panel.focus();
  }

  function backToBlackoutHome() {
    const home = $("blackout-home");
    const panel = $("blackout-warming");
    if (home) home.hidden = false;
    if (panel) panel.hidden = true;
    const btn = $("bo-warming");
    if (btn) btn.focus();
  }

  function openWarmthFromBlackout() {
    closeBlackout();
    showTab("home");
    const card = $("warmth-card");
    if (!card) return;
    window.setTimeout(function () {
      card.scrollIntoView({ behavior: "smooth", block: "start" });
      const slider = $("warmth-indoor");
      if (slider) slider.focus({ preventScroll: true });
    }, 60);
  }

  function initBlackout() {
    const open = $("emergency-open");
    if (open) open.addEventListener("click", openBlackout);

    const quick = $("quick-blackout");
    if (quick) quick.addEventListener("click", openBlackout);

    const close = $("blackout-close");
    if (close) close.addEventListener("click", closeBlackout);

    const warming = $("bo-warming");
    if (warming) warming.addEventListener("click", openWarmingPanel);

    const warmingBack = $("bo-warming-back");
    if (warmingBack) warmingBack.addEventListener("click", backToBlackoutHome);

    const warmth = $("bo-warmth");
    if (warmth) warmth.addEventListener("click", openWarmthFromBlackout);

    const overlay = $("blackout");
    if (!overlay) return;
    overlay.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        const panel = $("blackout-warming");
        if (panel && !panel.hidden) {
          backToBlackoutHome();
        } else {
          closeBlackout();
        }
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = Array.prototype.slice
        .call(
          overlay.querySelectorAll(
            'a[href], button:not([disabled]), [tabindex="-1"]'
          )
        )
        .filter(function (el) {
          return el.offsetParent !== null;
        });
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });
  }

  /* ---------- offline banner ---------- */

  function initOffline() {
    function update() {
      const offline = !navigator.onLine;
      const banner = $("offline-banner");
      if (banner) banner.hidden = !offline;
      if (offline && !sessionStorage.getItem("hearth.offline-tip")) {
        sessionStorage.setItem("hearth.offline-tip", "1");
        window.Hearth.toast("You’re offline — saved kit and first aid still work.");
      }
    }
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    update();
  }

  /* ---------- install hint ---------- */

  function initInstall() {
    const banner = $("install-banner");
    if (!banner) return;
    const KEY = "hearth.install.dismissed.v1";
    const standalone =
      (window.matchMedia &&
        window.matchMedia("(display-mode: standalone)").matches) ||
      navigator.standalone === true;
    if (standalone) return;
    try {
      if (localStorage.getItem(KEY) === "1") return;
    } catch (e) {
      /* ignore */
    }

    const text = $("install-text");
    const btn = $("install-btn");
    const dismiss = $("install-dismiss");
    let deferredPrompt = null;

    function hide() {
      banner.hidden = true;
    }

    function persistDismiss() {
      try {
        localStorage.setItem(KEY, "1");
      } catch (e) {
        /* ignore */
      }
    }

    if (dismiss) {
      dismiss.addEventListener("click", function () {
        persistDismiss();
        hide();
      });
    }

    if (btn) {
      btn.addEventListener("click", function () {
        if (!deferredPrompt) return;
        const promptEvent = deferredPrompt;
        deferredPrompt = null;
        promptEvent.prompt();
        if (promptEvent.userChoice && promptEvent.userChoice.then) {
          promptEvent.userChoice
            .then(function (choice) {
              if (choice && choice.outcome === "accepted") persistDismiss();
              hide();
            })
            .catch(function () {
              hide();
            });
        }
      });
    }

    window.addEventListener("beforeinstallprompt", function (event) {
      event.preventDefault();
      deferredPrompt = event;
      if (text) {
        text.textContent =
          "Install Hearth on this device — full screen and ready offline.";
      }
      if (btn) btn.hidden = false;
      banner.hidden = false;
    });

    window.addEventListener("appinstalled", function () {
      persistDismiss();
      hide();
      window.Hearth.toast("Hearth installed — it opens full screen like an app.");
    });

    const ua = navigator.userAgent || "";
    const isIOS =
      /iPad|iPhone|iPod/.test(ua) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const isSafari = /safari/i.test(ua) && !/chrome|crios|fxios|android/i.test(ua);
    if (isIOS && isSafari) {
      if (text) {
        text.textContent =
          "Install Hearth: tap the Share button, then “Add to Home Screen”.";
      }
      if (btn) btn.hidden = true;
      banner.hidden = false;
    }
  }

  /* ---------- service worker ---------- */

  function initSW() {
    const status = $("sw-status");
    if (!("serviceWorker" in navigator) || !/^https?:$/.test(location.protocol)) {
      if (status) status.textContent = "Offline caching needs the local server";
      return;
    }
    navigator.serviceWorker
      .register("sw.js")
      .then(function () {
        if (status) status.textContent = "Offline ready ✓";
      })
      .catch(function () {
        if (status) status.textContent = "Offline mode unavailable";
      });
  }

  /* ---------- boot ---------- */

  document.addEventListener("DOMContentLoaded", function () {
    /* Modules first, tabs last: opening the page on #map needs the
       hazard reports loaded before the map tab asks for its view. */
    if (window.HearthWeather) window.HearthWeather.init();
    if (window.HearthKit) window.HearthKit.init();
    if (window.HearthFirstAid) window.HearthFirstAid.init();
    if (window.HearthHazards) window.HearthHazards.init();
    if (window.HearthNeighbors) window.HearthNeighbors.init();
    if (window.HearthWarmth) window.HearthWarmth.init();
    if (window.HearthPrep) window.HearthPrep.init();

    initTabs();
    initBlackout();
    initOffline();
    initInstall();
    initSW();

    const year = $("year");
    if (year) year.textContent = String(new Date().getFullYear());

    document.addEventListener("click", function (event) {
      const target = event.target.closest("[data-goto]");
      if (!target) return;
      closeBlackout();
      showTab(target.dataset.goto);
      if (target.dataset.kitTarget) {
        const seg = document.querySelector(
          '[data-kit-cat="' + target.dataset.kitTarget + '"]'
        );
        if (seg) seg.click();
      }
      const scrollId = target.dataset.scroll;
      const scrollEl = scrollId ? document.getElementById(scrollId) : null;
      if (scrollEl) {
        window.setTimeout(function () {
          scrollEl.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 40);
      } else {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });
  });
})();
