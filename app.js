const stories = [
  ["Defective Units Vol. 1", "OBJECTS", "project-01.jpg", "#1e88a2", 1.25],
  ["99 Cents Only", "EXHIBITION", "project-02.jpg", "#135fe0", 1.83],
  ["The Legend of Phil Shao", "CULTURE", "project-03.jpg", "#e0cb10", 1.05],
  ["Jellyfish by Pharrell", "DESIGN", "project-04.jpg", "#c67c51", 1.42],
  ["A$AP Rocky / Punk Rocky", "MUSIC", "project-05.jpg", "#bb3d3e", 1.14],
  ["Get Happly", "IDENTITY", "project-06.jpg", "#d80218", 1.6],
  ["Winter X Games", "SPORT", "project-07.jpg", "#1f99e2", 1.2],
  ["Reset the Standard", "STUDIO", "project-08.jpg", "#ff3600", 1.46],
  ["Sneaker Shots", "PHOTOGRAPHY", "project-09.jpg", "#6547ab", 1.08],
  ["Estevan Oriol", "ARCHIVE", "project-10.jpg", "#bebebe", 1.52],
  ["Skateboard Culture", "BOOK", "project-11.jpg", "#fa8d38", 1.27],
  ["Wu-nopoly", "EDITION", "project-12.jpg", "#fbb40d", 1.76]
];

const carousel = document.querySelector("#carousel");
const surf = document.querySelector("#surf");
const experience = document.querySelector(".experience");
const loader = document.querySelector("#loader");
const progress = document.querySelector("#progress");
const indexOutput = document.querySelector("#currentIndex");
const storyInfo = document.querySelector("#storyInfo");
const soundButton = document.querySelector("#soundButton");

let position = 0;
let target = 0;
let velocity = 0;
let dragging = null;
let active = 0;
let cards = [];

function createCards() {
  cards = stories.map(([title, tag, image, colour, ratio], index) => {
    const element = document.createElement("article");
    const width = 190 + (index % 3) * 43;
    element.className = "card";
    element.style.setProperty("--width", `${width}px`);
    element.style.setProperty("--ratio", ratio);
    element.style.setProperty("--colour", colour);
    element.innerHTML = `
      <div class="card__media"><img src="assets/${image}" alt="${title}" draggable="false"></div>
      <p class="card__caption"><span>${title}</span><span>${tag}</span></p>
    `;
    element.addEventListener("click", () => {
      if (dragging?.moved) return;
      target = index * 1.08;
      velocity = 0;
    });
    carousel.append(element);
    return element;
  });
}

function closestIndex() {
  let nearest = 0;
  let distance = Infinity;
  stories.forEach((_, index) => {
    const delta = Math.abs(index * 1.08 - position);
    if (delta < distance) {
      distance = delta;
      nearest = index;
    }
  });
  return nearest;
}

function setActive(index) {
  if (index === active && storyInfo.textContent) return;
  active = index;
  const [title, tag] = stories[index];
  indexOutput.textContent = String(index + 1).padStart(2, "0");
  storyInfo.textContent = `${title} — ${tag}`;
  cards.forEach((card, cardIndex) => card.classList.toggle("is-active", cardIndex === index));
}

function render() {
  if (!dragging) {
    target += velocity;
    velocity *= 0.91;
  }
  position += (target - position) * 0.095;

  cards.forEach((card, index) => {
    const distance = index * 1.08 - position;
    const x = distance * 245;
    const y = Math.sin(distance * 1.05) * 46 + Math.cos(index * 1.7) * 18;
    const rotation = Math.max(-24, Math.min(24, -distance * 7.5));
    const scale = 1 - Math.min(Math.abs(distance) * .07, .19);
    const depth = -Math.abs(distance) * 95;
    const opacity = Math.max(.22, 1 - Math.max(0, Math.abs(distance) - 4) * .15);
    card.style.transform = `translate3d(${x}px, ${y}px, ${depth}px) rotateZ(${rotation}deg) scale(${scale})`;
    card.style.opacity = opacity;
    card.style.zIndex = String(Math.round(1000 - Math.abs(distance) * 100));
  });

  setActive(closestIndex());
  requestAnimationFrame(render);
}

function pointerDown(event) {
  dragging = { x: event.clientX, start: target, moved: false };
  velocity = 0;
  experience.classList.add("is-dragging");
  surf.setPointerCapture?.(event.pointerId);
}

function pointerMove(event) {
  if (!dragging) return;
  const delta = event.clientX - dragging.x;
  dragging.moved ||= Math.abs(delta) > 4;
  target = dragging.start - delta / 245;
  velocity = -delta / 2450;
}

function pointerUp(event) {
  if (!dragging) return;
  experience.classList.remove("is-dragging");
  surf.releasePointerCapture?.(event.pointerId);
  dragging = null;
}

function preload() {
  const images = [...document.images];
  let complete = 0;
  const step = () => {
    complete += 1;
    progress.textContent = String(Math.round((complete / images.length) * 100)).padStart(2, "0");
    if (complete === images.length) {
      window.setTimeout(() => loader.classList.add("is-done"), 350);
    }
  };
  images.forEach((image) => {
    if (image.complete) step();
    else {
      image.addEventListener("load", step, { once: true });
      image.addEventListener("error", step, { once: true });
    }
  });
}

soundButton.addEventListener("click", () => {
  const enabled = soundButton.getAttribute("aria-pressed") !== "true";
  soundButton.setAttribute("aria-pressed", String(enabled));
  soundButton.lastChild.textContent = ` SOUND ${enabled ? "ON" : "OFF"}`;
});

surf.addEventListener("pointerdown", pointerDown);
surf.addEventListener("pointermove", pointerMove);
surf.addEventListener("pointerup", pointerUp);
surf.addEventListener("pointercancel", pointerUp);
surf.addEventListener("wheel", (event) => {
  event.preventDefault();
  velocity += event.deltaY * 0.0005;
}, { passive: false });

window.addEventListener("keydown", (event) => {
  if (event.key === "ArrowRight") target += 1.08;
  if (event.key === "ArrowLeft") target -= 1.08;
});

createCards();
setActive(0);
preload();
render();
