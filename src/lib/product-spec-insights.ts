import type { Locale } from "@/lib/i18n";
import { localizeSeriesName } from "@/lib/i18n";
import {
  getAllCategories,
  getSeriesById,
  getSpecsBySeries,
  type ProductSpec,
} from "@/lib/product-catalog";

/**
 * 型号页「选型数据」读取层。
 *
 * 背景（2026-11-30 架构评估）：333 个型号页正文中位数仅 150 词，其中真正
 * 在讲这个产品的只有「产品特点」14 词 +「典型应用」12 词，其余是规格数字、
 * 半径列表、内链、询盘表单。同系列多个型号的「产品特点」段逐字相同，只换
 * 内宽数字——在 Google 眼里这更像同一模板换了 333 遍数字。
 *
 * 这里不写营销文案，只做一件事：把规格里已经存在、但站点从未展示过的
 * 推论算出来，让每个型号页拥有别人抄不走的数字。
 *
 * 🔴 口径纪律：只用纯几何/算术，不引入任何实测值。
 *    - 内部可用截面 = 内宽 × 内高（几何，无争议）
 *    - 建议线束总截面 = 内部截面 × 70%（拖链行业通行的填充率上限，页面必须标注为推算值）
 *    - 单根线缆外径上限 = 内高 × 75%（弯曲段上下需留活动空间）
 *    - 安装净空 = 2 × 最小弯曲半径（几何下限）
 *    - 不出现重量、寿命、噪音、IP 等级等无检测报告支撑的数字
 */

/** 线束总截面占内部截面的比例上限（行业通行值，非厂商实测） */
const FILL_RATE = 0.7;

/** 单根线缆外径占内高的比例上限（弯曲时上下需留活动空间） */
const CABLE_DIAMETER_RATIO = 0.75;

/** 同内宽跨系列对比最多列几个 */
const CROSS_SERIES_LIMIT = 4;

export interface SpecCrossReference {
  specId: string;
  code: string;
  /** 原始系列名（中文），用于后续本地化 */
  seriesName: string;
  innerHeight: number;
}

export interface SpecSizing {
  innerWidth: number;
  innerHeight: number;
  /** 内部可用截面 mm² */
  sectionAreaMm2: number;
  /** 建议线束总截面 mm²（向下取整，保守） */
  bundleAreaMm2: number;
  /** 单根线缆外径上限 mm（一位小数，向下取整） */
  maxCableDiameter: number;
  /** 本型号最小弯曲半径 */
  minRadius: number;
  /** 弯曲所需净空下限 = 2 × 最小弯曲半径 */
  installClearance: number;
  /** 原始系列名 */
  seriesName: string;
  /** 本系列规格总数 */
  seriesSpecCount: number;
  /** 本系列不同内宽的数量 */
  seriesWidthCount: number;
  seriesMinWidth: number;
  seriesMaxWidth: number;
  /** 本型号内宽在系列内按升序排第几档（1 基） */
  widthRank: number;
  /** 同内宽、其他系列的代表型号 */
  crossSeries: SpecCrossReference[];
  /** 同系列内尺寸完全相同的其他型号代码（最多 3 个） */
  siblingsSameSize: string[];
}

interface SeriesBucket {
  categoryId: string;
  seriesId: string;
  specs: ProductSpec[];
}

/**
 * 全站按系列分桶的规格索引。
 *
 * 为什么缓存：型号页 333 个 × 6 语种都要算一次「同内宽的其他系列」，
 * 每次遍历全部分类/系列会做几十万次 filter；构建期只在首次调用时建一次索引。
 */
let seriesIndexCache: SeriesBucket[] | null = null;

function getSeriesIndex(): SeriesBucket[] {
  if (seriesIndexCache) return seriesIndexCache;
  const buckets: SeriesBucket[] = [];
  for (const category of getAllCategories()) {
    for (const series of category.series) {
      const specs = getSpecsBySeries(category.id, series.id);
      if (specs.length > 0) {
        buckets.push({
          categoryId: category.id,
          seriesId: series.id,
          specs,
        });
      }
    }
  }
  seriesIndexCache = buckets;
  return buckets;
}

