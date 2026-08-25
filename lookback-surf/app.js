const stories = [
  ["Defective Units Vol. 1", "Objects", "project-01.jpg", "#1d94ae", 1.333],
  ["99 Cents Only", "Exhibition", "project-02.jpg", "#135fe0", 1.823],
  ["The Legend of Phil Shao", "Culture", "project-03.jpg", "#e0cb10", 1.324],
  ["Jellyfish by Pharrell", "Design", "project-04.jpg", "#c67c51", 1.5],
  ["A$AP Rocky / Punk Rocky", "Music", "project-05.jpg", "#bb3d3e", 1.5],
  ["Get Happly", "Identity", "project-06.jpg", "#d80218", 1.5],
  ["Winter X Games", "Sport", "project-07.jpg", "#1f99e2", 1.778],
  ["Reset the Standard", "Studio", "project-08.jpg", "#ff3600", 1.761],
  ["Sneaker Shots", "Photography", "project-09.jpg", "#6547ab", 1.778],
  ["Estevan Oriol", "Archive", "project-10.jpg", "#bebebe", 1.5],
  ["Skateboard Culture", "Book", "project-11.jpg", "#fa8d38", 1.477],
  ["Wu-nopoly", "Edition", "project-12.jpg", "#fbb40d", 1.778]
];
const $ = (selector) => document.querySelector(selector);
const carousel = $("#carousel"), surf = $("#surf"), experience = $(".experience");
const loader = $("#loader"), progress = $("#progress"), indexOutput = $("#currentIndex");
const storyInfo = $("#storyInfo"), soundButton = $("#soundButton"), cursorNote = $(".cursor-note");
let position = 0, target = 0, velocity = 0, drag = null, active = -1, cards = [];
let clock = 0, previousPosition = 0;

function createCards() {
  cards = stories.map(([title, type, image, color, ratio], index) => {
    const card = document.createElement("article");
    const width = window.innerWidth < 650 ? 200 : 340;
    card.className = "card";
    card.style.setProperty("--width", `${width}px`);
    card.style.setProperty("--ratio", ratio);
    card.style.setProperty("--color", color);
    card.innerHTML = `<div class="card__media"><img src="assets/${image}" alt="${title}" draggable="false"></div><p class="card__caption"><span>${title}</span><span>${type}</span></p>`;
    card.addEventListener("click", () => {
      if (!drag?.moved) {
        target = index * getConfig().step;
        velocity = 0;
      }
    });
    carousel.append(card); return card;
  });
}
function clamp(min, max, value) { return Math.min(max, Math.max(min, value)); }
function getConfig() {
  const cardWidth = window.innerWidth < 650 ? 200 : 340;
  return {
    cardWidth,
    step: window.innerWidth < 650 ? 154 : 260,
    rest: 8
  };
}
function getClosest(trackPosition) {
  const { step } = getConfig();
  return stories.reduce((nearest, _, index) =>
    Math.abs(index * step - trackPosition) < Math.abs(nearest * step - trackPosition) ? index : nearest, 0);
}
function updateActive(next) {
  if (next === active) return;
  active = next; const [title, type] = stories[next];
  indexOutput.textContent = String(next + 1).padStart(2, "0");
  storyInfo.textContent = `${title} — ${type}`;
  cards.forEach((card, i) => card.classList.toggle("is-active", i === next));
}
function tick() {
  const { cardWidth, step, rest } = getConfig();
  const maxPosition = Math.max(0, (stories.length - 1) * step);
  if (!drag) { target = clamp(0, maxPosition, target + velocity); velocity *= .9; }
  previousPosition = position;
  position += (target - position) * .12;
  const movement = position - previousPosition;
  clock += .02;
  cards.forEach((card, i) => {
    const left = i * step;
    const x = left - position + 22;
    const y = Math.sin(clock + i * .72) * rest + (i % 2 ? -5 : 5);
    const sideAmount = clamp(0, 1, Math.abs(x - window.innerWidth * .42) / (window.innerWidth * .8));
    const yaw = -12 - sideAmount * 26;
    card.style.transform = `translate3d(${x}px,${y}px,0) rotateY(${yaw}deg)`;
    card.style.opacity = String(x < -cardWidth || x > window.innerWidth + cardWidth ? .1 : 1);
    card.style.zIndex = String(1000 - i);
  });
  updateActive(getClosest(position)); requestAnimationFrame(tick);
}
function onDown(e) { drag = { x:e.clientX, start:target, moved:false }; velocity = 0; experience.classList.add("is-dragging"); surf.setPointerCapture?.(e.pointerId); }
function onMove(e) {
  cursorNote.style.left = `${e.clientX}px`; cursorNote.style.top = `${e.clientY}px`;
  experience.classList.add("has-pointer");
  if (!drag) return; const delta = e.clientX - drag.x; drag.moved ||= Math.abs(delta) > 4; target = clamp(0, (stories.length - 1) * getConfig().step, drag.start - delta * 1.1); velocity = -delta * .05;
}
function onUp(e) { if (!drag) return; experience.classList.remove("is-dragging"); surf.releasePointerCapture?.(e.pointerId); drag = null; }
function preload() {
  const images = [...document.images]; let done = 0;
  const step = () => { done += 1; progress.textContent = String(Math.round(done / images.length * 100)).padStart(2,"0"); if (done === images.length) setTimeout(() => loader.classList.add("is-done"), 340); };
  images.forEach(image => image.complete ? step() : ["load","error"].forEach(type => image.addEventListener(type, step, { once:true })));
}
surf.addEventListener("pointerdown", onDown); surf.addEventListener("pointermove", onMove); ["pointerup","pointercancel"].forEach(type => surf.addEventListener(type, onUp));
surf.addEventListener("pointerleave", () => experience.classList.remove("has-pointer"));
surf.addEventListener("wheel", e => { e.preventDefault(); velocity += e.deltaY * .35; }, { passive:false });
window.addEventListener("keydown", e => {
  const { step } = getConfig();
  if (e.key === "ArrowRight") target = Math.min(target + step * 4, (stories.length - 1) * step);
  if (e.key === "ArrowLeft") target = Math.max(target - step * 4, 0);
});
soundButton.addEventListener("click", () => { const on = soundButton.getAttribute("aria-pressed") !== "true"; soundButton.setAttribute("aria-pressed", on); soundButton.querySelector("span").textContent = `SOUND ${on ? "ON" : "OFF"}`; });
createCards(); updateActive(0); preload(); tick();
