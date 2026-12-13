/* ===========================================================================
   首页 / 项目索引  home.js
   =========================================================================== */
(function () {
  "use strict";

  var LB = window.LB;
  var items = LB.items;

  /* ---------- Hero 统计 ---------- */
  function renderStats() {
    var months = {};
    items.forEach(function (item) {
      if (item.date) months[String(item.date).slice(0, 7)] = true;
    });
    var stats = [
      ["PROJECTS", String(items.length).padStart(2, "0")],
      ["PHASES", String(LB.phases.length).padStart(2, "0")],
      ["MONTHS", String(Object.keys(months).length).padStart(2, "0")]
    ];
    var box = document.getElementById("hero-stats");
    if (!box) return;
    box.innerHTML = "";
    stats.forEach(function (pair) {
      box.appendChild(LB.el("div", {}, [
        LB.el("dt", { text: pair[0] }),
        LB.el("dd", { text: pair[1] })
      ]));
    });
  }

  /* ---------- 阶段筛选 ---------- */
  function renderFilters(onChange) {
    var box = document.getElementById("index-filters");
    if (!box) return;
    var chips = [{ id: "all", label: "ALL", color: "var(--ink-45)" }].concat(
      LB.phases.map(function (p) { return { id: p.id, label: p.label, color: p.color }; })
    );
    chips.forEach(function (chip, i) {
      var button = LB.el("button", {
        class: "chip",
        type: "button",
        "aria-pressed": i === 0 ? "true" : "false",
        style: "--chip:" + chip.color,
        text: chip.label,
        onclick: function () {
          box.querySelectorAll(".chip").forEach(function (b) { b.setAttribute("aria-pressed", "false"); });
          button.setAttribute("aria-pressed", "true");
          onChange(chip.id);
        }
      });
      box.appendChild(button);
    });
  }

  /* ---------- 索引列表 ---------- */
  function renderList() {
    var list = document.getElementById("index-list");
    if (!list) return;
    list.innerHTML = "";

    items.forEach(function (item, i) {
      var color = LB.colorOf(item);
      var link = LB.el("a", {
        class: "index__link",
        href: LB.projectHref(item.slug || item.id),
        style: "--dot:" + color
      }, [
        LB.el("span", { class: "index__no", text: item.id }),
        LB.el("span", { class: "index__title", text: item.title || item.titleEn || item.id }),
        LB.el("span", { class: "index__en", text: item.titleEn || "" }),
        LB.el("span", { class: "index__role", text: item.role || "" }),
        LB.el("span", { class: "index__date", text: LB.dateLabel(item.date) })
      ]);

      var row = LB.el("li", {
        class: "index__row reveal",
        "data-phase": item.phase || "",
        style: "--reveal-delay:" + Math.min(i * 34, 420) + "ms"
      }, [link]);

      list.appendChild(row);
    });

    LB.observeReveal(list);
  }

  function applyFilter(phaseId) {
    var rows = document.querySelectorAll(".index__row");
    var shown = 0;
    rows.forEach(function (row) {
      var match = phaseId === "all" || row.getAttribute("data-phase") === phaseId;
      row.classList.toggle("is-hidden", !match);
      if (match) shown++;
    });
    var count = document.getElementById("index-count");
    if (count) count.textContent = shown + " / " + rows.length + " ITEMS";
  }

  /* ---------- 悬停跟随缩略图 ---------- */
  function setupPeek() {
    var peek = document.getElementById("peek");
    var list = document.getElementById("index-list");
    if (!peek || !list || !window.matchMedia("(hover: hover)").matches) return;

    var img = peek.querySelector("img");
    var tx = 0, ty = 0, cx = 0, cy = 0, active = false, raf = 0;

    function loop() {
      cx += (tx - cx) * 0.17;
      cy += (ty - cy) * 0.17;
      peek.style.transform = "translate3d(" + cx + "px," + cy + "px,0) translate(-50%,-50%) rotate(-3deg) scale(" + (active ? 1 : 0.94) + ")";
      raf = requestAnimationFrame(loop);
    }
    raf = requestAnimationFrame(loop);

    list.addEventListener("pointerover", function (event) {
      var link = event.target.closest(".index__link");
      if (!link) return;
      var item = items[Number(link.parentElement.getAttribute("data-index") || 0)];
      var row = link.parentElement;
      var index = Array.prototype.indexOf.call(row.parentElement.children, row);
      var data = items[index];
      if (!data) return;
      if (img.getAttribute("src") !== LB.asset(data.src)) {
        img.setAttribute("src", LB.asset(data.src));
      }
      img.setAttribute("alt", data.alt || "");
      tx = event.clientX; ty = event.clientY;
      cx = tx; cy = ty;
      peek.classList.add("is-on");
      active = true;
    });

    list.addEventListener("pointermove", function (event) {
      if (!peek.classList.contains("is-on")) return;
      tx = event.clientX;
      ty = event.clientY;
      var flip = tx + 150 > window.innerWidth;
      peek.style.setProperty("--peek-shift", flip ? "-260px" : "0px");
    });

    list.addEventListener("pointerleave", function () {
      peek.classList.remove("is-on");
      active = false;
    });
  }

  /* ---------- 页脚 ---------- */
  function renderFoot() {
    var foot = document.getElementById("site-foot");
    if (!foot) return;
    foot.innerHTML = "";
    (LB.data.links || []).forEach(function (link) {
      var value = link.href
        ? LB.el("a", { href: link.href, text: link.value, target: link.href.startsWith("http") ? "_blank" : null, rel: link.href.startsWith("http") ? "noopener" : null })
        : LB.el("span", { text: link.value });
      foot.appendChild(LB.el("dl", { class: "site-foot__col" }, [
        LB.el("dt", { text: link.label }),
        LB.el("dd", {}, [value])
      ]));
    });
    foot.appendChild(LB.el("p", { class: "site-foot__copy", text: LB.site.footer || "" }));
  }

  /* ---------- 启动 ---------- */
  function init() {
    renderStats();
    renderFilters(applyFilter);
    renderList();
    renderFoot();
    applyFilter("all");
    setupPeek();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
