/* 整页内容来自 data/site.js：图片路径、扩展名、阶段标签都不再硬编码 */
const entries = (window.LOOKBACK && window.LOOKBACK.items) || [];
const total = entries.length;
const item = Math.min(Math.max(Number(new URLSearchParams(location.search).get("item")) || 1, 1), total);
const number = String(item).padStart(2, "0");
const entry = entries[item - 1] || {};
const label = (entry.phase + " / " + entry.month + " " + entry.year).toUpperCase();

document.title = `The Lookback — Archive ${number}`;
document.querySelector(".archive-nav").style.viewTransitionName = "masthead";
document.querySelector("#archive-image").src = `../${entry.src}`;
document.querySelector("#archive-image").alt = `Archive item ${number}`;
document.querySelector("#archive-image").style.viewTransitionName = `card-${item}`;
["#rail-number", "#archive-number", "#caption-number"].forEach((selector) => {
  document.querySelector(selector).textContent = number;
});
document.querySelector("#archive-count").textContent = `${number} / ${String(total).padStart(2, "0")}`;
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

// 内部页长图：数据里有 detailSrc 就接在封面说明下面，完整显示、不裁切
if (entry.detailSrc) {
  const detail = document.createElement("figure");
  detail.className = "archive__detail";
  const detailImage = document.createElement("img");
  detailImage.src = `../${entry.detailSrc}`;
  detailImage.alt = entry.alt || `Archive item ${number}`;
  detailImage.loading = "lazy";
  detail.appendChild(detailImage);
  document.querySelector(".archive__caption").after(detail);
}

document.querySelector("#back-link")?.addEventListener("click", (event) => {
  const previousRoute = sessionStorage.getItem("tlb-previous-route");
  if (!previousRoute) return;
  event.preventDefault();
  sessionStorage.removeItem("tlb-previous-route");
  location.href = `${previousRoute}${previousRoute.includes("?") ? "&" : "?"}restore=1`;
});
