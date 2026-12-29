import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import InquiryForm from "@/components/InquiryForm";
import ProductBreadcrumb from "@/components/ProductBreadcrumb";
import ProductGallery from "@/components/ProductGallery";
import {
  buildProductBreadcrumbs,
  getAllModelParams,
  getCategoryById,
  getDefaultSpecFeatures,
  getDefaultSpecSummary,
  getSeriesById,
  getSpecByModelId,
  getSpecDisplayTitle,
  getSpecPath,
  getSpecsBySeries,
  localizeCategory,
} from "@/lib/product-catalog";
import {
  localizeImageAlt,
  localizeMaterial,
  localizeOpenType,
} from "@/lib/product-i18n";
import {
  buildBreadcrumbJsonLd,
  buildFaqJsonLd,
  buildProductJsonLd,
} from "@/lib/product-seo";
import { localizeHref, localizeSeriesName, localeOg } from "@/lib/i18n";
import { getMessages } from "@/lib/i18n/messages";
import { getRequestLocale } from "@/lib/request-locale";
import { absoluteUrl, localeAlternates } from "@/lib/site";
import { seoTitle } from "@/lib/seo";
import {
  getApplicationsForSpec,
  getApplicationPhrase,
  getApplicationsLeadForSeries,
} from "@/lib/product-applications";
import { buildSpecImageAlt } from "@/lib/product-image-alt";
import {
  buildSpecAdditionalProperties,
  getSpecSizingCopy,
} from "@/lib/product-spec-insights";

interface SpecPageProps {
  /** Next.js 15 起动态路由参数为 Promise，需 await 后使用。 */
  params: Promise<{ spec: string }>;
}

export function generateStaticParams() {
  return getAllModelParams();
}

