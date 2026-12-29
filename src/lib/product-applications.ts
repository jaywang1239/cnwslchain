import type { Locale } from "@/lib/i18n/config";

/**
 * 产品典型应用（读取层覆盖）
 *
 * 数据来源：2026-11-28 客户设备清单（2515 台需要拖链的设备）的「产品 + 拖链类型 + 选型要点」列。
 *
 * 三条硬口径（2026-11-29 定稿）：
 * 1. 只写清单里出现过的**具体产品/设备名**，不收"机器人""自动化设备""智能装备""智能仓储"
 *    这类行业泛称——泛词既没有信息量，也是搜索引擎判定关键词堆砌的直接依据。
 * 2. 同系列的型号按内宽分三档（窄 / 中 / 宽），每档一套不同的应用词；型号页再按型号代码
 *    做确定性抽取，保证同一系列里不同型号的标签组合不重复，避免几十个型号页共用一份文案。
 * 3. 清单里标「钢制拖链」的设备不进官网（钢制不在产品线内），重载档只取塑料承重系列真能覆盖的场景。
 *
 * 本文件是读取层，不改 data/ 下的原始目录数据。
 */

export type ApplicationGroup =
  | "micro"
  | "medium"
  | "heavy"
  | "silent"
  | "cleanroom"
  | "portable";

/** 同组内按内宽分档，用来区分同一系列里不同规格承担的设备类型 */
export type ApplicationVariant = "narrow" | "mid" | "wide";

/** 系列 id → 应用分组 */
const SERIES_GROUP: Record<string, ApplicationGroup> = {
  "5": "micro",
  "6": "micro",
  "7": "micro",
  "10": "micro",
  "15": "micro",
  "18": "medium",
  "20": "medium",
  "25": "medium",
  "30": "medium",
  "45": "heavy",
  "65": "heavy",
  "80": "heavy",
  "18j": "silent",
  "25j": "silent",
  "30j": "silent",
  "35j": "silent",
  "40j": "silent",
  "45j": "silent",
  wwc15: "cleanroom",
  wwc18: "cleanroom",
  wwc22: "cleanroom",
  wwc28: "cleanroom",
  wwc35: "cleanroom",
};

/** 大类 id → 应用分组 */
const CATEGORY_GROUP: Record<string, ApplicationGroup> = {
  micro: "micro",
  medium: "medium",
  heavy: "heavy",
  silent: "silent",
  cleanroom: "cleanroom",
  portable: "portable",
};

/**
 * 内宽分档阈值（mm）：
 * innerWidth <= narrowLimit → narrow
 * narrowLimit < innerWidth <= midLimit → mid
 * innerWidth > midLimit → wide
 *
 * 阈值取自各产品线实际内宽分布的分界点，让每档都有足够的型号，不是均分。
 */
const WIDTH_LIMITS: Record<
  ApplicationGroup,
  { narrowLimit: number; midLimit: number }
> = {
  micro: { narrowLimit: 15, midLimit: 30 },
  medium: { narrowLimit: 38, midLimit: 77 },
  heavy: { narrowLimit: 100, midLimit: 175 },
  silent: { narrowLimit: 45, midLimit: 90 },
  cleanroom: { narrowLimit: 32, midLimit: 50 },
  // 便携式型号少、结构单一，不拆分
  portable: { narrowLimit: 9999, midLimit: 9999 },
};

const APPLICATIONS: Record<
  ApplicationGroup,
  Record<ApplicationVariant, Record<Locale, readonly string[]>>
