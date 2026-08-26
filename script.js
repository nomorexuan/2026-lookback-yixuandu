const viewport = document.querySelector("#gallery-viewport");
const track = document.querySelector("#gallery-track");
const currentIndex = document.querySelector("#current-index");
const slides = [...document.querySelectorAll(".slide")];
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");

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
    if (index >= 0 && index <= 2) {
      sessionStorage.setItem("tlb-previous-route", location.pathname);
      location.href = "./articles/defective-units-vol-1/index.html";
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
raf = requestAnimationFrame(frame);
addEventListener("beforeunload", () => cancelAnimationFrame(raf));