export async function generateMetadata({
  params: paramsPromise,
}: SpecPageProps): Promise<Metadata> {
  const params = await paramsPromise;
  const locale = getRequestLocale();
  const messages = getMessages(locale);
  const spec = getSpecByModelId(params.spec);
  if (!spec) {
    return { title: messages.products.notFound };
  }

  const seriesRaw = getSeriesById(spec.categoryId, spec.seriesId);
  const rawCategory = getCategoryById(spec.categoryId);

  if (!seriesRaw || !rawCategory) {
    return { title: messages.products.notFound };
  }

  const category = localizeCategory(rawCategory, locale);
  const seriesName = localizeSeriesName(seriesRaw.name, locale);
  const pagePath = localizeHref(getSpecPath(spec.id), locale);
  const openType = localizeOpenType(spec.openType, locale);
  const material = localizeMaterial(spec.material, locale);

  // 中文 title 按中国人搜索写法排：先「拖链15X25」（百度下拉里真实出现的是这种大写 X 写法），
  // 再型号全串（有图纸的买家按型号搜），最后内高内宽 + 品类 + 品牌。
  // 原写法 `${code} ${openType}拖链 内高..mm_内宽..mm | ${seriesName}厂家-威仕龙CNWSL`
  // 宽度达 62，百度 PC 端约 60 就截断，品牌名与「厂家」二字落在截断区外。
  const catShort = category.name.replace(/系列$/, "");
  const title =
    locale === "zh"
      ? (spec.seoTitle ??
        `拖链${spec.innerHeight}X${spec.innerWidth}_${spec.code}_内高${spec.innerHeight}内宽${spec.innerWidth}${catShort}-威仕龙`)
      : (() => {
          const base = `${category.name} ${spec.code}`;
          const full = seoTitle(`${base} | ${seriesName}`);
          // 完整版被截断时回落到「品类 + 型号」，避免出现 "Silenz… | CNWSL" 这种半截系列名
          return full.includes("…") ? seoTitle(base) : full;
        })();

  const bendText =
    spec.bendRadii && spec.bendRadii.length
      ? `弯曲半径 ${spec.bendRadii.map((r) => `R${r}`).join(" / ")}。`
      : "";

  // 场景短语：把「典型应用」的设备名提到 meta description，搜索摘要里就能看到
  // 「适用于 直线模组、精密滑台…」，既提点击率也强化页面主题。
  // 只取 2 个词：中文摘要超过约 120 字、英文超过 160 字符会被 SERP 截断，
  // 场景词多了反而挤掉后半段的「图纸/样品」卖点。俄语词条本身最长，只放 1 个。
  const appPhrase = getApplicationPhrase(
    spec,
    locale,
    locale === "ru" ? 1 : 2,
  );

  const descriptionByLocale = {
    zh:
      spec.seoDescription ??
      `${spec.code}，内高 ${spec.innerHeight}mm、内宽 ${spec.innerWidth}mm，${material}。${bendText}${appPhrase}提供 3D 图纸与样品测试。`,
    en: `${spec.code}, H ${spec.innerHeight} mm / W ${spec.innerWidth} mm, ${material}. ${appPhrase} 3D drawings available.`,
    vi: `${spec.code}, cao ${spec.innerHeight} mm / rộng ${spec.innerWidth} mm, ${material}. ${appPhrase} Bản vẽ 3D có sẵn.`,
    es: `${spec.code}, alto ${spec.innerHeight} mm / ancho ${spec.innerWidth} mm, ${material}. ${appPhrase} Planos 3D disponibles.`,
    it: `${spec.code}, altezza ${spec.innerHeight} mm / larghezza ${spec.innerWidth} mm, ${material}. ${appPhrase} Disegni 3D disponibili.`,
    ru: `${spec.code}, ${spec.innerHeight}×${spec.innerWidth} мм, ${material}. ${appPhrase} 3D-чертежи по запросу.`,
    de: `${spec.code}, H ${spec.innerHeight} mm / B ${spec.innerWidth} mm, ${material}. ${appPhrase} 3D-Zeichnungen verfügbar.`,
  } as const;
  const description = descriptionByLocale[locale];
  const primaryImage = spec.images?.[0]?.src;
  const primaryAlt = localizeImageAlt(
    spec.images?.[0]?.alt,
    locale,
    spec.code,
  );

  // 中文站补 keywords：产品详情页是长尾流量主力，覆盖型号 + 规格 + 场景词。
  // 按中国人实际搜索写法组织（2026-10-19 百度下拉实证）：
  //   ① 型号整串：WWC15-15-25、WWC15-15-25拖链
  //   ② 尺寸写法：「拖链15X25」「15×25拖链」——下拉里真实出现的是「拖链15X20」这种大写 X
  //   ③ 参数写法：「内高15拖链」比「内高15mm」更贴近口语，且带上「拖链」才成词
  //   ④ 品类 + 厂家：尼龙拖链、塑料拖链、拖链厂家
  // 注意：seriesName 形如「WWC15 无尘拖链」本身已含「拖链」，material 形如「尼龙」，
  // 直接拼会产出「拖链拖链」「尼龙拖链,尼龙拖链」这类重复词，故做去重清洗。
  // 其他语种不填（国内 SEO 只针对中文）。
  const keywords =
    locale === "zh"
      ? Array.from(
          new Set(
            [
              spec.code,
              `${spec.code}拖链`,
              `拖链${spec.innerHeight}X${spec.innerWidth}`,
              `${spec.innerHeight}×${spec.innerWidth}拖链`,
              `${seriesName}型号规格`,
              `${openType}拖链`,
              `内高${spec.innerHeight}拖链`,
              `内宽${spec.innerWidth}拖链`,
              `${material}拖链`,
              ...getApplicationsForSpec(spec, locale)
                .slice(0, 2)
                .map((app) => `${app}拖链`),
              "尼龙拖链",
              "塑料拖链",
              "拖链型号规格",
              "拖链厂家",
            ]
              .map((k) => k.trim())
              .filter(Boolean),
          ),
        )
      : undefined;

  return {
    title,
    description,
    ...(keywords ? { keywords } : {}),
    alternates: {
      canonical: absoluteUrl(pagePath),
      languages: localeAlternates(getSpecPath(spec.id)).languages,
    },
    openGraph: {
      title,
      description,
      url: absoluteUrl(pagePath),
      siteName: messages.brandFull,
      locale: localeOg[locale],
      type: "website",
      ...(primaryImage
        ? { images: [{ url: absoluteUrl(primaryImage), alt: primaryAlt }] }
        : {}),
    },
  };
}

