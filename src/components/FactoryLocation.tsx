import type { Locale } from "@/lib/i18n";
import { getMessages } from "@/lib/i18n/messages";
import { FACTORY_LOCATION_ANCHOR, factoryMapLinks } from "@/lib/factory-location";

type FactoryLocationProps = {
  locale: Locale;
  /** 已按语种本地化的工厂地址，来自 messages.addressLines.factory */
  address: string;
  className?: string;
};

/**
 * 工厂定位卡片。
 *
 * 全站唯一的定位入口：其他页面（/factory、/official、页脚）的工厂地址
 * 都链到本区块的锚点 #factory-location，不各自挂一份地图链接。
 * 纯链接实现，不引第三方地图脚本 —— 不影响 LCP，也不会有 cookie 合规问题。
 */
export default function FactoryLocation({
  locale,
  address,
  className = "",
}: FactoryLocationProps) {
  const copy = getMessages(locale).contact.location;
  const links = factoryMapLinks();

  const maps = [
    { key: "google" as const, label: "Google Maps" },
    // Amap / Baidu 是品牌名：中文界面用中文名，其余语种用拉丁写法，避免德语等页面残留中文。
    { key: "amap" as const, label: locale === "zh" ? "高德地图" : "Amap" },
    { key: "baidu" as const, label: locale === "zh" ? "百度地图" : "Baidu Maps" },
  ];

  return (
    <section
      id={FACTORY_LOCATION_ANCHOR}
      className={`scroll-mt-24 rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:p-8 ${className}`}
    >
      <h2 className="text-2xl font-bold text-brand-primary">{copy.title}</h2>

      <p className="mt-4 break-all text-sm font-medium text-brand-primary">
        {address}
      </p>

      <p className="mt-2 text-xs leading-relaxed text-foreground/60">
        {copy.hint}
      </p>

      <p className="mt-6 text-xs font-medium text-foreground/50">
        {copy.openWith}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {maps.map((map) => (
          <a
            key={map.key}
            href={links[map.key]}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 px-4 py-2 text-sm font-medium text-brand-primary transition-colors hover:border-brand-secondary hover:text-brand-secondary"
          >
            {map.label}
            <span aria-hidden="true">↗</span>
          </a>
        ))}
      </div>
    </section>
  );
}
