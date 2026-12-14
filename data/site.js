/* ===========================================================================
   THE LOOKBACK 2026 — 内容数据（唯一内容源）
   ---------------------------------------------------------------------------
   改完这个文件后，跑一次：

       python3 tools/build_data.py

   它会把下面的内容同步到 timeline 页的卡片列表（HTML 里的 SLIDES 区块）。
   surf 页和 archive 页是运行时直接读这个文件的，不用构建。

   ---------------------------------------------------------------------------
   phases —— 阶段色（按月份分段）
   ---------------------------------------------------------------------------
   颜色即信息：同一个项目在 timeline / surf / archive 三页都是同一个颜色。
   month + year 要和 items 里的 month / year 对上，对不上的项目就是没有颜色。
   改颜色只改这里，不用动 CSS 和各页脚本。
   ---------------------------------------------------------------------------

   字段说明：
     id       编号，显示在列表和详情页，写 "01"、"02" …
     src      图片路径，相对站点根目录，比如 assets/slide-01.jpg
     alt      图片描述，给读屏软件用
     phase    阶段名，用标题式大小写；页面里会自动转成大写显示
     month    月份，同样是标题式大小写
     year     年份
     ratio    卡片形状：portrait / landscape / tall / square
              不填的话会按图片实际像素比例自动判断
     下面 title / role / client / summary / tags 是给以后做项目详情页预留的，
     当前版本的页面还没展示，先填着不亏。
   =========================================================================== */

window.LOOKBACK = {
  site: {
    title: "The Lookback",
    titleZh: "年度回顾",
    year: "2026",
    range: "2025 — 2026",
    brand: "BetterOff",
    author: "Yixuan Du",
    intro: "18 个项目，一整年。",
    footer: "© 2026 Yixuan Du — Rights reserved."
  },

  /* 阶段色。月份分段，颜色取自重设计版（dec25 / jan26 / feb26 / mar26）。 */
  phases: [
    { id: "2025-12", month: "December", year: "2025", label: "DECEMBER 2025", color: "#D7442E" },
    { id: "2026-01", month: "January",  year: "2026", label: "JANUARY 2026",  color: "#2B4C7E" },
    { id: "2026-02", month: "February", year: "2026", label: "FEBRUARY 2026", color: "#C08A1E" },
    { id: "2026-03", month: "March",    year: "2026", label: "MARCH 2026",    color: "#2F6B57" }
  ],

  items: [
    {
      id: "01", src: "assets/slide-01.jpg", alt: "Gallery artwork 1", width: 794, height: 1000,      phase: "Inspire", month: "March", year: "2026", ratio: "portrait",
      title: "", role: "", client: "", summary: "", tags: []
    },
    {
      id: "02", src: "assets/slide-02.webp", alt: "Gallery artwork 2", width: 450, height: 600,      phase: "Inspire", month: "March", year: "2026", ratio: "portrait",
      title: "", role: "", client: "", summary: "", tags: []
    },
    {
      id: "03", src: "assets/slide-03.jpg", alt: "Gallery artwork 3", width: 904, height: 763,      phase: "Inspire", month: "March", year: "2026", ratio: "landscape",
      title: "", role: "", client: "", summary: "", tags: []
    },
    {
      id: "04", src: "assets/slide-04.jpg", alt: "Gallery artwork 4", width: 794, height: 1000,      phase: "Inspire", month: "March", year: "2026", ratio: "portrait",
      title: "", role: "", client: "", summary: "", tags: []
    },
    {
      id: "05", src: "assets/slide-05.jpg", alt: "Gallery artwork 5", width: 904, height: 763,      phase: "Inspire", month: "March", year: "2026", ratio: "landscape",
      title: "", role: "", client: "", summary: "", tags: []
    },
    {
      id: "06", src: "assets/slide-06.jpg", alt: "Gallery artwork 6", width: 563, height: 1000,      phase: "Inspire", month: "March", year: "2026", ratio: "tall",
      title: "", role: "", client: "", summary: "", tags: []
    },
    {
      id: "07", src: "assets/slide-07.jpg", alt: "Gallery artwork 7", width: 904, height: 904,      phase: "Inspire", month: "February", year: "2026", ratio: "square",
      title: "", role: "", client: "", summary: "", tags: []
    },
    {
      id: "08", src: "assets/slide-08.jpg", alt: "Gallery artwork 8", width: 794, height: 1000,      phase: "Inspire", month: "February", year: "2026", ratio: "portrait",
      title: "", role: "", client: "", summary: "", tags: []
    },
    {
      id: "09", src: "assets/slide-09.jpg", alt: "Gallery artwork 9", width: 904, height: 763,      phase: "Inspire", month: "February", year: "2026", ratio: "landscape",
      title: "", role: "", client: "", summary: "", tags: []
    },
    {
      id: "10", src: "assets/slide-10.jpg", alt: "Gallery artwork 10", width: 794, height: 1000,      phase: "Inspire", month: "February", year: "2026", ratio: "portrait",
      title: "", role: "", client: "", summary: "", tags: []
    },
    {
      id: "11", src: "assets/slide-11.jpg", alt: "Gallery artwork 11", width: 563, height: 1000,      phase: "Inspire", month: "February", year: "2026", ratio: "tall",
      title: "", role: "", client: "", summary: "", tags: []
    },
    {
      id: "12", src: "assets/slide-12.jpg", alt: "Gallery artwork 12", width: 794, height: 1000,      phase: "Inspire", month: "January", year: "2026", ratio: "portrait",
      title: "", role: "", client: "", summary: "", tags: []
    },
    {
      id: "13", src: "assets/slide-13.jpg", alt: "Gallery artwork 13", width: 904, height: 763,      phase: "Inspire", month: "January", year: "2026", ratio: "landscape",
      title: "", role: "", client: "", summary: "", tags: []
    },
    {
      id: "14", src: "assets/slide-14.jpg", alt: "Gallery artwork 14", width: 664, height: 1000,      phase: "Inspire", month: "January", year: "2026", ratio: "tall",
      title: "", role: "", client: "", summary: "", tags: []
    },
    {
      id: "15", src: "assets/slide-15.jpg", alt: "Gallery artwork 15", width: 904, height: 904,      phase: "Showcase", month: "January", year: "2026", ratio: "square",
      title: "", role: "", client: "", summary: "", tags: []
    },
    {
      id: "16", src: "assets/slide-16.jpg", alt: "Gallery artwork 16", width: 563, height: 1000,      phase: "Showcase", month: "January", year: "2026", ratio: "tall",
      title: "", role: "", client: "", summary: "", tags: []
    },
    {
      id: "17", src: "assets/slide-17.jpg", alt: "Gallery artwork 17", width: 794, height: 1000,      phase: "Inspire", month: "December", year: "2025", ratio: "portrait",
      title: "", role: "", client: "", summary: "", tags: []
    },
    {
      id: "18", src: "assets/slide-18.jpg", alt: "Gallery artwork 18", width: 794, height: 1000,      phase: "Inspire", month: "December", year: "2025", ratio: "portrait",
      title: "", role: "", client: "", summary: "", tags: []
    }
  ]
};
