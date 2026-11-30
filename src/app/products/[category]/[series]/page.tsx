import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import ProductBreadcrumb from "@/components/ProductBreadcrumb";
import {
  buildProductBreadcrumbs,
  getAllSeriesParams,
  getCategoryById,
  getSeriesById,
  getSeriesDetail,
  getSpecPath,
  getSpecsBySeries,
  localizeCategory,
} from "@/lib/product-catalog";
import { localizeSeriesCode, localizeSeriesDetail } from "@/lib/product-i18n";
import {
  buildBreadcrumbJsonLd,
  buildCollectionPageJsonLd,
  buildFaqJsonLd,
} from "@/lib/product-seo";
import {
  getSeriesDeepCopy,
  getSeriesDeepKeywords,
  getSeriesTitleFocus,
} from "@/lib/product-series-copy";
import { localizeHref, localizeSeriesName } from "@/lib/i18n";
import { getMessages } from "@/lib/i18n/messages";
import { getRequestLocale } from "@/lib/request-locale";
import { buildPageSocialMeta, seoDescription, seoTitle } from "@/lib/seo";
import { absoluteUrl, localeAlternates } from "@/lib/site";
import {
  getApplicationsForSeries,
  getApplicationsLeadForSeries,
  medianInnerWidth,
} from "@/lib/product-applications";

interface SeriesPageProps {
  /** Next.js 15 起动态路由参数为 Promise，需 await 后使用。 */
  params: Promise<{ category: string; series: string }>;
}

export function generateStaticParams() {
  return getAllSeriesParams();
}

export async function generateMetadata({
  params: paramsPromise,
}: SeriesPageProps): Promise<Metadata> {
  const params = await paramsPromise;
  const locale = getRequestLocale();
  const messages = getMessages(locale);
  const rawCategory = getCategoryById(params.category);
  const series = getSeriesById(params.category, params.series);
  const detail = getSeriesDetail(params.series);

  if (!rawCategory || !series) {
    return { title: messages.products.notFound };
  }

  const category = localizeCategory(rawCategory, locale);
  const seriesName = localizeSeriesName(series.name, locale);
  const localizedDetail = localizeSeriesDetail(detail, locale, params.series);
  // 中文系列页有专门的 metaDescription（含内宽档位与半径档位），其余语种沿用模板句。
  const deepCopy = getSeriesDeepCopy(params.series, locale);
  const description = deepCopy
    ? seoDescription(deepCopy.metaDescription)
    : seoDescription(
        localizedDetail?.intro ??
          `${category.name} - ${seriesName} (${localizeSeriesCode(series.code, locale)})`,
      );
  const keywords = getSeriesDeepKeywords(params.series, locale);
  const path = localizeHref(`/products/${params.category}/${params.series}`, locale);
  // 中文系列页的 title 原来只有「15系列 | 微型拖链系列」共 21 字，浪费近 40 个字符预算。
  // 补上内高与内宽区间：这两个是采购方实际比对的参数，也是「内高15拖链」这类词的原词。
  const seriesSpecs = getSpecsBySeries(params.category, params.series);
  const seriesHeight = seriesSpecs[0]?.innerHeight;
  const seriesWidths = seriesSpecs.map((item) => item.innerWidth);
  const seriesMinW = Math.min(...seriesWidths);
  const seriesMaxW = Math.max(...seriesWidths);
  // 只有一个宽度档的系列（如 6 系列、80 系列）不写「10-10mm」这种重复区间。
  const seriesWidthText =
    seriesWidths.length > 0
      ? seriesMinW === seriesMaxW
        ? `内宽${seriesMinW}mm`
        : `内宽${seriesMinW}-${seriesMaxW}mm`
      : "";
  const seriesCatShort = category.name.replace(/系列$/, "");
  // 单规格系列（内宽只有一档）不再把内宽写进 title：那个尺寸词归它唯一的型号页，
  // 系列页改吃「系列名 + 内高 + 认证/场景」，两页各守一个主词（2026-11-30）。
  const titleFocus = getSeriesTitleFocus(params.series, locale);
  const title =
    locale === "zh" && seriesHeight && seriesWidthText
      ? seoTitle(
          titleFocus
            ? `${seriesName} 内高${seriesHeight}mm ${seriesCatShort}｜${titleFocus}`
            : `${seriesName} 内高${seriesHeight}mm ${seriesCatShort} ${seriesWidthText}`,
        )
      : seoTitle(`${seriesName} | ${category.name}`);
  const imageSrc = category.imageSrc;

  return {
    title,
    description,
    ...(keywords ? { keywords } : {}),
    alternates: {
      canonical: absoluteUrl(path),
      languages: localeAlternates(`/products/${params.category}/${params.series}`).languages,
    },
    ...buildPageSocialMeta({
      title,
      description,
      path,
      locale,
      ...(imageSrc
        ? {
            image: {
              url: absoluteUrl(imageSrc),
              alt: seriesName,
            },
          }
        : {}),
    }),
  };
}

