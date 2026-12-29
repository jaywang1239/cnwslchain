import catalogData from "../../data/product-catalog.json";
import specsData from "../../data/product-specs.json";
import portableData from "./portable-specs.json";
import {
  categoryCopy,
  getMessages,
  localizeHref,
  localizeSeriesName,
  type Locale,
} from "@/lib/i18n";
import {
  localizeMaterial,
  localizeOpenType,
  localizeSeriesCode,
} from "@/lib/product-i18n";

export interface ProductSeries {
  id: string;
  name: string;
  code: string;
  specCount: number;
}

export interface ProductCategory {
  id: string;
  name: string;
  description: string;
  intro: string;
  applications: string[];
  series: ProductSeries[];
  imageSrc?: string;
  imageAlt?: string;
}

export const CATEGORY_IMAGE = {
  width: 1600,
  height: 1000,
} as const;

/** 分类图响应式档位（脚本生成的额外文件，与原图同目录） */
export const CATEGORY_IMAGE_VARIANTS = [640, 960] as const;

/**
 * 分类图的响应式 srcSet（2026-10-08 新增）。
 *
 * 背景：分类图原图 1600x1000，而实际使用场景都很小——
 * 首页跑马灯卡显示宽 280–320px、产品列表卡约 426px（2× 屏也只需 560–852px），
 * 原图冗余 4–6 倍。站点用 `next/image` 且 `images.unoptimized: true`，
 * 该模式下 next/image 不生成 srcset，浏览器只能整张下载原图。
 *
 * 这里手工构造 srcSet，配合各处的 sizes 让浏览器按 视口×DPR 自取最接近的档位；
 * 分类页 100vw 大图仍会取回 1600 原图，社交分享卡（og:image）也继续用原图。
 */
export function categoryImageSrcSet(imageSrc: string): string {
  const match = /^(.*)\.webp$/.exec(imageSrc);
  if (!match) return imageSrc;
  const base = match[1];
  const widths = CATEGORY_IMAGE_VARIANTS.map((w) => `${base}-${w}.webp ${w}w`);
  return [...widths, `${imageSrc} ${CATEGORY_IMAGE.width}w`].join(", ");
}

export interface SeriesDetail {
  intro: string;
  material: string;
  openType: string;
  tempRange: string;
}

export interface ProductImage {
  src: string;
  alt: string;
}

export interface ProductFaq {
  question: string;
  answer: string;
}

export interface ProductSpec {
  id: string;
  categoryId: string;
  seriesId: string;
  innerHeight: number;
  innerWidth: number;
  code: string;
  connector: string;
  bendRadii: number[];
  material: string;
  openType: string;
  seoTitle?: string;
  seoDescription?: string;
  summary?: string;
  features?: string[];
  applications?: string[];
  faqs?: ProductFaq[];
  images?: ProductImage[];
  drawingUrl?: string;
}

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface CatalogFile {
  categories: ProductCategory[];
  seriesDetails: Record<string, SeriesDetail>;
}

/**
 * 便携式（WSLE / WSLZ）型号读取层。
 *
 * 为什么不直接改 data/product-catalog.json 与 data/product-specs.json：
 * 本地 data/ 落后线上，整文件提交会覆盖掉线上后来新增的内容。
 * 这里按分类 / 系列 / 型号三个粒度做叠加覆盖，原始 JSON 一个字节都不动。
 */
interface PortableFile {
  series: ProductSeries[];
  seriesDetails: Record<string, SeriesDetail>;
  specs: ProductSpec[];
}

const portable = portableData as PortableFile;

const baseCatalog = catalogData as CatalogFile;

const catalog: CatalogFile = {
  categories: baseCatalog.categories.map((category) =>
    category.id === "portable"
      ? { ...category, series: portable.series }
      : category,
  ),
  seriesDetails: { ...baseCatalog.seriesDetails, ...portable.seriesDetails },
};

const specs: ProductSpec[] = [
  ...(specsData as ProductSpec[]),
  ...portable.specs,
];

export function getAllCategories(): ProductCategory[] {
  return catalog.categories;
}

