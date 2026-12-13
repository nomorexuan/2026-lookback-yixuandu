/* ===========================================================================
   SURF · 沉浸式卡片流  surf.js
   =========================================================================== */
(function () {
  "use strict";

  var LB = window.LB;
  var items = LB.items;

  var stage = document.getElementById("surf-stage");
  var track = document.getElementById("surf-track");
  var rail = document.getElementById("surf-rail");
  var countEl = document.getElementById("surf-count");
  var titleEl = document.getElementById("surf-title");
  var phaseEl = document.getElementById("surf-phase");
  var badge = document.getElementById("surf-badge");

  var reduce = matchMedia("(prefers-reduced-motion: reduce)");
  var cards = [];
  var widths = [];

  var position = 0;
  var target = 0;
  var velocity = 0;
  var drag = false;
  var downX = 0, downY = 0, lastX = 0, lastTime = 0;
  var pressedCard = null;
  var activeIndex = -1;
  var correction = 0;
  var raf = 0;

  function clamp(v, lo, hi) { return Math.min(Math.max(v, lo), hi); }

  function wrap(value, min, max) {
    var range = max - min;
    return ((((value - min) % range) + range) % range) + min;
  }

  /* ---------- 构建卡片 ---------- */
  function build() {
    track.innerHTML = "";
    cards = [];
    items.forEach(function (item, i) {
      var color = LB.colorOf(item);
      var img = LB.el("img", {
        src: LB.asset(item.src),
        alt: item.alt || item.title || "",
        width: item.width || null,
        height: item.height || null,
        loading: i < 3 ? "eager" : "lazy",
        decoding: "async",
        style: "--ar:" + (item.width || 4) + " / " + (item.height || 5)
      });
      var card = LB.el("a", {
        class: "surf-card",
        href: LB.projectHref(item.slug || item.id),
        style: "--c:" + color,
        "data-index": i
      }, [img]);
      track.appendChild(card);
      cards.push(card);
    });
    measure();
  }

  function buildRail() {
    if (!rail) return;
    rail.innerHTML = "";
    LB.phases.forEach(function (phase) {
      rail.appendChild(LB.el("li", { "data-phase": phase.id, style: "--c:" + phase.color }, [
        LB.el("span", { text: phase.label })
      ]));
    });
  }

  function measure() {
    widths = cards.map(function (card) { return card.offsetWidth; });
  }

  /* ---------- 状态显示 ---------- */
  function setActive(index) {
    if (index === activeIndex) return;
    if (activeIndex >= 0 && cards[activeIndex]) cards[activeIndex].classList.remove("is-active");
    activeIndex = index;
    var item = items[index];
    if (!item) return;
    if (cards[index]) cards[index].classList.add("is-active");

    var phase = LB.phase(item.phase);
    if (countEl) countEl.textContent = String(index + 1).padStart(2, "0") + " / " + String(items.length).padStart(2, "0");
    if (titleEl) titleEl.textContent = item.title || item.titleEn || "";
    if (phaseEl) {
      phaseEl.innerHTML = "";
      phaseEl.appendChild(document.createTextNode(phase.label + " " + String(item.date || "").slice(0, 4) + "  "));
      phaseEl.appendChild(LB.el("b", { text: phase.labelZh || "", style: "--c:" + phase.color }));
    }
    if (badge) {
      badge.innerHTML = "";
      badge.appendChild(LB.el("i", { text: item.id }));
      badge.appendChild(LB.el("b", { text: item.title || item.titleEn || "" }));
      badge.classList.add("is-on");
      badge.style.setProperty("--c", LB.colorOf(item));
    }
    if (rail) {
      rail.querySelectorAll("li").forEach(function (li) {
        li.classList.toggle("is-on", li.getAttribute("data-phase") === item.phase);
      });
    }
    document.title = (item.title ? item.title + " · " : "") + "SURF — THE LOOKBACK 2026";
  }

  /* ---------- 主循环 ---------- */
  function draw() {
    var width = innerWidth;
    var compact = width < 650;
    var spacing = width / (compact ? 3.6 : 9);
    var trackWidth = spacing * cards.length;

    position += (target - position) * (reduce.matches ? 1 : 0.1);
    if (!drag && !reduce.matches) {
      target += velocity;
      velocity *= 0.92;
      if (Math.abs(velocity) < 0.01) velocity = 0;
    }

    var now = performance.now();
    var i, card, x, progress, centered, y, rotation, scale;

    /* 先写 transform */
    for (i = 0; i < cards.length; i++) {
      card = cards[i];
      x = wrap(i * spacing - position + correction, -spacing * 1.5, trackWidth - spacing * 1.5);
      progress = clamp(1 - (x + spacing) / (width + spacing), 0, 1);
      centered = progress - 0.5;
      y = innerHeight * 0.42 * centered +
          Math.sin(now / 1500 + centered * Math.PI * 2) * (innerHeight * 0.025);
      rotation = -20 - 30 * progress;
      scale = 0.94 + 0.06 * (1 - Math.min(1, Math.abs(centered) * 2));

      card.style.transform = "translate3d(" + x.toFixed(2) + "px," + y.toFixed(2) + "px,0) translateY(-100%) rotateY(" + rotation.toFixed(2) + "deg) scale(" + scale.toFixed(3) + ")";
      card.style.zIndex = String(Math.round(trackWidth - x));
    }

    /* 再用真实渲染盒判断谁最靠近画面中心（3D 透视会压窄投影宽度，解析式算不准） */
    var center = width / 2;
    var active = 0, closest = Infinity, bestRect = null;
    for (i = 0; i < cards.length; i++) {
      var rect = cards[i].getBoundingClientRect();
      var mid = rect.left + rect.width / 2;
      var distance = Math.abs(mid - center);
      if (distance < closest) { closest = distance; active = i; bestRect = rect; }
    }
    setActive(active);

    /* 3D 透视会把卡片投影压窄，解析式算不准中心；用实测误差反馈补偿整体偏移 */
    if (bestRect) {
      var measured = bestRect.left + bestRect.width / 2;
      correction += (center - measured) * 0.2;
      if (correction > 140) correction = 140;
      if (correction < -140) correction = -140;
    }

    /* 当前项目的小标签跟着卡片走 */
    if (badge && bestRect) {
      badge.style.left = (bestRect.left + bestRect.width / 2) + "px";
      badge.style.top = (bestRect.bottom + 14) + "px";
    }

    raf = requestAnimationFrame(draw);
  }

  /* ---------- 交互 ---------- */
  stage.addEventListener("wheel", function (event) {
    event.preventDefault();
    var delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
    target += delta * 1.15;
  }, { passive: false });

  stage.addEventListener("pointerdown", function (event) {
    drag = true;
    velocity = 0;
    downX = event.clientX;
    downY = event.clientY;
    lastX = event.clientX;
    lastTime = performance.now();
    pressedCard = event.target.closest(".surf-card");
    stage.classList.add("is-dragging");
    stage.setPointerCapture(event.pointerId);
  });

  stage.addEventListener("pointermove", function (event) {
    if (!drag) return;
    var now = performance.now();
    target -= (event.clientX - lastX) * 2.6;
    velocity = -(event.clientX - lastX) / Math.max(now - lastTime, 1) * 38;
    lastX = event.clientX;
    lastTime = now;
  });

  function release(event) {
    if (!drag) return;
    var moved = Math.hypot(event.clientX - downX, event.clientY - downY);
    drag = false;
    stage.classList.remove("is-dragging");
    if (stage.hasPointerCapture(event.pointerId)) stage.releasePointerCapture(event.pointerId);
    if (pressedCard && moved < 10) {
      LB.rememberRoute({ type: "surf", position: position, target: target });
      location.href = pressedCard.getAttribute("href");
    }
    pressedCard = null;
  }
  stage.addEventListener("pointerup", release);
  stage.addEventListener("pointercancel", release);

  addEventListener("keydown", function (event) {
    if (event.key === "ArrowRight") { target += innerWidth * .5; event.preventDefault(); }
    if (event.key === "ArrowLeft")  { target -= innerWidth * .5; event.preventDefault(); }
  });

  addEventListener("resize", function () { measure(); });

  /* ---------- 返回时恢复位置 ---------- */
  function restore() {
    var saved = LB.takeRoute();
    if (saved && saved.extra && saved.extra.type === "surf") {
      position = Number(saved.extra.position) || 0;
      target = Number(saved.extra.target) || position;
    }
    history.replaceState(null, "", location.pathname);
  }

  function init() {
    build();
    buildRail();
    if (new URLSearchParams(location.search).has("restore")) {
      addEventListener("load", function () { requestAnimationFrame(restore); }, { once: true });
    }
    raf = requestAnimationFrame(draw);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
