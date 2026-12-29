import type { Locale } from "@/lib/i18n/config";
import type { ApplicationSpecLike } from "@/lib/product-applications";

/**
 * 型号页图片 alt 生成器（读取层）
 *
 * 原始 data 里的 alt 是内部命名（「15系列主图」「15系列侧面」「15系列细节」），
 * 对搜索引擎零信息量、对屏幕阅读器也不合格。这里按图片类型重写成
 * 「型号 + 规格 + 结构」的可读描述，图片本身的含义保持不变。
 *
 * 纯函数，同一份数据永远得到同一个 alt。
 */

type ImageKind =
  | "main"
  | "side"
  | "detail"
  | "structure"
  | "install"
  | "application"
  | "other";

interface AltSpecLike extends ApplicationSpecLike {
  innerHeight: number;
  openType: string;
}

const OPEN_TYPE_EN: Record<string, string> = {
  桥式: "bridge-type",
  静音: "low-noise",
  无尘: "cleanroom",
  全封闭: "fully enclosed",
  半封闭: "semi-enclosed",
  敞开式: "open-type",
};

const OPEN_TYPE_DE: Record<string, string> = {
  桥式: "Brückentyp",
  静音: "geräuscharm",
  无尘: "Reinraum",
  全封闭: "voll gekapselt",
  半封闭: "halb gekapselt",
  敞开式: "offen",
};

function imageKind(alt: string | undefined): ImageKind {
  const a = alt ?? "";
  if (a.includes("侧面")) return "side";
  if (a.includes("细节")) return "detail";
  if (a.includes("结构")) return "structure";
  if (a.includes("安装")) return "install";
  if (a.includes("应用")) return "application";
  if (a.includes("主图") || a.includes("产品图") || a.includes("实物图")) return "main";
  return "other";
}

export function buildSpecImageAlt(
  spec: AltSpecLike,
  rawAlt: string | undefined,
  index: number,
  locale: Locale,
): string {
  const kind = imageKind(rawAlt);
  const { code, innerHeight: h, innerWidth: w } = spec;

  if (locale === "zh") {
    switch (kind) {
      case "main":
        return index <= 1
          ? `${code} 内高${h}mm 内宽${w}mm ${spec.openType}尼龙拖链 产品主图`
          : `${code} ${spec.openType}拖链 安装结构图`;
      case "side":
        return `${code} 拖链 侧面结构与弯曲半径示意`;
      case "detail":
        return `${code} 拖链 链节与限位结构细节`;
      case "structure":
        return `${code} 拖链 截面与内腔结构示意`;
      case "install":
        return `${code} 拖链 安装与固定方式示意`;
      case "application":
        return `${code} 拖链 在设备上的应用实拍`;
      default:
        return `${code} 拖链 产品图`;
    }
  }

  const openDe = OPEN_TYPE_DE[spec.openType] ?? "Kunststoff";
  if (locale === "de") {
    switch (kind) {
      case "main":
        return index <= 1
          ? `${code} Schleppkette (${openDe}), Innenhöhe ${h} mm, Innenbreite ${w} mm, Hauptansicht`
          : `${code} Schleppkette auf einer Maschinenachse montiert`;
      case "side":
        return `${code} Schleppkette, Seitenansicht mit Biegeradius`;
      case "detail":
        return `${code} Schleppkette, Kettenglieder und Anschlag im Detail`;
      case "structure":
        return `${code} Schleppkette, Querschnitt und Innenraum`;
      case "install":
        return `${code} Schleppkette, Montage und Befestigung`;
      case "application":
        return `${code} Schleppkette im Einsatz an einer Maschine`;
      default:
        return `${code} Schleppkette, Produktfoto`;
    }
  }

  const openEn = OPEN_TYPE_EN[spec.openType] ?? "plastic";
  switch (kind) {
    case "main":
      return index <= 1
        ? `${code} ${openEn} cable carrier, inner height ${h} mm, inner width ${w} mm, main view`
        : `${code} cable carrier installed on a machine axis`;
    case "side":
      return `${code} cable carrier side view and bend radius`;
    case "detail":
      return `${code} cable carrier links and stop detail`;
    case "structure":
      return `${code} cable carrier cross-section and inner cavity`;
    case "install":
      return `${code} cable carrier mounting and fixing method`;
    case "application":
      return `${code} cable carrier in operation on equipment`;
    default:
      return `${code} cable carrier product photo`;
  }
}
