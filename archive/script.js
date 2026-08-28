const item = Math.min(Math.max(Number(new URLSearchParams(location.search).get("item")) || 1, 1), 18);
const number = String(item).padStart(2, "0");
const extension = item === 2 ? "webp" : "jpg";
const labels = [
  "INSPIRE / MARCH 2026", "INSPIRE / MARCH 2026", "INSPIRE / MARCH 2026", "INSPIRE / MARCH 2026",
  "INSPIRE / MARCH 2026", "INSPIRE / MARCH 2026", "INSPIRE / FEBRUARY 2026", "INSPIRE / FEBRUARY 2026",
  "INSPIRE / FEBRUARY 2026", "INSPIRE / FEBRUARY 2026", "INSPIRE / FEBRUARY 2026", "INSPIRE / JANUARY 2026",
  "INSPIRE / JANUARY 2026", "INSPIRE / JANUARY 2026", "SHOWCASE / JANUARY 2026", "SHOWCASE / JANUARY 2026",
  "INSPIRE / DECEMBER 2025", "INSPIRE / DECEMBER 2025"
];
const label = labels[item - 1];

document.title = `The Lookback — Archive ${number}`;
document.querySelector(".archive-nav").style.viewTransitionName = "masthead";
document.querySelector("#archive-image").src = `../assets/slide-${number}.${extension}`;
document.querySelector("#archive-image").alt = `Archive item ${number}`;
document.querySelector("#archive-image").style.viewTransitionName = `card-${item}`;
["#rail-number", "#archive-number", "#caption-number"].forEach((selector) => {
  document.querySelector(selector).textContent = number;
});
document.querySelector("#archive-count").textContent = `${number} / 18`;
document.querySelector("#archive-tag").textContent = label;
document.querySelector("#rail-meta").innerHTML = label.replace(" / ", "<br />");
document.querySelector("#caption-title").textContent = `THE LOOKBACK ARCHIVE — ${label}`;

const image = document.querySelector(".archive__image");
const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.15 });
observer.observe(image);

document.querySelector("#back-link")?.addEventListener("click", (event) => {
  const previousRoute = sessionStorage.getItem("tlb-previous-route");
  if (!previousRoute) return;
  event.preventDefault();
  sessionStorage.removeItem("tlb-previous-route");
  location.href = `${previousRoute}${previousRoute.includes("?") ? "&" : "?"}restore=1`;
});
