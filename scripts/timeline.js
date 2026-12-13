/* ===========================================================================
   TIMELINE · 时间轴  timeline.js
   =========================================================================== */
(function () {
  "use strict";

  var LB = window.LB;
  var items = LB.items.slice().sort(function (a, b) {
    return String(a.date || "").localeCompare(String(b.date || ""));
  });

  var scroller = document.getElementById("tl-scroller");
  var track = document.getElementById("tl-track");
  var axis = document.getElementById("tl-axis");
  var countEl = document.getElementById("tl-count");
  var nameEl = document.getElementById("tl-name");
  var phaseEl = document.getElementById("tl-phase");

  var activeIndex = -1;
  var nodes = [];

  var drag = false;
  var moved = 0;
  var downX = 0, downScroll = 0, lastX = 0, lastTime = 0, velocity = 0;
  var inertiaRaf = 0;

  /* ---------- 构建 ---------- */
  function build() {
    items.forEach(function (item, i) {
      var color = LB.colorOf(item);
      var fig = LB.el("figure", { class: "tl__fig" }, [
        LB.el("img", {
          src: LB.asset(item.src),
          alt: item.alt || item.title || "",
          width: item.width || null,
          height: item.height || null,
          loading: i < 3 ? "eager" : "lazy",
          decoding: "async"
        })
      ]);
      var link = LB.el("a", {
        class: "tl__item",
        href: LB.projectHref(item.slug || item.id),
        style: "--c:" + color,
        "data-index": i
      }, [
        fig,
        LB.el("span", { class: "tl__stem" }),
        LB.el("span", { class: "tl__dot" })
      ]);
      track.appendChild(link);
      nodes.push(link);
    });
  }

  /* ---------- 轴：阶段色段 + 月份刻度 ---------- */
  function buildAxis() {
    if (!axis) return;
    axis.innerHTML = "";

    /* 阶段色段 */
    LB.phases.forEach(function (phase) {
      var indexes = [];
      items.forEach(function (item, i) { if (item.phase === phase.id) indexes.push(i); });
      if (!indexes.length) return;
      var first = nodes[indexes[0]];
      var last = nodes[indexes[indexes.length - 1]];
      var left = first.offsetLeft;
      var right = last.offsetLeft + last.offsetWidth;
      axis.appendChild(LB.el("span", {
        class: "tl__seg",
        style: "left:" + left + "px;width:" + (right - left) + "px;--c:" + phase.color
      }));
    });

    /* 月份刻度（每个阶段的第一个项目上方） */
    var seen = {};
    items.forEach(function (item, i) {
      if (seen[item.phase]) return;
      seen[item.phase] = true;
      var node = nodes[i];
      var phase = LB.phase(item.phase);
      axis.appendChild(LB.el("span", {
        class: "tl__tick",
        style: "left:" + (node.offsetLeft + node.offsetWidth / 2) + "px"
      }, [
        LB.el("i", {}),
        LB.el("b", { text: phase.label, style: "color:" + phase.color }),
        LB.el("span", { text: String(item.date || "") })
      ]));
    });
  }

  /* ---------- 当前项目 ---------- */
  function updateActive() {
    var mid = scroller.clientWidth / 2;
    var scroll = scroller.scrollLeft;
    var best = 0, closest = Infinity;
    nodes.forEach(function (node, i) {
      var center = node.offsetLeft + node.offsetWidth / 2 - scroll;
      var d = Math.abs(center - mid);
      if (d < closest) { closest = d; best = i; }
    });
    if (best === activeIndex) return;
    if (activeIndex >= 0 && nodes[activeIndex]) nodes[activeIndex].classList.remove("is-active");
    activeIndex = best;
    var item = items[best];
    nodes[best].classList.add("is-active");

    var phase = LB.phase(item.phase);
    if (countEl) countEl.textContent = String(best + 1).padStart(2, "0") + " / " + String(items.length).padStart(2, "0");
    if (nameEl) nameEl.textContent = item.title || item.titleEn || "";
    if (phaseEl) {
      phaseEl.innerHTML = "";
      phaseEl.appendChild(document.createTextNode(phase.label + " " + String(item.date || "").slice(0, 4) + "  "));
      phaseEl.appendChild(LB.el("b", { text: phase.labelZh || "", style: "--c:" + phase.color }));
    }
    document.title = (item.title ? item.title + " · " : "") + "TIMELINE — THE LOOKBACK 2026";
  }

  /* ---------- 拖拽 + 惯性 ---------- */
  function stopInertia() {
    if (inertiaRaf) { cancelAnimationFrame(inertiaRaf); inertiaRaf = 0; }
    velocity = 0;
  }

  function glide() {
    if (Math.abs(velocity) < 0.4) { inertiaRaf = 0; velocity = 0; return; }
    scroller.scrollLeft += velocity;
    velocity *= 0.94;
    updateActive();
    inertiaRaf = requestAnimationFrame(glide);
  }

  scroller.addEventListener("pointerdown", function (event) {
    if (event.pointerType === "touch") return;   /* 触屏交给原生横向滚动 */
    stopInertia();
    drag = true;
    moved = 0;
    downX = event.clientX;
    downScroll = scroller.scrollLeft;
    lastX = event.clientX;
    lastTime = performance.now();
    scroller.classList.add("is-dragging");
    scroller.setPointerCapture(event.pointerId);
  });

  scroller.addEventListener("pointermove", function (event) {
    if (!drag) return;
    var now = performance.now();
    var dx = event.clientX - downX;
    moved = Math.max(moved, Math.abs(dx));
    scroller.scrollLeft = downScroll - dx;
    velocity = -(event.clientX - lastX) / Math.max(now - lastTime, 1) * 16;
    lastX = event.clientX;
    lastTime = now;
    updateActive();
  });

  function release(event) {
    if (!drag) return;
    drag = false;
    scroller.classList.remove("is-dragging");
    if (scroller.hasPointerCapture(event.pointerId)) scroller.releasePointerCapture(event.pointerId);
    if (!moved && velocity === 0) { /* 点击，交由链接处理 */ }
    if (Math.abs(velocity) > 1) inertiaRaf = requestAnimationFrame(glide);
  }
  scroller.addEventListener("pointerup", release);
  scroller.addEventListener("pointercancel", release);

  /* 拖过之后不要触发链接跳转 */
  scroller.addEventListener("click", function (event) {
    if (moved > 6) { event.preventDefault(); event.stopPropagation(); moved = 0; return; }
    moved = 0;
    var link = event.target.closest(".tl__item");
    if (!link) return;
    LB.rememberRoute({ type: "timeline", scroll: scroller.scrollLeft });
  }, true);

  scroller.addEventListener("scroll", updateActive, { passive: true });

  addEventListener("keydown", function (event) {
    if (event.key === "ArrowRight") { scroller.scrollLeft += innerWidth * .5; event.preventDefault(); }
    if (event.key === "ArrowLeft")  { scroller.scrollLeft -= innerWidth * .5; event.preventDefault(); }
  });

  addEventListener("resize", function () { buildAxis(); updateActive(); });

  /* ---------- 返回时恢复位置 ---------- */
  function restore() {
    var saved = LB.takeRoute();
    if (saved && saved.extra && saved.extra.type === "timeline") {
      scroller.scrollLeft = Number(saved.extra.scroll) || 0;
    }
    history.replaceState(null, "", location.pathname);
    updateActive();
  }

  function init() {
    build();
    buildAxis();
    updateActive();

    /* 从项目详情页返回时，恢复到原来的位置 */
    var params = new URLSearchParams(location.search);
    if (params.has("restore")) {
      addEventListener("load", function () { requestAnimationFrame(restore); }, { once: true });
    }

    /* 进入时把当前项目滚到中间 */
    var start = params.get("p");
    if (start) {
      var idx = items.findIndex(function (item) { return item.slug === start || item.id === start; });
      if (idx >= 0) {
        scroller.scrollLeft = nodes[idx].offsetLeft + nodes[idx].offsetWidth / 2 - scroller.clientWidth / 2;
      }
    }
    updateActive();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
