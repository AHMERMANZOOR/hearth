/* ============================================================
   Hearth — emergency kit checklist (saved on this device).
   ============================================================ */

(function () {
  "use strict";

  const KEY = "hearth.kit.v1";
  const data = window.HearthData.kit;
  let checked = {};
  let category = "home";

  function load() {
    try {
      const value = JSON.parse(localStorage.getItem(KEY));
      return value && typeof value === "object" ? value : {};
    } catch (e) {
      return {};
    }
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(checked));
    } catch (e) {
      /* storage may be unavailable — progress just won't persist */
    }
  }

  function allItems() {
    return Object.keys(data).reduce(function (acc, key) {
      return acc.concat(data[key].items);
    }, []);
  }

  function renderSeg() {
    const buttons = document.querySelectorAll("[data-kit-cat]");
    Array.prototype.forEach.call(buttons, function (button) {
      const active = button.dataset.kitCat === category;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });
  }

  function renderProgress() {
    const items = allItems();
    const done = items.filter(function (item) {
      return Boolean(checked[item.id]);
    }).length;
    const pct = items.length ? Math.round((done / items.length) * 100) : 0;
    const circumference = 339.292;
    const bar = document.getElementById("ring-bar");
    if (bar) {
      bar.style.strokeDashoffset = String(circumference * (1 - pct / 100));
    }
    const label = document.getElementById("kit-pct");
    if (label) label.textContent = pct + "%";
    const sr = document.getElementById("kit-progress-text");
    if (sr) {
      sr.textContent = done + " of " + items.length + " items packed (" + pct + "%).";
    }
  }

  function getSummary() {
    const all = [];
    Object.keys(data).forEach(function (key) {
      data[key].items.forEach(function (item) {
        all.push({
          id: item.id,
          label: item.label,
          category: key,
          categoryLabel: data[key].label,
          done: Boolean(checked[item.id])
        });
      });
    });
    const missing = all.filter(function (item) {
      return !item.done;
    });
    const done = all.length - missing.length;
    return {
      done: done,
      total: all.length,
      pct: all.length ? Math.round((done / all.length) * 100) : 0,
      missing: missing
    };
  }

  function announce() {
    window.dispatchEvent(new CustomEvent("hearth:kit"));
  }

  function renderList() {
    const list = document.getElementById("kit-list");
    if (!list) return;
    list.textContent = "";

    data[category].items.forEach(function (item) {
      const label = document.createElement("label");
      label.className = "kit-item" + (checked[item.id] ? " done" : "");

      const input = document.createElement("input");
      input.type = "checkbox";
      input.checked = Boolean(checked[item.id]);
      input.setAttribute("aria-label", item.label);

      const text = document.createElement("span");
      const title = document.createElement("span");
      title.className = "k-title";
      title.textContent = item.label;
      const hint = document.createElement("span");
      hint.className = "k-hint";
      hint.textContent = item.hint;
      text.append(title, hint);

      input.addEventListener("change", function () {
        if (input.checked) {
          checked[item.id] = true;
        } else {
          delete checked[item.id];
        }
        save();
        label.classList.toggle("done", input.checked);
        renderProgress();
        announce();
      });

      label.append(input, text);
      list.appendChild(label);
    });
  }

  function render() {
    renderSeg();
    renderList();
    renderProgress();
  }

  function init() {
    checked = load();

    const buttons = document.querySelectorAll("[data-kit-cat]");
    Array.prototype.forEach.call(buttons, function (button) {
      button.addEventListener("click", function () {
        category = button.dataset.kitCat;
        render();
      });
    });

    const print = document.getElementById("kit-print");
    if (print) {
      print.addEventListener("click", function () {
        window.print();
      });
    }

    const reset = document.getElementById("kit-reset");
    if (reset) {
      reset.addEventListener("click", function () {
        if (!window.confirm("Clear all checked items and start fresh?")) return;
        checked = {};
        save();
        render();
        announce();
        if (window.Hearth && window.Hearth.toast) {
          window.Hearth.toast("Kit reset — start fresh.");
        }
      });
    }

    render();
  }

  window.HearthKit = { init: init, getSummary: getSummary };
})();
