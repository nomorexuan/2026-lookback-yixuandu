/* ===========================================================================
   THE LOOKBACK 2026 — 内容数据文件
   ---------------------------------------------------------------------------
   这个文件是全站唯一的内容来源。改完刷新页面就生效，不需要构建、不需要打包。

   怎么用：
   1. 用 VS Code 打开本文件；
   2. 改 site 里的站点信息；
   3. 改 items 数组里的 18 个项目；
   4. 把图片放进 assets/images/ ，然后在对应 item 的 src 里写文件名；
   5. 刷新浏览器。完事。

   字段说明都在下面每个字段后面写了注释，不确定就对着看。
   =========================================================================== */

window.LOOKBACK = {

  /* --------------------------------------------------------------------------
     site —— 站点级信息
     -------------------------------------------------------------------------- */
  site: {
    title: "THE LOOKBACK",        // 页眉 / 浏览器标签用的英文标题
    titleZh: "年度回顾",           // 中文标题
    year: "2026",                 // 主年份（显示在首页巨幅数字上）
    range: "2025 — 2026",         // 跨年时的区间写法
    author: "杜宜暄",              // 你的名字
    authorEn: "YIXUAN DU",        // 英文名
    brand: "BetterOff",           // 右上角品牌字
    role: "视觉设计师 · 平面 / 品牌联名",  // 你的职位描述
    intro: "18 个项目，一整年。",   // 首页 hero 下面那行大字
    note: "从品牌联名到包装、从社媒到线下物料——这一年做过的每件事都在这儿了。", // 首页 hero 的小字说明
    footer: "© 2026 YIXUAN DU — 本页所有图片与文字版权归作者本人所有。"
  },

  /* --------------------------------------------------------------------------
     phases —— 阶段（时间轴分段）
     每个阶段一个颜色，列表 / 时间轴 / SURF 卡片都会用到。
     id 要和 items 里的 phase 字段对上。
     -------------------------------------------------------------------------- */
  phases: [
    { id: "dec25", label: "DECEMBER",  labelZh: "十二月", date: "2025-12", color: "#D7442E" },
    { id: "jan26", label: "JANUARY",   labelZh: "一月",   date: "2026-01", color: "#2B4C7E" },
    { id: "feb26", label: "FEBRUARY",  labelZh: "二月",   date: "2026-02", color: "#C08A1E" },
    { id: "mar26", label: "MARCH",     labelZh: "三月",   date: "2026-03", color: "#2F6B57" }
  ],

  /* --------------------------------------------------------------------------
     items —— 18 个项目（唯一需要你认真填的部分）
     ---------------------------------------------------------------------------
     · src      图片路径，相对站点根目录；建议命名 01.jpg / 02.jpg …
                把图丢进 assets/images/ 就行
     · width / height   图片原始像素尺寸，用来防止页面跳动（量一下就知道）
     · alt      图片描述，给读屏软件用，也会在鼠标悬停时显示
     · slug     项目短标识，决定详情页链接 /project/?p=xxx，建议小写英文
     · phase    属于哪个阶段，对应上面 phases 里的 id
     · date     项目时间 YYYY-MM，时间轴按它排序
     · body     正文段落数组，一段一个字符串，可以写 2~4 段
     下面是占位内容，请替换成你自己的项目。
     -------------------------------------------------------------------------- */
  items: [
    {
      id: "01", slug: "project-01", src: "assets/images/01.jpg", width: 794, height: 1000,
      alt: "项目名称 01 的主视觉图",
      title: "项目名称 01", titleEn: "Project One",
      subtitle: "一句话说清楚这个项目是干嘛的",
      phase: "mar26", date: "2026-03",
      role: "视觉设计 · 品牌联名", client: "客户名称",
      deliverables: ["KV", "包装", "社媒物料"],
      tags: ["品牌", "联名"],
      summary: "这里是项目概述：两三句话说清楚你做了什么、为什么做、结果如何。",
      body: [
        "第一段：项目背景、客户诉求，以及你在里面的角色。",
        "第二段：你具体做了哪些事，遇到的难点是什么，怎么解决的。"
      ],
      outcome: "这里写量化成果，比如「上线 3 个月售罄」或「社媒曝光 +120%」。",
      link: "", featured: true
    },
    {
      id: "02", slug: "project-02", src: "assets/images/02.jpg", width: 450, height: 600,
      alt: "项目名称 02 的主视觉图",
      title: "项目名称 02", titleEn: "Project Two",
      subtitle: "一句话说清楚这个项目是干嘛的",
      phase: "mar26", date: "2026-03",
      role: "视觉设计", client: "客户名称",
      deliverables: ["包装"],
      tags: ["包装"],
      summary: "这里是项目概述：两三句话说清楚你做了什么、为什么做、结果如何。",
      body: [
        "第一段：项目背景、客户诉求，以及你在里面的角色。",
        "第二段：你具体做了哪些事，遇到的难点是什么，怎么解决的。"
      ],
      outcome: "这里写量化成果。",
      link: "", featured: false
    },
    {
      id: "03", slug: "project-03", src: "assets/images/03.jpg", width: 904, height: 763,
      alt: "项目名称 03 的主视觉图",
      title: "项目名称 03", titleEn: "Project Three",
      subtitle: "一句话说清楚这个项目是干嘛的",
      phase: "mar26", date: "2026-03",
      role: "平面设计", client: "客户名称",
      deliverables: ["海报", "画册"],
      tags: ["平面"],
      summary: "这里是项目概述：两三句话说清楚你做了什么、为什么做、结果如何。",
      body: [
        "第一段：项目背景、客户诉求，以及你在里面的角色。",
        "第二段：你具体做了哪些事，遇到的难点是什么，怎么解决的。"
      ],
      outcome: "这里写量化成果。",
      link: "", featured: false
    },
    {
      id: "04", slug: "project-04", src: "assets/images/04.jpg", width: 794, height: 1000,
      alt: "项目名称 04 的主视觉图",
      title: "项目名称 04", titleEn: "Project Four",
      subtitle: "一句话说清楚这个项目是干嘛的",
      phase: "mar26", date: "2026-03",
      role: "视觉设计 · 品牌联名", client: "客户名称",
      deliverables: ["KV", "周边"],
      tags: ["品牌", "联名"],
      summary: "这里是项目概述：两三句话说清楚你做了什么、为什么做、结果如何。",
      body: [
        "第一段：项目背景、客户诉求，以及你在里面的角色。",
        "第二段：你具体做了哪些事，遇到的难点是什么，怎么解决的。"
      ],
      outcome: "这里写量化成果。",
      link: "", featured: false
    },
    {
      id: "05", slug: "project-05", src: "assets/images/05.jpg", width: 904, height: 763,
      alt: "项目名称 05 的主视觉图",
      title: "项目名称 05", titleEn: "Project Five",
      subtitle: "一句话说清楚这个项目是干嘛的",
      phase: "mar26", date: "2026-03",
      role: "视觉设计", client: "客户名称",
      deliverables: ["社媒物料"],
      tags: ["社媒"],
      summary: "这里是项目概述：两三句话说清楚你做了什么、为什么做、结果如何。",
      body: [
        "第一段：项目背景、客户诉求，以及你在里面的角色。",
        "第二段：你具体做了哪些事，遇到的难点是什么，怎么解决的。"
      ],
      outcome: "这里写量化成果。",
      link: "", featured: false
    },
    {
      id: "06", slug: "project-06", src: "assets/images/06.jpg", width: 563, height: 1000,
      alt: "项目名称 06 的主视觉图",
      title: "项目名称 06", titleEn: "Project Six",
      subtitle: "一句话说清楚这个项目是干嘛的",
      phase: "mar26", date: "2026-03",
      role: "平面设计", client: "客户名称",
      deliverables: ["海报"],
      tags: ["平面"],
      summary: "这里是项目概述：两三句话说清楚你做了什么、为什么做、结果如何。",
      body: [
        "第一段：项目背景、客户诉求，以及你在里面的角色。",
        "第二段：你具体做了哪些事，遇到的难点是什么，怎么解决的。"
      ],
      outcome: "这里写量化成果。",
      link: "", featured: false
    },
    {
      id: "07", slug: "project-07", src: "assets/images/07.jpg", width: 904, height: 904,
      alt: "项目名称 07 的主视觉图",
      title: "项目名称 07", titleEn: "Project Seven",
      subtitle: "一句话说清楚这个项目是干嘛的",
      phase: "feb26", date: "2026-02",
      role: "视觉设计 · 品牌联名", client: "客户名称",
      deliverables: ["KV", "包装"],
      tags: ["品牌", "联名"],
      summary: "这里是项目概述：两三句话说清楚你做了什么、为什么做、结果如何。",
      body: [
        "第一段：项目背景、客户诉求，以及你在里面的角色。",
        "第二段：你具体做了哪些事，遇到的难点是什么，怎么解决的。"
      ],
      outcome: "这里写量化成果。",
      link: "", featured: false
    },
    {
      id: "08", slug: "project-08", src: "assets/images/08.jpg", width: 794, height: 1000,
      alt: "项目名称 08 的主视觉图",
      title: "项目名称 08", titleEn: "Project Eight",
      subtitle: "一句话说清楚这个项目是干嘛的",
      phase: "feb26", date: "2026-02",
      role: "视觉设计", client: "客户名称",
      deliverables: ["社媒物料"],
      tags: ["社媒"],
      summary: "这里是项目概述：两三句话说清楚你做了什么、为什么做、结果如何。",
      body: [
        "第一段：项目背景、客户诉求，以及你在里面的角色。",
        "第二段：你具体做了哪些事，遇到的难点是什么，怎么解决的。"
      ],
      outcome: "这里写量化成果。",
      link: "", featured: false
    },
    {
      id: "09", slug: "project-09", src: "assets/images/09.jpg", width: 904, height: 763,
      alt: "项目名称 09 的主视觉图",
      title: "项目名称 09", titleEn: "Project Nine",
      subtitle: "一句话说清楚这个项目是干嘛的",
      phase: "feb26", date: "2026-02",
      role: "平面设计", client: "客户名称",
      deliverables: ["画册"],
      tags: ["平面"],
      summary: "这里是项目概述：两三句话说清楚你做了什么、为什么做、结果如何。",
      body: [
        "第一段：项目背景、客户诉求，以及你在里面的角色。",
        "第二段：你具体做了哪些事，遇到的难点是什么，怎么解决的。"
      ],
      outcome: "这里写量化成果。",
      link: "", featured: false
    },
    {
      id: "10", slug: "project-10", src: "assets/images/10.jpg", width: 794, height: 1000,
      alt: "项目名称 10 的主视觉图",
      title: "项目名称 10", titleEn: "Project Ten",
      subtitle: "一句话说清楚这个项目是干嘛的",
      phase: "feb26", date: "2026-02",
      role: "视觉设计 · 品牌联名", client: "客户名称",
      deliverables: ["KV", "周边"],
      tags: ["品牌", "联名"],
      summary: "这里是项目概述：两三句话说清楚你做了什么、为什么做、结果如何。",
      body: [
        "第一段：项目背景、客户诉求，以及你在里面的角色。",
        "第二段：你具体做了哪些事，遇到的难点是什么，怎么解决的。"
      ],
      outcome: "这里写量化成果。",
      link: "", featured: false
    },
    {
      id: "11", slug: "project-11", src: "assets/images/11.jpg", width: 563, height: 1000,
      alt: "项目名称 11 的主视觉图",
      title: "项目名称 11", titleEn: "Project Eleven",
      subtitle: "一句话说清楚这个项目是干嘛的",
      phase: "feb26", date: "2026-02",
      role: "平面设计", client: "客户名称",
      deliverables: ["海报"],
      tags: ["平面"],
      summary: "这里是项目概述：两三句话说清楚你做了什么、为什么做、结果如何。",
      body: [
        "第一段：项目背景、客户诉求，以及你在里面的角色。",
        "第二段：你具体做了哪些事，遇到的难点是什么，怎么解决的。"
      ],
      outcome: "这里写量化成果。",
      link: "", featured: false
    },
    {
      id: "12", slug: "project-12", src: "assets/images/12.jpg", width: 794, height: 1000,
      alt: "项目名称 12 的主视觉图",
      title: "项目名称 12", titleEn: "Project Twelve",
      subtitle: "一句话说清楚这个项目是干嘛的",
      phase: "jan26", date: "2026-01",
      role: "视觉设计", client: "客户名称",
      deliverables: ["包装"],
      tags: ["包装"],
      summary: "这里是项目概述：两三句话说清楚你做了什么、为什么做、结果如何。",
      body: [
        "第一段：项目背景、客户诉求，以及你在里面的角色。",
        "第二段：你具体做了哪些事，遇到的难点是什么，怎么解决的。"
      ],
      outcome: "这里写量化成果。",
      link: "", featured: false
    },
    {
      id: "13", slug: "project-13", src: "assets/images/13.jpg", width: 904, height: 763,
      alt: "项目名称 13 的主视觉图",
      title: "项目名称 13", titleEn: "Project Thirteen",
      subtitle: "一句话说清楚这个项目是干嘛的",
      phase: "jan26", date: "2026-01",
      role: "平面设计", client: "客户名称",
      deliverables: ["海报", "画册"],
      tags: ["平面"],
      summary: "这里是项目概述：两三句话说清楚你做了什么、为什么做、结果如何。",
      body: [
        "第一段：项目背景、客户诉求，以及你在里面的角色。",
        "第二段：你具体做了哪些事，遇到的难点是什么，怎么解决的。"
      ],
      outcome: "这里写量化成果。",
      link: "", featured: false
    },
    {
      id: "14", slug: "project-14", src: "assets/images/14.jpg", width: 664, height: 1000,
      alt: "项目名称 14 的主视觉图",
      title: "项目名称 14", titleEn: "Project Fourteen",
      subtitle: "一句话说清楚这个项目是干嘛的",
      phase: "jan26", date: "2026-01",
      role: "视觉设计 · 品牌联名", client: "客户名称",
      deliverables: ["KV"],
      tags: ["品牌", "联名"],
      summary: "这里是项目概述：两三句话说清楚你做了什么、为什么做、结果如何。",
      body: [
        "第一段：项目背景、客户诉求，以及你在里面的角色。",
        "第二段：你具体做了哪些事，遇到的难点是什么，怎么解决的。"
      ],
      outcome: "这里写量化成果。",
      link: "", featured: false
    },
    {
      id: "15", slug: "project-15", src: "assets/images/15.jpg", width: 904, height: 904,
      alt: "项目名称 15 的主视觉图",
      title: "项目名称 15", titleEn: "Project Fifteen",
      subtitle: "一句话说清楚这个项目是干嘛的",
      phase: "jan26", date: "2026-01",
      role: "视觉设计", client: "客户名称",
      deliverables: ["展览物料"],
      tags: ["展览"],
      summary: "这里是项目概述：两三句话说清楚你做了什么、为什么做、结果如何。",
      body: [
        "第一段：项目背景、客户诉求，以及你在里面的角色。",
        "第二段：你具体做了哪些事，遇到的难点是什么，怎么解决的。"
      ],
      outcome: "这里写量化成果。",
      link: "", featured: false
    },
    {
      id: "16", slug: "project-16", src: "assets/images/16.jpg", width: 563, height: 1000,
      alt: "项目名称 16 的主视觉图",
      title: "项目名称 16", titleEn: "Project Sixteen",
      subtitle: "一句话说清楚这个项目是干嘛的",
      phase: "jan26", date: "2026-01",
      role: "平面设计", client: "客户名称",
      deliverables: ["展板", "周边"],
      tags: ["展览"],
      summary: "这里是项目概述：两三句话说清楚你做了什么、为什么做、结果如何。",
      body: [
        "第一段：项目背景、客户诉求，以及你在里面的角色。",
        "第二段：你具体做了哪些事，遇到的难点是什么，怎么解决的。"
      ],
      outcome: "这里写量化成果。",
      link: "", featured: false
    },
    {
      id: "17", slug: "project-17", src: "assets/images/17.jpg", width: 794, height: 1000,
      alt: "项目名称 17 的主视觉图",
      title: "项目名称 17", titleEn: "Project Seventeen",
      subtitle: "一句话说清楚这个项目是干嘛的",
      phase: "dec25", date: "2025-12",
      role: "视觉设计", client: "客户名称",
      deliverables: ["包装"],
      tags: ["包装"],
      summary: "这里是项目概述：两三句话说清楚你做了什么、为什么做、结果如何。",
      body: [
        "第一段：项目背景、客户诉求，以及你在里面的角色。",
        "第二段：你具体做了哪些事，遇到的难点是什么，怎么解决的。"
      ],
      outcome: "这里写量化成果。",
      link: "", featured: false
    },
    {
      id: "18", slug: "project-18", src: "assets/images/18.jpg", width: 794, height: 1000,
      alt: "项目名称 18 的主视觉图",
      title: "项目名称 18", titleEn: "Project Eighteen",
      subtitle: "一句话说清楚这个项目是干嘛的",
      phase: "dec25", date: "2025-12",
      role: "视觉设计 · 品牌联名", client: "客户名称",
      deliverables: ["KV", "包装"],
      tags: ["品牌", "联名"],
      summary: "这里是项目概述：两三句话说清楚你做了什么、为什么做、结果如何。",
      body: [
        "第一段：项目背景、客户诉求，以及你在里面的角色。",
        "第二段：你具体做了哪些事，遇到的难点是什么，怎么解决的。"
      ],
      outcome: "这里写量化成果。",
      link: "", featured: false
    }
  ],

  /* --------------------------------------------------------------------------
     links —— 页脚联系方式，按需增删
     -------------------------------------------------------------------------- */
  links: [
    { label: "EMAIL",    value: "dyx200146@gmail.com", href: "mailto:dyx200146@gmail.com" },
    { label: "WECHAT",   value: "yixuandu",             href: "" },
    { label: "PORTFOLIO", value: "yixuandu.cargo.site", href: "https://yixuandu.cargo.site" }
  ]
};