export default async function SeriesPage({
  params: paramsPromise,
}: SeriesPageProps) {
  const params = await paramsPromise;
  const locale = getRequestLocale();

  // 便携式旧的空占位系列（0 型号）已由 WSLE / WSLZ 四个真实系列替代（2026-11-05）。
  // 这个 URL 曾出现在 sitemap 的六个语种里，做永久跳转而不是直接 404。
  if (params.series === "portable-std") {
    permanentRedirect(localizeHref("/products/portable", locale));
  }

  const messages = getMessages(locale);
  const copy = messages.products;
  const rawCategory = getCategoryById(params.category);
  const seriesRaw = getSeriesById(params.category, params.series);
  const specs = getSpecsBySeries(params.category, params.series);

  if (!rawCategory || !seriesRaw) {
    notFound();
  }

  const category = localizeCategory(rawCategory, locale);
  const series = {
    ...seriesRaw,
    name: localizeSeriesName(seriesRaw.name, locale),
    code: localizeSeriesCode(seriesRaw.code, locale),
  };
  const detail = localizeSeriesDetail(
    getSeriesDetail(params.series),
    locale,
    params.series,
  );
  const breadcrumbs = buildProductBreadcrumbs(category.id, series.id, undefined, locale);
  const pagePath = localizeHref(`/products/${category.id}/${series.id}`, locale);
  // 中文系列页的深度内容（仅 zh；其他语种为 undefined，渲染与之前一致）
  const deep = getSeriesDeepCopy(params.series, locale);
  const seriesImage = `/images/products/series/${series.id}/a.webp`;
  // 典型应用：按系列代表内宽（型号中位数）选档，与型号页的分档口径一致。
  const applications = getApplicationsForSeries(
    params.series,
    locale,
    medianInnerWidth(specs),
  );
  const applicationsLead = getApplicationsLeadForSeries(params.series, locale);
  // H1 原来只有「15系列」三个字，是全站最强加权位里最浪费的一处。
  // 补成品类 + 内高：「15系列 内高 15mm 微型拖链」，与 title、正文同位对齐。
  const seriesHeading =
    locale === "zh" && specs.length > 0
      ? `${series.name} 内高 ${specs[0].innerHeight}mm ${category.name.replace(/系列$/, "")}`
      : series.name;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(buildBreadcrumbJsonLd(breadcrumbs, pagePath)),
        }}
      />
      {deep && deep.faqs.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(
              buildFaqJsonLd(
                deep.faqs.map((f) => ({ question: f.q, answer: f.a })),
              ),
            ),
          }}
        />
      )}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            buildCollectionPageJsonLd({
              name: series.name,
              description:
                detail?.intro ??
                `${category.name} - ${series.name}`,
              pageUrl: pagePath,
              locale,
              items: specs.map((spec) => ({
                name: spec.code,
                url: localizeHref(getSpecPath(spec.id), locale),
                image: spec.images?.[0]?.src,
              })),
            }),
          ),
        }}
      />

      <div className="bg-gray-50">
        <section className="page-hero px-4 py-14 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <ProductBreadcrumb items={breadcrumbs} tone="onInk" locale={locale} />
            <p className="text-sm font-medium text-brand-accent">
              {category.name}
            </p>
            <h1 className="mt-2 text-3xl font-bold text-white sm:text-4xl">
              {seriesHeading}
            </h1>
            {detail && (
              <p className="mt-4 max-w-3xl text-white/80">
                {deep?.lead ?? detail.intro}
              </p>
            )}
          </div>
        </section>

        <section className="px-4 py-12 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <div className="relative mb-10 aspect-[16/10] overflow-hidden rounded-xl border border-gray-200 bg-white">
              <Image
                src={seriesImage}
                alt={series.name}
                fill
                sizes="100vw"
                className="object-contain"
                priority
              />
            </div>
            {detail && (
              <dl className="mb-10 grid gap-4 rounded-xl border border-gray-200 bg-white p-6 sm:grid-cols-3">
                <div>
                  <dt className="text-xs text-foreground/50">{copy.material}</dt>
                  <dd className="mt-1 text-sm font-medium text-brand-primary">
                    {detail.material}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-foreground/50">{copy.openType}</dt>
                  <dd className="mt-1 text-sm font-medium text-brand-primary">
                    {detail.openType}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-foreground/50">{copy.tempRange}</dt>
                  <dd className="mt-1 text-sm font-medium text-brand-primary">
                    {detail.tempRange}
                  </dd>
                </div>
              </dl>
            )}

            <h2 className="text-lg font-semibold text-brand-primary">
              {copy.specsTitle}
            </h2>
            <p className="mt-2 text-sm text-foreground/60">{copy.seriesIntro}</p>
            {specs.length === 1 && locale === "zh" ? (
              <p className="mt-4 rounded-lg border border-brand-secondary/25 bg-white px-4 py-3 text-sm leading-relaxed text-foreground/70">
                本系列在目录里只有{" "}
                <strong className="text-brand-primary">{specs[0].code}</strong>{" "}
                这一个规格（内高 {specs[0].innerHeight}mm × 内宽{" "}
                {specs[0].innerWidth}mm），下面这张表就是全部规格。完整参数、3D
                图纸与选型数据在型号页。
              </p>
            ) : null}

            {specs.length > 0 ? (
              <div className="mt-6 overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-sm">
                <table className="min-w-[640px] w-full divide-y divide-gray-200 text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-3 py-3 text-left font-medium text-foreground/60 sm:px-6">
                        {copy.specCode}
                      </th>
                      <th className="px-3 py-3 text-left font-medium text-foreground/60 sm:px-6">
                        {copy.innerHeight}
                      </th>
                      <th className="px-3 py-3 text-left font-medium text-foreground/60 sm:px-6">
                        {copy.innerWidth}
                      </th>
                      <th className="px-3 py-3 text-left font-medium text-foreground/60 sm:px-6">
                        {copy.bendRadius}
                      </th>
                      <th className="px-3 py-3 text-left font-medium text-foreground/60 sm:px-6">
                        {copy.actions}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {specs.map((spec) => (
                      <tr key={spec.id} className="hover:bg-gray-50/80">
                        <td className="px-3 py-4 font-medium text-brand-primary sm:px-6">
                          {spec.code}
                        </td>
                        <td className="px-3 py-4 text-foreground/70 sm:px-6">
                          {spec.innerHeight} mm
                        </td>
                        <td className="px-3 py-4 text-foreground/70 sm:px-6">
                          {spec.innerWidth} mm
                        </td>
                        <td className="px-3 py-4 text-foreground/70 sm:px-6">
                          {spec.bendRadii.map((r) => `R${r}`).join(" / ")}
                        </td>
                        <td className="px-3 py-4 sm:px-6">
                          <Link
                            href={localizeHref(getSpecPath(spec.id), locale)}
                            className="font-medium text-brand-secondary hover:text-brand-primary"
                          >
                            {messages.viewSpecs}
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="mt-6 rounded-xl border border-dashed border-gray-300 bg-white p-12 text-center">
                <p className="text-foreground/60">
                  {`${series.name} — ${copy.noSpecs}`}
                </p>
                <Link
                  href={localizeHref("/contact", locale)}
                  className="mt-4 inline-block text-sm font-medium text-brand-secondary hover:text-brand-primary"
                >
                  {copy.contactSales}
                </Link>
              </div>
            )}

            {category.id === "portable" && (
              <div className="mt-6 rounded-lg border border-dashed border-brand-secondary/30 bg-white px-5 py-4">
                <p className="text-sm leading-relaxed text-foreground/70">
                  {copy.toolingNotice}
                </p>
                <a
                  href={`/datasheets/orders/${series.id}/install-dimensions.pdf`}
                  download
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-brand-secondary hover:text-brand-primary"
                >
                  {copy.downloadDrawing}
                </a>
              </div>
            )}

            {deep && (
              <>
                <div className="mt-16 border-t border-gray-200 pt-10">
                  <h2 className="text-xl font-semibold text-brand-primary">
                    {`${series.name}选型要点`}
                  </h2>
                  <p className="mt-2 max-w-4xl text-sm leading-relaxed text-foreground/60">
                    {deep.lead}
                  </p>
                  <div className="mt-6 space-y-7">
                    {deep.sections.map((section) => (
                      <div key={section.title}>
                        <h3 className="text-base font-semibold text-brand-primary">
                          {section.title}
                        </h3>
                        <p className="mt-2 max-w-4xl text-sm leading-relaxed text-foreground/70">
                          {section.body}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-10">
                  <h2 className="text-lg font-semibold text-brand-primary">
                    规格速查
                  </h2>
                  <dl className="mt-4 divide-y divide-gray-100 overflow-hidden rounded-xl border border-gray-200 bg-white">
                    {deep.keyPoints.map((point) => (
                      <div
                        key={point.label}
                        className="grid grid-cols-1 gap-1 px-5 py-3 sm:grid-cols-3 sm:items-baseline"
                      >
                        <dt className="text-xs font-medium text-foreground/50 sm:text-sm">
                          {point.label}
                        </dt>
                        <dd className="text-sm font-medium text-brand-primary sm:col-span-2">
                          {point.value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                  <p className="mt-3 text-xs leading-relaxed text-foreground/45">
                    以上为常规档位。具体内高、内宽、弯曲半径以本页规格表为准，非标尺寸单独评估。
                  </p>
                </div>

                <div className="mt-12">
                  <h2 className="text-lg font-semibold text-brand-primary">
                    常见问题
                  </h2>
                  <dl className="mt-4 space-y-5">
                    {deep.faqs.map((faq) => (
                      <div
                        key={faq.q}
                        className="rounded-xl border border-gray-200 bg-white p-5"
                      >
                        <dt className="text-sm font-semibold text-brand-primary">
                          {faq.q}
                        </dt>
                        <dd className="mt-2 text-sm leading-relaxed text-foreground/70">
                          {faq.a}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>

                <div className="mt-12 rounded-xl border border-gray-200 bg-white p-6">
                  <h2 className="text-sm font-semibold text-brand-primary">
                    相关阅读
                  </h2>
                  <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                    {deep.related.map((item) => (
                      <li key={item.href}>
                        <Link
                          href={localizeHref(item.href, locale)}
                          className="text-sm text-brand-secondary underline-offset-4 hover:underline"
                        >
                          {item.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </>
            )}
          </div>
        </section>

        {applications.length > 0 && (
          <section className="px-4 pb-12 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-7xl">
              <h2 className="text-lg font-semibold text-brand-primary">
                {copy.applications}
              </h2>
              {applicationsLead ? (
                <p className="mt-2 max-w-4xl text-sm leading-relaxed text-foreground/70">
                  {applicationsLead}
                </p>
              ) : null}
              <ul className="mt-4 flex flex-wrap gap-2">
                {applications.map((app) => (
                  <li
                    key={app}
                    className="rounded-full border border-brand-primary/20 bg-white px-4 py-1.5 text-sm text-brand-primary"
                  >
                    {app}
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}
      </div>
    </>
  );
}
