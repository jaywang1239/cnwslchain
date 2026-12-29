"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import BrandLogo from "@/components/BrandLogo";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import {
  defaultLocale,
  localeFromPathname,
  localeHtmlLang,
  localizeHref,
  type Locale,
} from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/messages";
import { getSearchMessages } from "@/lib/i18n/search-messages";

/**
 * locale 由服务端 layout 传入（2026-11-04）。
 *
 * 为什么不在这里自己判：middleware 把 /en/... rewrite 成无前缀路径，
 * 客户端 usePathname() 拿到的是 /cable-carrier 而不是 /en/cable-carrier，
 * localeFromPathname 会一律返回 zh —— 英文页就会出现英文正文配中文导航。
 * 服务端 getRequestLocale() 读的是 x-locale（middleware 注入），才是真值。
 *
 * pathname 只在「地址栏确实带非默认前缀」时才覆盖，用于客户端 <Link> 导航
 * 到另一语种的兜底。
 */
export default function Navbar({ locale: localeProp }: { locale?: Locale }) {
  const pathname = usePathname() || "/";
  const pathLocale = localeFromPathname(pathname);
  const locale =
    pathLocale !== defaultLocale ? pathLocale : (localeProp ?? defaultLocale);
  const copy = getMessages(locale);
  const searchCopy = getSearchMessages(locale);
  const searchHref = localizeHref("/search", locale);
  const contactHref = localizeHref("/contact", locale);
  const [open, setOpen] = useState(false);

  // 在线选型工具（public/selector.html，静态页自带中英切换）。
  // 这是 public 下的静态文件、不是 Next 路由：必须用原始路径 + <a> 直连，
  // 不能走 localizeHref（否则 /en/selector.html 等带前缀路径会 404）。
  const selectorLabels: Record<Locale, string> = {
    zh: "在线选型",
    en: "Selector",
    vi: "Chọn dây",
    es: "Selector",
    it: "Selettore",
    ru: "Подбор",
    de: "Auswahl",
  };

  const navItems: { label: string; href: string; raw?: boolean }[] = [
    { label: copy.nav.products, href: localizeHref("/products", locale) },
    { label: selectorLabels[locale], href: "/selector.html", raw: true },
    // 英文站专用入口（2026-11-04）：指向 5 个核心商业词落地页的总入口 hub。
    // 中文站没有对应页面（/cable-carrier 等均为 requireEnOnlyLocale 收口），
    // 所以只在 en 下插入，不能放进 messages 的公共 nav。
    ...(locale === "en"
      ? [{ label: "Guides", href: localizeHref("/cable-carrier-guides", locale) }]
      : []),
    { label: copy.nav.solutions, href: localizeHref("/solutions", locale) },
    { label: copy.nav.about, href: localizeHref("/about", locale) },
    { label: copy.nav.downloads, href: localizeHref("/downloads", locale) },
    { label: copy.nav.blog, href: localizeHref("/blog", locale) },
    { label: copy.nav.news, href: localizeHref("/news", locale) },
  ];

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.documentElement.lang = localeHtmlLang[locale];
  }, [locale]);

  useEffect(() => {
    if (!open) {
      return;
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  return (
    // Redesign 2026-10-14: was a fully saturated #0060AE bar with hover-invert
    // links (read as a 2015 template). Now near-black translucent glass with a
    // hairline and a blue accent rule, so the colour budget goes to content/CTA.
    <header className="sticky top-0 z-50 border-b border-white/10 bg-[color:var(--nav-bg)] backdrop-blur-xl">
      <div className="hairline-x h-px" />
      <nav className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-4 sm:h-16 sm:px-6 lg:px-8">
        <BrandLogo locale={locale} tone="onLight" />

        <ul className="hidden items-center gap-1 xl:flex xl:gap-4">
          {navItems.map((item) => {
            const active =
              pathname === item.href ||
              (item.href !== "/" && pathname.startsWith(`${item.href}/`));
            const linkClass = `relative inline-flex px-2 py-2 text-sm font-medium transition-colors xl:px-3 xl:text-base ${
              active ? "text-white" : "text-white/70 hover:text-white"
            }`;
            return (
              <li key={item.href}>
                {item.raw ? (
                  <a href={item.href} className={linkClass}>
                    {item.label}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-2 bottom-0 h-px rounded-full bg-brand-accent opacity-0"
                    />
                  </a>
                ) : (
                  <Link href={item.href} className={linkClass}>
                    {item.label}
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-x-2 bottom-0 h-px rounded-full bg-brand-accent transition-opacity ${
                        active ? "opacity-100" : "opacity-0"
                      }`}
                    />
                  </Link>
                )}
              </li>
            );
          })}
        </ul>

        <div className="flex items-center gap-2">
          <Link
            href={contactHref}
            className="hidden rounded-lg bg-brand-secondary px-4 py-2 text-sm font-semibold text-white shadow-[0_8px_22px_-10px_rgba(0,96,174,1)] transition-colors hover:bg-brand-accent xl:inline-flex"
          >
            {copy.nav.contact}
          </Link>
          <Link
            href={searchHref}
            aria-label={searchCopy.navAria}
            title={searchCopy.nav}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-white/75 transition-colors hover:bg-white/10 hover:text-white"
          >
            <svg
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.8}
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="m21 21-4.35-4.35M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0Z"
              />
            </svg>
          </Link>
          <LanguageSwitcher locale={locale} />
          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-white/75 transition-colors hover:bg-white/10 hover:text-white xl:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            onClick={() => setOpen((value) => !value)}
          >
            <span className="sr-only">
              {open ? copy.nav.closeMenu : copy.nav.openMenu}
            </span>
            {open ? (
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
              </svg>
            ) : (
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
              </svg>
            )}
          </button>
        </div>
      </nav>

      <div
        id="mobile-nav"
        hidden={!open}
        className={`border-t border-white/10 bg-white xl:hidden ${open ? "block" : "hidden"}`}
      >
        <ul className="mx-auto flex max-w-7xl flex-col px-4 py-3 sm:px-6">
          {navItems.map((item) => (
            <li key={item.href}>
              {item.raw ? (
                <a
                  href={item.href}
                  className="block rounded-md px-3 py-3 text-base font-medium text-brand-primary/90 transition-colors hover:bg-brand-secondary hover:text-white"
                >
                  {item.label}
                </a>
              ) : (
                <Link
                  href={item.href}
                  className="block rounded-md px-3 py-3 text-base font-medium text-brand-primary/90 transition-colors hover:bg-brand-secondary hover:text-white"
                >
                  {item.label}
                </Link>
              )}
            </li>
          ))}
          <li>
            <Link
              href={searchHref}
              className="flex items-center gap-2 rounded-md px-3 py-3 text-base font-medium text-brand-primary/90 transition-colors hover:bg-brand-secondary hover:text-white"
            >
              <svg
                className="h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.8}
                stroke="currentColor"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="m21 21-4.35-4.35M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0Z"
                />
              </svg>
              {searchCopy.nav}
            </Link>
          </li>
          <li>
            <Link
              href={contactHref}
              className="mt-1 block rounded-md bg-brand-secondary px-3 py-3 text-center text-base font-semibold text-white transition-colors hover:bg-brand-accent"
            >
              {copy.nav.contact}
            </Link>
          </li>
        </ul>
      </div>
    </header>
  );
}