export function getSeriesImageSrc(seriesId: string): string {
  return `/images/products/series/${seriesId}/a.webp`;
}

export function localizeCategory(
  category: ProductCategory,
  locale: Locale,
): ProductCategory {
  const copy = categoryCopy[category.id]?.[locale];
  if (!copy) {
    return category;
  }

  return {
    ...category,
    name: copy.name,
    description: copy.description,
    intro: copy.intro,
    applications: [...copy.applications],
    imageAlt: `${copy.name} | CNWSL`,
    series: category.series.map((series) => ({
      ...series,
      name: localizeSeriesName(series.name, locale),
      code: localizeSeriesCode(series.code, locale),
    })),
  };
}

export function localizeCategories(locale: Locale): ProductCategory[] {
  return getAllCategories().map((category) => localizeCategory(category, locale));
}

export function getCategoryById(categoryId: string): ProductCategory | undefined {
  return catalog.categories.find((category) => category.id === categoryId);
}

export function getSeriesById(
  categoryId: string,
  seriesId: string,
): ProductSeries | undefined {
  const category = getCategoryById(categoryId);
  return category?.series.find((series) => series.id === seriesId);
}

export function getSeriesDetail(seriesId: string): SeriesDetail | undefined {
  return catalog.seriesDetails[seriesId];
}

export function getAllCategoryParams(): { category: string }[] {
  return catalog.categories.map((category) => ({ category: category.id }));
}

export function getAllSeriesParams(): { category: string; series: string }[] {
  return catalog.categories.flatMap((category) =>
    category.series.map((series) => ({
      category: category.id,
      series: series.id,
    })),
  );
}

export function getSpecById(
  categoryId: string,
  seriesId: string,
  specId: string,
): ProductSpec | undefined {
  return specs.find(
    (spec) =>
      spec.categoryId === categoryId &&
      spec.seriesId === seriesId &&
      spec.id === specId,
  );
}

/** Lookup by stable model id (new 3-level URL: /products/model/[spec]). */
export function getSpecByModelId(specId: string): ProductSpec | undefined {
  return specs.find((spec) => spec.id === specId);
}

export function getSpecsBySeries(
  categoryId: string,
  seriesId: string,
): ProductSpec[] {
  return specs.filter(
    (spec) => spec.categoryId === categoryId && spec.seriesId === seriesId,
  );
}

export function getAllSpecParams(): {
  category: string;
  series: string;
  spec: string;
}[] {
  return specs.map((spec) => ({
    category: spec.categoryId,
    series: spec.seriesId,
    spec: spec.id,
  }));
}

/** Unique model ids for /products/model/[spec] static params. */
export function getAllModelParams(): { spec: string }[] {
  const seen = new Set<string>();
  const params: { spec: string }[] = [];
  for (const spec of specs) {
    if (seen.has(spec.id)) continue;
    seen.add(spec.id);
    params.push({ spec: spec.id });
  }
  return params;
}

/**
 * Spec/model page path — max 3 segments under the site root (zh):
 * /products/model/{specId}
 * Locale prefixes (/en, /vi, …) are added via localizeHref.
 */
export function getSpecPath(
  _categoryId: string,
  _seriesId: string,
  specId: string,
): string;
export function getSpecPath(specId: string): string;
export function getSpecPath(
  categoryIdOrSpecId: string,
  seriesId?: string,
  specId?: string,
): string {
  const id = specId ?? categoryIdOrSpecId;
  return `/products/model/${id}`;
}

export function buildProductBreadcrumbs(
  categoryId?: string,
  seriesId?: string,
  spec?: ProductSpec,
  locale: Locale = "zh",
): BreadcrumbItem[] {
  const m = getMessages(locale);
  const items: BreadcrumbItem[] = [
    { label: m.home, href: localizeHref("/", locale) },
    {
      label: m.nav.products,
      href: categoryId ? localizeHref("/products", locale) : undefined,
    },
  ];

  if (!categoryId) {
    return items;
  }

  const category = getCategoryById(categoryId);
  if (!category) {
    return items;
  }

  const localized = localizeCategory(category, locale);

  items.push({
    label: localized.name,
    href:
      seriesId || spec
        ? localizeHref(`/products/${categoryId}`, locale)
        : undefined,
  });

  if (seriesId) {
    const series = getSeriesById(categoryId, seriesId);
    if (series) {
      items.push({
        label: localizeSeriesName(series.name, locale),
        href: spec
          ? localizeHref(`/products/${categoryId}/${seriesId}`, locale)
          : undefined,
      });
    }
  }

  if (spec) {
    items.push({ label: `${spec.code}` });
  }

  return items;
}

