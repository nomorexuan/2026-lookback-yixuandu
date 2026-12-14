const viewport = document.querySelector("#gallery-viewport");
const track = document.querySelector("#gallery-track");
const currentIndex = document.querySelector("#current-index");
const slides = [...document.querySelectorAll(".slide")];
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
const returnStateKey = "tlb-return-view";
const restoreRequested = new URLSearchParams(location.search).has("restore");

let x = 0;
let targetX = 0;
let startX = 0;
let startTarget = 0;
let dragging = false;
let lastX = 0;
let lastTime = 0;
let velocity = 0;
let raf;
let pressedSlide = null;
let shownIndex = -1;

/* 几何量全部缓存起来。
   原来每帧都要读 track.scrollWidth / viewport.clientWidth / 18 个 getBoundingClientRect，
   这会强制浏览器同步重排一次，是这条画廊掉帧的主因。
   轨道是定宽的 flex 布局，滑块宽度和每张卡的尺寸都不会变，缓存一次就够。 */
let maxScroll = 0;
let viewportCenter = 0;
let slideRestLeft = [];
let slideWidths = [];

function measure() {
  viewportCenter = viewport.clientWidth / 2;
  maxScroll = Math.max(track.scrollWidth - viewport.clientWidth, 0);
  slideRestLeft = slides.map((slide) => slide.getBoundingClientRect().left - x);
  slideWidths = slides.map((slide) => slide.getBoundingClientRect().width);
}

function limit() {
  return maxScroll;
}

function clamp(value) {
  return Math.min(Math.max(value, -maxScroll), 0);
}

function restoreView() {
  if (!restoreRequested) return;
  const saved = JSON.parse(sessionStorage.getItem(returnStateKey) || "null");
  if (saved?.route === location.pathname && saved?.type === "timeline") {
    const progress = Math.min(Math.max(Number(saved.progress) || 0, 0), 1);
    targetX = x = clamp(-limit() * progress);
    sessionStorage.removeItem(returnStateKey);
  }
  history.replaceState(null, "", `${location.pathname}${location.hash}`);
}

function updateIndex() {
  let best = 0;
  let distance = Infinity;
  for (let index = 0; index < slides.length; index += 1) {
    const next = Math.abs(slideRestLeft[index] + x + slideWidths[index] / 2 - viewportCenter);
    if (next < distance) { distance = next; best = index; }
  }
  if (best === shownIndex) return;          // 序号没变就不动 DOM
  shownIndex = best;
  currentIndex.textContent = String(best + 1).padStart(2, "0");
}

function openArchive(slide) {
  const index = slides.indexOf(slide);
  if (index < 0) return;
  const max = limit();
  sessionStorage.setItem(returnStateKey, JSON.stringify({
    route: location.pathname,
    type: "timeline",
    progress: max ? -x / max : 0
  }));
  sessionStorage.setItem("tlb-previous-route", location.pathname);
  location.href = `../archive/index.html?item=${index + 1}`;
}

function frame() {
  if (!dragging && !reduceMotion.matches) {
    targetX = clamp(targetX + velocity);
    velocity *= 0.93;
    if (Math.abs(velocity) < 0.02) velocity = 0;
  }
  x += (targetX - x) * (reduceMotion.matches ? 1 : 0.12);
  track.style.transform = `translate3d(${x}px,0,0)`;
  updateIndex();
  raf = requestAnimationFrame(frame);
}

viewport.addEventListener("pointerdown", (event) => {
  dragging = true;
  velocity = 0;
  startX = event.clientX;
  startTarget = targetX;
  lastX = event.clientX;
  lastTime = performance.now();
  pressedSlide = event.target.closest(".slide");
  viewport.classList.add("is-dragging");
  viewport.setPointerCapture(event.pointerId);
});

viewport.addEventListener("pointermove", (event) => {
  if (!dragging) return;
  const now = performance.now();
  targetX = clamp(startTarget + event.clientX - startX);
  velocity = (event.clientX - lastX) / Math.max(now - lastTime, 1) * 16;
  lastX = event.clientX;
  lastTime = now;
});

function release(event) {
  if (!dragging) return;
  const moved = Math.abs(event.clientX - startX);
  dragging = false;
  viewport.classList.remove("is-dragging");
  if (viewport.hasPointerCapture(event.pointerId)) viewport.releasePointerCapture(event.pointerId);
  if (pressedSlide && moved < 10) {
    openArchive(pressedSlide);
  }
  pressedSlide = null;
}

viewport.addEventListener("pointerup", release);
viewport.addEventListener("pointercancel", release);
viewport.addEventListener("wheel", (event) => {
  event.preventDefault();
  targetX = clamp(targetX - (Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY) * 1.2);
}, { passive: false });

addEventListener("resize", () => {
  measure();
  targetX = clamp(targetX);
  x = clamp(x);
});
measure();
if (restoreRequested) {
  addEventListener("load", () => { measure(); requestAnimationFrame(restoreView); }, { once: true });
} else {
  addEventListener("load", measure, { once: true });
}
raf = requestAnimationFrame(frame);