> = {
  micro: {
    // 内宽 5–15mm：只能走极细的线束，对应小行程点位设备
    narrow: {
      zh: [
        "点胶机",
        "精密滑台",
        "电动位移台",
        "十字滑台",
        "丝杆滑台",
        "内嵌模组",
        "精密定位滑台",
        "位移台",
        "皮带模组",
        "精密直线滑台",
        "微型伺服电缸",
        "多轴模组",
      ],
      en: [
        "dispensing machines",
        "precision slides",
        "motorized positioning stages",
        "XY slides",
        "lead screw slides",
        "embedded modules",
        "precision positioning slides",
        "positioning stages",
        "belt-driven modules",
        "precision linear slides",
        "miniature servo cylinders",
        "multi-axis modules",
      ],
      vi: [
        "máy phun keo",
        "bàn trượt chính xác",
        "bàn định vị điện",
        "bàn trượt XY",
        "bàn trượt trục vít",
        "mô-đun nhúng",
        "bàn trượt định vị chính xác",
        "bàn định vị",
        "mô-đun truyền động đai",
        "bàn trượt tuyến tính chính xác",
        "xi lanh servo cỡ nhỏ",
        "mô-đun đa trục",
      ],
      es: [
        "máquinas dosificadoras",
        "correderas de precisión",
        "mesas de posicionamiento motorizadas",
        "correderas XY",
        "correderas de husillo",
        "módulos embebidos",
        "correderas de posicionamiento de precisión",
        "mesas de posicionamiento",
        "módulos de correa dentada",
        "correderas lineales de precisión",
        "cilindros servo en miniatura",
        "módulos multieje",
      ],
      it: [
        "macchine dosatrici",
        "slitte di precisione",
        "tavole di posizionamento motorizzate",
        "slitte XY",
        "slitte a vite",
        "moduli integrati",
        "slitte di posizionamento di precisione",
        "tavole di posizionamento",
        "moduli a cinghia dentata",
        "slitte lineari di precisione",
        "cilindri servo in miniatura",
        "moduli multiasse",
      ],
      ru: [
        "дозаторы",
        "прецизионные каретки",
        "моторизованные позиционирующие столы",
        "каретки XY",
        "каретки на винтовой передаче",
        "встраиваемые модули",
        "прецизионные каретки позиционирования",
        "позиционирующие столы",
        "модули с зубчатым ремнём",
        "прецизионные линейные каретки",
        "миниатюрные сервоцилиндры",
        "многоосевые модули",
      ],
      de: [
        "Dosieranlagen",
        "Präzisionsschlitten",
        "motorisierte Positioniertische",
        "XY-Tische",
        "Spindelschlitten",
        "integrierte Module",
        "Präzisions-Positionierschlitten",
        "Positioniertische",
        "Zahnriemenmodule",
        "Präzisions-Linearschlitten",
        "Miniatur-Servozylinder",
        "Mehrachsmodule",
      ],
    },
    // 内宽 16–30mm：通用小型模组与电动执行元件
    mid: {
      zh: [
        "直线模组",
        "线性模组",
        "KK 模组",
        "直线滑台",
        "电动滑台",
        "丝杆模组",
        "同步带模组",
        "滑台模组",
        "伺服电动缸",
        "精密滑台",
        "直线运动模组",
        "多轴模组",
      ],
      en: [
        "linear modules",
        "linear actuator modules",
        "KK modules",
        "linear slides",
        "motorized slides",
        "ball screw modules",
        "timing belt modules",
        "slide modules",
        "servo electric cylinders",
        "precision slides",
        "linear motion modules",
        "multi-axis modules",
      ],
      vi: [
        "mô-đun tuyến tính",
        "mô-đun cơ cấu chấp hành tuyến tính",
        "mô-đun KK",
        "bàn trượt tuyến tính",
        "bàn trượt điện",
        "mô-đun trục vít bi",
        "mô-đun đai đồng bộ",
        "mô-đun bàn trượt",
        "xi lanh điện servo",
        "bàn trượt chính xác",
        "mô-đun chuyển động tuyến tính",
        "mô-đun đa trục",
      ],
      es: [
        "módulos lineales",
        "módulos actuadores lineales",
        "módulos KK",
        "correderas lineales",
        "correderas motorizadas",
        "módulos de husillo a bolas",
        "módulos de correa dentada",
        "módulos de corredera",
        "cilindros eléctricos servo",
        "correderas de precisión",
        "módulos de movimiento lineal",
        "módulos multieje",
      ],
      it: [
        "moduli lineari",
        "moduli attuatori lineari",
        "moduli KK",
        "slitte lineari",
        "slitte motorizzate",
        "moduli a vite a ricircolo",
        "moduli a cinghia dentata",
        "moduli a slitta",
        "cilindri elettrici servo",
        "slitte di precisione",
        "moduli di movimento lineare",
        "moduli multiasse",
      ],
      ru: [
        "линейные модули",
        "модули линейных приводов",
        "модули KK",
        "линейные каретки",
        "моторизованные каретки",
        "модули на ШВП",
        "модули с зубчатым ремнём",
        "модули-каретки",
        "сервоэлектрические цилиндры",
        "прецизионные каретки",
        "модули линейного перемещения",
        "многоосевые модули",
      ],
      de: [
        "Linearmodule",
        "Linearaktuator-Module",
        "KK-Module",
        "Linearschlitten",
        "Motorschlitten",
        "Kugelgewindemodule",
        "Zahnriemenmodule",
        "Schlittenmodule",
        "Servo-Elektrozylinder",
        "Präzisionsschlitten",
        "Linearbewegungsmodule",
        "Mehrachsmodule",
      ],
    },
    // 内宽 31mm 以上：宽体模组、直驱与重载小模组
    wide: {
      zh: [
        "直线模组",
        "直线电机",
        "直线电机模组",
        "多轴模组",
        "齿轮齿条模组",
        "重型模组",
        "大推力电动缸",
        "直驱模组",
        "滑台模组",
        "直线滑台模组",
        "直线电机滑台",
        "精密直线电机模组",
      ],
      en: [
        "linear modules",
        "linear motors",
        "linear motor modules",
        "multi-axis modules",
        "rack and pinion modules",
        "heavy-duty modules",
        "high-thrust electric cylinders",
        "direct-drive modules",
        "slide modules",
        "linear slide modules",
        "linear motor slides",
        "precision linear motor modules",
      ],
      vi: [
        "mô-đun tuyến tính",
        "động cơ tuyến tính",
        "mô-đun động cơ tuyến tính",
        "mô-đun đa trục",
        "mô-đun thanh răng",
        "mô-đun tải nặng",
        "xi lanh điện lực đẩy lớn",
        "mô-đun truyền động trực tiếp",
        "mô-đun bàn trượt",
        "mô-đun bàn trượt tuyến tính",
        "bàn trượt động cơ tuyến tính",
        "mô-đun động cơ tuyến tính chính xác",
      ],
      es: [
        "módulos lineales",
        "motores lineales",
        "módulos de motor lineal",
        "módulos multieje",
        "módulos de piñón y cremallera",
        "módulos reforzados",
        "cilindros eléctricos de gran empuje",
        "módulos de accionamiento directo",
        "módulos de corredera",
        "módulos de corredera lineal",
        "correderas de motor lineal",
        "módulos de motor lineal de precisión",
      ],
      it: [
        "moduli lineari",
        "motori lineari",
        "moduli a motore lineare",
        "moduli multiasse",
        "moduli pignone-cremagliera",
        "moduli heavy-duty",
        "cilindri elettrici ad alta spinta",
        "moduli a azionamento diretto",
        "moduli a slitta",
        "moduli a slitta lineare",
        "slitte a motore lineare",
        "moduli a motore lineare di precisione",
      ],
      ru: [
        "линейные модули",
        "линейные двигатели",
        "модули с линейным двигателем",
        "многоосевые модули",
        "модули с реечной передачей",
        "модули повышенной нагрузки",
        "электроцилиндры с большим усилием",
        "модули прямого привода",
        "модули-каретки",
        "линейные модули-каретки",
        "каретки с линейным двигателем",
        "прецизионные модули с линейным двигателем",
      ],
      de: [
        "Linearmodule",
        "Linearmotoren",
        "Linearmotor-Module",
        "Mehrachsmodule",
        "Zahnstangenmodule",
        "Schwerlastmodule",
        "Elektrozylinder mit hoher Schubkraft",
        "Direktantriebsmodule",
        "Schlittenmodule",
        "Linearschlitten-Module",
        "Linearmotor-Schlitten",
        "Präzisions-Linearmotor-Module",
      ],
    },
  },

  medium: {
    // 内宽 18–38mm：小型数控与切片/研磨设备
    narrow: {
      zh: [
        "数控滑台",
        "雕铣机",
        "数控铣床",
        "金刚线切片机",
        "开方机",
        "研磨抛光设备",
        "数控车床",
        "丝网印刷机",
        "铣床",
        "高速立式加工中心",
        "涂布机",
        "激光设备",
      ],
      en: [
        "CNC slides",
        "engraving and milling machines",
        "CNC milling machines",
        "diamond wire slicing machines",
        "squaring machines",
        "grinding and polishing equipment",
        "CNC lathes",
        "screen printers",
        "milling machines",
        "high-speed vertical machining centers",
        "coating machines",
        "laser processing equipment",
      ],
      vi: [
        "bàn trượt CNC",
        "máy khắc và phay",
        "máy phay CNC",
        "máy cắt dây kim cương",
        "máy vát cạnh",
        "thiết bị mài và đánh bóng",
        "máy tiện CNC",
        "máy in lưới",
        "máy phay",
        "trung tâm gia công đứng tốc độ cao",
        "máy phủ",
        "thiết bị laser",
      ],
      es: [
        "correderas CNC",
        "fresadoras de grabado",
        "fresadoras CNC",
        "cortadoras de hilo diamantado",
        "escuadradoras",
        "equipos de rectificado y pulido",
        "tornos CNC",
        "serigrafiadoras",
        "fresadoras",
        "centros de mecanizado vertical de alta velocidad",
        "máquinas de recubrimiento",
        "equipos láser",
      ],
      it: [
        "slitte CNC",
        "fresatrici da incisione",
        "fresatrici CNC",
        "tagliatrici a filo diamantato",
        "squadratrici",
        "apparecchiature di rettifica e lucidatura",
        "torni CNC",
        "serigrafi",
        "fresatrici",
        "centri di lavoro verticali ad alta velocità",
        "macchine di rivestimento",
        "apparecchiature laser",
      ],
      ru: [
        "каретки с ЧПУ",
        "гравировально-фрезерные станки",
        "фрезерные станки с ЧПУ",
        "станки алмазной резки проволокой",
        "станки для обрезки кромок",
        "оборудование для шлифовки и полировки",
        "токарные станки с ЧПУ",
        "трафаретные печатные машины",
        "фрезерные станки",
        "высокоскоростные вертикальные обрабатывающие центры",
        "машины для нанесения покрытий",
        "лазерное оборудование",
      ],
      de: [
        "CNC-Schlitten",
        "Gravier- und Fräsmaschinen",
        "CNC-Fräsmaschinen",
        "Diamantdraht-Sägen",
        "Siliziumblock-Sägen",
        "Schleif- und Polieranlagen",
        "CNC-Drehmaschinen",
        "Siebdruckmaschinen",
        "Fräsmaschinen",
        "Hochgeschwindigkeits-Vertikal-Bearbeitungszentren",
        "Beschichtungsanlagen",
        "Laserbearbeitungsanlagen",
      ],
    },
    // 内宽 39–77mm：加工中心与光伏/半导体中段设备
    mid: {
      zh: [
        "数控车床",
        "立式加工中心",
        "卧式加工中心",
        "数控滑台",
        "激光设备",
        "涂布机",
        "清洗设备",
        "PVD 设备",
        "ALD 设备",
        "丝网印刷机",
        "铣床",
        "五轴加工中心",
      ],
      en: [
        "CNC lathes",
        "vertical machining centers",
        "horizontal machining centers",
        "CNC slides",
        "laser processing equipment",
        "coating machines",
        "cleaning equipment",
        "PVD equipment",
        "ALD equipment",
        "screen printers",
        "milling machines",
        "five-axis machining centers",
      ],
      vi: [
        "máy tiện CNC",
        "trung tâm gia công đứng",
        "trung tâm gia công ngang",
        "bàn trượt CNC",
        "thiết bị laser",
        "máy phủ",
        "thiết bị làm sạch",
        "thiết bị PVD",
        "thiết bị ALD",
        "máy in lưới",
        "máy phay",
        "trung tâm gia công năm trục",
      ],
      es: [
        "tornos CNC",
        "centros de mecanizado verticales",
        "centros de mecanizado horizontales",
        "correderas CNC",
        "equipos láser",
        "máquinas de recubrimiento",
        "equipos de limpieza",
        "equipos PVD",
        "equipos ALD",
        "serigrafiadoras",
        "fresadoras",
        "centros de mecanizado de cinco ejes",
      ],
      it: [
        "torni CNC",
        "centri di lavoro verticali",
        "centri di lavoro orizzontali",
        "slitte CNC",
        "apparecchiature laser",
        "macchine di rivestimento",
        "apparecchiature di pulizia",
        "impianti PVD",
        "impianti ALD",
        "serigrafi",
        "fresatrici",
        "centri di lavoro a cinque assi",
      ],
      ru: [
        "токарные станки с ЧПУ",
        "вертикальные обрабатывающие центры",
        "горизонтальные обрабатывающие центры",
        "каретки с ЧПУ",
        "лазерное оборудование",
        "машины для нанесения покрытий",
        "моечное оборудование",
        "установки PVD",
        "установки ALD",
        "трафаретные печатные машины",
        "фрезерные станки",
        "пятиосевые обрабатывающие центры",
      ],
      de: [
        "CNC-Drehmaschinen",
        "Vertikal-Bearbeitungszentren",
        "Horizontal-Bearbeitungszentren",
        "CNC-Schlitten",
        "Laserbearbeitungsanlagen",
        "Beschichtungsanlagen",
        "Reinigungsanlagen",
        "PVD-Anlagen",
        "ALD-Anlagen",
        "Siebdruckmaschinen",
        "Fräsmaschinen",
        "5-Achs-Bearbeitungszentren",
      ],
    },
    // 内宽 78mm 以上：高温炉、锻压与重载压装
    wide: {
      zh: [
        "单晶炉",
        "扩散炉",
        "PECVD 设备",
        "LPCVD 设备",
        "退火炉",
        "真空烧结炉",
        "锻压机床",
        "伺服压装机",
        "石墨舟清洗机",
        "薄膜沉积设备",
        "清洗机",
        "涂布机",
      ],
      en: [
        "crystal growing furnaces",
        "diffusion furnaces",
        "PECVD equipment",
        "LPCVD equipment",
        "annealing furnaces",
        "vacuum sintering furnaces",
        "forging presses",
        "servo presses",
        "graphite boat cleaning machines",
        "thin-film deposition equipment",
        "cleaning machines",
        "coating machines",
      ],
      vi: [
        "lò nuôi tinh thể",
        "lò khuếch tán",
        "thiết bị PECVD",
        "thiết bị LPCVD",
        "lò ủ",
        "lò thiêu kết chân không",
        "máy dập rèn",
        "máy ép servo",
        "máy làm sạch thuyền than chì",
        "thiết bị lắng đọng màng mỏng",
        "máy làm sạch",
        "máy phủ",
      ],
      es: [
        "hornos de crecimiento de cristal",
        "hornos de difusión",
        "equipos PECVD",
        "equipos LPCVD",
        "hornos de recocido",
        "hornos de sinterización al vacío",
        "prensas de forja",
        "prensas servo",
        "máquinas de limpieza de botes de grafito",
        "equipos de deposición de película fina",
        "máquinas de limpieza",
        "máquinas de recubrimiento",
      ],
      it: [
        "forni di crescita del cristallo",
        "forni di diffusione",
        "impianti PECVD",
        "impianti LPCVD",
        "forni di ricottura",
        "forni di sinterizzazione sotto vuoto",
        "presse da forgiatura",
        "presse servo",
        "macchine per la pulizia di barche in grafite",
        "impianti di deposizione a film sottile",
        "macchine di pulizia",
        "macchine di rivestimento",
      ],
      ru: [
        "печи выращивания монокристаллов",
        "диффузионные печи",
        "установки PECVD",
        "установки LPCVD",
        "печи отжига",
        "вакуумные печи спекания",
        "кузнечные прессы",
        "сервопрессы",
        "машины для очистки графитовых лодочек",
        "оборудование осаждения тонких плёнок",
        "моечные машины",
        "машины для нанесения покрытий",
      ],
      de: [
        "Kristallzuchtöfen",
        "Diffusionsöfen",
        "PECVD-Anlagen",
        "LPCVD-Anlagen",
        "Glühöfen",
        "Vakuum-Sinteröfen",
        "Schmiedepressen",
        "Servopressen",
        "Graphitschiffchen-Reinigungsmaschinen",
        "Dünnschichtabscheideanlagen",
        "Reinigungsmaschinen",
        "Beschichtungsanlagen",
      ],
    },
  },

  heavy: {
    // 内宽 45–100mm：常规龙门与输送线
    narrow: {
      zh: [
        "龙门加工中心",
        "数控龙门铣床",
        "龙门铣床",
        "输送机",
        "辊轧机",
        "提升机",
        "镗铣床",
        "数控镗铣床",
        "定梁龙门加工中心",
        "线轨龙门加工中心",
        "升降机",
        "KBK 柔性吊",
      ],
      en: [
        "gantry machining centers",
        "CNC gantry milling machines",
        "gantry milling machines",
        "conveyors",
        "roller presses",
        "hoists",
        "boring and milling machines",
        "CNC boring and milling machines",
        "fixed-beam gantry machining centers",
        "linear-guide gantry machining centers",
        "lifts",
        "KBK light crane systems",
      ],
      vi: [
        "trung tâm gia công giàn",
        "máy phay giàn CNC",
        "máy phay giàn",
        "băng tải",
        "máy cán",
        "máy nâng",
        "máy doa phay",
        "máy doa phay CNC",
        "trung tâm gia công giàn dầm cố định",
        "trung tâm gia công giàn ray trượt",
        "máy nâng hạ",
        "hệ thống cầu trục nhẹ KBK",
      ],
      es: [
        "centros de mecanizado pórtico",
        "fresadoras pórtico CNC",
        "fresadoras pórtico",
        "transportadores",
        "prensas de rodillos",
        "elevadores",
        "mandrinadoras-fresadoras",
        "mandrinadoras-fresadoras CNC",
        "centros de mecanizado pórtico de viga fija",
        "centros de mecanizado pórtico de guías lineales",
        "elevadores de tijera",
        "sistemas de grúa ligera KBK",
      ],
      it: [
        "centri di lavoro a portale",
        "fresatrici a portale CNC",
        "fresatrici a portale",
        "trasportatori",
        "laminatoi",
        "argani",
        "alesatrici-fresatrici",
        "alesatrici-fresatrici CNC",
        "centri di lavoro a portale a trave fissa",
        "centri di lavoro a portale a guide lineari",
        "sollevatori",
        "sistemi di gru leggera KBK",
      ],
      ru: [
        "портальные обрабатывающие центры",
        "портальные фрезерные станки с ЧПУ",
        "портальные фрезерные станки",
        "конвейеры",
        "вальцовочные станки",
        "подъёмники",
        "расточно-фрезерные станки",
        "расточно-фрезерные станки с ЧПУ",
        "портальные обрабатывающие центры с неподвижной балкой",
        "портальные обрабатывающие центры на линейных направляющих",
        "подъёмные устройства",
        "лёгкие крановые системы KBK",
      ],
      de: [
        "Portal-Bearbeitungszentren",
        "CNC-Portalfräsmaschinen",
        "Portalfräsmaschinen",
        "Förderanlagen",
        "Walzpressen",
        "Hebezeuge",
        "Bohr- und Fräsmaschinen",
        "CNC-Bohr- und Fräsmaschinen",
        "Portal-Bearbeitungszentren mit festem Querbalken",
        "Linearführungs-Portal-Bearbeitungszentren",
        "Hebebühnen",
        "KBK-Leichtkransysteme",
      ],
    },
    // 内宽 101–175mm：大型龙门、落地镗铣与干燥/提升设备
    mid: {
      zh: [
        "龙门加工中心",
        "数控龙门加工中心",
        "龙门镗铣床",
        "镗铣床",
        "落地式镗铣床",
        "刮板干燥机",
        "伺服提升机",
        "提升机",
        "数控龙门镗铣床",
        "五轴龙门加工中心",
        "重型龙门加工中心",
        "电动伺服提升机",
      ],
      en: [
        "gantry machining centers",
        "CNC gantry machining centers",
        "gantry boring and milling machines",
        "boring and milling machines",
        "floor-type boring and milling machines",
        "scraper dryers",
        "servo hoists",
        "hoists",
        "CNC gantry boring and milling machines",
        "five-axis gantry machining centers",
        "heavy-duty gantry machining centers",
        "electric servo hoists",
      ],
      vi: [
        "trung tâm gia công giàn",
        "trung tâm gia công giàn CNC",
        "máy doa phay giàn",
        "máy doa phay",
        "máy doa phay kiểu sàn",
        "máy sấy cào",
        "máy nâng servo",
        "máy nâng",
        "máy doa phay giàn CNC",
        "trung tâm gia công giàn năm trục",
        "trung tâm gia công giàn hạng nặng",
        "máy nâng servo điện",
      ],
      es: [
        "centros de mecanizado pórtico",
        "centros de mecanizado pórtico CNC",
        "mandrinadoras-fresadoras pórtico",
        "mandrinadoras-fresadoras",
        "mandrinadoras-fresadoras de tipo piso",
        "secadores de raspador",
        "elevadores servo",
        "elevadores",
        "mandrinadoras-fresadoras pórtico CNC",
        "centros de mecanizado pórtico de cinco ejes",
        "centros de mecanizado pórtico pesados",
        "elevadores servo eléctricos",
      ],
      it: [
        "centri di lavoro a portale",
        "centri di lavoro a portale CNC",
        "alesatrici-fresatrici a portale",
        "alesatrici-fresatrici",
        "alesatrici-fresatrici a pavimento",
        "essiccatori a raschia",
        "argani servo",
        "argani",
        "alesatrici-fresatrici a portale CNC",
        "centri di lavoro a portale a cinque assi",
        "centri di lavoro a portale heavy-duty",
        "argani servo elettrici",
      ],
      ru: [
        "портальные обрабатывающие центры",
        "портальные обрабатывающие центры с ЧПУ",
        "портальные расточно-фрезерные станки",
        "расточно-фрезерные станки",
        "горизонтально-расточные станки",
        "скребковые сушилки",
        "сервоподъёмники",
        "подъёмники",
        "портальные расточно-фрезерные станки с ЧПУ",
        "пятиосевые портальные обрабатывающие центры",
        "портальные обрабатывающие центры тяжёлого класса",
        "электрические сервоподъёмники",
      ],
      de: [
        "Portal-Bearbeitungszentren",
        "CNC-Portal-Bearbeitungszentren",
        "Portal-Bohr- und Fräsmaschinen",
        "Bohr- und Fräsmaschinen",
        "Ständer-Bohr- und Fräsmaschinen",
        "Schaber-Trockner",
        "Servo-Hebezeuge",
        "Hebezeuge",
        "CNC-Portal-Bohr- und Fräsmaschinen",
        "5-Achs-Portal-Bearbeitungszentren",
        "Schwerlast-Portal-Bearbeitungszentren",
        "elektrische Servo-Hebezeuge",
      ],
    },
    // 内宽 176mm 以上：超重型机床与重载物流
    wide: {
      zh: [
        "龙门加工中心",
        "重型龙门加工中心",
        "数控落地镗铣",
        "重载 AGV",
        "无人叉车",
        "四向穿梭车",
        "自动仓储立库设备",
        "磁悬浮传输线",
        "电磁振动给料机",
        "筛分设备",
        "行星式球磨机",
        "轻型起重机系统",
      ],
      en: [
        "gantry machining centers",
        "heavy-duty gantry machining centers",
        "CNC floor-type boring and milling machines",
        "heavy-duty AGVs",
        "autonomous forklifts",
        "four-way shuttles",
        "automated storage and retrieval systems",
        "magnetic levitation conveyor lines",
        "electromagnetic vibrating feeders",
        "screening equipment",
        "planetary ball mills",
        "light crane systems",
      ],
      vi: [
        "trung tâm gia công giàn",
        "trung tâm gia công giàn hạng nặng",
        "máy doa phay sàn CNC",
        "AGV tải nặng",
        "xe nâng tự hành",
        "xe con thoi bốn chiều",
        "hệ thống kho tự động",
        "dây chuyền vận chuyển từ trường",
        "máy cấp liệu rung điện từ",
        "thiết bị sàng",
        "máy nghiền bi hành tinh",
        "hệ thống cầu trục nhẹ",
      ],
      es: [
        "centros de mecanizado pórtico",
        "centros de mecanizado pórtico pesados",
        "mandrinadoras-fresadoras de tipo piso CNC",
        "AGV de carga pesada",
        "carretillas autónomas",
        "lanzaderas de cuatro vías",
        "sistemas automáticos de almacenamiento",
        "líneas de transporte por levitación magnética",
        "alimentadores vibratorios electromagnéticos",
        "equipos de cribado",
        "molinos de bolas planetarios",
        "sistemas de grúa ligera",
      ],
      it: [
        "centri di lavoro a portale",
        "centri di lavoro a portale heavy-duty",
        "alesatrici-fresatrici a pavimento CNC",
        "AGV pesanti",
        "carrelli elevatori autonomi",
        "navette a quattro vie",
        "sistemi automatici di stoccaggio",
        "linee di trasporto a levitazione magnetica",
        "alimentatori vibranti elettromagnetici",
        "apparecchiature di vagliatura",
        "mulini a sfere planetari",
        "sistemi di gru leggera",
      ],
      ru: [
        "портальные обрабатывающие центры",
        "портальные обрабатывающие центры тяжёлого класса",
        "горизонтально-расточные станки с ЧПУ",
        "тяжёлые AGV",
        "автономные погрузчики",
        "четырёхходовые шаттлы",
        "автоматизированные складские системы",
        "линии транспортировки на магнитной подвеске",
        "электромагнитные вибропитатели",
        "оборудование для просеивания",
        "планетарные шаровые мельницы",
        "системы лёгких кранов",
      ],
      de: [
        "Portal-Bearbeitungszentren",
        "Schwerlast-Portal-Bearbeitungszentren",
        "CNC-Ständer-Bohr- und Fräsmaschinen",
        "Schwerlast-AGVs",
        "autonome Gabelstapler",
        "Vier-Wege-Shuttles",
        "automatische Hochregallager",
        "Magnetschwebe-Förderlinien",
        "elektromagnetische Vibrationszuführer",
        "Siebanlagen",
        "Planeten-Kugelmühlen",
        "Leichtkransysteme",
      ],
    },
  },

  silent: {
    // 内宽 18–45mm：小型高速模组
    narrow: {
      zh: [
        "直线模组",
        "线性模组",
        "KK 模组",
        "直线滑台",
        "电动滑台",
        "伺服电动缸",
        "丝杆模组",
        "同步带模组",
        "精密滑台",
        "精密定位滑台",
        "微型直线模组",
        "精密直线模组",
      ],
      en: [
        "linear modules",
        "linear actuator modules",
        "KK modules",
        "linear slides",
        "motorized slides",
        "servo electric cylinders",
        "ball screw modules",
        "timing belt modules",
        "precision slides",
        "precision positioning slides",
        "miniature linear modules",
        "precision linear modules",
      ],
      vi: [
        "mô-đun tuyến tính",
        "mô-đun cơ cấu chấp hành tuyến tính",
        "mô-đun KK",
        "bàn trượt tuyến tính",
        "bàn trượt điện",
        "xi lanh điện servo",
        "mô-đun trục vít bi",
        "mô-đun đai đồng bộ",
        "bàn trượt chính xác",
        "bàn trượt định vị chính xác",
        "mô-đun tuyến tính cỡ nhỏ",
        "mô-đun tuyến tính chính xác",
      ],
      es: [
        "módulos lineales",
        "módulos actuadores lineales",
        "módulos KK",
        "correderas lineales",
        "correderas motorizadas",
        "cilindros eléctricos servo",
        "módulos de husillo a bolas",
        "módulos de correa dentada",
        "correderas de precisión",
        "correderas de posicionamiento de precisión",
        "módulos lineales en miniatura",
        "módulos lineales de precisión",
      ],
      it: [
        "moduli lineari",
        "moduli attuatori lineari",
        "moduli KK",
        "slitte lineari",
        "slitte motorizzate",
        "cilindri elettrici servo",
        "moduli a vite a ricircolo",
        "moduli a cinghia dentata",
        "slitte di precisione",
        "slitte di posizionamento di precisione",
        "moduli lineari in miniatura",
        "moduli lineari di precisione",
      ],
      ru: [
        "линейные модули",
        "модули линейных приводов",
        "модули KK",
        "линейные каретки",
        "моторизованные каретки",
        "сервоэлектрические цилиндры",
        "модули на ШВП",
        "модули с зубчатым ремнём",
        "прецизионные каретки",
        "прецизионные каретки позиционирования",
        "миниатюрные линейные модули",
        "прецизионные линейные модули",
      ],
      de: [
        "Linearmodule",
        "Linearaktuator-Module",
        "KK-Module",
        "Linearschlitten",
        "Motorschlitten",
        "Servo-Elektrozylinder",
        "Kugelgewindemodule",
        "Zahnriemenmodule",
        "Präzisionsschlitten",
        "Präzisions-Positionierschlitten",
        "Miniatur-Linearmodule",
        "Präzisions-Linearmodule",
      ],
    },
    // 内宽 46–90mm：直驱模组与光伏组件线
    mid: {
      zh: [
        "直线电机",
        "直线电机模组",
        "直线滑台",
        "滑台模组",
        "层压机",
        "串焊机",
        "激光划片机",
        "IV 测试仪",
        "EL 测试仪",
        "点焊设备",
        "划片机",
        "光伏组件串焊机",
      ],
      en: [
        "linear motors",
        "linear motor modules",
        "linear slides",
        "slide modules",
        "laminators",
        "PV stringers",
        "laser scribing machines",
        "IV testers",
        "EL testers",
        "spot welding equipment",
        "scribing machines",
        "PV module stringers",
      ],
      vi: [
        "động cơ tuyến tính",
        "mô-đun động cơ tuyến tính",
        "bàn trượt tuyến tính",
        "mô-đun bàn trượt",
        "máy ép lớp",
        "máy hàn chuỗi",
        "máy khắc laser",
        "máy đo IV",
        "máy đo EL",
        "thiết bị hàn điểm",
        "máy khắc",
        "máy hàn chuỗi mô-đun PV",
      ],
      es: [
        "motores lineales",
        "módulos de motor lineal",
        "correderas lineales",
        "módulos de corredera",
        "laminadoras",
        "soldadoras de cadenas",
        "máquinas de scribado láser",
        "medidores IV",
        "medidores EL",
        "equipos de soldadura por puntos",
        "máquinas de scribado",
        "soldadoras de cadenas para módulos fotovoltaicos",
      ],
      it: [
        "motori lineari",
        "moduli a motore lineare",
        "slitte lineari",
        "moduli a slitta",
        "laminatoi",
        "stringatrici",
        "macchine da scribing laser",
        "tester IV",
        "tester EL",
        "apparecchiature di saldatura a punti",
        "macchine da scribing",
        "stringatrici per moduli fotovoltaici",
      ],
      ru: [
        "линейные двигатели",
        "модули с линейным двигателем",
        "линейные каретки",
        "модули-каретки",
        "ламинаторы",
        "стринтеры",
        "лазерные скрайберы",
        "тестеры IV",
        "тестеры EL",
        "оборудование точечной сварки",
        "скрайберы",
        "стринтеры для фотоэлектрических модулей",
      ],
      de: [
        "Linearmotoren",
        "Linearmotor-Module",
        "Linearschlitten",
        "Schlittenmodule",
        "Laminatoren",
        "PV-Stringer",
        "Laser-Scribanlagen",
        "IV-Tester",
        "EL-Tester",
        "Punktschweißanlagen",
        "Scribanlagen",
        "PV-Modul-Stringer",
      ],
    },
    // 内宽 91mm 以上：宽体直驱与锂电/光伏整线设备
    wide: {
      zh: [
        "直线电机模组",
        "重型直线模组",
        "龙门模组",
        "滑台模组",
        "光伏组件层压机",
        "组框机",
        "装框机",
        "硅片分选机",
        "电芯装配线",
        "PACK 分选",
        "化成分容设备",
        "叠片机",
      ],
      en: [
        "linear motor modules",
        "heavy-duty linear modules",
        "gantry modules",
        "slide modules",
        "PV module laminators",
        "frame assembly machines",
        "module framing machines",
        "wafer sorters",
        "cell assembly lines",
        "PACK sorting lines",
        "formation and grading equipment",
        "stacking machines",
      ],
      vi: [
        "mô-đun động cơ tuyến tính",
        "mô-đun tuyến tính hạng nặng",
        "mô-đun giàn",
        "mô-đun bàn trượt",
        "máy ép lớp mô-đun PV",
        "máy ghép khung",
        "máy đóng khung mô-đun",
        "máy phân loại wafer",
        "dây chuyền lắp ráp cell",
        "dây chuyền phân loại PACK",
        "thiết bị tạo hình và phân cấp",
        "máy xếp lớp",
      ],
      es: [
        "módulos de motor lineal",
        "módulos lineales reforzados",
        "módulos pórtico",
        "módulos de corredera",
        "laminadoras de módulos fotovoltaicos",
        "ensambladoras de marco",
        "enmarcadoras de módulos",
        "clasificadoras de obleas",
        "líneas de ensamblaje de celdas",
        "líneas de clasificación de PACK",
        "equipos de formación y clasificación",
        "apiladoras",
      ],
      it: [
        "moduli a motore lineare",
        "moduli lineari heavy-duty",
        "moduli a portale",
        "moduli a slitta",
        "laminatoi per moduli fotovoltaici",
        "assemblatori di telai",
        "incorniciatrici di moduli",
        "selezionatrici di wafer",
        "linee di assemblaggio celle",
        "linee di selezione PACK",
        "impianti di formazione e classificazione",
        "impilatrici",
      ],
      ru: [
        "модули с линейным двигателем",
        "линейные модули повышенной нагрузки",
        "портальные модули",
        "модули-каретки",
        "ламинаторы фотоэлектрических модулей",
        "машины сборки рам",
        "машины установки рам",
        "сортировщики пластин",
        "линии сборки ячеек",
        "линии сортировки PACK",
        "оборудование формовки и разбраковки",
        "штабелёры",
      ],
      de: [
        "Linearmotor-Module",
        "Schwerlast-Linearmodule",
        "Portalmodule",
        "Schlittenmodule",
        "PV-Modul-Laminatoren",
        "Rahmenmontageautomaten",
        "Modul-Rahmenmaschinen",
        "Wafer-Sortierer",
        "Zellmontagelinien",
        "PACK-Sortierlinien",
        "Formierungs- und Gradierungsanlagen",
        "Stapelmaschinen",
      ],
    },
  },

  cleanroom: {
    // 内宽 25–32mm：EFEM 与晶圆传输
    narrow: {
      zh: [
        "EFEM",
        "晶圆传输系统",
        "Load Port",
        "Sorter 分选机",
        "点胶机",
        "晶圆传输机械手",
      ],
      en: [
        "EFEM",
        "wafer transfer systems",
        "load ports",
        "wafer sorters",
        "dispensing machines",
        "wafer transfer robots",
      ],
      vi: [
        "EFEM",
        "hệ thống vận chuyển wafer",
        "cổng nạp",
        "máy phân loại wafer",
        "máy phun keo",
        "tay máy vận chuyển wafer",
      ],
      es: [
        "EFEM",
        "sistemas de transferencia de obleas",
        "puertos de carga",
        "clasificadoras de obleas",
        "dosificadoras",
        "robots de transferencia de obleas",
      ],
      it: [
        "EFEM",
        "sistemi di trasferimento wafer",
        "porte di carico",
        "selezionatrici di wafer",
        "dosatrici",
        "robot di trasferimento wafer",
      ],
      ru: [
        "EFEM",
        "системы транспортировки пластин",
        "загрузочные порты",
        "сортировщики пластин",
        "дозаторы",
        "роботы-манипуляторы для пластин",
      ],
      de: [
        "EFEM",
        "Wafer-Transfersysteme",
        "Load Ports",
        "Wafer-Sortierer",
        "Dosieranlagen",
        "Wafer-Transferroboter",
      ],
    },
    // 内宽 33–50mm：光刻、刻蚀、薄膜与湿法
    mid: {
      zh: [
        "光刻机",
        "涂胶显影机",
        "刻蚀设备",
        "薄膜沉积设备",
        "CMP 设备",
        "磁控溅射设备",
        "减薄机",
        "湿法设备",
      ],
      en: [
        "lithography machines",
        "coaters and developers",
        "etching equipment",
        "thin-film deposition equipment",
        "CMP equipment",
        "magnetron sputtering equipment",
        "wafer thinning machines",
        "wet process equipment",
      ],
      vi: [
        "máy quang khắc",
        "máy phủ và hiện",
        "thiết bị khắc",
        "thiết bị lắng đọng màng mỏng",
        "thiết bị CMP",
        "thiết bị phún xạ magnetron",
        "máy mài mỏng",
        "thiết bị quy trình ướt",
      ],
      es: [
        "máquinas de litografía",
        "equipos de recubrimiento y revelado",
        "equipos de grabado",
        "equipos de deposición de película fina",
        "equipos CMP",
        "equipos de pulverización catódica",
        "máquinas de adelgazamiento",
        "equipos de proceso húmedo",
      ],
      it: [
        "macchine litografiche",
        "impianti di rivestimento e sviluppo",
        "impianti di incisione",
        "impianti di deposizione a film sottile",
        "impianti CMP",
        "impianti di sputtering magnetron",
        "macchine di assottigliamento",
        "impianti a umido",
      ],
      ru: [
        "литографические машины",
        "установки нанесения и проявления фоторезиста",
        "оборудование травления",
        "оборудование осаждения тонких плёнок",
        "оборудование CMP",
        "установки магнетронного распыления",
        "машины утонения пластин",
        "оборудование мокрых процессов",
      ],
      de: [
        "Lithografieanlagen",
        "Coater und Developer",
        "Ätzanlagen",
        "Dünnschichtabscheideanlagen",
        "CMP-Anlagen",
        "Magnetron-Sputteranlagen",
        "Wafer-Schleifmaschinen",
        "Nassprozessanlagen",
      ],
    },
    // 内宽 65mm：注入、扩散、清洗与后道封装
    wide: {
      zh: [
        "离子注入机",
        "扩散炉",
        "退火炉",
        "清洗设备",
        "封装设备",
        "键合设备",
        "固晶机",
        "贴片机",
        "石墨舟清洗机",
      ],
      en: [
        "ion implanters",
        "diffusion furnaces",
        "annealing furnaces",
        "cleaning equipment",
        "packaging equipment",
        "bonding equipment",
        "die attach machines",
        "die bonders",
        "graphite boat cleaning machines",
      ],
      vi: [
        "máy cấy ion",
        "lò khuếch tán",
        "lò ủ",
        "thiết bị làm sạch",
        "thiết bị đóng gói",
        "thiết bị liên kết",
        "máy gắn khuôn",
        "máy gắn chip",
        "máy làm sạch thuyền than chì",
      ],
      es: [
        "implantadores de iones",
        "hornos de difusión",
        "hornos de recocido",
        "equipos de limpieza",
        "equipos de encapsulado",
        "equipos de unión",
        "máquinas de fijación de dado",
        "die bonders",
        "máquinas de limpieza de botes de grafito",
      ],
      it: [
        "impiantatori ionici",
        "forni di diffusione",
        "forni di ricottura",
        "apparecchiature di pulizia",
        "apparecchiature di incapsulamento",
        "apparecchiature di bonding",
        "macchine die attach",
        "die bonder",
        "macchine per la pulizia di barche in grafite",
      ],
      ru: [
        "ионные имплантеры",
        "диффузионные печи",
        "печи отжига",
        "моечное оборудование",
        "оборудование корпусирования",
        "оборудование соединения",
        "установки монтажа кристаллов",
        "die bonder",
        "машины для очистки графитовых лодочек",
      ],
      de: [
        "Ionenimplanter",
        "Diffusionsöfen",
        "Glühöfen",
        "Reinigungsanlagen",
        "Packaging-Anlagen",
        "Bondanlagen",
        "Die-Bond-Automaten",
        "Chip-Bestücker",
        "Graphitschiffchen-Reinigungsmaschinen",
      ],
    },
  },

  portable: {
    narrow: {
      zh: ["机械手", "移动工位", "3D 打印设备", "展会演示", "实验室设备", "临时布线"],
      en: [
        "manipulators",
        "mobile workstations",
        "3D printers",
        "trade show demos",
        "laboratory equipment",
        "temporary wiring",
      ],
      vi: [
        "tay máy",
        "trạm làm việc di động",
        "máy in 3D",
        "trình diễn triển lãm",
        "thiết bị phòng thí nghiệm",
        "đi dây tạm thời",
      ],
      es: [
        "manipuladores",
        "puestos de trabajo móviles",
        "impresoras 3D",
        "demostraciones en feria",
        "equipos de laboratorio",
        "cableado temporal",
      ],
      it: [
        "manipolatori",
        "postazioni mobili",
        "stampanti 3D",
        "dimostrazioni fieristiche",
        "apparecchiature da laboratorio",
        "cablaggio temporaneo",
      ],
      ru: [
        "манипуляторы",
        "мобильные рабочие места",
        "3D-принтеры",
        "демонстрации на выставке",
        "лабораторное оборудование",
        "временная прокладка кабеля",
      ],
      de: [
        "Manipulatoren",
        "mobile Arbeitsplätze",
        "3D-Drucker",
        "Messe-Demos",
        "Laborgeräte",
        "temporäre Verkabelung",
      ],
    },
    mid: {
      zh: [],
      en: [],
      vi: [],
      es: [],
      it: [],
      ru: [],
      de: [],
    },
    wide: {
      zh: [],
      en: [],
      vi: [],
      es: [],
      it: [],
      ru: [],
      de: [],
    },
  },
};

