/* ============================================================
   Hearth — neighbor check-ins (private, stored on device).
   One-tap Call / Text opens your phone or messaging app;
   nothing is sent from Hearth and nothing leaves the device.
   ============================================================ */

(function () {
  "use strict";

  const KEY = "hearth.neighbors.v1";
  const OVERDUE_MS = 24 * 60 * 60 * 1000;
  let people = [];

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
      localStorage.setItem(KEY, JSON.stringify(people));
    } catch (e) {
      /* ignore storage errors */
    }
  }

  function announce() {
    window.dispatchEvent(new CustomEvent("hearth:neighbors"));
  }

  function isOverdue(person) {
    return !person.ts || Date.now() - person.ts > OVERDUE_MS;
  }

  function phoneDigits(phone) {
    return String(phone || "").replace(/[^\d+]/g, "");
  }

  function smsHref(person) {
    const digits = phoneDigits(person.phone);
    const msg =
      "Hi " +
      person.name +
      ", checking in as the storm comes in. Do you have heat, food, water, and your medications? Do you need anything?";
    const sep = /iPad|iPhone|iPod/.test(navigator.userAgent) ? "&" : "?";
    return "sms:" + digits + sep + "body=" + encodeURIComponent(msg);
  }

  function getOverdue() {
    return people
      .filter(isOverdue)
      .slice()
      .sort(function (a, b) {
        return (a.ts || 0) - (b.ts || 0);
      })
      .map(function (person) {
        return { id: person.id, name: person.name, ts: person.ts || 0 };
      });
  }

  function render() {
    const list = document.getElementById("neighbor-list");
    if (!list) return;
    list.textContent = "";

    if (!people.length) {
      const empty = document.createElement("li");
      empty.className = "empty";
      empty.textContent =
        "No one on your list yet. Add a neighbor you can check on during a storm.";
      list.appendChild(empty);
      return;
    }

    people
      .slice()
      .sort(function (a, b) {
        return (a.ts || 0) - (b.ts || 0);
      })
      .forEach(function (person) {
        const overdue = isOverdue(person);
        const li = document.createElement("li");
        li.className = "neighbor-item" + (overdue ? " is-overdue" : "");

        const main = document.createElement("div");
        main.className = "nb-main";

        const name = document.createElement("div");
        name.className = "nb-name";
        name.textContent = person.name;
        main.appendChild(name);

        if (person.note) {
          const note = document.createElement("div");
          note.className = "nb-note";
          note.textContent = person.note;
          main.appendChild(note);
        }

        const time = document.createElement("div");
        time.className = "nb-time" + (overdue ? " stale" : "");
        time.textContent = person.ts
          ? "Last checked " + window.HearthUtil.timeAgo(person.ts)
          : "Not checked yet";
        if (overdue) {
          const flag = document.createElement("span");
          flag.className = "nb-flag";
          flag.textContent = person.ts ? "Overdue" : "Check in";
          time.appendChild(flag);
        }
        main.appendChild(time);

        const actions = document.createElement("div");
        actions.className = "nb-actions";

        const digits = phoneDigits(person.phone);
        if (digits) {
          const call = document.createElement("a");
          call.className = "btn small nb-link";
          call.href = "tel:" + digits;
          call.textContent = "📞 Call";
          call.setAttribute("aria-label", "Call " + person.name);

          const text = document.createElement("a");
          text.className = "btn small nb-link";
          text.href = smsHref(person);
          text.textContent = "💬 Text";
          text.setAttribute("aria-label", "Text " + person.name);

          actions.append(call, text);
        }

        const check = document.createElement("button");
        check.type = "button";
        check.className = "btn small" + (overdue ? " primary" : "");
        check.textContent = "Checked now";
        check.addEventListener("click", function () {
          person.ts = Date.now();
          save();
          render();
          announce();
          if (window.Hearth && window.Hearth.toast) {
            window.Hearth.toast(person.name + " checked in — nice.");
          }
        });

        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "icon-btn";
        remove.setAttribute("aria-label", "Remove " + person.name);
        remove.title = "Remove";
        remove.textContent = "✕";
        remove.addEventListener("click", function () {
          if (!window.confirm("Remove " + person.name + " from your list?")) return;
          people = people.filter(function (p) {
            return p.id !== person.id;
          });
          save();
          render();
          announce();
        });

        actions.append(check, remove);
        li.append(main, actions);
        list.appendChild(li);
      });
  }

  function init() {
    people = load();

    const form = document.getElementById("neighbor-form");
    if (!form) return;
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      const nameInput = document.getElementById("neighbor-name");
      const phoneInput = document.getElementById("neighbor-phone");
      const noteInput = document.getElementById("neighbor-note");
      const name = nameInput.value.trim();
      if (!name) return;

      people.push({
        id: "n-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6),
        name: name,
        phone: phoneInput ? phoneInput.value.trim() : "",
        note: noteInput.value.trim(),
        ts: 0
      });
      save();
      render();
      announce();
      form.reset();
      nameInput.focus();
      if (window.Hearth && window.Hearth.toast) {
        window.Hearth.toast("Added " + name + " to your check-in list.");
      }
    });

    render();
  }

  window.HearthNeighbors = {
    init: init,
    getOverdue: getOverdue,
    getSummary: function () {
      return { total: people.length, overdue: getOverdue() };
    }
  };
})();