/** 向下取整到一位小数，避免把"上限"算大 */
function floorToTenth(value: number): number {
  return Math.floor(value * 10) / 10;
}

export function getSpecSizing(spec: ProductSpec): SpecSizing | null {
  const radii = (spec.bendRadii ?? []).filter(
    (r) => Number.isFinite(r) && r > 0,
  );
  if (
    radii.length === 0 ||
    !Number.isFinite(spec.innerWidth) ||
    !Number.isFinite(spec.innerHeight) ||
    spec.innerWidth <= 0 ||
    spec.innerHeight <= 0
  ) {
    return null;
  }

  const minRadius = Math.min(...radii);
  const sectionAreaMm2 = spec.innerWidth * spec.innerHeight;

  const seriesSpecs = getSpecsBySeries(spec.categoryId, spec.seriesId);
  // 同系列内尺寸完全相同的其他型号：data 里存在 WSL35/WSL36 这类只差代号的
  // 兄弟规格，把这层关系如实点出来，比让两页文案一模一样要对买家有用。
  const siblingsSameSize = seriesSpecs
    .filter(
      (item) =>
        item.id !== spec.id &&
        item.innerWidth === spec.innerWidth &&
        item.innerHeight === spec.innerHeight,
    )
    .map((item) => item.code)
    .slice(0, 3);
  const widths = Array.from(
    new Set(seriesSpecs.map((item) => item.innerWidth)),
  ).sort((a, b) => a - b);
  const widthRankRaw = widths.indexOf(spec.innerWidth);

  // 同内宽跨系列：每个内高只留一个代表，优先选内高与本型号最接近的系列。
  const candidates: SpecCrossReference[] = [];
  for (const bucket of getSeriesIndex()) {
    if (
      bucket.categoryId === spec.categoryId &&
      bucket.seriesId === spec.seriesId
    ) {
      continue;
    }
    const sameWidth = bucket.specs.filter(
      (item) => item.innerWidth === spec.innerWidth && item.id !== spec.id,
    );
    if (sameWidth.length === 0) continue;
    // 同系列内可能有多个内高，取与本型号内高最接近的那个
    const best = sameWidth.reduce((acc, item) =>
      Math.abs(item.innerHeight - spec.innerHeight) <
      Math.abs(acc.innerHeight - spec.innerHeight)
        ? item
        : acc,
    );
    const seriesMeta = getSeriesById(bucket.categoryId, bucket.seriesId);
    if (!seriesMeta) continue;
    candidates.push({
      specId: best.id,
      code: best.code,
      seriesName: seriesMeta.name,
      innerHeight: best.innerHeight,
    });
  }

  // 同一内高只保留一个系列，避免出现「三个系列都是内高 25」的噪声
  const byHeight = new Map<number, SpecCrossReference>();
  for (const candidate of candidates.sort(
    (a, b) =>
      Math.abs(a.innerHeight - spec.innerHeight) -
      Math.abs(b.innerHeight - spec.innerHeight),
  )) {
    if (!byHeight.has(candidate.innerHeight)) {
      byHeight.set(candidate.innerHeight, candidate);
    }
  }
  const crossSeries = Array.from(byHeight.values())
    .sort((a, b) => a.innerHeight - b.innerHeight)
    .slice(0, CROSS_SERIES_LIMIT);

  const seriesMeta = getSeriesById(spec.categoryId, spec.seriesId);

  return {
    innerWidth: spec.innerWidth,
    innerHeight: spec.innerHeight,
    sectionAreaMm2,
    bundleAreaMm2: Math.floor(sectionAreaMm2 * FILL_RATE),
    maxCableDiameter: floorToTenth(spec.innerHeight * CABLE_DIAMETER_RATIO),
    minRadius,
    installClearance: minRadius * 2,
    seriesName: seriesMeta?.name ?? spec.seriesId,
    seriesSpecCount: seriesSpecs.length,
    seriesWidthCount: widths.length,
    seriesMinWidth: widths[0] ?? spec.innerWidth,
    seriesMaxWidth: widths[widths.length - 1] ?? spec.innerWidth,
    widthRank: widthRankRaw >= 0 ? widthRankRaw + 1 : 1,
    crossSeries,
    siblingsSameSize,
  };
}