const LEADS: Record<ApplicationGroup, Record<Locale, string>> = {
  micro: {
    zh: "内高 5–15mm，走的是小型设备的运动轴：直线模组、直线电机、点胶机、精密滑台上方的线缆与气管。按线缆束外径选内高，束径接近内高上限时往上跳一档。",
    en: "With an inner height of 5–15 mm, these series route cables and air lines on the motion axes of compact equipment: linear modules, linear motors, dispensing machines and precision slides. Size the inner height against the cable bundle diameter and step up one size when the bundle approaches the limit.",
    vi: "Với chiều cao trong 5–15mm, dòng này đi dây và ống khí trên trục chuyển động của thiết bị nhỏ: mô-đun tuyến tính, động cơ tuyến tính, máy phun keo, bàn trượt chính xác. Chọn chiều cao trong theo đường kính bó dây và tăng một cấp khi bó dây sát giới hạn.",
    es: "Con una altura interior de 5–15 mm, estas series conducen cables y tubos de aire en los ejes de movimiento de equipos compactos: módulos lineales, motores lineales, dosificadoras y correderas de precisión. Seleccione la altura interior según el diámetro del haz de cables y suba una talla cuando el haz se acerque al límite.",
    it: "Con altezza interna 5–15 mm, queste serie guidano cavi e tubi aria sugli assi di movimento di macchine compatte: moduli lineari, motori lineari, dosatrici e slitte di precisione. Scegliere l'altezza interna in base al diametro del fascio cavi e salire di una taglia quando il fascio si avvicina al limite.",
    ru: "При внутренней высоте 5–15 мм эти серии прокладывают кабели и пневмотрубки по осям движения компактного оборудования: линейных модулей, линейных двигателей, дозаторов и прецизионных кареток. Внутреннюю высоту подбирают по диаметру жгута и увеличивают на один типоразмер, когда жгут близок к пределу.",
    de: "Bei einer Innenhöhe von 5–15 mm führen diese Serien Kabel und Luftleitungen an Bewegungsachsen kompakter Geräte: Linearmodule, Linearmotoren, Dosieranlagen und Präzisionsschlitten. Die Innenhöhe wird nach dem Kabelbündel-Durchmesser gewählt; nähert sich das Bündel dem Grenzwert, eine Größe höher gehen.",
  },
  medium: {
    zh: "内高 18–30mm，对应数控机床、加工中心与光伏半导体产线的中载走线。有切削液、油污的工位优先加强型，行程长时按弯曲半径复核。",
    en: "With an inner height of 18–30 mm, these series cover medium-load routing on CNC machine tools, machining centers and PV or semiconductor lines. For stations with coolant or oil mist, choose the reinforced version and re-check the bend radius on long travels.",
    vi: "Với chiều cao trong 18–30mm, dòng này đáp ứng đi dây tải trung bình trên máy công cụ CNC, trung tâm gia công và dây chuyền quang điện hoặc bán dẫn. Ở vị trí có dung dịch cắt hoặc dầu, nên chọn bản gia cường và kiểm tra lại bán kính uốn khi hành trình dài.",
    es: "Con una altura interior de 18–30 mm, estas series cubren el cableado de carga media en máquinas CNC, centros de mecanizado y líneas fotovoltaicas o de semiconductores. En puestos con refrigerante o niebla de aceite, elija la versión reforzada y revise el radio de curvatura en recorridos largos.",
    it: "Con altezza interna 18–30 mm, queste serie coprono la posa a carico medio su macchine utensili CNC, centri di lavoro e linee fotovoltaiche o per semiconduttori. Nelle stazioni con refrigerante o nebbia d'olio scegliere la versione rinforzata e ricontrollare il raggio di curvatura sulle corse lunghe.",
    ru: "При внутренней высоте 18–30 мм эти серии закрывают прокладку со средней нагрузкой на станках с ЧПУ, обрабатывающих центрах и линиях фотоэлектрики или полупроводников. На участках с СОЖ или масляным туманом выбирают усиленное исполнение и перепроверяют радиус изгиба на длинных ходах.",
    de: "Bei einer Innenhöhe von 18–30 mm decken diese Serien die Kabelführung mittlerer Last an CNC-Werkzeugmaschinen, Bearbeitungszentren sowie PV- und Halbleiterlinien ab. An Arbeitsplätzen mit Kühlschmierstoff oder Ölnebel die verstärkte Ausführung wählen und bei langen Hüben den Biegeradius erneut prüfen.",
  },
  heavy: {
    zh: "内高 45–80mm，承载大型机床与长行程龙门设备的线缆束。重载工况按实际线缆重量与行程复核，超出常规承载需另行评估。",
    en: "With an inner height of 45–80 mm, these series carry the cable bundles of large machine tools and long-travel gantry equipment. For heavy-duty duty cycles, verify against actual cable weight and travel; loads beyond the standard range need a separate review.",
    vi: "Với chiều cao trong 45–80mm, dòng này chịu bó dây của máy công cụ lớn và thiết bị giàn hành trình dài. Với chế độ tải nặng, cần đối chiếu khối lượng dây và hành trình thực tế; tải vượt mức tiêu chuẩn phải đánh giá riêng.",
    es: "Con una altura interior de 45–80 mm, estas series soportan los haces de cables de máquinas herramienta grandes y equipos pórtico de recorrido largo. En regímenes de servicio pesado, verifique con el peso real del cable y el recorrido; las cargas fuera del rango estándar requieren una evaluación aparte.",
    it: "Con altezza interna 45–80 mm, queste serie sostengono i fasci di cavi di macchine utensili di grandi dimensioni e attrezzature a portale con corsa lunga. Nei cicli gravosi verificare con il peso reale dei cavi e la corsa; carichi oltre il range standard richiedono una valutazione separata.",
    ru: "При внутренней высоте 45–80 мм эти серии несут кабельные жгуты крупных станков и портального оборудования с длинным ходом. При тяжёлых режимах проверяют по фактическому весу кабеля и ходу; нагрузки выше стандартного диапазона требуют отдельной оценки.",
    de: "Bei einer Innenhöhe von 45–80 mm tragen diese Serien die Kabelbündel großer Werkzeugmaschinen und langer Portalachsen. Bei Schwerlastzyklen mit tatsächlichem Kabelgewicht und Hub abgleichen; Lasten über dem Standardbereich bedürfen einer gesonderten Bewertung.",
  },
  silent: {
    zh: "内高 18–45mm 的静音结构，用于高速往复工位：直线模组、光伏层压与串焊、锂电装配线。降噪靠链节与限位结构，实际分贝以现场实测为准。",
    en: "Silent-link construction in 18–45 mm inner height, for high-speed reciprocating stations: linear modules, PV lamination and stringing, lithium battery assembly lines. Noise reduction comes from the link and stop design; actual decibel levels depend on the installation and should be measured on site.",
    vi: "Kết cấu giảm ồn với chiều cao trong 18–45mm, dùng cho vị trí chạy đi chạy lại tốc độ cao: mô-đun tuyến tính, ép lớp và hàn chuỗi quang điện, dây chuyền lắp ráp pin lithium. Giảm ồn nhờ kết cấu mắt xích và chặn giới hạn; mức dB thực tế phải đo tại hiện trường.",
    es: "Construcción silenciosa con altura interior de 18–45 mm, para puestos de vaivén a alta velocidad: módulos lineales, laminación y soldadura de cadenas fotovoltaicas, líneas de ensamblaje de baterías de litio. La reducción de ruido proviene del diseño del eslabón y del tope; los decibelios reales dependen de la instalación y deben medirse en obra.",
    it: "Costruzione silenziosa con altezza interna 18–45 mm, per stazioni a moto alterno ad alta velocità: moduli lineari, laminazione e stringatura fotovoltaica, linee di assemblaggio batterie al litio. La riduzione del rumore deriva dal design della maglia e del finecorsa; i decibel reali dipendono dall'installazione e vanno misurati in campo.",
    ru: "Малошумная конструкция при внутренней высоте 18–45 мм для высокоскоростных возвратно-поступательных участков: линейные модули, ламинация и струнная пайка фотоэлементов, линии сборки литиевых батарей. Снижение шума обеспечивается конструкцией звена и упора; фактические децибелы зависят от монтажа и измеряются на месте.",
    de: "Leise Gelenkkonstruktion mit 18–45 mm Innenhöhe für schnelle Hin- und Herbewegungen: Linearmodule, PV-Laminierung und -Verschaltung, Lithiumbatterie-Montagelinien. Die Geräuschminderung kommt von Glied- und Anschlagkonstruktion; die tatsächlichen Dezibelwerte sind anlagenspezifisch und vor Ort zu messen.",
  },
  cleanroom: {
    zh: "WWC 无尘结构，用于 EFEM、晶圆传输、光刻与刻蚀等洁净室设备，低发尘、低析出。适用的洁净等级按具体型号与安装方式核定。",
    en: "WWC cleanroom construction for EFEM, wafer handling, lithography and etching equipment, with low particle emission and low outgassing. The applicable cleanliness class is confirmed per model and installation.",
    vi: "Kết cấu sạch WWC dùng cho EFEM, xử lý wafer, quang khắc và khắc, phát bụi thấp và thoát khí thấp. Cấp độ sạch áp dụng được xác định theo từng model và cách lắp đặt.",
    es: "Construcción limpia WWC para EFEM, manipulación de obleas, litografía y grabado, con baja emisión de partículas y bajo desgasificado. La clase de limpieza aplicable se confirma según el modelo y la instalación.",
    it: "Costruzione cleanroom WWC per EFEM, movimentazione wafer, litografia e incisione, con basse emissioni di particelle e basso degasaggio. La classe di pulizia applicabile si conferma per modello e installazione.",
    ru: "Чистовое исполнение WWC для EFEM, транспортировки пластин, литографии и травления, с низким пылевыделением и низким газовыделением. Применимый класс чистоты подтверждается по конкретной модели и способу монтажа.",
    de: "WWC-Reinraumbauweise für EFEM, Wafer-Transport, Lithografie und Ätzprozesse – partikelarm und ausgasungsarm. Die anwendbare Reinraumklasse wird je Modell und Einbausituation festgelegt.",
  },
  portable: {
    zh: "轻量化快装结构，用于移动工位、3D 打印、展会演示等需要频繁拆装的场合。",
    en: "Lightweight quick-release construction for mobile workstations, 3D printing and trade show setups that are assembled and taken apart frequently.",
    vi: "Kết cấu nhẹ, tháo lắp nhanh, dùng cho trạm làm việc di động, in 3D và trình diễn triển lãm cần tháo lắp thường xuyên.",
    es: "Construcción ligera de montaje rápido para puestos móviles, impresión 3D y demostraciones en feria que se montan y desmontan con frecuencia.",
    it: "Costruzione leggera a montaggio rapido per postazioni mobili, stampa 3D e allestimenti fieristici montati e smontati di frequente.",
    ru: "Лёгкая быстроразъёмная конструкция для мобильных рабочих мест, 3D-печати и выставочных стендов, которые часто собирают и разбирают.",
    de: "Leichte Schnellverschluss-Bauweise für mobile Arbeitsplätze, 3D-Druck und Messedemos, die häufig auf- und abgebaut werden.",
  },
};

