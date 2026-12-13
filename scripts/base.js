/* ===========================================================================
   THE LOOKBACK 2026 — 全站共用脚本 base.js
   负责：读取数据、路径拼接、文本绑定、滚动入场、通用小工具
   =========================================================================== */
(function () {
  "use strict";

  var root = document.documentElement;
  var data = window.LOOKBACK || { site: {}, phases: [], items: [], links: [] };

  /* 站点根相对前缀：根页面是 ""，子页面是 "../" */
  var base = root.getAttribute("data-base") || "";

  var phaseMap = {};
  data.phases.forEach(function (p) { phaseMap[p.id] = p; });

  var LB = {
    data: data,
    site: data.site || {},
    items: data.items || [],
    phases: data.phases || [],
    phaseMap: phaseMap,

    /** 站点根相对的资源路径 */
    asset: function (src) {
      if (!src) return "";
      return /^(https?:)?\/\//.test(src) || src.charAt(0) === "/" ? src : base + src;
    },

    /** 项目详情页链接 */
    projectHref: function (slug) {
      return base + "project/index.html?p=" + encodeURIComponent(slug);
    },

    /** 取阶段对象，找不到就兜底成中性灰 */
    phase: function (id) {
      return phaseMap[id] || { id: id, label: id || "", labelZh: "", date: "", color: "#8A8378" };
    },

    /** 阶段色：项目可单独覆盖 */
    colorOf: function (item) {
      return item && item.color ? item.color : this.phase(item && item.phase).color;
    },

    /** 2026-03 -> 2026.03 */
    dateLabel: function (date) {
      if (!date) return "";
      var parts = String(date).split("-");
      return parts.length > 1 ? parts[0] + "." + parts[1] : date;
    },

    /** 月份中文：2026-03 -> 三月 */
    monthZh: function (date) {
      var zh = ["一", "二", "三", "四", "五", "六", "七", "八", "九", "十", "十一", "十二"];
      var m = parseInt(String(date).split("-")[1], 10);
      return m >= 1 && m <= 12 ? zh[m - 1] + "月" : "";
    },

    /** 创建元素 */
    el: function (tag, attrs, children) {
      var node = document.createElement(tag);
      if (attrs) {
        Object.keys(attrs).forEach(function (key) {
          var value = attrs[key];
          if (value === null || value === undefined || value === false) return;
          if (key === "class") node.className = value;
          else if (key === "text") node.textContent = value;
          else if (key === "html") node.innerHTML = value;
          else if (key === "style") node.setAttribute("style", value);
          else if (key.slice(0, 2) === "on" && typeof value === "function") {
            node.addEventListener(key.slice(2).toLowerCase(), value);
          } else node.setAttribute(key, value === true ? "" : value);
        });
      }
      (children || []).forEach(function (child) {
        if (child === null || child === undefined || child === false) return;
        node.appendChild(typeof child === "string" ? document.createTextNode(child) : child);
      });
      return node;
    },

    /** 把 data-bind="site.xxx" 的元素填上数据里的值 */
    bind: function (scope) {
      (scope || document).querySelectorAll("[data-bind]").forEach(function (node) {
        var path = node.getAttribute("data-bind").split(".");
        var value = LB;
        for (var i = 0; i < path.length; i++) {
          value = value === null || value === undefined ? "" : value[path[i]];
        }
        if (value === null || value === undefined) value = "";
        if (node.getAttribute("data-bind-html") !== null) node.innerHTML = value;
        else node.textContent = value;
      });
    },

    /** 滚动入场 */
    observeReveal: function (scope) {
      var nodes = (scope || document).querySelectorAll(".reveal:not(.is-in)");
      if (!nodes.length) return;
      if (!("IntersectionObserver" in window)) {
        nodes.forEach(function (n) { n.classList.add("is-in"); });
        return;
      }
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-in");
          io.unobserve(entry.target);
        });
      }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });
      nodes.forEach(function (n) { io.observe(n); });
    },

    /** 首次直接打开（不是站内跳转）——用于播放入场动画 */
    isFreshLoad: function () {
      var nav = performance.getEntriesByType("navigation")[0];
      return !nav || !nav.activationStart;
    },

    /** 记住从哪个页面跳走，返回时原样恢复 */
    rememberRoute: function (extra) {
      try {
        sessionStorage.setItem("tlb-return", JSON.stringify({
          route: location.pathname,
          base: base,
          extra: extra || null
        }));
      } catch (e) { /* 隐私模式下忽略 */ }
    },

    takeRoute: function () {
      try {
        var raw = sessionStorage.getItem("tlb-return");
        sessionStorage.removeItem("tlb-return");
        return raw ? JSON.parse(raw) : null;
      } catch (e) { return null; }
    }
  };

  window.LB = LB;

  /* 页面加载后统一绑定 + 入场 */
  document.addEventListener("DOMContentLoaded", function () {
    LB.bind(document);
    LB.observeReveal(document);
  });
})();
