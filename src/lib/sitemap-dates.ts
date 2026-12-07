/**
 * sitemap 的日期口径（全站唯一来源）。
 *
 * 为什么单独抽一个文件：全语种 sitemap（app/sitemap.ts）和中文 sitemap
 * （lib/sitemap-zh.ts）各自维护一份构建日期，很容易一边改了另一边忘改，
 * 导致同一页面在两条 sitemap 里 lastmod 不一致 —— 搜索引擎会认为
 * 站点在自相矛盾，降低对 lastmod 的信任。
 *
 * ⚠️ 不要把这张表写回 app/sitemap.ts：那个文件一旦多出 export 成员，
 * Next 就不再把它当 sitemap 路由处理，/sitemap.xml 直接 404（10-20 踩过）。
 */

/** 静态营销页的构建基线（内容未单独登记的页面吃这个日期）。 */
export const SITE_BUILT_AT = new Date("2026-09-07T00:00:00.000Z");

/**
 * 型号页的真实内容变更日期（2026-11-30）。
 *
 * 依据（确有其事，非虚报）：
 *   11-16 ddb687b6 + 170c0039 改了全部非中文型号页 title（429 页宽度超 60
 *   修复 + 半截系列名回落）；11-17 03737b94 删了 Product JSON-LD 空壳 offers；
 *   11-30 给 304 个型号页新增「选型数据」区块（内部截面 / 建议线束总截面 /
 *   单根线缆外径上限 / 安装净空 / 系列内排位 / 同内宽跨系列对比），并同步写入
 *   Product JSON-LD 的 additionalProperty。六个语种全部受影响，故整批刷到 11-30。
 */
export const MODEL_LAST_MODIFIED = new Date("2026-11-30T00:00:00.000Z");
/*
 * 产品目录页（/products/<大类>）与系列页（/products/<大类>/<系列>）的
 * 真实内容变更日期（2026-11-29）。
 *
 * 依据：11-29 四个提交给六语种产品页加了「典型应用」标签（数据来自
 * 设备产品清单的真实设备名）、给系列页 H1/title 补了内高与内宽区间、
 * 给型号页补了 image alt / meta description / keywords / Product JSON-LD。
 * 这批页面此前一直吃 SITE_BUILT_AT(9-07)，sitemap 里等于声明「三个月没动」，
 * 直接压掉 Google 的重抓优先级。
 */
export const TAXONOMY_LAST_MODIFIED = new Date("2026-11-29T00:00:00.000Z");

/**
 * 系列页单独的真实内容变更日期（2026-11-30）。
 *
 * 依据：11-30 把 7 个单规格系列（wwc15/18/22/28/35、heavy-80、micro-6）的
 * 中文 title 与 meta description 从「内高 X 内宽 Y」改为「内高 + 认证/场景」，
 * 与各自唯一的型号页做词分工；同时在单规格系列页加了「只有一个规格」的引导。
 * 大类页本次没动，继续用 TAXONOMY_LAST_MODIFIED(11-29)，不虚报。
 */
export const SERIES_LAST_MODIFIED = new Date("2026-11-30T00:00:00.000Z");

/**
 * 11-30 真正改过内容的系列 id（只有这 7 个）。
 *
 * 为什么列清单而不整批刷：23 个系列里只有这 7 个是「单内宽系列」，
 * 它们的 title/desc 才做了词分工；其余 16 个多内宽系列写在 title 里的
 * 是内宽区间（如「内宽25-103mm」），与型号页不构成同词竞争，本次一个字没动。
 * 整批刷成 11-30 等于告诉 Google「这 27 页都变了」，是虚报，会降低该站
 * lastmod 的可信度 —— 11-29 那轮刚因为「改了不刷」吃过亏，反向错误同样要避免。
 */
const SERIES_REFRESHED_1130 = new Set(["wwc15", "wwc18", "wwc22", "wwc28", "wwc35", "80", "6"]);

/** 取某个系列页的真实 lastmod；未在 11-30 改动清单里的回落 TAXONOMY。 */
export function seriesLastModified(seriesId: string): Date {
  return SERIES_REFRESHED_1130.has(seriesId)
    ? SERIES_LAST_MODIFIED
    : TAXONOMY_LAST_MODIFIED;
}


/**
 * 静态页的真实内容变更日期。
 *
 * 背景（2026-10-29 Google 收录体检）：此前所有静态页都吃 SITE_BUILT_AT，
 * 但 10 月这批页面确实改过 —— /about 加了 Fraunhofer IPA 与 CTI 证书、
 * /downloads 撤掉证书类条目、中英长尾页 10-16 才升级成双语。
 * lastmod 停在 9 月会让 Google 判定"这页没动过"，压低重抓优先级。
 *
 * 纪律：只登记**确有其事**的日期。型号页/系列页的数据自 9-07 起没改过，
 * 继续吃 SITE_BUILT_AT —— 虚报 lastmod 会被 Google 反向忽略，宁可标旧。
 */
const PAGE_LAST_MODIFIED: Record<string, string> = {
  "/": "2026-12-07",
  "/about": "2026-12-07",
  "/downloads": "2026-10-22",
  "/price": "2026-10-16",
  "/cases": "2026-10-16",
  "/factory": "2026-12-07",
  "/guides/selection": "2026-10-16",
  "/official": "2026-12-07",
  "/contact": "2026-12-07",
  "/privacy": "2026-10-19",
  // 2026-10-30 新建的六个英文应用场景页（仅 en，首次上线即当日日期）。
  "/solutions/cleanroom": "2026-10-30",
  "/solutions/machine-tool": "2026-10-30",
  "/solutions/robotics": "2026-10-30",
  "/solutions/automotive": "2026-10-30",
  "/solutions/laser": "2026-10-30",
  "/solutions/new-energy": "2026-10-30",

  /* 英文核心商业词落地页（2026-11-03 新建）。 */
  "/en/cable-carrier": "2026-11-03",
  "/en/drag-chain": "2026-11-03",
  "/en/energy-chain": "2026-11-03",
  "/en/cable-carrier-manufacturer": "2026-11-03",
  "/en/cable-carrier-price": "2026-11-03",
  /* 英文指南总入口（2026-11-04 新建）。 */
  "/en/cable-carrier-guides": "2026-11-04",
  // 2026-10-30 新建的六个中文长尾词落地页（仅 zh）。
  "/anti-static": "2026-10-30",
  "/bridge": "2026-10-30",
  "/heavy-duty": "2026-10-30",
  "/specs": "2026-10-30",
  "/manufacturers": "2026-10-30",
  "/custom": "2026-10-30",
};

/** 取某路径的真实 lastmod；未登记的回落构建基线。 */
export function pageLastModified(path: string): Date {
  const raw = PAGE_LAST_MODIFIED[path];
  return raw ? new Date(`${raw}T00:00:00.000Z`) : SITE_BUILT_AT;
}
