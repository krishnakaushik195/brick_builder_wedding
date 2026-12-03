(function () {
  "use strict";

  document.documentElement.classList.add("js");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (id) { return document.getElementById(id); };
  var SVGNS = "http://www.w3.org/2000/svg";

  /* ---------- Confetti: little bricks ---------- */
  var cCanvas = $("confetti"), cctx = cCanvas.getContext("2d");
  var pieces = [], cRunning = false;
  var COLORS = ["#d6312b", "#f6c21b", "#1d6fd8", "#2b9a4a", "#7b4fc4", "#fffaf0"];
  function sizeConfetti() { cCanvas.width = innerWidth; cCanvas.height = innerHeight; }
  sizeConfetti();
  addEventListener("resize", sizeConfetti);
  function confetti(count, x, y) {
    if (reduceMotion) return;
    for (var i = 0; i < count; i++) {
      pieces.push({
        x: x !== undefined ? x : Math.random() * cCanvas.width, y: y !== undefined ? y : -20,
        vx: (Math.random() - 0.5) * (x !== undefined ? 12 : 3), vy: y !== undefined ? -Math.random() * 10 - 3 : Math.random() * 2 + 1.5,
        w: Math.random() < 0.5 ? 2 : 1, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.2,
        color: COLORS[(Math.random() * COLORS.length) | 0]
      });
    }
    if (!cRunning) { cRunning = true; requestAnimationFrame(drawConfetti); }
  }
  function drawConfetti() {
    cctx.clearRect(0, 0, cCanvas.width, cCanvas.height);
    for (var i = pieces.length - 1; i >= 0; i--) {
      var p = pieces[i];
      p.vy += 0.2; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.rot += p.vr;
      if (p.y > cCanvas.height + 30) { pieces.splice(i, 1); continue; }
      var w = 9 * p.w;
      cctx.save(); cctx.translate(p.x, p.y); cctx.rotate(p.rot);
      cctx.fillStyle = p.color; cctx.fillRect(-w / 2, -4, w, 8);
      for (var s = 0; s < p.w; s++) cctx.fillRect(-w / 2 + 2 + s * 9, -7, 5, 3);
      cctx.strokeStyle = "rgba(0,0,0,.35)"; cctx.lineWidth = 1; cctx.strokeRect(-w / 2, -4, w, 8);
      cctx.restore();
    }
    if (pieces.length) requestAnimationFrame(drawConfetti);
    else { cRunning = false; cctx.clearRect(0, 0, cCanvas.width, cCanvas.height); }
  }

  /* ---------- Toy box intro ---------- */
  var intro = $("boxIntro"), opened = false;
  var behind = document.querySelectorAll(".site-header, main, .site-footer");
  function setInert(on) { behind.forEach(function (el) { el.inert = on; }); }
  function openBox() {
    if (opened) return;
    opened = true;
    intro.classList.add("is-open");
    document.body.classList.remove("is-locked");
    setInert(false);
    setTimeout(function () {
      intro.classList.add("is-gone");
      intro.dispatchEvent(new Event("intro:gone"));
      confetti(140);
    }, reduceMotion ? 0 : 1300);
  }
  $("openBox").addEventListener("click", openBox);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") openBox(); });
  if (location.hash) {
    intro.classList.add("is-open", "is-gone");
    document.body.classList.remove("is-locked");
    opened = true;
  } else {
    setInert(true);
    $("openBox").focus();
    setTimeout(openBox, 7000);
  }
  function afterIntro(fn) {
    if (intro.classList.contains("is-gone")) fn();
    else intro.addEventListener("intro:gone", fn, { once: true });
  }

  /* ---------- Reveal: bricks drop in ---------- */
  var reveals = document.querySelectorAll(".panel, .photo, .set, .drinks, .route__list li, .heart-build, .invite__card");
  reveals.forEach(function (el) { el.classList.add("reveal"); });
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("is-visible"); io.unobserve(e.target); } });
    }, { threshold: 0.12 });
    reveals.forEach(function (el, i) { el.style.transitionDelay = (i % 4) * 0.08 + "s"; io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("is-visible"); });
  }

  /* ---------- Countdown: runs down to zero once ---------- */
  var cd = { d: $("cdDays"), h: $("cdHours"), m: $("cdMins"), s: $("cdSecs") };
  function pad(n, len) { n = String(n); while (n.length < len) n = "0" + n; return n; }
  function show(total) {
    var s = Math.max(0, Math.round(total));
    cd.d.textContent = pad(Math.floor(s / 86400), 3);
    cd.h.textContent = pad(Math.floor((s % 86400) / 3600), 2);
    cd.m.textContent = pad(Math.floor((s % 3600) / 60), 2);
    cd.s.textContent = pad(s % 60, 2);
  }
  function finish() { show(0); $("cdDone").classList.add("is-shown"); }
  function runCountdown() {
    if (reduceMotion) { finish(); return; }
    var start = 6 * 86400 + 2 * 3600 + 14 * 60 + 33, dur = 2300, t0 = performance.now();
    (function frame(now) {
      var p = Math.min(1, (now - t0) / dur);
      show(start * Math.pow(1 - p, 3));
      if (p < 1) requestAnimationFrame(frame);
      else { finish(); var r = $("countdown").getBoundingClientRect(); confetti(70, r.left + r.width / 2, r.top); }
    })(t0);
  }
  show(0);
  afterIntro(function () {
    if (!("IntersectionObserver" in window)) { finish(); return; }
    var cdIO = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) { cdIO.disconnect(); runCountdown(); }
    }, { threshold: 0.6 });
    cdIO.observe($("countdown"));
  });

  /* ---------- Whose drink? ---------- */
  document.querySelectorAll(".drink").forEach(function (d) {
    d.addEventListener("click", function () {
      document.querySelectorAll(".drink").forEach(function (x) { x.setAttribute("aria-pressed", x === d); });
      $("drinkAnswer").textContent = d.getAttribute("data-owner");
    });
  });

  /* ---------- Rebuild the heart, in any order ---------- */
  // Each row of the heart split into horizontal bricks: [row, startCol, width]
  var HEART = [[0,1,2],[0,6,2],[1,0,4],[1,5,4],[2,0,5],[2,5,4],[3,0,4],[3,4,5],[4,1,4],[4,5,3],[5,2,5],[6,3,3],[7,4,1]];
  var grid = $("heartGrid"), heartBricks = [], placed = 0;
  $("heartTotal").textContent = HEART.length;
  HEART.forEach(function (b, i) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "hb";
    btn.setAttribute("aria-label", "Heart brick " + (i + 1));
    btn.style.left = (b[1] / 9 * 100) + "%";
    btn.style.top = (b[0] / 8 * 100) + "%";
    btn.style.width = "calc(" + (b[2] / 9 * 100) + "% - 2px)";
    btn.style.height = "calc(" + (100 / 8) + "% - 2px)";
    btn.style.setProperty("--w", b[2]);
    btn.addEventListener("click", function () { place(btn); });
    grid.appendChild(btn);
    heartBricks.push(btn);
  });
  function scatter() {
    placed = 0;
    $("heartCount").textContent = 0;
    $("heartDone").textContent = "";
    heartBricks.forEach(function (b) {
      b.classList.remove("is-set");
      b.disabled = false;
      var dx = (Math.random() - 0.5) * 260, dy = (Math.random() - 0.5) * 200 + 30, r = (Math.random() - 0.5) * 70;
      b.style.transform = "translate(" + dx.toFixed(0) + "px," + dy.toFixed(0) + "px) rotate(" + r.toFixed(0) + "deg)";
    });
  }
  function place(b) {
    if (b.classList.contains("is-set")) return;
    b.classList.add("is-set");
    b.disabled = true;
    placed++;
    $("heartCount").textContent = placed;
    if (placed === HEART.length) {
      $("heartDone").textContent = "Rebuilt — and not in any particular order. ❤️";
      var r = grid.getBoundingClientRect();
      confetti(110, r.left + r.width / 2, r.top + r.height / 3);
    }
  }
  $("heartAll").addEventListener("click", function () {
    var rest = heartBricks.filter(function (b) { return !b.classList.contains("is-set"); });
    rest.sort(function () { return Math.random() - 0.5; });
    rest.forEach(function (b, i) { setTimeout(function () { place(b); }, reduceMotion ? 0 : i * 140); });
  });
  $("heartScatter").addEventListener("click", scatter);
  scatter();

  /* ---------- Which knee? ---------- */
  document.querySelectorAll("[data-knee]").forEach(function (b) {
    b.addEventListener("click", function () {
      var knee = b.getAttribute("data-knee");
      $("kneeAnswer").textContent = "The " + knee + " knee it is — and then she dropped to her knees too. Laughing, hugging, saying yes. 💍";
      var r = b.getBoundingClientRect();
      confetti(70, r.left + r.width / 2, r.top);
    });
  });

  /* ---------- Build Sumatra: a brick model, step by step ---------- */
  var model = $("model"), U = 20;
  function el(name, attrs) { var n = document.createElementNS(SVGNS, name); for (var k in attrs) n.setAttribute(k, attrs[k]); return n; }
  var steps = [[], [], [], [], [], []];
  function piece(step) { var g = el("g", { "class": "piece" }); steps[step].push(g); return g; }
  function brick(step, x, y, w, h, color, studs) {
    var g = piece(step);
    if (studs !== false) for (var i = 0; i < w; i++) g.appendChild(el("rect", { x: x * U + i * U + 4, y: y - 5, width: 12, height: 6, rx: 2, fill: color, stroke: "rgba(0,0,0,.35)", "stroke-width": 1.2 }));
    g.appendChild(el("rect", { x: x * U + 0.5, y: y, width: w * U - 1, height: h, rx: 2.5, fill: color, stroke: "rgba(0,0,0,.4)", "stroke-width": 1.4 }));
    if (h > 10) g.appendChild(el("rect", { x: x * U + 2, y: y + h - 5, width: w * U - 4, height: 3, fill: "rgba(0,0,0,.14)" }));
    g.appendChild(el("rect", { x: x * U + 2, y: y + 2, width: w * U - 4, height: 2.5, fill: "rgba(255,255,255,.35)" }));
    model.appendChild(g);
    return g;
  }
  // Sky decoration (not part of the build)
  model.appendChild(el("circle", { cx: 640, cy: 230, r: 26, fill: "#ffd166" }));
  [[90, 230], [420, 210]].forEach(function (c) {
    var g = el("g", { fill: "#fff", opacity: ".9" });
    g.appendChild(el("ellipse", { cx: c[0], cy: c[1], rx: 46, ry: 14 }));
    g.appendChild(el("ellipse", { cx: c[0] + 24, cy: c[1] - 10, rx: 28, ry: 14 }));
    model.appendChild(g);
  });
  // Step 1 — baseplate & garden path
  brick(0, 0, 488, 36, 12, "#2b9a4a");
  brick(0, 13, 482, 23, 6, "#a7adb5");
  // Step 2 — plinth & fountain
  brick(1, 14, 458, 21, 24, "#d9b77e");
  brick(1, 6, 464, 7, 24, "#9aa3ad");
  brick(1, 7, 458, 5, 6, "#5fb3ff");
  brick(1, 9, 434, 1, 24, "#9aa3ad");
  brick(1, 8, 428, 3, 6, "#9aa3ad");
  var water = piece(1);
  water.appendChild(el("path", { d: "M190 426 Q160 408 150 456 M190 426 Q220 408 230 456 M190 426 Q172 400 168 456 M190 426 Q208 400 212 456", fill: "none", stroke: "#5fb3ff", "stroke-width": 3, "stroke-linecap": "round", opacity: ".85" }));
  model.appendChild(water);
  // Step 3 — timber columns and low white walls
  [15, 21, 27, 33].forEach(function (x) { [434, 410, 386, 362, 338].forEach(function (y) { brick(2, x, y, 1, 24, "#7a4a25"); }); });
  brick(2, 16, 434, 5, 24, "#fffaf0");
  brick(2, 28, 434, 5, 24, "#fffaf0");
  // Step 4 — tropical-modern roof with deep eaves
  brick(3, 12, 330, 24, 8, "#4b5563");
  brick(3, 12, 306, 24, 24, "#c4612f");
  brick(3, 14, 282, 20, 24, "#b5542a");
  brick(3, 16, 258, 16, 24, "#c4612f");
  brick(3, 18, 234, 12, 24, "#b5542a");
  brick(3, 20, 226, 8, 8, "#4b5563");
  // Step 5 — the litchi tree
  [464, 440, 416, 392].forEach(function (y) { brick(4, 2, y, 2, 24, "#7a4a25"); });
  brick(4, 0, 368, 7, 24, "#3fb05a");
  brick(4, 0, 344, 7, 24, "#2b9a4a");
  brick(4, 1, 320, 5, 24, "#3fb05a");
  brick(4, 2, 296, 3, 24, "#2b9a4a");
  var fruit = piece(4);
  [[24, 380], [66, 356], [112, 382], [44, 332], [92, 330], [70, 306], [128, 352]].forEach(function (f) {
    fruit.appendChild(el("circle", { cx: f[0], cy: f[1], r: 6, fill: "#d6312b", stroke: "rgba(0,0,0,.4)", "stroke-width": 1.2 }));
  });
  model.appendChild(fruit);
  // Step 6 — tuberoses, blue-and-yellow bunting and the couple
  var flowers = piece(5);
  [[14.5, "#fffaf0"], [15.5, "#7b4fc4"], [16.5, "#fffaf0"], [17.5, "#7b4fc4"], [18.5, "#fffaf0"], [29.5, "#fffaf0"], [30.5, "#7b4fc4"], [31.5, "#fffaf0"], [32.5, "#7b4fc4"], [33.5, "#fffaf0"]].forEach(function (f) {
    flowers.appendChild(el("rect", { x: f[0] * U - 2, y: 436, width: 4, height: 18, fill: "#2b9a4a" }));
    flowers.appendChild(el("circle", { cx: f[0] * U, cy: 432, r: 7, fill: f[1], stroke: "rgba(0,0,0,.35)", "stroke-width": 1.2 }));
  });
  model.appendChild(flowers);
  var bunting = piece(5);
  bunting.appendChild(el("path", { d: "M140 300 Q190 330 240 318", fill: "none", stroke: "#1d1d1f", "stroke-width": 1.5 }));
  [[150, 307, "#1d6fd8"], [168, 316, "#f6c21b"], [186, 321, "#1d6fd8"], [204, 322, "#f6c21b"], [222, 320, "#1d6fd8"]].forEach(function (t) {
    bunting.appendChild(el("path", { d: "M" + (t[0] - 6) + " " + t[1] + " l12 0 l-6 13 z", fill: t[2], stroke: "rgba(0,0,0,.4)", "stroke-width": 1 }));
  });
  model.appendChild(bunting);
  function person(x, body, skin, hair) {
    var g = piece(5);
    g.appendChild(el("rect", { x: x, y: 410, width: 26, height: 48, rx: 4, fill: body, stroke: "#1d1d1f", "stroke-width": 2 }));
    g.appendChild(el("rect", { x: x + 3, y: 382, width: 20, height: 24, rx: 4, fill: skin, stroke: "#1d1d1f", "stroke-width": 2 }));
    g.appendChild(el("rect", { x: x + 2, y: 378, width: 22, height: 8, rx: 3, fill: hair }));
    g.appendChild(el("circle", { cx: x + 9, cy: 394, r: 1.8, fill: "#1d1d1f" }));
    g.appendChild(el("circle", { cx: x + 17, cy: 394, r: 1.8, fill: "#1d1d1f" }));
    g.appendChild(el("path", { d: "M" + (x + 9) + " 399 q4 4 8 0", fill: "none", stroke: "#1d1d1f", "stroke-width": 1.6 }));
    model.appendChild(g);
  }
  person(436, "#7b4fc4", "#f0c59c", "#1d1d1f");
  person(470, "#fffaf0", "#d9a377", "#1d1d1f");
  var heart = piece(5);
  heart.appendChild(el("path", { d: "M468 360 c-4 -8 -14 -4 -10 4 l10 10 l10 -10 c4 -8 -6 -12 -10 -4 z", fill: "#d6312b" }));
  model.appendChild(heart);

  model.setAttribute("viewBox", "0 190 720 320");
  var stepItems = $("builderSteps").querySelectorAll("li");
  var built = 0, buildTimers = [];
  function buildStep(n) {
    steps[n].forEach(function (g, i) {
      g.style.transitionDelay = reduceMotion ? "0s" : (i * 0.09).toFixed(2) + "s";
      g.getBoundingClientRect();
      g.classList.add("is-placed");
    });
    stepItems[n].classList.add("is-done");
  }
  function updateNextBtn() {
    var btn = $("nextStep");
    btn.disabled = built >= steps.length;
    btn.textContent = built >= steps.length ? "✓ Built!" : "▶ Next step (" + (built + 1) + "/" + steps.length + ")";
  }
  function next() {
    if (built >= steps.length) return;
    buildStep(built);
    built++;
    updateNextBtn();
    if (built === steps.length) {
      var r = model.getBoundingClientRect();
      setTimeout(function () { confetti(120, r.left + r.width / 2, r.top + r.height / 3); }, reduceMotion ? 0 : 900);
    }
  }
  function buildAll() {
    buildTimers.forEach(clearTimeout); buildTimers = [];
    var startAt = built;
    for (var s = startAt; s < steps.length; s++) buildTimers.push(setTimeout(next, reduceMotion ? 0 : (s - startAt) * 900));
  }
  function resetModel() {
    buildTimers.forEach(clearTimeout); buildTimers = [];
    steps.forEach(function (st) { st.forEach(function (g) { g.style.transitionDelay = "0s"; g.classList.remove("is-placed"); }); });
    stepItems.forEach(function (li) { li.classList.remove("is-done"); });
    built = 0;
    updateNextBtn();
  }
  $("nextStep").addEventListener("click", next);
  $("buildAll").addEventListener("click", buildAll);
  $("resetModel").addEventListener("click", resetModel);
  updateNextBtn();
  // Lay the first step automatically when the builder comes into view.
  if ("IntersectionObserver" in window) {
    var mIO = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) { mIO.disconnect(); if (built === 0) next(); }
    }, { threshold: 0.4 });
    mIO.observe(model);
  } else { buildAll(); }

  /* ---------- Sports day vote ---------- */
  var votes = { yes: 7, no: 9 };
  document.querySelectorAll("#vote button").forEach(function (b) {
    b.addEventListener("click", function () {
      var v = b.getAttribute("data-v");
      document.querySelectorAll("#vote button").forEach(function (x) { x.setAttribute("aria-pressed", x === b); });
      var mine = { yes: votes.yes + (v === "yes" ? 1 : 0), no: votes.no + (v === "no" ? 1 : 0) };
      $("voteResult").textContent = "Acceptable: " + mine.yes + " · Rematch: " + mine.no + (v === "no" ? " — Team Bride appreciates you." : " — Team Groom thanks you.");
    });
  });

  /* ---------- Invitation mosaic: big temple + peacock feather ---------- */
  var C = { bg: "#2f3540", t: "#c98a4b", d: "#9c6430", k: "#f6c21b", b: "#1b3f8f", c: "#14a3a3", y: "#e0b13a", g: "#2b9a4a", s: "#7a4a25" };
  var mosaic = $("mosaic"), W = 24, H = 16, tiles = [];
  for (var row = 0; row < H; row++) {
    for (var col = 0; col < W; col++) {
      var c = C.bg;
      // Temple: kalasam, stepped vimana tiers, then a wide base with a doorway.
      if (row === 0 && col === 6) c = C.k;
      else if (row === 1 && col >= 5 && col <= 7) c = C.k;
      else if (row >= 2 && row <= 11) {
        var hw = Math.min(5, 1 + Math.floor((row - 2) / 2));
        if (Math.abs(col - 6) <= hw) c = (row % 2 === 0) ? C.t : C.d;
      } else if (row >= 12) {
        if (Math.abs(col - 6) <= 6) c = (row >= 13 && Math.abs(col - 6) <= 1) ? "#3b2418" : C.t;
      }
      // Peacock feather "eye" on the right.
      var ex = (col - 18) / 4.3, ey = (row - 7) / 6.6, e = Math.sqrt(ex * ex + ey * ey);
      if (col >= 13) {
        if (e < 0.3) c = C.b;
        else if (e < 0.52) c = C.c;
        else if (e < 0.74) c = C.y;
        else if (e < 1) c = C.g;
        if (col === 18 && row >= 13) c = C.s;
      }
      var tile = document.createElement("span");
      tile.className = "tile";
      tile.style.setProperty("--c", c);
      mosaic.appendChild(tile);
      tiles.push(tile);
    }
  }
  function buildMosaic() {
    mosaic.classList.remove("is-built");
    tiles.forEach(function (t) { t.style.transitionDelay = reduceMotion ? "0s" : (Math.random() * 1.6).toFixed(2) + "s"; });
    mosaic.getBoundingClientRect();
    mosaic.classList.add("is-built");
    var r = mosaic.getBoundingClientRect();
    setTimeout(function () { confetti(60, r.left + r.width / 2, r.top); }, reduceMotion ? 0 : 1900);
  }
  $("buildMosaic").addEventListener("click", buildMosaic);
  if ("IntersectionObserver" in window) {
    var moIO = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) { moIO.disconnect(); buildMosaic(); }
    }, { threshold: 0.5 });
    moIO.observe(mosaic);
  } else { buildMosaic(); }

  /* ---------- RSVP ---------- */
  var form = $("rsvpForm"), thanks = $("rsvpThanks");
  form.addEventListener("change", function (e) { if (e.target.name === "attend") $("teamField").hidden = e.target.value !== "yes"; });
  function setError(input, errEl, msg) {
    errEl.textContent = msg;
    if (msg) input.setAttribute("aria-invalid", "true"); else input.removeAttribute("aria-invalid");
    return !msg;
  }
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var name = $("name"), email = $("email");
    var okName = setError(name, $("nameError"), name.value.trim() ? "" : "Every builder needs a name.");
    var okEmail = setError(email, $("emailError"), /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim()) ? "" : "That email doesn't snap into place — try again?");
    if (!okName) { name.focus(); return; }
    if (!okEmail) { email.focus(); return; }
    var data = new FormData(form), coming = data.get("attend") === "yes", team = data.get("team");
    var word = (data.get("word") || "").trim() || "Unstoppable";
    $("idName").textContent = name.value.trim();
    $("idTeam").textContent = coming ? (team === "groom" ? "Team Groom — reigning champions 🏆" : "Team Bride — rematch pending 💪") : "Cheering from afar 💌";
    $("idWord").textContent = word;
    $("idCard").classList.toggle("id-card--groom", coming && team === "groom");
    $("thanksMsg").textContent = coming ? "Your brick has been added to the build. See you at Sumatra!" : "Thank you — your word goes into the slide show anyway.";
    form.hidden = true; thanks.hidden = false; thanks.focus();
    if (coming) confetti(140);
  });
  $("rsvpAgain").addEventListener("click", function () { thanks.hidden = true; form.hidden = false; $("name").focus(); });
})();