/** 千分位与小数分隔符按语种惯例处理（欧陆用空格 + 逗号） */
function num(value: number, locale: Locale, digits = 0): string {
  const fixed = digits > 0 ? value.toFixed(digits) : Math.round(value).toString();
  const [intPart, decPart] = fixed.split(".");
  const isAnglo = locale === "zh" || locale === "en" || locale === "vi";
  const groupSep = isAnglo ? "," : " ";
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, groupSep);
  if (decPart === undefined) return grouped;
  return `${grouped}${isAnglo ? "." : ","}${decPart}`;
}

const LABELS: Record<Locale, [string, string, string, string]> = {
  zh: [
    "内部可用截面",
    "建议线束总截面（70% 填充）",
    "单根线缆外径上限",
    "最小弯曲半径",
  ],
  en: [
    "Inside usable section",
    "Bundle section (70% fill)",
    "Max. single cable OD",
    "Min. bend radius",
  ],
  vi: [
    "Tiết diện lòng",
    "Tiết diện bó cáp (lấp đầy 70%)",
    "Đường kính cáp tối đa",
    "Bán kính uốn nhỏ nhất",
  ],
  es: [
    "Sección interior útil",
    "Sección del haz (70% relleno)",
    "Ø máx. de un cable",
    "Radio de curvatura mín.",
  ],
  it: [
    "Sezione interna utile",
    "Sezione fascio (70% riempimento)",
    "Ø max. cavo singolo",
    "Raggio di curvatura min.",
  ],
  ru: [
    "Внутреннее сечение",
    "Сечение пучка (заполнение 70%)",
    "Макс. Ø кабеля",
    "Мин. радиус изгиба",
  ],
  de: [
    "Nutzbarer Innenquerschnitt",
    "Bündelquerschnitt (70 % Füllung)",
    "Max. Ø Einzelkabel",
    "Min. Biegeradius",
  ],
};

/** 俄语用西里尔单位，其余语种沿用 mm / mm² */
function units(locale: Locale): { mm: string; mm2: string; cm2: string } {
  return locale === "ru"
    ? { mm: "мм", mm2: "мм²", cm2: "см²" }
    : { mm: "mm", mm2: "mm²", cm2: "cm²" };
}

export interface SpecSizingCard {
  label: string;
  value: string;
  sub?: string;
}

export interface SpecSizingCopy {
  title: string;
  lead: string;
  cards: SpecSizingCard[];
  seriesLine: string;
  crossTitle?: string;
  crossLinks: { specId: string; label: string }[];
  note: string;
}

interface SizingTexts {
  title: string;
  lead: string;
  /** 系列内定位句：多内宽 */
  seriesRange: string;
  /** 系列内定位句：只有一种内宽、但有多个规格 */
  seriesSingle: string;
  /** 系列内定位句：整个系列只有这一个规格 */
  seriesOnly: string;
  /** 同尺寸兄弟型号一句 */
  sameSize: (codes: string) => string;
  crossTitle: string;
  note: string;
}

