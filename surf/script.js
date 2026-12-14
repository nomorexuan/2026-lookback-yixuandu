const stage = document.querySelector("#surf-stage");
const cards = [...document.querySelectorAll(".surf-card")];
const label = document.querySelector("#surf-label");
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
const returnStateKey = "tlb-return-view";
const restoreRequested = new URLSearchParams(location.search).has("restore");
/* 阶段色：颜色在 data/site.js 的 phases 里，按 month + year 对上。
   同一个项目在 timeline / surf / archive 三页用的是同一个颜色。 */
const phases = (window.LOOKBACK && window.LOOKBACK.phases) || [];
function phaseOf(entry) {
  return phases.find(function (p) {
    return p.month === entry.month && p.year === entry.year;
  }) || null;
}

/* 标签统一来自 data/site.js —— 改内容只改那一个文件 */
const entries = (window.LOOKBACK && window.LOOKBACK.items) || [];
const labels = entries.map(function (entry) {
  const phase = phaseOf(entry);
  return {
    phase: String(entry.phase || "").toUpperCase(),
    month: String(entry.month || "").toUpperCase(),
    color: (phase && phase.color) || ""
  };
});

/* 只有月份那一段带阶段色，序号和阶段名保持墨色 */
function setLabel(index) {
  const info = labels[index];
  if (!info) return;
  label.textContent = `${String(index + 1).padStart(2, "0")} / ${info.phase} (`;
  if (info.color) {
    const span = document.createElement("span");
    span.style.color = info.color;
    span.textContent = info.month;
    label.appendChild(span);
  } else {
    label.appendChild(document.createTextNode(info.month));
  }
  label.appendChild(document.createTextNode(")"));
}

let position = 0;
let target = 0;
let velocity = 0;
let drag = false;
let downX = 0;
let lastX = 0;
let lastTime = 0;
let raf;
let pressedCard = null;
let cardWidths = [];        // 每张卡的宽度，缓存起来避免每帧读 offsetWidth
let shownActive = -1;

function measure() {
  cardWidths = cards.map((card) => card.offsetWidth);
}

function restoreView() {
  if (!restoreRequested) return;
  const saved = JSON.parse(sessionStorage.getItem(returnStateKey) || "null");
  if (saved?.route === location.pathname && saved?.type === "surf") {
    position = Number(saved.position) || 0;
    target = Number(saved.target) || position;
    sessionStorage.removeItem(returnStateKey);
  }
  history.replaceState(null, "", `${location.pathname}${location.hash}`);
}

function wrap(value, min, max) {
  const range = max - min;
  return ((((value - min) % range) + range) % range) + min;
}

function openArchive(card) {
  const index = cards.indexOf(card);
  if (index < 0) return;
  sessionStorage.setItem(returnStateKey, JSON.stringify({
    route: location.pathname,
    type: "surf",
    position,
    target
  }));
  sessionStorage.setItem("tlb-previous-route", location.pathname);
  location.href = `../archive/index.html?item=${index + 1}`;
}

function draw() {
  const width = innerWidth;
  const spacing = width / (innerWidth < 650 ? 6.5 : 10.5);
  const trackWidth = spacing * cards.length;
  position += (target - position) * (reduceMotion.matches ? 1 : 0.1);
  if (!drag && !reduceMotion.matches) {
    target += velocity;
    velocity *= 0.92;
    if (Math.abs(velocity) < 0.01) velocity = 0;
  }

  let active = 0;
  let closest = Infinity;
  cards.forEach((card, index) => {
    const raw = index * spacing - position;
    const x = wrap(raw, -spacing * 1.5, trackWidth - spacing * 1.5);
    const progress = Math.min(Math.max(1 - (x + spacing) / (width + spacing), 0), 1);
    const centered = progress - 0.5;
    const y = innerHeight * 0.42 * centered + Math.sin(performance.now() / 1500 + centered * Math.PI * 2) * (innerHeight * 0.025);
    const rotation = -26 - 34 * progress;
    card.style.transform = `translate3d(${x}px, ${y}px, 0) translateY(-100%) rotateY(${rotation}deg)`;
    card.style.zIndex = String(Math.round(trackWidth - x));
    const distance = Math.abs(x + cardWidths[index] / 2 - width / 2);
    if (distance < closest) { closest = distance; active = index; }
  });
  if (active !== shownActive) {              // 当前项没变就不动 DOM
    shownActive = active;
    setLabel(active);
  }
  raf = requestAnimationFrame(draw);
}

stage.addEventListener("wheel", (event) => {
  event.preventDefault();
  target += (Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY) * 1.15;
}, { passive: false });

stage.addEventListener("pointerdown", (event) => {
  drag = true;
  velocity = 0;
  downX = event.clientX;
  lastX = event.clientX;
  lastTime = performance.now();
  pressedCard = event.target.closest(".surf-card");
  stage.classList.add("is-dragging");
  stage.setPointerCapture(event.pointerId);
});

stage.addEventListener("pointermove", (event) => {
  if (!drag) return;
  const now = performance.now();
  target -= (event.clientX - lastX) * 2.6;
  velocity = -(event.clientX - lastX) / Math.max(now - lastTime, 1) * 38;
  lastX = event.clientX;
  lastTime = now;
});

function release(event) {
  if (!drag) return;
  const moved = Math.abs(event.clientX - downX);
  drag = false;
  stage.classList.remove("is-dragging");
  if (stage.hasPointerCapture(event.pointerId)) stage.releasePointerCapture(event.pointerId);
  if (pressedCard && moved < 10) {
    openArchive(pressedCard);
  }
  pressedCard = null;
}
stage.addEventListener("pointerup", release);
stage.addEventListener("pointercancel", release);
addEventListener("keydown", (event) => {
  if (event.key === "ArrowRight") target += innerWidth * .55;
  if (event.key === "ArrowLeft") target -= innerWidth * .55;
});
measure();
if (restoreRequested) {
  addEventListener("load", () => { measure(); requestAnimationFrame(restoreView); }, { once: true });
} else {
  addEventListener("load", measure, { once: true });
}
addEventListener("resize", measure);
raf = requestAnimationFrame(draw);