export default async function SpecPage({
  params: paramsPromise,
}: SpecPageProps) {
  const params = await paramsPromise;
  const locale = getRequestLocale();
  const messages = getMessages(locale);
  const copy = messages.products;
  const spec = getSpecByModelId(params.spec);

  if (!spec) {
    notFound();
  }

  const rawCategory = getCategoryById(spec.categoryId);
  const seriesRaw = getSeriesById(spec.categoryId, spec.seriesId);
  const siblingSpecs = getSpecsBySeries(spec.categoryId, spec.seriesId);

  if (!rawCategory || !seriesRaw) {
    notFound();
  }

  const category = localizeCategory(rawCategory, locale);
  const series = {
    ...seriesRaw,
    name: localizeSeriesName(seriesRaw.name, locale),
  };
  const pagePath = localizeHref(getSpecPath(spec.id), locale);
  const displayTitle = getSpecDisplayTitle(spec, series.name, locale);
  const summary =
    locale === "zh" && spec.summary
      ? spec.summary
      : getDefaultSpecSummary(spec, series.name, category.name, locale);
  const features =
    locale === "zh" && spec.features
      ? spec.features
      : getDefaultSpecFeatures(spec, locale);
  const faqs = locale === "zh" ? (spec.faqs ?? []) : [];
  // 典型应用：数据来自 2026-11-28 客户设备清单的选型要点，按内宽分档 + 型号代码抽取，不改 data/ 原始数据。
  const applications = getApplicationsForSpec(spec, locale);
  const applicationsLead = getApplicationsLeadForSeries(spec.seriesId, locale);
  const breadcrumbs = buildProductBreadcrumbs(
    category.id,
    series.id,
    spec,
    locale,
  );
  const openType = localizeOpenType(spec.openType, locale);
  const material = localizeMaterial(spec.material, locale);
  const galleryImages =
    spec.images?.map((image, index) => ({
      ...image,
      alt: buildSpecImageAlt(spec, image.alt, index, locale),
    })) ?? [];
  // 结构化数据里的场景句，与 meta description 用同一份文案，保持一致。
  const structuredAppPhrase = getApplicationPhrase(
    spec,
    locale,
    locale === "ru" ? 1 : 2,
  );
  // 选型数据：由内宽/内高/弯曲半径算出的独有数字（线束容量、单根外径上限、
  // 安装净空、系列内排位、同内宽跨系列对比）。用来挡住「同系列型号正文只差
  // 一个内宽数字」的同质化——这批数字每个型号都不同，且能直接回答买家
  // 第一个问题：我这把线塞得进去吗。口径与免责见 product-spec-insights.ts。
  const sizingCopy = getSpecSizingCopy(spec, locale);

  const productJsonLd = buildProductJsonLd(
    spec,
    category.name,
    series.name,
    pagePath,
    displayTitle,
    locale,
    structuredAppPhrase,
  );
  // 把页面上的选型数字同步进 Product 结构化数据（additionalProperty），
  // 数值与正文卡片完全一致，避免 schema 与可见内容对不上。
  const sizingProps = buildSpecAdditionalProperties(spec, locale);
  const jsonLdScripts = [
    buildBreadcrumbJsonLd(breadcrumbs, pagePath),
    sizingProps.length > 0
      ? {
          ...productJsonLd,
          additionalProperty: sizingProps.map((item) => ({
            "@type": "PropertyValue",
            name: item.name,
            value: item.value,
          })),
        }
      : productJsonLd,
    ...(faqs.length > 0 ? [buildFaqJsonLd(faqs)] : []),
  ];

  return (
    <>
      {jsonLdScripts.map((data, index) => (
        <script
          key={index}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
        />
      ))}

      <article className="bg-gray-50">
        <section className="border-b border-gray-200 bg-white px-4 py-8 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <ProductBreadcrumb items={breadcrumbs} locale={locale} />
            <p className="text-sm font-medium text-brand-secondary">
              {category.name} · {series.name}
            </p>
            <h1 className="mt-2 text-2xl font-bold leading-tight text-brand-primary sm:text-3xl">
              {displayTitle}
            </h1>
            <p className="mt-4 max-w-3xl text-sm leading-relaxed text-foreground/70">
              {summary}
            </p>
          </div>
        </section>

        <section className="px-4 py-10 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <div className="grid gap-10 lg:grid-cols-2 lg:gap-12">
              {galleryImages.length > 0 ? (
                <ProductGallery images={galleryImages} productName={spec.code} locale={locale} />
              ) : (
                <div className="flex aspect-[4/3] items-center justify-center rounded-xl border border-gray-200 bg-white">
                  <p className="text-sm text-foreground/40">{copy.imagePending}</p>
                </div>
              )}

              <div>
                <h2 className="text-lg font-semibold text-brand-primary">
                  {copy.paramsTitle}
                </h2>
                <dl className="mt-4 divide-y divide-gray-200 rounded-xl border border-gray-200 bg-white">
                  <div className="grid grid-cols-3 gap-3 px-4 py-3 sm:gap-4 sm:px-6 sm:py-4">
                    <dt className="text-sm text-foreground/60">{copy.specCode}</dt>
                    <dd className="col-span-2 text-sm font-medium text-brand-primary">
                      {spec.code}
                    </dd>
                  </div>
                  <div className="grid grid-cols-3 gap-3 px-4 py-3 sm:gap-4 sm:px-6 sm:py-4">
                    <dt className="text-sm text-foreground/60">{copy.innerHeight}</dt>
                    <dd className="col-span-2 text-sm font-medium">
                      {spec.innerHeight} mm
                    </dd>
                  </div>
                  <div className="grid grid-cols-3 gap-3 px-4 py-3 sm:gap-4 sm:px-6 sm:py-4">
                    <dt className="text-sm text-foreground/60">{copy.innerWidth}</dt>
                    <dd className="col-span-2 text-sm font-medium">
                      {spec.innerWidth} mm
                    </dd>
                  </div>
                  <div className="grid grid-cols-3 gap-3 px-4 py-3 sm:gap-4 sm:px-6 sm:py-4">
                    <dt className="text-sm text-foreground/60">{copy.openType}</dt>
                    <dd className="col-span-2 text-sm font-medium">
                      {openType}
                    </dd>
                  </div>
                  <div className="grid grid-cols-3 gap-3 px-4 py-3 sm:gap-4 sm:px-6 sm:py-4">
                    <dt className="text-sm text-foreground/60">{copy.material}</dt>
                    <dd className="col-span-2 text-sm font-medium">
                      {material}
                    </dd>
                  </div>
                  {spec.connector ? (
                    <div className="grid grid-cols-3 gap-3 px-4 py-3 sm:gap-4 sm:px-6 sm:py-4">
                      <dt className="text-sm text-foreground/60">{copy.connector}</dt>
                      <dd className="col-span-2 text-sm font-medium">
                        {spec.connector}
                      </dd>
                    </div>
                  ) : null}
                </dl>

                <div className="mt-6 flex flex-wrap gap-3">
                  {spec.drawingUrl ? (
                    <a
                      href={spec.drawingUrl}
                      download
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-md bg-brand-secondary px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-accent"
                    >
                      {copy.downloadDrawing}
                    </a>
                  ) : null}
                  <Link
                    href={localizeHref(
                      `/products/${category.id}/${series.id}`,
                      locale,
                    )}
                    className="inline-flex items-center gap-2 rounded-md border border-brand-primary px-6 py-3 text-sm font-semibold text-brand-primary transition-colors hover:border-brand-secondary hover:text-brand-secondary"
                  >
                    {locale === "zh"
                      ? `查看 ${series.name.replace(/\s*系列$/, "")} 系列说明与选型分界`
                      : copy.backToCategory}
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="border-t border-gray-200 bg-white px-4 py-10 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <h2 className="text-lg font-semibold text-brand-primary">
              {copy.bendRadiiTitle}
            </h2>
            <p className="mt-2 text-sm text-foreground/60">{copy.bendRadiiHint}</p>
            <div className="mt-4 overflow-x-auto rounded-xl border border-gray-200">
              <table className="min-w-[480px] w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-3 py-3 text-left font-medium text-foreground/60 sm:px-6">
                      {copy.bendRadius}
                    </th>
                    <th className="px-3 py-3 text-left font-medium text-foreground/60 sm:px-6">
                      {copy.codeExample}
                    </th>
                    <th className="px-3 py-3 text-left font-medium text-foreground/60 sm:px-6">
                      {copy.note}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 bg-white">
                  {spec.bendRadii.map((radius) => (
                    <tr key={radius}>
                      <td className="px-3 py-4 font-medium text-brand-primary sm:px-6">
                        R{radius}
                      </td>
                      <td className="px-3 py-4 text-foreground/70 sm:px-6">
                        {spec.code}-R{radius}
                      </td>
                      <td className="px-3 py-4 text-foreground/70 sm:px-6">
                        {radius <= 55
                          ? copy.radiusCompact
                          : radius <= 100
                            ? copy.radiusCommon
                            : copy.radiusLong}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {sizingCopy && (
          <section className="border-t border-gray-200 bg-white px-4 py-10 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-7xl">
              <h2 className="text-lg font-semibold text-brand-primary">
                {sizingCopy.title}
              </h2>
              <p className="mt-2 max-w-4xl text-sm leading-relaxed text-foreground/70">
                {sizingCopy.lead}
              </p>
              <dl className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {sizingCopy.cards.map((card) => (
                  <div
                    key={card.label}
                    className="rounded-xl border border-gray-200 bg-gray-50 p-4"
                  >
                    <dt className="text-xs leading-snug text-foreground/60">
                      {card.label}
                    </dt>
                    <dd className="mt-1.5 text-lg font-semibold text-brand-primary">
                      {card.value}
                    </dd>
                    {card.sub ? (
                      <dd className="mt-0.5 text-xs text-foreground/50">
                        {card.sub}
                      </dd>
                    ) : null}
                  </div>
                ))}
              </dl>
              <p className="mt-6 max-w-4xl text-sm leading-relaxed text-foreground/70">
                {sizingCopy.seriesLine}
              </p>
              {sizingCopy.crossLinks.length > 0 && sizingCopy.crossTitle ? (
                <div className="mt-4">
                  <p className="text-sm font-medium text-brand-primary">
                    {sizingCopy.crossTitle}
                  </p>
                  <ul className="mt-2 flex flex-wrap gap-2">
                    {sizingCopy.crossLinks.map((link) => (
                      <li key={link.specId}>
                        <Link
                          href={localizeHref(getSpecPath(link.specId), locale)}
                          className="inline-block rounded-md border border-gray-200 px-3 py-1.5 text-sm text-brand-primary transition-colors hover:border-brand-secondary hover:bg-brand-secondary/5"
                        >
                          {link.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              <p className="mt-4 max-w-4xl text-xs leading-relaxed text-foreground/50">
                {sizingCopy.note}
              </p>
            </div>
          </section>
        )}
        <section className="px-4 py-10 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <h2 className="text-lg font-semibold text-brand-primary">
              {copy.features}
            </h2>
            <ul className="mt-6 grid gap-4 sm:grid-cols-2">
              {features.map((feature) => (
                <li
                  key={feature}
                  className="flex items-start gap-3 rounded-lg border border-gray-200 bg-white p-4"
                >
                  <svg
                    className="mt-0.5 h-5 w-5 shrink-0 text-brand-secondary"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={2}
                    stroke="currentColor"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="m4.5 12.75 6 6 9-13.5"
                    />
                  </svg>
                  <span className="text-sm text-foreground/80">{feature}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {applications.length > 0 && (
          <section className="border-t border-gray-200 bg-white px-4 py-10 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-7xl">
              <h2 className="text-lg font-semibold text-brand-primary">
                {copy.applications}
              </h2>
              {applicationsLead ? (
                <p className="mt-2 max-w-4xl text-sm leading-relaxed text-foreground/70">
                  {applicationsLead}
                </p>
              ) : null}
              <div className="mt-4 flex flex-wrap gap-2">
                {applications.map((app) => (
                  <span
                    key={app}
                    className="rounded-full bg-brand-primary/5 px-4 py-1.5 text-sm text-brand-primary"
                  >
                    {app}
                  </span>
                ))}
              </div>
            </div>
          </section>
        )}

        {faqs.length > 0 && (
          <section className="px-4 py-10 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-7xl">
              <h2 className="text-lg font-semibold text-brand-primary">
                {copy.faq}
              </h2>
              <dl className="mt-6 space-y-4">
                {faqs.map((faq) => (
                  <div
                    key={faq.question}
                    className="rounded-xl border border-gray-200 bg-white p-6"
                  >
                    <dt className="font-medium text-brand-primary">
                      {faq.question}
                    </dt>
                    <dd className="mt-2 text-sm leading-relaxed text-foreground/70">
                      {faq.answer}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </section>
        )}

        {siblingSpecs.length > 1 && (
          <section className="border-t border-gray-200 bg-white px-4 py-10 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-7xl">
              <h2 className="text-lg font-semibold text-brand-primary">
                {`${series.name} — ${copy.related}`}
              </h2>
              <ul className="mt-4 flex flex-wrap gap-2">
                {siblingSpecs
                  .filter((s) => s.id !== spec.id)
                  .map((s) => (
                    <li key={s.id}>
                      <Link
                        href={localizeHref(getSpecPath(s.id), locale)}
                        className="inline-block rounded-md border border-gray-200 px-3 py-1.5 text-sm text-brand-primary transition-colors hover:border-brand-secondary hover:bg-brand-secondary/5"
                      >
                        {s.code}
                      </Link>
                    </li>
                  ))}
              </ul>
            </div>
          </section>
        )}

        <section className="px-4 py-12 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-xl rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:p-8">
            <h2 className="text-xl font-bold text-brand-primary">
              {copy.inquiryTitle}
            </h2>
            <p className="mt-2 text-sm text-foreground/70">{copy.inquiryHint}</p>
            <div className="mt-6">
              <InquiryForm productName={spec.code} locale={locale} />
            </div>
          </div>
        </section>
      </article>
    </>
  );
}
