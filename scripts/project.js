/* ===========================================================================
   PROJECT · 项目详情  project.js
   =========================================================================== */
(function () {
  "use strict";

  var LB = window.LB;
  var items = LB.items;

  var params = new URLSearchParams(location.search);
  var key = params.get("p");

  var index = -1;
  items.forEach(function (item, i) {
    if (item.slug === key || item.id === key) index = i;
  });
  if (index < 0) index = 0;

  var item = items[index];
  var prev = items[index - 1] || null;
  var next = items[index + 1] || null;
  var phase = LB.phase(item.phase);
  var color = LB.colorOf(item);

  /* ---------- 基础信息 ---------- */
  document.documentElement.style.setProperty("--c", color);
  document.title = (item.title || item.titleEn || "") + " · THE LOOKBACK 2026";

  var desc = item.summary || item.subtitle || "";
  var metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc && desc) metaDesc.setAttribute("content", desc);
  var ogTitle = document.querySelector('meta[property="og:title"]');
  if (ogTitle) ogTitle.setAttribute("content", item.title || item.titleEn || "");
  var ogDesc = document.querySelector('meta[property="og:description"]');
  if (ogDesc && desc) ogDesc.setAttribute("content", desc);

  /* ---------- 顶部信息 ---------- */
  var eyebrow = document.getElementById("pj-eyebrow");
  if (eyebrow) {
    eyebrow.innerHTML = "";
    eyebrow.appendChild(LB.el("b", { text: item.id || "" }));
    eyebrow.appendChild(document.createTextNode(phase.label + " " + String(item.date || "").slice(0, 4)));
    eyebrow.appendChild(LB.el("span", { text: phase.labelZh || "" }));
  }

  var titleEl = document.getElementById("pj-title");
  if (titleEl) titleEl.textContent = item.title || item.titleEn || "";

  var titleEn = document.getElementById("pj-title-en");
  if (titleEn) titleEn.textContent = item.titleEn || "";

  var subtitle = document.getElementById("pj-subtitle");
  if (subtitle) subtitle.textContent = item.subtitle || "";

  /* ---------- 主图 ---------- */
  var image = document.getElementById("pj-image");
  if (image) {
    image.src = LB.asset(item.src);
    image.alt = item.alt || item.title || "";
    if (item.width) image.setAttribute("width", item.width);
    if (item.height) image.setAttribute("height", item.height);
    image.setAttribute("fetchpriority", "high");
    image.setAttribute("decoding", "async");
    /* 不放大原图：按图片自身像素宽度封顶，图形细节不糊 */
    var fig = image.parentElement;
    if (fig && item.width) {
      fig.style.maxWidth = Math.min(item.width, 1040) + "px";
      fig.style.margin = "0 auto";
    }
  }
  var figcap = document.getElementById("pj-figcaption");
  if (figcap) {
    figcap.innerHTML = "";
    figcap.appendChild(LB.el("span", { text: item.title || "" }));
    figcap.appendChild(LB.el("span", { text: (item.id || "") + " / " + String(items.length).padStart(2, "0") }));
  }

  /* ---------- 信息表 ---------- */
  var meta = document.getElementById("pj-meta");
  if (meta) {
    meta.innerHTML = "";
    var rows = [
      ["角色 ROLE", item.role],
      ["客户 CLIENT", item.client],
      ["交付 DELIVERABLES", (item.deliverables || []).join(" · ")],
      ["时间 DATE", LB.dateLabel(item.date)]
    ];
    rows.forEach(function (row) {
      if (!row[1]) return;
      var value = row[1];
      var dd;
      if (row[0].indexOf("DELIVERABLES") === 0 && Array.isArray(item.deliverables)) {
        dd = LB.el("dd", {}, [LB.el("span", { class: "pj__chips" }, item.deliverables.map(function (d) {
          return LB.el("span", { text: d });
        }))]);
      } else {
        dd = LB.el("dd", { text: value });
      }
      meta.appendChild(LB.el("div", {}, [
        LB.el("dt", { text: row[0] }),
        dd
      ]));
    });
  }

  /* ---------- 正文 ---------- */
  var body = document.getElementById("pj-body");
  if (body) {
    body.innerHTML = "";
    (item.body || []).forEach(function (paragraph) {
      body.appendChild(LB.el("p", { text: paragraph }));
    });
    if (item.summary && !(item.body || []).length) {
      body.appendChild(LB.el("p", { text: item.summary }));
    }
  }

  /* ---------- 成果 ---------- */
  var outcome = document.getElementById("pj-outcome");
  if (outcome) {
    outcome.innerHTML = "";
    if (item.outcome) {
      outcome.appendChild(LB.el("span", { class: "pj__outcome-label", text: "成果 OUTCOME" }));
      outcome.appendChild(LB.el("p", { text: item.outcome }));
    } else {
      outcome.style.display = "none";
    }
  }

  /* ---------- 标签 ---------- */
  var tags = document.getElementById("pj-tags");
  if (tags) {
    tags.innerHTML = "";
    (item.tags || []).forEach(function (tag) {
      tags.appendChild(LB.el("li", { text: "#" + tag }));
    });
  }

  /* ---------- 上下篇 ---------- */
  var nav = document.getElementById("pj-nav");
  if (nav) {
    nav.innerHTML = "";
    if (prev) {
      nav.appendChild(LB.el("a", {
        class: "pj__nav-item pj__nav-item--prev",
        href: LB.projectHref(prev.slug || prev.id)
      }, [
        LB.el("span", { class: "pj__nav-label", text: "← 上一项目 " + (prev.id || "") }),
        LB.el("span", { class: "pj__nav-title", text: prev.title || prev.titleEn || "" }),
        LB.el("img", { class: "pj__nav-thumb", src: LB.asset(prev.src), alt: "", loading: "lazy", decoding: "async" })
      ]));
    }
    if (!prev) {
      nav.appendChild(LB.el("a", {
        class: "pj__nav-item pj__nav-item--prev",
        href: LB.base + "index.html"
      }, [
        LB.el("span", { class: "pj__nav-label", text: "← 返回项目索引" }),
        LB.el("span", { class: "pj__nav-title", text: "全部 18 个项目" })
      ]));
    }
    if (next) {
      nav.appendChild(LB.el("a", {
        class: "pj__nav-item pj__nav-item--next",
        href: LB.projectHref(next.slug || next.id)
      }, [
        LB.el("span", { class: "pj__nav-label", text: "下一项目 " + (next.id || "") + " →" }),
        LB.el("span", { class: "pj__nav-title", text: next.title || next.titleEn || "" }),
        LB.el("img", { class: "pj__nav-thumb", src: LB.asset(next.src), alt: "", loading: "lazy", decoding: "async" })
      ]));
    }
  }

  /* ---------- 返回 ---------- */
  var back = document.getElementById("pj-back");
  if (back) {
    var saved = LB.takeRoute();
    var label = "← 返回索引";
    var href = LB.base + "index.html";
    if (saved && saved.extra && saved.extra.type === "surf") {
      label = "← 返回 SURF";
      href = LB.base + "surf/index.html?restore=1";
    } else if (saved && saved.extra && saved.extra.type === "timeline") {
      label = "← 返回 TIMELINE";
      href = LB.base + "timeline/index.html?restore=1";
    }
    back.textContent = label;
    back.setAttribute("href", href);
  }

  /* ---------- 页脚 ---------- */
  var foot = document.getElementById("site-foot");
  if (foot) {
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
})();
