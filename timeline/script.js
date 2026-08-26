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

function limit() {
  return Math.max(track.scrollWidth - viewport.clientWidth, 0);
}

function clamp(value) {
  return Math.min(Math.max(value, -limit()), 0);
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
  const center = viewport.clientWidth / 2;
  let best = 0;
  let distance = Infinity;
  slides.forEach((slide, index) => {
    const rect = slide.getBoundingClientRect();
    const next = Math.abs(rect.left + rect.width / 2 - center);
    if (next < distance) { distance = next; best = index; }
  });
  currentIndex.textContent = String(best + 1).padStart(2, "0");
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
    const index = slides.indexOf(pressedSlide);
    if (index >= 0) {
      const max = limit();
      sessionStorage.setItem(returnStateKey, JSON.stringify({
        route: location.pathname,
        type: "timeline",
        progress: max ? -x / max : 0
      }));
      sessionStorage.setItem("tlb-previous-route", location.pathname);
      location.href = `../archive/index.html?item=${index + 1}`;
    }
  }
  pressedSlide = null;
}

viewport.addEventListener("pointerup", release);
viewport.addEventListener("pointercancel", release);
viewport.addEventListener("wheel", (event) => {
  event.preventDefault();
  targetX = clamp(targetX - (Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY) * 1.2);
}, { passive: false });

addEventListener("resize", () => { targetX = clamp(targetX); x = clamp(x); });
if (restoreRequested) {
  addEventListener("load", () => requestAnimationFrame(restoreView), { once: true });
}
raf = requestAnimationFrame(frame);
addEventListener("beforeunload", () => cancelAnimationFrame(raf));
