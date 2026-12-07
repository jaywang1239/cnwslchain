/**
 * 工厂位置的唯一数据源。
 *
 * 全站凡是出现「工厂地址 / 工厂定位」的地方，一律从这里取，
 * 避免 /contact、/factory、/official、页脚各写一份、改一处漏三处。
 *
 * 地图链接刻意不写死经纬度：用「地址搜索」由各大地图自行解析。
 * 经纬度一旦抄错，客户会被导到几公里外的错误地点，比不给定位更糟。
 */

export const FACTORY_ADDRESS_ZH = "浙江省温州市乐清市天成街道宁康东路2891号";
export const FACTORY_ADDRESS_EN =
  "No. 2891 Ningkang East Road, Tiancheng Street, Yueqing, Wenzhou, Zhejiang, China";

/** 联系页定位区块的锚点，其他页面的地址都链到这里 */
export const FACTORY_LOCATION_ANCHOR = "factory-location";

export type FactoryMapLinks = {
  google: string;
  amap: string;
  baidu: string;
};

export function factoryMapLinks(): FactoryMapLinks {
  const zh = encodeURIComponent(FACTORY_ADDRESS_ZH);
  return {
    // 海外客户：英文地址在 Google 上解析最稳
    google: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      FACTORY_ADDRESS_EN,
    )}`,
    // 国内客户：高德 URI API，无需 key，手机端可直接唤起 App
    amap: `https://uri.amap.com/search?keyword=${zh}&city=${encodeURIComponent(
      "乐清",
    )}&view=map&callnative=0`,
    // 国内备用：百度网页版搜索
    baidu: `https://map.baidu.com/search/${zh}`,
  };
}