export function getSpecSizingCopy(
  spec: ProductSpec,
  locale: Locale,
): SpecSizingCopy | null {
  const sizing = getSpecSizing(spec);
  if (!sizing) return null;

  const u = units(locale);
  const w = sizing.innerWidth;
  const h = sizing.innerHeight;
  const labels = LABELS[locale];
  const seriesName = localizeSeriesName(sizing.seriesName, locale);

  const cards: SpecSizingCard[] = [
    {
      label: labels[0],
      value: `${num(sizing.sectionAreaMm2, locale)} ${u.mm2}`,
      sub: `≈ ${num(sizing.sectionAreaMm2 / 100, locale, 1)} ${u.cm2}`,
    },
    {
      label: labels[1],
      value: `≤ ${num(sizing.bundleAreaMm2, locale)} ${u.mm2}`,
    },
    {
      label: labels[2],
      value: `≤ ${num(sizing.maxCableDiameter, locale, 1)} ${u.mm}`,
    },
    {
      label: labels[3],
      value: `R${num(sizing.minRadius, locale)}`,
      sub: `≥ 2R = ${num(sizing.installClearance, locale)} ${u.mm}`,
    },
  ];

  const n = sizing.seriesSpecCount;
  const wc = sizing.seriesWidthCount;
  const minW = num(sizing.seriesMinWidth, locale);
  const maxW = num(sizing.seriesMaxWidth, locale);
  // 单规格系列不能写成 "65–65 mm"
  const range =
    sizing.seriesMinWidth === sizing.seriesMaxWidth
      ? `${minW} ${u.mm}`
      : `${minW}–${maxW} ${u.mm}`;
  const k = sizing.widthRank;
  const narrower = k - 1;
  const wider = wc - k;

  const texts: Record<Locale, SizingTexts> = {
    zh: {
      title: "选型数据：线束容量与安装空间",
      lead: `按本型号内宽 ${w} ${u.mm}、内高 ${h} ${u.mm} 推算，用于初选阶段判断线束放不放得下、弯曲处需要多大空间。`,
      seriesRange: `${seriesName}共 ${n} 个规格、${wc} 种内宽（${range}）。本型号 ${w} ${u.mm} 内宽在系列内排第 ${k} 档，更窄 ${narrower} 档、更宽 ${wider} 档。`,
      seriesSingle: `${seriesName}在本目录共 ${n} 个规格，内宽统一为 ${range}，按内高区分。下方列出同内宽的其他系列，可直接横向对比。`,
      seriesOnly: `${seriesName}目前只有 ${spec.code} 这一个规格（内宽 ${range}）。下方同内宽的其他系列可直接横向对比。`,
      sameSize: (codes) =>
        `同尺寸（${w}×${h}）另有 ${codes}，型号代号不同，可下载图纸对比后选定。`,
      crossTitle: `同样是 ${w} ${u.mm} 内宽，其他系列可选的内高`,
      note: `以上数值由内宽、内高与弯曲半径按几何关系推算（线束总截面按 70% 填充率、单根线缆外径按内高 75%、净空按 2 倍弯曲半径），属初选参考，不是检测报告数据；实际布线请以线缆厂家标称的最小弯曲半径和现场安装空间为准。`,
    },
    en: {
      title: "Sizing data: bundle capacity and installation space",
      lead: `Derived from this model's ${w} ${u.mm} inner width and ${h} ${u.mm} inner height, to check whether your bundle fits and how much room the bend needs.`,
      seriesRange: `${seriesName} offers ${n} sizes across ${wc} inner widths (${range}). This model's ${w} ${u.mm} width is No. ${k} of ${wc}, with ${narrower} narrower and ${wider} wider options.`,
      seriesSingle: `${seriesName} currently has ${n} sizes at ${range} inner width, split by inner height. The same-width series below can be compared directly.`,
      seriesOnly: `${seriesName} currently lists only ${spec.code} (${range} inner width). The same-width series below can be compared directly.`,
      sameSize: (codes) =>
        `The same ${w}×${h} size is also listed as ${codes}; compare the drawings before choosing.`,
      crossTitle: `Other series with the same ${w} ${u.mm} inner width`,
      note: `Figures are derived geometrically from inner width, inner height and bend radii (bundle at 70% fill, single cable OD at 75% of inner height, clearance at 2× radius). They are a first-pass selection aid, not test-report data. Confirm against the cable maker's rated bend radius and your actual installation space.`,
    },
    vi: {
      title: "Dữ liệu chọn mã: dung lượng bó cáp và không gian lắp đặt",
      lead: `Tính từ chiều rộng trong ${w} ${u.mm} và chiều cao trong ${h} ${u.mm} của mã này, để sơ bộ xem bó cáp có lọt không và chỗ uốn cần bao nhiêu không gian.`,
      seriesRange: `${seriesName} có ${n} kích thước với ${wc} mức chiều rộng trong (${range}). Chiều rộng ${w} ${u.mm} của mã này đứng thứ ${k}/${wc}, có ${narrower} mức hẹp hơn và ${wider} mức rộng hơn.`,
      seriesSingle: `${seriesName} hiện có ${n} kích thước, chiều rộng trong ${range}, phân biệt theo chiều cao trong. Các dòng cùng chiều rộng bên dưới có thể so sánh trực tiếp.`,
      seriesOnly: `${seriesName} hiện chỉ có ${spec.code} (chiều rộng trong ${range}). Các dòng cùng chiều rộng bên dưới có thể so sánh trực tiếp.`,
      sameSize: (codes) =>
        `Cùng kích thước ${w}×${h} còn có ${codes} với mã khác, nên tải bản vẽ so sánh trước khi chọn.`,
      crossTitle: `Cùng chiều rộng ${w} ${u.mm} ở các dòng khác`,
      note: `Các số liệu trên được tính theo hình học từ chiều rộng, chiều cao và bán kính uốn (bó cáp lấp đầy 70%, đường kính cáp bằng 75% chiều cao trong, khoảng trống bằng 2 lần bán kính uốn). Đây là số liệu tham khảo để chọn sơ bộ, không phải kết quả đo kiểm; khi đi dây thực tế, hãy đối chiếu bán kính uốn danh định của nhà sản xuất cáp và không gian lắp đặt thực tế.`,
    },
    es: {
      title: "Datos de selección: capacidad del haz y espacio de instalación",
      lead: `Calculado a partir del ancho interior de ${w} ${u.mm} y la altura interior de ${h} ${u.mm} de este modelo, para comprobar si el haz cabe y cuánto espacio necesita la curva.`,
      seriesRange: `${seriesName} ofrece ${n} medidas en ${wc} anchos interiores (${range}). El ancho de ${w} ${u.mm} de este modelo ocupa el puesto ${k} de ${wc}, con ${narrower} opciones más estrechas y ${wider} más anchas.`,
      seriesSingle: `${seriesName} tiene ${n} medidas en un ancho interior de ${range}, diferenciadas por altura interior. Las series del mismo ancho indicadas abajo se pueden comparar directamente.`,
      seriesOnly: `${seriesName} solo incluye ${spec.code} (ancho interior ${range}). Las series del mismo ancho indicadas abajo se pueden comparar directamente.`,
      sameSize: (codes) =>
        `La misma medida ${w}×${h} también existe como ${codes}; conviene comparar los planos antes de elegir.`,
      crossTitle: `Otras series con el mismo ancho interior de ${w} ${u.mm}`,
      note: `Los valores se deducen geométricamente del ancho, la altura y los radios de curvatura (haz al 70% de relleno, Ø de cable al 75% de la altura interior, espacio libre de 2× el radio). Son una ayuda de preselección, no datos de informe de ensayo; confirme con el radio de curvatura nominal del fabricante de cable y su espacio real de instalación.`,
    },
    it: {
      title: "Dati di selezione: capacità del fascio e spazio di installazione",
      lead: `Calcolati dalla larghezza interna di ${w} ${u.mm} e dall'altezza interna di ${h} ${u.mm} di questo modello, per verificare se il fascio entra e quanto spazio serve alla curva.`,
      seriesRange: `${seriesName} conta ${n} misure su ${wc} larghezze interne (${range}). La larghezza di ${w} ${u.mm} di questo modello è la ${k}ª su ${wc}, con ${narrower} opzioni più strette e ${wider} più larghe.`,
      seriesSingle: `${seriesName} conta ${n} misure con larghezza interna ${range}, distinte per altezza interna. Le serie della stessa larghezza elencate sotto si possono confrontare direttamente.`,
      seriesOnly: `${seriesName} include solo ${spec.code} (larghezza interna ${range}). Le serie della stessa larghezza elencate sotto si possono confrontare direttamente.`,
      sameSize: (codes) =>
        `La stessa misura ${w}×${h} esiste anche come ${codes}: conviene confrontare i disegni prima di scegliere.`,
      crossTitle: `Altre serie con la stessa larghezza interna di ${w} ${u.mm}`,
      note: `I valori sono dedotti geometricamente da larghezza, altezza e raggi di curvatura (fascio al 70% di riempimento, Ø cavo al 75% dell'altezza interna, spazio libero pari a 2× il raggio). Sono un aiuto alla preselezione, non dati di rapporto di prova; verificare con il raggio di curvatura nominale del costruttore del cavo e con lo spazio reale di installazione.`,
    },
    ru: {
      title: "Данные подбора: ёмкость пучка и место для монтажа",
      lead: `Рассчитано по внутренней ширине ${w} ${u.mm} и внутренней высоте ${h} ${u.mm} этой модели, чтобы на первом этапе понять, войдёт ли пучок и сколько места нужно на изгибе.`,
      seriesRange: `${seriesName}: ${n} типоразмеров, ${wc} значений внутренней ширины (${range}). Ширина ${w} ${u.mm} у этой модели — ${k}-я из ${wc} (${narrower} уже, ${wider} шире).`,
      seriesSingle: `${seriesName}: ${n} типоразмеров, внутренняя ширина ${range}, различаются внутренней высотой. Серии той же ширины ниже можно сравнить напрямую.`,
      seriesOnly: `${seriesName}: только ${spec.code} (внутренняя ширина ${range}). Серии той же ширины ниже можно сравнить напрямую.`,
      sameSize: (codes) =>
        `Тот же размер ${w}×${h} выпускается также как ${codes}; перед выбором сравните чертежи.`,
      crossTitle: `Та же внутренняя ширина ${w} ${u.mm} в других сериях`,
      note: `Значения выведены геометрически из внутренней ширины, высоты и радиусов изгиба (пучок при заполнении 70%, диаметр кабеля — 75% внутренней высоты, свободное место — 2 радиуса изгиба). Это ориентир для предварительного подбора, а не данные протокола испытаний; при монтаже сверяйтесь с номинальным радиусом изгиба кабеля и фактическим местом установки.`,
    },
    de: {
      title: "Auslegungsdaten: Bündelkapazität und Einbauraum",
      lead: `Abgeleitet aus Innenbreite ${w} ${u.mm} und Innenhöhe ${h} ${u.mm} dieses Modells – zur ersten Einschätzung, ob das Kabelbündel hineinpasst und wie viel Platz die Biegung braucht.`,
      seriesRange: `${seriesName} umfasst ${n} Größen mit ${wc} Innenbreiten (${range}). Die Breite ${w} ${u.mm} dieses Modells ist Stufe ${k} von ${wc}: ${narrower} schmalere und ${wider} breitere.`,
      seriesSingle: `${seriesName} umfasst in diesem Katalog ${n} Größen mit einheitlicher Innenbreite ${range}, unterschieden nach Innenhöhe. Serien gleicher Breite sind unten aufgeführt und direkt vergleichbar.`,
      seriesOnly: `${seriesName} umfasst derzeit nur ${spec.code} (Innenbreite ${range}). Serien gleicher Breite sind unten aufgeführt und direkt vergleichbar.`,
      sameSize: (codes) =>
        `Dieselbe Größe (${w}×${h}) gibt es auch als ${codes} – Zeichnungen vergleichen und dann wählen.`,
      crossTitle: `Andere Serien mit derselben Innenbreite ${w} ${u.mm}`,
      note: `Die Werte sind geometrisch aus Innenbreite, Innenhöhe und Biegeradien abgeleitet (Bündel bei 70 % Füllung, Einzelkabel-Ø bei 75 % der Innenhöhe, Freiraum bei 2× Radius). Sie dienen der Vorauswahl und sind keine Prüfberichtsdaten; maßgeblich sind der Nenn-Biegeradius des Kabelherstellers und der tatsächliche Einbauraum.`,
    },
  };

  const text = texts[locale];

  const heightLabel = (value: number): string => {
    const hh = num(value, locale);
    switch (locale) {
      case "zh":
        return `内高 ${hh} ${u.mm}`;
      case "es":
        return `alto ${hh} ${u.mm}`;
      case "it":
        return `alt. ${hh} ${u.mm}`;
      case "vi":
        return `cao ${hh} ${u.mm}`;
      case "ru":
        return `высота ${hh} ${u.mm}`;
      default:
        return `H ${hh} ${u.mm}`;
    }
  };

  return {
    title: text.title,
    lead: text.lead,
    cards,
    seriesLine: `${
      wc > 1
        ? text.seriesRange
        : n > 1
          ? text.seriesSingle
          : text.seriesOnly
    }${
      sizing.siblingsSameSize.length > 0
        ? ` ${text.sameSize(sizing.siblingsSameSize.join(" / "))}`
        : ""
    }`,
    crossTitle: sizing.crossSeries.length > 0 ? text.crossTitle : undefined,
    crossLinks: sizing.crossSeries.map((item) => ({
      specId: item.specId,
      label: `${localizeSeriesName(item.seriesName, locale)} · ${heightLabel(item.innerHeight)}`,
    })),
    note: text.note,
  };
}

