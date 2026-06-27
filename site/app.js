// Behavioral Signal Pipeline — showcase interactions
// ponytail: vanilla JS, no deps. Reveals, hero trace, analytics sim, rule-engine demo.

const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---- scroll reveals ---- */
const io = new IntersectionObserver(
  (entries) => {
    for (const e of entries) {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }
  },
  { threshold: 0.15, rootMargin: "0px 0px -8% 0px" }
);
document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

/* ---- nav state ---- */
const nav = document.getElementById("nav");
const onScroll = () => nav.classList.toggle("scrolled", window.scrollY > 24);
addEventListener("scroll", onScroll, { passive: true });
onScroll();

/* ---- bento cursor spotlight ---- */
document.querySelectorAll(".bento .item").forEach((item) => {
  item.addEventListener("pointermove", (e) => {
    const r = item.getBoundingClientRect();
    const core = item.querySelector(".core");
    core.style.setProperty("--mx", `${e.clientX - r.left}px`);
    core.style.setProperty("--my", `${e.clientY - r.top}px`);
  });
});

/* ---- hero signal trace ---- */
(function trace() {
  const line = document.getElementById("traceLine");
  const area = document.getElementById("traceArea");
  const head = document.getElementById("traceHead");
  if (!line) return;
  const W = 420, H = 300, N = 60;
  const pts = [];
  for (let i = 0; i < N; i++) pts.push(150);
  let t = 0;

  function step() {
    t += 1;
    pts.shift();
    // layered sines + occasional spike = behavioral "bursts"
    const base = 150 + Math.sin(t * 0.18) * 38 + Math.sin(t * 0.07) * 24;
    const spike = Math.random() > 0.9 ? (Math.random() - 0.5) * 70 : 0;
    pts.push(Math.max(20, Math.min(280, base + spike)));

    let d = "";
    pts.forEach((y, i) => {
      const x = (i / (N - 1)) * W;
      d += (i === 0 ? "M" : "L") + x.toFixed(1) + " " + y.toFixed(1) + " ";
    });
    line.setAttribute("d", d.trim());
    area.setAttribute("d", `${d}L ${W} ${H} L 0 ${H} Z`);
    const lastY = pts[pts.length - 1];
    head.setAttribute("cx", W);
    head.setAttribute("cy", lastY.toFixed(1));
  }
  step();
  if (!reduce) setInterval(step, 90);
})();

/* ---- live analytics sim ---- */
(function analytics() {
  const totalEl = document.getElementById("totalEvents");
  const deltaEl = document.getElementById("eventDelta");
  const distEl = document.getElementById("dist");
  if (!totalEl) return;

  const types = [
    { k: "scroll", w: 0.46 },
    { k: "click", w: 0.27 },
    { k: "pageview", w: 0.18 },
    { k: "exit_intent", w: 0.09 },
  ];
  const counts = { scroll: 5821, click: 3402, pageview: 2280, exit_intent: 1144 };
  let total = Object.values(counts).reduce((a, b) => a + b, 0);

  // build rows once
  distEl.innerHTML = types
    .map(
      (t) => `<div class="dist-row">
        <span class="k">${t.k}</span>
        <span class="bar"><i data-k="${t.k}"></i></span>
        <span class="v" data-v="${t.k}">0</span>
      </div>`
    )
    .join("");

  function render(delta) {
    totalEl.textContent = total.toLocaleString();
    deltaEl.textContent = `+${delta} in the last tick`;
    types.forEach((t) => {
      const pct = (counts[t.k] / total) * 100;
      distEl.querySelector(`i[data-k="${t.k}"]`).style.width = pct.toFixed(1) + "%";
      distEl.querySelector(`span[data-v="${t.k}"]`).textContent = counts[t.k].toLocaleString();
    });
  }

  function tick() {
    const delta = 6 + Math.floor(Math.random() * 22);
    for (let i = 0; i < delta; i++) {
      let r = Math.random(), acc = 0, picked = types[0].k;
      for (const t of types) { acc += t.w; if (r <= acc) { picked = t.k; break; } }
      counts[picked]++; total++;
    }
    render(delta);
  }

  render(0);
  if (!reduce) setInterval(tick, 2200);
})();

/* ---- intent segmentation (rule engine) ---- */
(function segment() {
  const sessions = document.getElementById("sessions");
  const scroll = document.getElementById("scroll");
  if (!sessions) return;

  const sessVal = document.getElementById("sessVal");
  const scrollVal = document.getElementById("scrollVal");
  const pill = document.getElementById("intentPill");
  const ring = document.getElementById("ringFill");
  const confPct = document.getElementById("confPct");
  const channelVal = document.getElementById("channelVal");
  const strengthVal = document.getElementById("strengthVal");
  const msg = document.getElementById("segMsg");

  const C = 2 * Math.PI * 25; // ring circumference

  const segOut = document.querySelector(".seg-out");

  const palette = {
    ready_to_buy: { c: "#c6f24e", label: "ready_to_buy", channel: "WhatsApp", strength: "High",
      msg: '"Your cart is waiting — free shipping ends tonight. Tap to finish up."' },
    high_intent: { c: "#f5b544", label: "high_intent", channel: "SMS", strength: "Medium",
      msg: '"Saw you eyeing this one. Want 10% off before it sells out?"' },
    browsing: { c: "#5ed0f2", label: "browsing", channel: "Email", strength: "Low",
      msg: '"Still exploring? Here\'s what most people look at next."' },
  };

  function classify(s, d) {
    if (s >= 10 && d >= 70) return "ready_to_buy";
    if (s >= 4 || d >= 50) return "high_intent";
    return "browsing";
  }

  // confidence: distance past the thresholds, bounded — mirrors how sure the rule is
  function confidence(intent, s, d) {
    if (intent === "ready_to_buy") return 0.78 + Math.min(0.2, (s - 10) * 0.015 + (d - 70) * 0.004);
    if (intent === "high_intent") return 0.6 + Math.min(0.22, (s - 4) * 0.02 + Math.max(0, d - 50) * 0.003);
    return 0.5 + Math.min(0.2, (4 - s) * 0.03 + (50 - d) * 0.002);
  }

  function update() {
    const s = +sessions.value, d = +scroll.value;
    sessVal.textContent = s;
    scrollVal.textContent = d;

    const intent = classify(s, d);
    const p = palette[intent];
    const conf = Math.max(0.4, Math.min(0.98, confidence(intent, s, d)));

    segOut.style.setProperty("--ic", p.c);
    pill.textContent = p.label;
    ring.style.strokeDashoffset = (C * (1 - conf)).toFixed(1);
    confPct.textContent = Math.round(conf * 100) + "%";

    channelVal.textContent = p.channel;
    strengthVal.textContent = p.strength;
    msg.textContent = p.msg;
  }

  ring.setAttribute("stroke-dasharray", C.toFixed(1));
  ring.setAttribute("stroke-dashoffset", C.toFixed(1));
  sessions.addEventListener("input", update);
  scroll.addEventListener("input", update);
  update();
})();
