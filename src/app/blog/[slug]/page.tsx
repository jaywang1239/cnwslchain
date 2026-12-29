import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  formatPublishedAt,
  getAllPostSlugs,
  getPostBySlug,
  hasFeaturedImage,
  isDevEnvironment,
} from "@/lib/posts";
import { localizePostContent, getPostAvailableLocales } from "@/lib/content-i18n";
import { BlogBody } from "@/lib/blog-markdown";
import { localizeHref, localeHtmlLang, type Locale } from "@/lib/i18n";
import { getMessages } from "@/lib/i18n/messages";
import { getRequestLocale } from "@/lib/request-locale";
import {
  buildPageSocialMeta,
  buildSimpleBreadcrumbJsonLd,
  seoDescription,
  seoTitle,
} from "@/lib/seo";
import { absoluteUrl, localeAlternatesFor, siteConfig } from "@/lib/site";

interface BlogPostPageProps {
  /** Next.js 15 起动态路由参数为 Promise，需 await 后使用。 */
  params: Promise<{ slug: string }>;
}

/**
 * 该语种没有正文译文的文章不生成页面（避免「英文正文 + 非英语种」）。
 * 规则唯一来源：content-i18n 的 getPostAvailableLocales()
 * （vi/es/it/ru 下只有中英正文的 4 篇、de 下全部文章）。
 */
function blockedForLocale(locale: Locale, slug: string): boolean {
  return !getPostAvailableLocales(slug).includes(locale);
}

export function generateStaticParams() {
  return getAllPostSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({
  params: paramsPromise,
}: BlogPostPageProps): Promise<Metadata> {
  const params = await paramsPromise;
  const locale = getRequestLocale();
  const messages = getMessages(locale);
  const raw = getPostBySlug(params.slug);

  if (!raw || blockedForLocale(locale, params.slug)) {
    return {
      title: messages.blog.notFound,
      description: messages.blog.empty,
    };
  }

  const post = localizePostContent(raw, locale);
  const path = localizeHref(`/blog/${post.slug}`, locale);
  const title = seoTitle(post.title);
  const description = seoDescription(post.excerpt);
  const image = hasFeaturedImage(post)
    ? {
        url: absoluteUrl(post.featuredImage),
        alt: post.title,
        // 博客封面统一输出 1600x1000（16:10，与页面 aspect-[16/10] 容器一致）。
        // buildPageSocialMeta 默认声明 1200x630，与实际文件不符会让社交卡片裁切异常。
        width: 1600,
        height: 1000,
      }
    : undefined;

  return {
    title,
    description,
    alternates: {
      canonical: absoluteUrl(path),
      // hreflang 只声明这篇文章真实存在的语种，
      // 否则会出现「声明了 /vi/... 或 /de/... 但实际 404」的低质信号。
      languages: localeAlternatesFor(
        `/blog/${post.slug}`,
        getPostAvailableLocales(post.slug),
      ).languages,
    },
    ...buildPageSocialMeta({
      title,
      description,
      path,
      locale,
      type: "article",
      image,
      publishedTime: post.publishedAt,
      modifiedTime: post.publishedAt,
    }),
  };
}

export default async function BlogPostPage({
  params: paramsPromise,
}: BlogPostPageProps) {
  const params = await paramsPromise;
  const locale = getRequestLocale();
  const messages = getMessages(locale);
  const raw = getPostBySlug(params.slug);

  if (!raw || blockedForLocale(locale, params.slug)) {
    notFound();
  }

  const post = localizePostContent(raw, locale);
  const availableLocales = getPostAvailableLocales(post.slug);

  const isScheduled =
    post.isPublished && new Date(post.publishedAt).getTime() > Date.now();

  const pagePath = localizeHref(`/blog/${post.slug}`, locale);
  const homePath = localizeHref("/", locale);
  const blogPath = localizeHref("/blog", locale);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt,
    ...(hasFeaturedImage(post)
      ? { image: [absoluteUrl(post.featuredImage)] }
      : {}),
    datePublished: post.publishedAt,
    dateModified: post.publishedAt,
    author: {
      "@type": "Person",
      name: post.author,
    },
    publisher: {
      "@type": "Organization",
      name: messages.legalName,
      url: siteConfig.url,
      logo: {
        "@type": "ImageObject",
        url: absoluteUrl("/images/brand/logo.webp"),
      },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": absoluteUrl(pagePath),
    },
    articleSection: post.category,
    inLanguage: localeHtmlLang[locale],
  };

  const breadcrumbLd = buildSimpleBreadcrumbJsonLd([
    { name: messages.home, path: homePath },
    { name: messages.blog.title, path: blogPath },
    { name: post.title, path: pagePath },
  ]);

  return (
    <article
      className="bg-gray-50 px-4 py-12 sm:px-6 lg:px-8"
      /* 逐篇可用语种不同（de 全部无正文、仅中英 4 篇无小语种），语言切换器据此只列真实存在的语种，避免点出 404。 */
      data-available-locales={availableLocales.join(",")}
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />

      <div className="mx-auto max-w-3xl">
        <nav className="mb-8 text-sm text-foreground/60">
          <Link href={homePath} className="hover:text-brand-secondary">
            {messages.home}
          </Link>
          <span className="mx-2">/</span>
          <Link href={blogPath} className="hover:text-brand-secondary">
            {messages.blog.title}
          </Link>
          <span className="mx-2">/</span>
          <span className="text-brand-primary">{post.title}</span>
        </nav>

        <header>
          <div className="flex flex-wrap items-center gap-2 text-sm text-foreground/60">
            <span className="rounded-full bg-brand-secondary/10 px-3 py-1 text-xs font-medium text-brand-secondary">
              {post.category}
            </span>
            {isDevEnvironment() && !post.isPublished ? (
              <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-800">
                {messages.blog.draft}
              </span>
            ) : null}
            {isDevEnvironment() && isScheduled ? (
              <span className="rounded-full bg-sky-100 px-3 py-1 text-xs font-medium text-sky-800">
                {messages.blog.scheduled}
              </span>
            ) : null}
            <time dateTime={post.publishedAt}>
              {formatPublishedAt(post.publishedAt, locale)}
            </time>
            <span aria-hidden="true">·</span>
            <span>
              {messages.blog.author}
              {locale === "zh" ? "：" : ": "}
              {post.author}
            </span>
          </div>

          <h1 className="mt-4 text-3xl font-bold tracking-tight text-brand-primary sm:text-4xl">
            {post.title}
          </h1>
          {hasFeaturedImage(post) ? (
            <div className="relative mt-8 aspect-[16/10] overflow-hidden rounded-xl border border-gray-200 bg-gray-100">
              <Image
                src={post.featuredImage}
                alt={post.title}
                fill
                sizes="768px"
                className="object-cover"
                priority
              />
            </div>
          ) : null}

          <p className="mt-4 text-lg text-foreground/70">{post.excerpt}</p>
        </header>

        <div className="mt-10 rounded-xl border border-gray-200 bg-white p-6 sm:p-8">
          <BlogBody content={post.content} />
        </div>

        <div className="mt-10">
          <Link
            href={blogPath}
            className="inline-flex items-center text-sm font-medium text-brand-secondary hover:text-brand-primary"
          >
            {messages.blog.back}
          </Link>
        </div>
      </div>
    </article>
  );
}
