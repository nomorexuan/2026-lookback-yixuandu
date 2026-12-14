/* 整页内容来自 data/site.js：图片路径、扩展名、阶段标签都不再硬编码 */
const entries = (window.LOOKBACK && window.LOOKBACK.items) || [];
const total = entries.length;
const item = Math.min(Math.max(Number(new URLSearchParams(location.search).get("item")) || 1, 1), total);
const number = String(item).padStart(2, "0");
const entry = entries[item - 1] || {};

/* 阶段色：颜色在 data/site.js 的 phases 里，按 month + year 对上。
   页面上的标签拆成「阶段名 + 月份段」，月份段带色，阶段名保持墨色。 */
const phases = (window.LOOKBACK && window.LOOKBACK.phases) || [];
const phase = phases.find(function (p) {
  return p.month === entry.month && p.year === entry.year;
}) || null;
const phaseColor = (phase && phase.color) || "";
const phaseText = String(entry.phase || "").toUpperCase();
const monthText = String(entry.month || "").toUpperCase() + " " + String(entry.year || "");

function appendColored(parent, text, color) {
  if (!color) {
    parent.appendChild(document.createTextNode(text));
    return;
  }
  const span = document.createElement("span");
  span.style.color = color;
  span.textContent = text;
  parent.appendChild(span);
}

document.title = `The Lookback — Archive ${number}`;
document.querySelector(".archive-nav").style.viewTransitionName = "masthead";
document.querySelector("#archive-image").src = `../${entry.src}`;
document.querySelector("#archive-image").alt = `Archive item ${number}`;
document.querySelector("#archive-image").style.viewTransitionName = `card-${item}`;
["#rail-number", "#archive-number", "#caption-number"].forEach((selector) => {
  document.querySelector(selector).textContent = number;
});
document.querySelector("#archive-count").textContent = `${number} / ${String(total).padStart(2, "0")}`;
const tag = document.querySelector("#archive-tag");
tag.textContent = phaseText + " / ";
appendColored(tag, monthText, phaseColor);

const railMeta = document.querySelector("#rail-meta");
railMeta.textContent = phaseText;
railMeta.appendChild(document.createElement("br"));
appendColored(railMeta, monthText, phaseColor);

const captionTitle = document.querySelector("#caption-title");
captionTitle.textContent = `THE LOOKBACK ARCHIVE — ${phaseText} / `;
appendColored(captionTitle, monthText, phaseColor);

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