/** 型号代码 → 稳定的整数种子（FNV-1a 变体） */
function hashCode(value: string): number {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** 确定性洗牌（mulberry32），同一 seed 永远同一顺序 */
function seededShuffle<T>(items: readonly T[], seed: number): T[] {
  const out = items.slice();
  let state = seed || 1;
  const next = () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(next() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** 型号页显示的应用标签数量 */
const SPEC_TAG_COUNT = 8;
/** 池子里前 N 个是核心词，每个型号页都保留，保证主关键词不丢 */
const SPEC_PINNED_COUNT = 3;

function variantFor(group: ApplicationGroup, innerWidth: number): ApplicationVariant {
  const limits = WIDTH_LIMITS[group];
  if (innerWidth <= limits.narrowLimit) return "narrow";
  if (innerWidth <= limits.midLimit) return "mid";
  return "wide";
}

function poolFor(
  group: ApplicationGroup,
  variant: ApplicationVariant,
  locale: Locale,
): readonly string[] {
  const byVariant = APPLICATIONS[group];
  const direct = byVariant[variant][locale];
  if (direct.length > 0) return direct;
  // portable 等只配了 narrow 的分组，其余档回落到 narrow
  return byVariant.narrow[locale];
}

export function getApplicationGroupForSeries(
  seriesId: string,
): ApplicationGroup | undefined {
  return SERIES_GROUP[seriesId];
}

export function getApplicationGroupForCategory(
  categoryId: string,
): ApplicationGroup | undefined {
  return CATEGORY_GROUP[categoryId];
}

export interface ApplicationSpecLike {
  seriesId: string;
  innerWidth: number;
  code: string;
}

/**
 * 型号页：按内宽选档，再按型号代码做确定性抽取，取 8 个标签。
 *
 * 每个池子前 4 个是核心词，所有型号都保留（主关键词不能丢）；后 4 个从其余词里
 * 按 code 生成的确定性随机序列抽取，池子剩 6–8 个词时组合空间是几百到上千种，
 * 同系列几十个型号页不会出现两份完全相同的应用文案。
 * 纯函数：同一份数据 + 同一个 code 永远得到同一组结果，不影响静态生成。
 */
export function getApplicationsForSpec(
  spec: ApplicationSpecLike,
  locale: Locale,
): readonly string[] {
  const group = SERIES_GROUP[spec.seriesId];
  if (!group) return [];
  const pool = poolFor(group, variantFor(group, spec.innerWidth), locale);
  if (pool.length === 0) return [];
  if (pool.length <= SPEC_TAG_COUNT) return pool;

  const pinned = pool.slice(0, SPEC_PINNED_COUNT);
  const rest = seededShuffle(pool.slice(SPEC_PINNED_COUNT), hashCode(spec.code));
  return [...pinned, ...rest.slice(0, SPEC_TAG_COUNT - SPEC_PINNED_COUNT)];
}

/** 系列页：用该系列代表内宽选档，显示该档全部标签 */
export function getApplicationsForSeries(
  seriesId: string,
  locale: Locale,
  innerWidth?: number,
): readonly string[] {
  const group = SERIES_GROUP[seriesId];
  if (!group) return [];
  const variant =
    typeof innerWidth === "number" ? variantFor(group, innerWidth) : "mid";
  return poolFor(group, variant, locale);
}

/** 大类页：显示中档标签，覆盖面最广 */
export function getApplicationsForCategory(
  categoryId: string,
  locale: Locale,
): readonly string[] {
  const group = CATEGORY_GROUP[categoryId];
  if (!group) return [];
  return poolFor(group, "mid", locale);
}

export function getApplicationsLeadForSeries(
  seriesId: string,
  locale: Locale,
): string | undefined {
  const group = SERIES_GROUP[seriesId];
  return group ? LEADS[group][locale] : undefined;
}

export function getApplicationsLeadForCategory(
  categoryId: string,
  locale: Locale,
): string | undefined {
  const group = CATEGORY_GROUP[categoryId];
  return group ? LEADS[group][locale] : undefined;
}

/** 系列页用：从该系列型号列表里取代表内宽（中位数） */
export function medianInnerWidth(
  specs: readonly { innerWidth: number }[],
): number | undefined {
  if (specs.length === 0) return undefined;
  const sorted = specs.map((s) => s.innerWidth).sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

/* ------------------------------------------------------------------ *
 * 场景短语：给 meta description / 结构化数据用
 *
 * 型号页的 title 必须留给型号词（有图纸的买家按型号搜，转化最高），
 * 所以应用词进不了 title；但 description 还有大段空预算，把「适用于 A、B、C
 * 等某类运动轴」写进去，搜索摘要就能带出设备场景，既提 CTR 也强化页面主题。
 * ------------------------------------------------------------------ */

const AXLE_NOUN: Record<ApplicationGroup, Record<Locale, string>> = {
  micro: {
    zh: "小型运动轴",
    en: "small linear axes",
    vi: "trục chuyển động nhỏ",
    es: "ejes lineales pequeños",
    it: "assi lineari compatti",
    ru: "малых линейных осях",
    de: "kleine Linearachsen",
  },
  medium: {
    zh: "机床与加工中心进给轴",
    en: "machine tool feed axes",
    vi: "trục cấp liệu máy công cụ",
    es: "ejes de avance de máquina herramienta",
    it: "assi di avanzamento delle macchine utensili",
    ru: "осях подачи металлообрабатывающих станков",
    de: "Vorschubachsen von Werkzeugmaschinen",
  },
  heavy: {
    zh: "重载龙门与搬运轴",
    en: "heavy gantry and transfer axes",
    vi: "trục giàn và trục vận chuyển tải nặng",
    es: "ejes de pórtico y traslado pesado",
    it: "assi a portale e di trasferimento pesante",
    ru: "тяжелых портальных и транспортных осях",
    de: "Schwerlast-Portal- und Transportachsen",
  },
  silent: {
    zh: "高速往复运动轴",
    en: "high-speed reciprocating axes",
    vi: "trục tịnh tiến tốc độ cao",
    es: "ejes alternativos de alta velocidad",
    it: "assi alternativi ad alta velocità",
    ru: "высокоскоростных возвратно-поступательных осях",
    de: "schnelle Hin- und Herbewegungsachsen",
  },
  cleanroom: {
    zh: "洁净室晶圆搬运与传输轴",
    en: "cleanroom wafer handling axes",
    vi: "trục xử lý wafer trong phòng sạch",
    es: "ejes de manipulación de obleas en sala limpia",
    it: "assi di movimentazione wafer in camera bianca",
    ru: "осях перемещения пластин в чистых помещениях",
    de: "Wafer-Handling- und Transportachsen im Reinraum",
  },
  portable: {
    zh: "移动工位与临时布线",
    en: "mobile workstations and temporary wiring",
    vi: "trạm làm việc di động và đi dây tạm thời",
    es: "puestos móviles y cableado temporal",
    it: "postazioni mobili e cablaggio temporaneo",
    ru: "мобильных рабочих местах и временной разводке",
    de: "mobile Arbeitsplätze und temporäre Verkabelung",
  },
};

function joinList(items: readonly string[], locale: Locale): string {
  if (items.length <= 1) return items.join("");
  // 中文用顿号；越南语虽然也用顿号分隔，但连接词是「và」，不能套中文版。
  const head = items
    .slice(0, -1)
    .join(locale === "zh" ? "、" : ", ");
  const andWord =
    locale === "zh"
      ? "、"
      : locale === "en"
        ? " and "
        : locale === "es"
          ? " y "
          : locale === "it"
            ? " e "
            : locale === "vi"
              ? " và "
              : locale === "de"
                ? " und "
                : " и ";
  return `${head}${andWord}${items[items.length - 1]}`;
}

/**
 * 生成一句「适用于 X、Y、Z 等某类运动轴的线缆保护」。
 * 场景词来自该型号页的典型应用（按内宽分档 + 型号代码确定性抽取），
 * 所以同系列不同型号的场景句也不完全相同。
 */
export function getApplicationPhrase(
  spec: ApplicationSpecLike,
  locale: Locale,
  count = 3,
): string {
  const group = SERIES_GROUP[spec.seriesId];
  if (!group) return "";
  const apps = getApplicationsForSpec(spec, locale).slice(0, count);
  if (apps.length === 0) return "";
  const list = joinList(apps, locale);
  const axle = AXLE_NOUN[group][locale];
  switch (locale) {
    case "zh":
      return `适用于 ${list} 等${axle}的线缆保护。`;
    case "en":
      return `Used on ${list}.`;
    case "vi":
      return `Dùng cho ${list}.`;
    case "es":
      return `Se usa en ${list}.`;
    case "it":
      return `Impiegato su ${list}.`;
    case "de":
      return `Typische Anwendung: ${list}.`;
    default:
      // 俄语不能用「Применяется на + 主格」——设备名是主格，介词后要变前置格。
      // 换成冒号句式，后面直接接主格，语法正确且不用为几十个设备名逐个备变格形。
      return `Типичное применение: ${list}.`;
  }
}