export function getSpecDisplayTitle(
  spec: ProductSpec,
  seriesName: string,
  locale: Locale = "zh",
): string {
  const openType = localizeOpenType(spec.openType, locale);
  /*
   * 2026-11-07：标题带上型号代码。
   *
   * 原来只拼「系列 + 开口型式 + 内高 + 内宽」，而 WSL35 与 WSL36 这类同族系列
   * 的内高内宽档位完全重合，于是 226 个型号页的 H1 两两重复（72 组），
   * 详情页 H1 也就失去了唯一性。型号代码是这一页唯一不重复的标识，放最前面。
   *
   * 无尘/便携式的型号代码本身就以系列名开头（WWC15-15-25），此时系列名不再重复。
   */
  const seriesLabel = spec.code.startsWith(seriesName) ? "" : `${seriesName} `;
  switch (locale) {
    case "en":
      return `${spec.code} ${seriesLabel}${openType} cable carrier, inner height ${spec.innerHeight} mm, inner width ${spec.innerWidth} mm`;
    case "vi":
      return `${spec.code} ${seriesLabel}xích dẫn cáp ${openType}, chiều cao trong ${spec.innerHeight} mm, chiều rộng trong ${spec.innerWidth} mm`;
    case "es":
      return `${spec.code} ${seriesLabel}portacables ${openType}, altura interior ${spec.innerHeight} mm, ancho interior ${spec.innerWidth} mm`;
    case "it":
      return `${spec.code} ${seriesLabel}catena portacavi ${openType}, altezza interna ${spec.innerHeight} mm, larghezza interna ${spec.innerWidth} mm`;
    case "ru":
      return `${spec.code} ${seriesLabel}кабельная цепь ${openType}, внутренняя высота ${spec.innerHeight} мм, внутренняя ширина ${spec.innerWidth} мм`;
    case "de":
      return `${spec.code} ${seriesLabel}${openType}-Schleppkette, Innenhöhe ${spec.innerHeight} mm, Innenbreite ${spec.innerWidth} mm`;
    default:
      return `${spec.code} ${seriesLabel}${openType}拖链 内高${spec.innerHeight}mm 内宽${spec.innerWidth}mm`;
  }
}

export function getDefaultSpecSummary(
  spec: ProductSpec,
  seriesName: string,
  categoryName: string,
  locale: Locale = "zh",
): string {
  const radii = spec.bendRadii.map((r) => `R${r}`).join(" / ");
  const material = localizeMaterial(spec.material, locale);
  switch (locale) {
    case "en":
      return `${spec.code} is a CNWSL ${categoryName} ${seriesName} carrier with ${spec.innerHeight} mm inner height, ${spec.innerWidth} mm inner width, ${material}, and bend radii ${radii}.`;
    case "vi":
      return `${spec.code} thuộc dòng ${categoryName} ${seriesName} của CNWSL, chiều cao trong ${spec.innerHeight} mm, chiều rộng trong ${spec.innerWidth} mm, vật liệu ${material}, bán kính uốn ${radii}.`;
    case "es":
      return `${spec.code} es un portacables CNWSL de ${categoryName} ${seriesName}, con altura interior ${spec.innerHeight} mm, ancho interior ${spec.innerWidth} mm, material ${material} y radios de curvatura ${radii}.`;
    case "it":
      return `${spec.code} è una catena portacavi CNWSL della serie ${categoryName} ${seriesName}, con altezza interna ${spec.innerHeight} mm, larghezza interna ${spec.innerWidth} mm, materiale ${material} e raggi di curvatura ${radii}.`;
    case "ru":
      return `${spec.code} — кабельная цепь CNWSL серии ${categoryName} ${seriesName} с внутренней высотой ${spec.innerHeight} мм, внутренней шириной ${spec.innerWidth} мм, материалом ${material} и радиусами изгиба ${radii}.`;
    case "de":
      return `${spec.code} – Schleppkette von CNWSL, ${categoryName} ${seriesName}, Innenhöhe ${spec.innerHeight} mm, Innenbreite ${spec.innerWidth} mm, Werkstoff ${material}, Biegeradien ${radii}.`;
    default:
      return `${spec.code} 属于威仕龙 ${categoryName} ${seriesName}，内高 ${spec.innerHeight}mm、内宽 ${spec.innerWidth}mm，材质 ${material}，可选弯曲半径 ${radii}。`;
  }
}

