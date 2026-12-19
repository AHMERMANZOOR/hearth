/* ============================================================
   Hearth — static content and shared helpers.
   Everything here ships with the app, so it works offline.
   ============================================================ */

(function () {
  "use strict";

  function timeAgo(ts) {
    if (!ts) return "not checked yet";
    const s = Math.floor((Date.now() - ts) / 1000);
    if (s < 45) return "just now";
    const m = Math.floor(s / 60);
    if (m < 60) return m + " min ago";
    const h = Math.floor(m / 60);
    if (h < 24) return h + " hr" + (h === 1 ? "" : "s") + " ago";
    const d = Math.floor(h / 24);
    return d + " day" + (d === 1 ? "" : "s") + " ago";
  }

  function esc(value) {
    return String(value).replace(/[&<>"']/g, function (ch) {
      return {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      }[ch];
    });
  }

  window.HearthUtil = { timeAgo: timeAgo, esc: esc };

  window.HearthData = {
    kit: {
      home: {
        label: "Home",
        items: [
          { id: "home-water", label: "Water", hint: "1 gallon per person per day, for at least 3 days" },
          { id: "home-food", label: "Food", hint: "3 days of non-perishables + a manual can opener" },
          { id: "home-flashlight", label: "Flashlight", hint: "Plus extra batteries" },
          { id: "home-radio", label: "Battery or hand-crank radio", hint: "For news when the power is out" },
          { id: "home-firstaid", label: "First aid kit", hint: "Bandages, antiseptic, pain relievers" },
          { id: "home-meds", label: "Medications", hint: "At least a 7-day supply" },
          { id: "home-blankets", label: "Warm blankets or sleeping bags", hint: "One per person" },
          { id: "home-clothes", label: "Warm clothes, hats, and gloves", hint: "For everyone in the household" },
          { id: "home-charger", label: "Phone charger + power bank", hint: "Charge both before a storm" },
          { id: "home-cash", label: "Cash in small bills", hint: "Card readers may be down" },
          { id: "home-docs", label: "Important documents", hint: "Copies in a waterproof bag" },
          { id: "home-shovel", label: "Ice scraper and snow shovel", hint: "Keep one at home and one in the car" },
          { id: "home-salt", label: "Rock salt or sand", hint: "For icy steps and walkways" },
          { id: "home-co", label: "Carbon monoxide detector", hint: "Test it monthly — replace batteries yearly" },
          { id: "home-extinguisher", label: "Fire extinguisher", hint: "Check the gauge" },
          { id: "home-whistle", label: "Whistle", hint: "To signal for help if you are trapped" }
        ]
      },
      car: {
        label: "Car",
        items: [
          { id: "car-blanket", label: "Blanket or sleeping bag", hint: "Your car is your shelter if you get stuck" },
          { id: "car-clothes", label: "Extra warm clothes", hint: "Gloves, hat, boots, and socks" },
          { id: "car-flashlight", label: "Flashlight", hint: "With fresh batteries" },
          { id: "car-jumper", label: "Jumper cables", hint: "Cold weather drains batteries" },
          { id: "car-scraper", label: "Ice scraper and snow brush", hint: "Clear the whole windshield and roof" },
          { id: "car-shovel", label: "Small shovel", hint: "To dig out around the tires" },
          { id: "car-traction", label: "Sand or kitty litter", hint: "Sprinkle under tires for traction" },
          { id: "car-charger", label: "Phone charger", hint: "Keep a cable in the car" },
          { id: "car-snacks", label: "Snacks and water", hint: "Enough for everyone in the car" },
          { id: "car-firstaid", label: "First aid kit", hint: "Small kit for cuts and bumps" },
          { id: "car-flares", label: "Flares or reflective triangle", hint: "Be visible to other drivers" }
        ]
      },
      pets: {
        label: "Pets",
        items: [
          { id: "pet-food", label: "3 days of food and water", hint: "Pack bowls too" },
          { id: "pet-meds", label: "Medications", hint: "Keep a copy of the prescription" },
          { id: "pet-leash", label: "Leash, harness, or carrier", hint: "For safe travel and evacuations" },
          { id: "pet-blanket", label: "Blanket or bed", hint: "Familiar smells reduce stress" },
          { id: "pet-records", label: "Vet records and ID tag", hint: "Microchip number if your pet has one" },
          { id: "pet-litter", label: "Litter or cleanup bags", hint: "For indoor emergencies" },
          { id: "pet-toy", label: "Comfort toy", hint: "A small familiar item helps" }
        ]
      }
    },

    hazardTypes: {
      ice: { label: "Icy sidewalk", icon: "🧊", color: "#0284c7" },
      line: { label: "Downed power line", icon: "⚡", color: "#d97706" },
      hydrant: { label: "Blocked hydrant", icon: "🚒", color: "#dc2626" },
      road: { label: "Closed or unsafe road", icon: "🚧", color: "#7c3aed" },
      warming: { label: "Warming center open", icon: "🔥", color: "#16a34a" },
      help: { label: "Neighbor needs help", icon: "🆘", color: "#e11d48" }
    },

    firstAid: [
      {
        id: "hypothermia",
        icon: "🥶",
        title: "Hypothermia",
        summary:
          "Body temperature drops below 95°F. Confusion and sleepiness are warning signs — do not ignore them.",
        steps: [
          "Call 911 if the person is confused, very sleepy, or has lost consciousness.",
          "Move them indoors or somewhere dry and out of the wind.",
          "Remove wet clothing. Wrap them in blankets, a sleeping bag, or warm dry clothes. Cover the head and neck.",
          "Warm the center of the body first — chest, neck, head. Skin-to-skin contact under blankets helps.",
          "Give warm, sweet drinks only if they are awake and can swallow. Never give alcohol.",
          "Do not rub their arms or legs, and do not put them in hot water."
        ],
        call: "Confusion, slurred speech, slow breathing, or unconsciousness — call 911 now."
      },
      {
        id: "frostbite",
        icon: "❄️",
        title: "Frostbite",
        summary:
          "Skin freezes, usually on fingers, toes, ears, nose, or cheeks. It looks white or gray and feels numb.",
        steps: [
          "Get indoors as soon as possible.",
          "Soak the frozen area in warm water (99–102°F / 37–39°C) for 20–30 minutes. Do not use hot water.",
          "Do not rub the area with snow or your hands.",
          "Do not use a heating pad, stove, or fire — numb skin burns easily.",
          "Loosely wrap the area with a clean cloth. Do not pop blisters.",
          "Call 911 or get medical help if the skin stays numb, turns dark, or blisters."
        ],
        call: "Hard, waxy, or dark skin — get medical help right away."
      },
      {
        id: "carbon-monoxide",
        icon: "⚠️",
        title: "Carbon monoxide",
        summary:
          "A colorless, odorless gas from generators, grills, and cars. It can kill within minutes indoors.",
        steps: [
          "Get everyone outside into fresh air immediately. Do not stop to find the source.",
          "Call 911 from outside.",
          "Do not re-enter the building until firefighters say it is safe.",
          "Never run a generator, grill, or camp stove inside a home, garage, basement, or near a window.",
          "Know the signs: headache, dizziness, nausea, confusion, sleepiness."
        ],
        call: "Anyone with confusion, fainting, or trouble breathing — call 911."
      },
      {
        id: "falls",
        icon: "🧊",
        title: "Falls on ice",
        summary:
          "Ice causes slips and broken bones. Walk like a penguin: short steps, arms out, hands out of pockets.",
        steps: [
          "Take short, shuffling steps. Keep your hands out of your pockets.",
          "Wear boots with deep tread. Use handrails on steps.",
          "If you fall, do not rush to get up. Check for pain first.",
          "If you hit your head, call 911 — especially if you take blood thinners.",
          "If you cannot get up, call for help and keep warm."
        ],
        call: "Head injury, cannot stand, or numbness — call 911."
      },
      {
        id: "stranded",
        icon: "🚗",
        title: "Stranded in a car",
        summary:
          "If you are stuck in snow, your car is your shelter. Do not walk away in a storm.",
        steps: [
          "Stay in the car. Call 911 or roadside help and share your location.",
          "Run the engine about 10 minutes per hour for heat. Crack a window for fresh air.",
          "Clear snow from the tailpipe so carbon monoxide can escape.",
          "Turn on hazard lights. Tie something bright to the antenna or door handle.",
          "Move around to stay warm. Share blankets. Do not sleep with the engine running."
        ],
        call: "If you feel confused or very sleepy, call 911."
      },
      {
        id: "outage",
        icon: "🔌",
        title: "Power outage",
        summary:
          "Stay warm and safe. The biggest dangers are carbon monoxide and cold.",
        steps: [
          "Keep refrigerators closed. Food stays safe about 4 hours in a fridge, 48 hours in a full freezer.",
          "Use flashlights, not candles.",
          "Close doors to rooms you do not use. Put towels under doors.",
          "Never use a gas stove, oven, or grill to heat your home.",
          "Check on neighbors, especially older adults.",
          "If your home gets too cold, go to a warming center."
        ],
        call: "If your home drops below 50°F or someone is shivering uncontrollably, get help."
      }
    ]
  };
})();