/** 「安装净空」标签，结构化数据复用 */
const LABEL_CLEARANCE: Record<Locale, string> = {
  zh: "安装净空（2×弯曲半径）",
  en: "Installation clearance (2× radius)",
  vi: "Khoảng trống lắp đặt (2× bán kính)",
  es: "Espacio libre de instalación (2× radio)",
  it: "Spazio libero di installazione (2× raggio)",
  ru: "Свободное место при монтаже (2× радиус)",
  de: "Einbaufreiraum (2× Biegeradius)",
};

export interface SpecPropertyValue {
  name: string;
  value: string;
}

/**
 * 把页面上的选型数字同步进 Product 结构化数据（schema.org additionalProperty）。
 * 只输出几何推算值，数值与页面正文完全一致，避免 schema 与可见内容对不上。
 */
export function buildSpecAdditionalProperties(
  spec: ProductSpec,
  locale: Locale,
): SpecPropertyValue[] {
  const sizing = getSpecSizing(spec);
  if (!sizing) return [];
  const labels = LABELS[locale];
  const u = units(locale);
  return [
    {
      name: labels[0],
      value: `${num(sizing.innerWidth, locale)} × ${num(sizing.innerHeight, locale)} ${u.mm} = ${num(sizing.sectionAreaMm2, locale)} ${u.mm2}`,
    },
    {
      name: labels[1],
      value: `≤ ${num(sizing.bundleAreaMm2, locale)} ${u.mm2}`,
    },
    {
      name: labels[2],
      value: `≤ ${num(sizing.maxCableDiameter, locale, 1)} ${u.mm}`,
    },
    { name: labels[3], value: `R${num(sizing.minRadius, locale)}` },
    {
      name: LABEL_CLEARANCE[locale],
      value: `≥ ${num(sizing.installClearance, locale)} ${u.mm}`,
    },
  ];
}