export function getDefaultSpecFeatures(
  spec: ProductSpec,
  locale: Locale = "zh",
): string[] {
  const lines = buildSpecFeatureLines(spec, locale);
  // 便携式部分型号画册未给接头代号，末行「配套接头」留空会渲染成一个孤立标签。
  // 各语种分支都把接头放在数组最后一项，这里直接砍掉最后一项即可。
  return spec.connector ? lines : lines.slice(0, -1);
}

function buildSpecFeatureLines(
  spec: ProductSpec,
  locale: Locale = "zh",
): string[] {
  const openType = localizeOpenType(spec.openType, locale);
  const material = localizeMaterial(spec.material, locale);
  const join = locale === "zh" ? "、" : ", ";
  const radii = spec.bendRadii.map((r) => `R${r}`).join(join);

  switch (locale) {
    case "en":
      return [
        `${openType} design for industrial cable protection`,
        `Inner height ${spec.innerHeight} mm / inner width ${spec.innerWidth} mm`,
        `Bend radii ${radii}`,
        `Material ${material}`,
        `Matching connector ${spec.connector}`,
      ];
    case "vi":
      return [
        `Thiết kế ${openType} bảo vệ cáp công nghiệp`,
        `Chiều cao trong ${spec.innerHeight} mm / chiều rộng trong ${spec.innerWidth} mm`,
        `Bán kính uốn ${radii}`,
        `Vật liệu ${material}`,
        `Đầu nối tương thích ${spec.connector}`,
      ];
    case "es":
      return [
        `Diseño ${openType} para protección de cables industriales`,
        `Altura interior ${spec.innerHeight} mm / ancho interior ${spec.innerWidth} mm`,
        `Radios de curvatura ${radii}`,
        `Material ${material}`,
        `Conector compatible ${spec.connector}`,
      ];
    case "it":
      return [
        `Design ${openType} per protezione cavi industriali`,
        `Altezza interna ${spec.innerHeight} mm / larghezza interna ${spec.innerWidth} mm`,
        `Raggi di curvatura ${radii}`,
        `Materiale ${material}`,
        `Connettore abbinato ${spec.connector}`,
      ];
    case "ru":
      return [
        `Конструкция ${openType} для защиты промышленных кабелей`,
        `Внутренняя высота ${spec.innerHeight} мм / внутренняя ширина ${spec.innerWidth} мм`,
        `Радиусы изгиба ${radii}`,
        `Материал ${material}`,
        `Совместимый соединитель ${spec.connector}`,
      ];
    case "de":
      return [
        `${openType}-Bauform für den Schutz industrieller Kabel`,
        `Innenhöhe ${spec.innerHeight} mm / Innenbreite ${spec.innerWidth} mm`,
        `Biegeradien ${radii}`,
        `Werkstoff ${material}`,
        `Passender Anschluss ${spec.connector}`,
      ];
    default:
      return [
        `${openType}结构，适用于工业设备线缆保护`,
        `内高 ${spec.innerHeight}mm / 内宽 ${spec.innerWidth}mm`,
        `可选弯曲半径 ${radii}`,
        `材质 ${material}`,
        `配套接头 ${spec.connector}`,
      ];
  }
}
