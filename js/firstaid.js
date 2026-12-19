/* ============================================================
   Hearth — offline first-aid and safety cards.
   ============================================================ */

(function () {
  "use strict";

  function init() {
    const list = document.getElementById("firstaid-list");
    if (!list) return;
    list.textContent = "";

    window.HearthData.firstAid.forEach(function (card) {
      const details = document.createElement("details");
      details.className = "fa-card";

      const summary = document.createElement("summary");
      const icon = document.createElement("span");
      icon.className = "fa-ico";
      icon.setAttribute("aria-hidden", "true");
      icon.textContent = card.icon;
      const title = document.createElement("span");
      title.textContent = card.title;
      const chevron = document.createElement("span");
      chevron.className = "fa-chev";
      chevron.setAttribute("aria-hidden", "true");
      chevron.textContent = "▾";
      summary.append(icon, title, chevron);

      const body = document.createElement("div");
      body.className = "fa-body";

      const description = document.createElement("p");
      description.className = "fa-summary";
      description.textContent = card.summary;

      const steps = document.createElement("ol");
      steps.className = "fa-steps";
      card.steps.forEach(function (step) {
        const li = document.createElement("li");
        li.textContent = step;
        steps.appendChild(li);
      });

      const call = document.createElement("p");
      call.className = "fa-call";
      const strong = document.createElement("strong");
      strong.textContent = "Emergency signs: ";
      call.append(strong, document.createTextNode(card.call));

      body.append(description, steps, call);
      details.append(summary, body);
      list.appendChild(details);
    });
  }

  window.HearthFirstAid = { init: init };
})();
