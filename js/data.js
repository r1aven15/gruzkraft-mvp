/* ==========================================================================
   ГрузКрафт — data layer (MVP)
   localStorage-backed store with seeded demo data.
   In production this module is replaced by REST/GraphQL calls.
   ========================================================================== */
(function (global) {
  "use strict";

  const DB_KEY = "gruzkraft.db.v1";
  const DB_VERSION = 3;

  const CARGO = {
    general: { label: "Генеральный груз", short: "Генеральный", icon: "fa-boxes-stacked", tile: "cargo-tile--general" },
    ltl: { label: "Сборный груз (LTL)", short: "Сборный", icon: "fa-pallet", tile: "cargo-tile--ltl" },
    tent: { label: "Тент / фура", short: "Тент", icon: "fa-truck", tile: "cargo-tile--tent" },
    ref: { label: "Рефрижератор", short: "Реф", icon: "fa-snowflake", tile: "" },
    iso: { label: "Изотерм", short: "Изотерм", icon: "fa-temperature-half", tile: "cargo-tile--iso" },
    container: { label: "Контейнер", short: "Контейнер", icon: "fa-box", tile: "cargo-tile--container" },
    oversized: { label: "Негабарит", short: "Негабарит", icon: "fa-triangle-exclamation", tile: "cargo-tile--oversized" },
    danger: { label: "Опасный груз (ADR)", short: "ADR", icon: "fa-biohazard", tile: "cargo-tile--danger" },
  };

  const REGIONS = {
    kras: { label: "Красноярский край", short: "Красноярский край" },
    sfo: { label: "Сибирский ФО", short: "СФО" },
    cfo: { label: "Центральный ФО", short: "ЦФО" },
    szfo: { label: "Северо-Западный ФО", short: "СЗФО" },
    ufo: { label: "Уральский ФО", short: "УФО" },
    pfo: { label: "Приволжский ФО", short: "ПФО" },
    yufo: { label: "Южный ФО", short: "ЮФО" },
    skfo: { label: "Северо-Кавказский ФО", short: "СКФО" },
    dfo: { label: "Дальневосточный ФО", short: "ДФО" },
    eaeu: { label: "ЕАЭС / экспорт", short: "ЕАЭС" },
    rf: { label: "Россия / другое", short: "РФ" },
  };

  const STATUS = {
    searching: { label: "Поиск", pill: "pill--searching" },
    in_work: { label: "В работе", pill: "pill--work" },
    done: { label: "Выполнено", pill: "pill--done" },
  };

  const WAYBILL_STATUS = {
    draft: { label: "Черновик", pill: "pill--searching" },
    issued: { label: "Выпущен", pill: "pill--work" },
    closed: { label: "Закрыт", pill: "pill--done" },
  };

  const RATING_WEIGHTS = { timeliness: 0.4, quality: 0.3, docs: 0.3 };

  const BADGE_DEFS = {
    verify: { label: "Проверенный рефрижератор", icon: "fa-snowflake", cls: "badge--cold" },
    time: { label: "Без задержек", icon: "fa-clock", cls: "badge--time" },
    epd: { label: "ЭПД / ТТН", icon: "fa-file-signature", cls: "badge--epd" },
    insured: { label: "Страховка груза", icon: "fa-shield-halved", cls: "badge--verify" },
  };

  const hoursAgo = (h) => new Date(Date.now() - h * 3600 * 1000).toISOString();

  const CARRIERS = [
    {
      id: "k1",
      name: "ООО «ЕнисейРефТранс»",
      short: "ЕРТ",
      inn: "2463123451",
      city: "Красноярск",
      region: "kras",
      phone: "+7 391 222-18-90",
      email: "dispatch@eniseyref.ru",
      since: 2016,
      verified: true,
      rating: { timeliness: 4.9, quality: 4.8, docs: 4.9 },
      trips: 214,
      onTimePct: 97,
      responseMin: 12,
      docs: { sts: true, insurance: true, epd: true },
      badges: ["verify", "time", "epd", "insured"],
      description:
        "Специализация — рефрижераторные перевозки по Сибири и в европейскую часть РФ. Собственный парк из 8 рефов, круглосуточный диспетчер, контроль температуры онлайн.",
      fleet: [
        { type: "ref", model: "Volvo FH 460", plate: "А 482 ТС 24", capacity: 20 },
        { type: "ref", model: "Scania R450", plate: "В 117 НК 24", capacity: 22 },
        { type: "ref", model: "MAN TGX 18.480", plate: "Е 903 ОМ 24", capacity: 20 },
        { type: "ref", model: "Mercedes Actros 1845", plate: "К 245 РС 24", capacity: 21 },
        { type: "tent", model: "КАМАЗ 5490", plate: "М 771 УТ 24", capacity: 20 },
        { type: "ref", model: "Volvo FH 500", plate: "Н 318 АВ 24", capacity: 22 },
      ],
    },
    {
      id: "k2",
      name: "ИП Смирнов А. В.",
      short: "САВ",
      inn: "246301234501",
      city: "Красноярск",
      region: "kras",
      phone: "+7 913 558-04-27",
      email: "smirnov@example.ru",
      since: 2019,
      verified: true,
      rating: { timeliness: 4.4, quality: 4.5, docs: 4.0 },
      trips: 63,
      onTimePct: 89,
      responseMin: 28,
      docs: { sts: true, insurance: true, epd: false },
      badges: ["insured"],
      description:
        "Два тента и один изотерм. Работает по Красноярскому краю и СФО, преимущественно сборные грузы и попутная загрузка.",
      fleet: [
        { type: "tent", model: "ГАЗель Next", plate: "О 214 ТУ 24", capacity: 1.5 },
        { type: "tent", model: "Isuzu Forward", plate: "Р 610 КХ 24", capacity: 5 },
        { type: "iso", model: "Hyundai HD78", plate: "С 337 ВМ 24", capacity: 5 },
      ],
    },
    {
      id: "k3",
      name: "ООО «СибЛайнЛогистик»",
      short: "СЛЛ",
      inn: "5406123450",
      city: "Новосибирск",
      region: "sfo",
      phone: "+7 383 310-77-45",
      email: "sales@sibline-log.ru",
      since: 2012,
      verified: true,
      rating: { timeliness: 4.7, quality: 4.9, docs: 4.8 },
      trips: 341,
      onTimePct: 94,
      responseMin: 9,
      docs: { sts: true, insurance: true, epd: true },
      badges: ["verify", "epd", "insured"],
      description:
        "Крупный парк (12 единиц), магистральные перевозки Новосибирск — Красноярск — Иркутск. Электронный документооборот, страхование каждой партии.",
      fleet: [
        { type: "ref", model: "Scania S500", plate: "Н 802 РТ 54", capacity: 22 },
        { type: "ref", model: "Volvo FH 540", plate: "Т 431 МС 54", capacity: 22 },
        { type: "tent", model: "КАМАЗ 54901", plate: "У 559 АК 54", capacity: 20 },
        { type: "tent", model: "MAN TGS 26.440", plate: "Х 120 ЕВ 54", capacity: 20 },
        { type: "iso", model: "Isuzu Giga", plate: "А 744 ОН 54", capacity: 12 },
      ],
    },
    {
      id: "k4",
      name: "ООО «ТрансХолод»",
      short: "ТХ",
      inn: "3811123457",
      city: "Иркутск",
      region: "sfo",
      phone: "+7 395 268-12-30",
      email: "logistic@transholod.ru",
      since: 2018,
      verified: true,
      rating: { timeliness: 4.6, quality: 4.4, docs: 4.2 },
      trips: 128,
      onTimePct: 91,
      responseMin: 21,
      docs: { sts: true, insurance: true, epd: true },
      badges: ["verify", "epd"],
      description:
        "Рефы и изотермы для продуктовой розницы Иркутской области и Забайкалья. Опыт работы с температурными режимами от −20 до +12 °C.",
      fleet: [
        { type: "ref", model: "Volvo FM 440", plate: "В 290 ТС 38", capacity: 20 },
        { type: "ref", model: "Isuzu Forward", plate: "К 615 НМ 38", capacity: 8 },
        { type: "iso", model: "Hino 500", plate: "М 402 УК 38", capacity: 10 },
      ],
    },
    {
      id: "k5",
      name: "ИП Гарин С. П.",
      short: "ГСП",
      inn: "190401234503",
      city: "Абакан",
      region: "sfo",
      phone: "+7 913 447-90-15",
      email: "garin@example.ru",
      since: 2021,
      verified: false,
      rating: { timeliness: 4.1, quality: 4.3, docs: 3.8 },
      trips: 37,
      onTimePct: 84,
      responseMin: 46,
      docs: { sts: true, insurance: false, epd: false },
      badges: [],
      description:
        "Негабаритные и тяжеловесные перевозки по югу Сибири. Трал 40 т, работа по согласованным маршрутам и зимникам.",
      fleet: [
        { type: "oversized", model: "КАМАЗ 6520 + трал", plate: "Т 884 ХМ 19", capacity: 40 },
        { type: "tent", model: "Урал Next", plate: "Ф 233 ВС 19", capacity: 12 },
      ],
    },
    {
      id: "k6",
      name: "ООО «СтолицаТранс»",
      short: "СТ",
      inn: "7701234560",
      city: "Москва",
      region: "cfo",
      phone: "+7 495 120-44-70",
      email: "dispatch@stolicatrans.ru",
      since: 2011,
      verified: true,
      rating: { timeliness: 4.8, quality: 4.6, docs: 4.7 },
      trips: 289,
      onTimePct: 95,
      responseMin: 11,
      docs: { sts: true, insurance: true, epd: true },
      badges: ["epd", "insured", "time"],
      description:
        "Магистральные перевозки по России и ЕАЭС: генеральные, сборные и контейнерные грузы. Собственный парк 18 единиц, ЭПД и страхование каждой партии.",
      fleet: [
        { type: "general", model: "Scania R500", plate: "А 118 МК 77", capacity: 22 },
        { type: "tent", model: "Volvo FH 460", plate: "В 904 ТС 77", capacity: 20 },
        { type: "container", model: "MAN TGX + контейнеровоз", plate: "Е 322 РУ 77", capacity: 24 },
        { type: "general", model: "КАМАЗ 54901", plate: "К 771 АН 77", capacity: 20 },
      ],
    },
    {
      id: "k7",
      name: "ООО «УралКарго»",
      short: "УК",
      inn: "6601234565",
      city: "Екатеринбург",
      region: "ufo",
      phone: "+7 343 220-15-60",
      email: "sales@uralcargo.ru",
      since: 2014,
      verified: true,
      rating: { timeliness: 4.5, quality: 4.6, docs: 4.4 },
      trips: 156,
      onTimePct: 92,
      responseMin: 18,
      docs: { sts: true, insurance: true, epd: true },
      badges: ["epd", "insured"],
      description:
        "Урал и Поволжье: сборные грузы, генеральные партии и ADR. Партнёрская сеть догрузки в Екатеринбурге, Челябинске и Казани.",
      fleet: [
        { type: "general", model: "Volvo FM 440", plate: "Т 507 ВК 66", capacity: 20 },
        { type: "ltl", model: "Isuzu Giga", plate: "Н 240 УМ 66", capacity: 12 },
        { type: "tent", model: "MAN TGS 26.440", plate: "О 811 СХ 66", capacity: 20 },
      ],
    },
    {
      id: "k8",
      name: "ООО «ДальТрансКонтейнер»",
      short: "ДТК",
      inn: "2540123459",
      city: "Владивосток",
      region: "dfo",
      phone: "+7 423 245-30-18",
      email: "logistic@dtk-container.ru",
      since: 2017,
      verified: true,
      rating: { timeliness: 4.6, quality: 4.7, docs: 4.8 },
      trips: 94,
      onTimePct: 93,
      responseMin: 16,
      docs: { sts: true, insurance: true, epd: true },
      badges: ["epd", "insured"],
      description:
        "Контейнерные и генеральные перевозки Дальнего Востока: Владивосток, Хабаровск, Якутск. Работа с морскими линиями и таможенными терминалами.",
      fleet: [
        { type: "container", model: "Scania G450 + контейнеровоз", plate: "А 630 РС 25", capacity: 24 },
        { type: "container", model: "Volvo FH 500 + контейнеровоз", plate: "В 215 ТУ 25", capacity: 24 },
        { type: "general", model: "Isuzu Forward", plate: "К 409 НМ 25", capacity: 8 },
      ],
    },
  ];

  const JOBS = [
    {
      id: "J-2401",
      customerId: "c-demo",
      customerName: "ООО «СибирьАгро»",
      customerPhone: "+7 391 205-44-10",
      from: "Красноярск",
      fromPoint: "ул. Пограничников, 42, склад №3",
      to: "Новосибирск",
      toPoint: "ул. Толмачёвская, 15, ТК «Холод»",
      region: "sfo",
      fromRegion: "kras",
      toRegion: "sfo",
      distanceKm: 790,
      date: "2026-12-12",
      cargo: "ref",
      weight: 18,
      volume: 62,
      temp: "+2…+6 °C",
      docs: ["ЭПД", "ТТН", "Страховка груза"],
      budget: 92000,
      status: "searching",
      createdAt: hoursAgo(3),
      selectedBidId: null,
      driver: null,
      comment: "Мясная продукция в вакууме. Нужен контроль температуры и пломба на двери.",
    },
    {
      id: "J-2402",
      customerId: "c-demo",
      customerName: "ООО «СибирьАгро»",
      customerPhone: "+7 391 205-44-10",
      from: "Красноярск",
      fromPoint: "ул. Пограничников, 42, склад №3",
      to: "Иркутск",
      toPoint: "ул. Рабочего Штаба, 8, распределительный центр",
      region: "sfo",
      fromRegion: "kras",
      toRegion: "sfo",
      distanceKm: 1060,
      date: "2026-12-14",
      cargo: "tent",
      weight: 20,
      volume: 82,
      temp: null,
      docs: ["ТТН", "Страховка груза"],
      budget: 78000,
      status: "searching",
      createdAt: hoursAgo(7),
      selectedBidId: null,
      driver: null,
      comment: "Сухие стройматериалы, боковая загрузка. Время погрузки — с 9:00 до 14:00.",
    },
    {
      id: "J-2403",
      customerId: "c-demo",
      customerName: "ООО «СибирьАгро»",
      customerPhone: "+7 391 205-44-10",
      from: "Красноярск",
      fromPoint: "ул. Пограничников, 42, склад №3",
      to: "Москва",
      toPoint: "ул. Подольских Курсантов, 15, хладокомбинат",
      region: "cfo",
      fromRegion: "kras",
      toRegion: "cfo",
      distanceKm: 4230,
      date: "2026-12-18",
      cargo: "ref",
      weight: 21,
      volume: 86,
      temp: "−18 °C",
      docs: ["ЭПД", "ТТН", "Страховка груза", "Ветеринарный сертификат"],
      budget: 265000,
      status: "in_work",
      createdAt: hoursAgo(30),
      selectedBidId: "b-2403-1",
      driver: {
        name: "Сергей Кузнецов",
        phone: "+7 913 555-21-40",
        plate: "А 482 ТС 24",
        stage: "in_transit",
        updatedAt: hoursAgo(4),
      },
      comment: "Замороженная продукция. Температура не выше −18 °C на всём маршруте.",
    },
    {
      id: "J-2404",
      customerId: "c-demo",
      customerName: "ООО «СибирьАгро»",
      customerPhone: "+7 391 205-44-10",
      from: "Ачинск",
      fromPoint: "промзона, склад «Ачинск-Логистик»",
      to: "Кемерово",
      toPoint: "ул. Тухачевского, 60, оптовый центр",
      region: "sfo",
      fromRegion: "kras",
      toRegion: "sfo",
      distanceKm: 410,
      date: "2026-12-06",
      cargo: "iso",
      weight: 10,
      volume: 40,
      temp: "+4…+8 °C",
      docs: ["ЭПД", "ТТН"],
      budget: 41000,
      status: "done",
      createdAt: hoursAgo(96),
      selectedBidId: "b-2404-1",
      driver: {
        name: "Игорь Мельник",
        phone: "+7 923 118-77-02",
        plate: "А 744 ОН 54",
        stage: "delivered",
        updatedAt: hoursAgo(60),
      },
      comment: "Молочная продукция, доставка до 8:00.",
    },
    {
      id: "J-2405",
      customerId: "c-demo",
      customerName: "ООО «СибирьАгро»",
      customerPhone: "+7 391 205-44-10",
      from: "Красноярск",
      fromPoint: "ул. Пограничников, 42, склад №3",
      to: "Норильск",
      toPoint: "ул. Октябрьская, 2, промплощадка",
      region: "kras",
      fromRegion: "kras",
      toRegion: "kras",
      distanceKm: 1500,
      date: "2026-12-20",
      cargo: "oversized",
      weight: 24,
      volume: 90,
      temp: null,
      docs: ["ТТН", "Страховка груза", "Согласование маршрута"],
      budget: 410000,
      status: "searching",
      createdAt: hoursAgo(11),
      selectedBidId: null,
      driver: null,
      comment: "Буровая установка, габариты 14 × 3 × 4 м. Требуется трал и сопровождение.",
    },
    {
      id: "J-2406",
      customerId: "c-demo",
      customerName: "ООО «СибирьАгро»",
      customerPhone: "+7 391 205-44-10",
      from: "Красноярск",
      fromPoint: "ул. Пограничников, 42, склад №3",
      to: "Абакан",
      toPoint: "ул. Итыгина, 20, торговый комплекс",
      region: "sfo",
      fromRegion: "kras",
      toRegion: "sfo",
      distanceKm: 390,
      date: "2026-12-11",
      cargo: "ref",
      weight: 12,
      volume: 45,
      temp: "+0…+4 °C",
      docs: ["ЭПД", "ТТН"],
      budget: 38000,
      status: "searching",
      createdAt: hoursAgo(5),
      selectedBidId: null,
      driver: null,
      comment: "Охлаждённая рыба, загрузка утром.",
    },
    {
      id: "J-2407",
      customerId: "c-demo",
      customerName: "ООО «СибирьАгро»",
      customerPhone: "+7 391 205-44-10",
      from: "Красноярск",
      fromPoint: "ул. Пограничников, 42, склад №3",
      to: "Лесосибирск",
      toPoint: "ул. Боровая, 4, лесоперерабатывающий комбинат",
      region: "kras",
      fromRegion: "kras",
      toRegion: "kras",
      distanceKm: 300,
      date: "2026-12-13",
      cargo: "tent",
      weight: 15,
      volume: 60,
      temp: null,
      docs: ["ТТН"],
      budget: 26000,
      status: "searching",
      createdAt: hoursAgo(1),
      selectedBidId: null,
      driver: null,
      comment: "Пиломатериалы, погрузка краном на складе.",
    },
    {
      id: "J-2408",
      customerId: "c-demo",
      customerName: "ООО «СибирьАгро»",
      customerPhone: "+7 391 205-44-10",
      from: "Москва",
      fromPoint: "МКАД, 47-й км, склад «Юг-Терминал»",
      to: "Санкт-Петербург",
      toPoint: "ул. Софийская, 91, распределительный центр",
      region: "szfo",
      fromRegion: "cfo",
      toRegion: "szfo",
      distanceKm: 710,
      date: "2026-12-15",
      cargo: "general",
      weight: 20,
      volume: 82,
      temp: null,
      docs: ["ТТН", "Страховка груза"],
      budget: 68000,
      status: "searching",
      createdAt: hoursAgo(1.5),
      selectedBidId: null,
      driver: null,
      comment: "Паллетированный генеральный груз, задняя загрузка. Нужны крепёжные ремни.",
    },
    {
      id: "J-2409",
      customerId: "c-demo",
      customerName: "ООО «СибирьАгро»",
      customerPhone: "+7 391 205-44-10",
      from: "Новосибирск",
      fromPoint: "ул. Станционная, 60, консолидационный склад",
      to: "Екатеринбург",
      toPoint: "ул. Сибирский тракт, 57, логистический парк",
      region: "ufo",
      fromRegion: "sfo",
      toRegion: "ufo",
      distanceKm: 1500,
      date: "2026-12-17",
      cargo: "ltl",
      weight: 8,
      volume: 30,
      temp: null,
      docs: ["ТТН"],
      budget: 42000,
      status: "searching",
      createdAt: hoursAgo(4.5),
      selectedBidId: null,
      driver: null,
      comment: "Сборный груз: 6 паллет, возможна догрузка в пути. Забор со склада консолидации.",
    },
    {
      id: "J-2410",
      customerId: "c-demo",
      customerName: "ООО «СибирьАгро»",
      customerPhone: "+7 391 205-44-10",
      from: "Владивосток",
      fromPoint: "Владивостокский морской торговый порт, терминал 3",
      to: "Хабаровск",
      toPoint: "ул. Промышленная, 11, склад временного хранения",
      region: "dfo",
      fromRegion: "dfo",
      toRegion: "dfo",
      distanceKm: 760,
      date: "2026-12-16",
      cargo: "container",
      weight: 24,
      volume: 60,
      temp: null,
      docs: ["ТТН", "Страховка груза", "Таможенные документы"],
      budget: 95000,
      status: "searching",
      createdAt: hoursAgo(6.5),
      selectedBidId: null,
      driver: null,
      comment: "20-футовый контейнер из порта. Нужен контейнеровоз и допуск на терминал.",
    },
    {
      id: "J-2411",
      customerId: "c-demo",
      customerName: "ООО «СибирьАгро»",
      customerPhone: "+7 391 205-44-10",
      from: "Краснодар",
      fromPoint: "ул. Уральская, 98, склад FMCG",
      to: "Москва",
      toPoint: "Домодедово, логистический комплекс «Москва-Юг»",
      region: "cfo",
      fromRegion: "yufo",
      toRegion: "cfo",
      distanceKm: 1350,
      date: "2026-12-19",
      cargo: "tent",
      weight: 20,
      volume: 82,
      temp: null,
      docs: ["ЭПД", "ТТН", "Страховка груза"],
      budget: 58000,
      status: "searching",
      createdAt: hoursAgo(9),
      selectedBidId: null,
      driver: null,
      comment: "Продукты в коробках, боковая загрузка. Нужен тент без щелей и влагозащита.",
    },
    {
      id: "J-2412",
      customerId: "c-demo",
      customerName: "ООО «СибирьАгро»",
      customerPhone: "+7 391 205-44-10",
      from: "Минск",
      fromPoint: "ул. Тимирязева, 65, таможенный терминал",
      to: "Москва",
      toPoint: "ул. Дорожная, 60, склад «Юг»",
      region: "cfo",
      fromRegion: "eaeu",
      toRegion: "cfo",
      distanceKm: 720,
      date: "2026-12-21",
      cargo: "general",
      weight: 18,
      volume: 70,
      temp: null,
      docs: ["ТТН", "Страховка груза", "Таможенные документы"],
      budget: 72000,
      status: "searching",
      createdAt: hoursAgo(13),
      selectedBidId: null,
      driver: null,
      comment: "Экспорт из ЕАЭС. Нужен перевозчик с опытом таможенного транзита и сопровождения.",
    },
    {
      id: "J-2413",
      customerId: "c-demo",
      customerName: "ООО «СибирьАгро»",
      customerPhone: "+7 391 205-44-10",
      from: "Казань",
      fromPoint: "ул. Тихорецкая, 5, склад химической продукции",
      to: "Самара",
      toPoint: "ул. Авроры, 150, промышленная площадка",
      region: "pfo",
      fromRegion: "pfo",
      toRegion: "pfo",
      distanceKm: 460,
      date: "2026-12-15",
      cargo: "danger",
      weight: 15,
      volume: 45,
      temp: null,
      docs: ["ТТН", "Страховка груза", "Свидетельство ДОПОГ"],
      budget: 38000,
      status: "searching",
      createdAt: hoursAgo(15),
      selectedBidId: null,
      driver: null,
      comment: "Опасный груз класса 3 (ЛВЖ). Требуется ADR-допуск, оранжевые таблички и сопровождение.",
    },
    {
      id: "J-2414",
      customerId: "c-demo",
      customerName: "ООО «СибирьАгро»",
      customerPhone: "+7 391 205-44-10",
      from: "Красноярск",
      fromPoint: "ул. Пограничников, 42, склад №3",
      to: "Кемерово",
      toPoint: "ул. Тухачевского, 60, оптовый центр",
      region: "sfo",
      fromRegion: "kras",
      toRegion: "sfo",
      distanceKm: 560,
      date: "2026-12-14",
      cargo: "ltl",
      weight: 10,
      volume: 36,
      temp: null,
      docs: ["ЭПД", "ТТН", "Страховка груза"],
      budget: 48000,
      status: "in_work",
      createdAt: hoursAgo(20),
      selectedBidId: "b-2414-1",
      driver: {
        name: "Алексей Смирнов",
        phone: "+7 913 222-44-19",
        plate: "В 117 НК 24",
        stage: "assigned",
        updatedAt: hoursAgo(2),
      },
      comment: "Сборный груз: 5 паллет, догрузка в Кемерово. Нужен путевой лист до выезда.",
    },
    {
      id: "J-2415",
      customerId: "c-demo",
      customerName: "ООО «СибирьАгро»",
      customerPhone: "+7 391 205-44-10",
      from: "Красноярск",
      fromPoint: "ул. Пограничников, 42, склад №3",
      to: "Томск",
      toPoint: "ул. Мичурина, 40, склад «Томск-Логистик»",
      region: "sfo",
      fromRegion: "kras",
      toRegion: "sfo",
      distanceKm: 640,
      date: "2026-12-15",
      cargo: "general",
      weight: 16,
      volume: 70,
      temp: null,
      docs: ["ЭПД", "ТТН", "Страховка груза"],
      budget: 61000,
      status: "in_work",
      createdAt: hoursAgo(10),
      selectedBidId: "b-2415-1",
      driver: {
        name: "Игорь Мельник",
        phone: "+7 923 118-77-02",
        plate: "Е 903 ОМ 24",
        license: "24 20 774512",
        snils: "654-321-987 00",
        stage: "assigned",
        updatedAt: hoursAgo(1),
      },
      comment: "Генеральный груз на паллетах. Водитель назначен, путевой лист ещё не оформлен.",
    },
  ];

  const BIDS = [
    { id: "b-2401-1", jobId: "J-2401", carrierId: "k1", price: 96000, etaDays: 2, createdAt: hoursAgo(2.4), status: "active" },
    { id: "b-2401-2", jobId: "J-2401", carrierId: "k3", price: 93500, etaDays: 2, createdAt: hoursAgo(2.1), status: "active" },
    { id: "b-2401-3", jobId: "J-2401", carrierId: "k4", price: 99000, etaDays: 3, createdAt: hoursAgo(1.2), status: "active" },
    { id: "b-2402-1", jobId: "J-2402", carrierId: "k2", price: 81000, etaDays: 3, createdAt: hoursAgo(6.2), status: "active" },
    { id: "b-2402-2", jobId: "J-2402", carrierId: "k3", price: 79500, etaDays: 3, createdAt: hoursAgo(5.5), status: "active" },
    { id: "b-2403-1", jobId: "J-2403", carrierId: "k1", price: 258000, etaDays: 5, createdAt: hoursAgo(28), status: "won" },
    { id: "b-2403-2", jobId: "J-2403", carrierId: "k3", price: 262000, etaDays: 5, createdAt: hoursAgo(27), status: "lost" },
    { id: "b-2404-1", jobId: "J-2404", carrierId: "k3", price: 41000, etaDays: 1, createdAt: hoursAgo(94), status: "won" },
    { id: "b-2405-1", jobId: "J-2405", carrierId: "k5", price: 425000, etaDays: 6, createdAt: hoursAgo(9), status: "active" },
    { id: "b-2406-1", jobId: "J-2406", carrierId: "k4", price: 36500, etaDays: 1, createdAt: hoursAgo(4.2), status: "active" },
    { id: "b-2406-2", jobId: "J-2406", carrierId: "k2", price: 39000, etaDays: 1, createdAt: hoursAgo(3.1), status: "active" },
    { id: "b-2408-1", jobId: "J-2408", carrierId: "k6", price: 66000, etaDays: 1, createdAt: hoursAgo(1.1), status: "active" },
    { id: "b-2408-2", jobId: "J-2408", carrierId: "k7", price: 70000, etaDays: 2, createdAt: hoursAgo(0.8), status: "active" },
    { id: "b-2409-1", jobId: "J-2409", carrierId: "k3", price: 41000, etaDays: 2, createdAt: hoursAgo(4.1), status: "active" },
    { id: "b-2409-2", jobId: "J-2409", carrierId: "k7", price: 43500, etaDays: 2, createdAt: hoursAgo(3.6), status: "active" },
    { id: "b-2410-1", jobId: "J-2410", carrierId: "k8", price: 92000, etaDays: 1, createdAt: hoursAgo(5.8), status: "active" },
    { id: "b-2411-1", jobId: "J-2411", carrierId: "k6", price: 57000, etaDays: 2, createdAt: hoursAgo(8.2), status: "active" },
    { id: "b-2412-1", jobId: "J-2412", carrierId: "k6", price: 70000, etaDays: 2, createdAt: hoursAgo(12.2), status: "active" },
    { id: "b-2413-1", jobId: "J-2413", carrierId: "k7", price: 39500, etaDays: 1, createdAt: hoursAgo(14.2), status: "active" },
    { id: "b-2414-1", jobId: "J-2414", carrierId: "k1", price: 46500, etaDays: 1, createdAt: hoursAgo(19), status: "won" },
    { id: "b-2414-2", jobId: "J-2414", carrierId: "k2", price: 48000, etaDays: 2, createdAt: hoursAgo(18.5), status: "lost" },
    { id: "b-2415-1", jobId: "J-2415", carrierId: "k1", price: 59000, etaDays: 1, createdAt: hoursAgo(9), status: "won" },
    { id: "b-2415-2", jobId: "J-2415", carrierId: "k4", price: 61500, etaDays: 2, createdAt: hoursAgo(8.5), status: "lost" },
  ];

  const REVIEWS = {
    k1: [
      {
        author: "ООО «СибирьАгро»",
        date: "2026-11-24",
        rating: 5,
        text: "Реф подали вовремя, температура держалась всю дорогу. ЭПД закрыли без замечаний.",
      },
      {
        author: "АО «Красноярский хладокомбинат»",
        date: "2026-10-30",
        rating: 5,
        text: "Второй рейс подряд без задержек. Диспетчер на связи 24/7.",
      },
      {
        author: "ООО «МясоСиб»",
        date: "2026-09-18",
        rating: 4,
        text: "Всё в порядке, но на погрузке пришлось подождать около часа.",
      },
    ],
    k3: [
      {
        author: "ООО «СибирьАгро»",
        date: "2026-11-02",
        rating: 5,
        text: "Документы пришли в тот же день, машина чистая, водитель на связи.",
      },
      {
        author: "ООО «АгроТрейд»",
        date: "2026-10-11",
        rating: 4,
        text: "Хорошая коммуникация, небольшая задержка на выгрузке.",
      },
    ],
    k2: [
      {
        author: "ИП Ковалёв",
        date: "2026-10-05",
        rating: 4,
        text: "Аккуратный водитель, по срокам почти без отклонений.",
      },
    ],
    k4: [
      {
        author: "ООО «Байкал-Продукт»",
        date: "2026-11-12",
        rating: 5,
        text: "Изотерм в порядке, температурный режим соблюдён.",
      },
    ],
    k5: [],
    k6: [
      {
        author: "ООО «Ритейл-Центр»",
        date: "2026-11-18",
        rating: 5,
        text: "Магистральный рейс Москва — Казань, всё по срокам. ЭПД закрыли в день выгрузки.",
      },
      {
        author: "ООО «Северный Дом»",
        date: "2026-10-27",
        rating: 4,
        text: "Хорошая коммуникация, на выгрузке была небольшая очередь.",
      },
    ],
    k7: [
      {
        author: "ООО «УралПром»",
        date: "2026-11-05",
        rating: 5,
        text: "Сборный груз собрали и доставили без повреждений. Удобно, что есть догрузка.",
      },
    ],
    k8: [
      {
        author: "ООО «Восток-Импорт»",
        date: "2026-11-21",
        rating: 5,
        text: "Контейнер забрали из порта вовремя, таможенные документы в порядке.",
      },
    ],
  };

  const WAYBILLS = [
    {
      id: "PL-0001",
      number: "000341",
      carrierId: "k1",
      jobId: "J-2403",
      status: "issued",
      mode: "electronic",
      form: "4-С",
      tripType: "route",
      dateFrom: "2026-12-18",
      dateTo: "2026-12-23",
      route: "Красноярск — Москва",
      from: "Красноярск",
      to: "Москва",
      vehicle: { model: "Volvo FH 460", plate: "А 482 ТС 24", trailer: "п/п АК 1181 24" },
      driver: { name: "Сергей Кузнецов", license: "24 18 553901", snils: "123-456-789 00" },
      odometerStart: 184230,
      odometerEnd: null,
      fuelStart: 410,
      fuelEnd: null,
      med: { passed: true, at: "2026-12-18T05:20", by: "ООО «МедПрофи», фельдшер И. С. Белова" },
      tech: { passed: true, at: "2026-12-18T05:35", by: "механик А. П. Громов" },
      released: true,
      releasedAt: "2026-12-18T05:40",
      releasedBy: "А. П. Громов",
      gis: { sent: true, operator: "Оператор ИС ЭПД (демо)", sentAt: "2026-12-18T05:42", id: "EPD-PL-000341" },
      createdAt: hoursAgo(28),
    },
    {
      id: "PL-0002",
      number: "000342",
      carrierId: "k1",
      jobId: "J-2414",
      status: "draft",
      mode: "electronic",
      form: "4-С",
      tripType: "daily",
      dateFrom: "2026-12-14",
      dateTo: "2026-12-14",
      route: "Красноярск — Кемерово",
      from: "Красноярск",
      to: "Кемерово",
      vehicle: { model: "Scania R450", plate: "В 117 НК 24", trailer: "" },
      driver: { name: "Алексей Смирнов", license: "24 22 118904", snils: "321-654-987 00" },
      odometerStart: null,
      odometerEnd: null,
      fuelStart: null,
      fuelEnd: null,
      med: { passed: false, at: "", by: "" },
      tech: { passed: false, at: "", by: "" },
      released: false,
      releasedAt: null,
      releasedBy: "",
      gis: { sent: false, operator: "", sentAt: null, id: "" },
      createdAt: hoursAgo(2),
    },
  ];

  const ANALYTICS = {
    customerSpend: [
      { label: "Июл", value: 318000 },
      { label: "Авг", value: 402000 },
      { label: "Сен", value: 356000 },
      { label: "Окт", value: 468000 },
      { label: "Ноя", value: 521000 },
      { label: "Дек", value: 447000 },
    ],
    carrierDirections: [
      { label: "Москва → СПб", value: 66000 },
      { label: "Кр → Новосибирск", value: 93500 },
      { label: "Новосибирск → Екатеринбург", value: 41000 },
      { label: "Кр → Москва", value: 258000 },
      { label: "Владивосток → Хабаровск", value: 92000 },
      { label: "Минск → Москва", value: 70000 },
    ],
    rateDynamics: {
      labels: ["Июл", "Авг", "Сен", "Окт", "Ноя", "Дек"],
      ref: [108, 112, 118, 124, 131, 138],
      tent: [92, 95, 99, 103, 108, 112],
    },
  };

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function seed() {
    return {
      version: DB_VERSION,
      jobs: clone(JOBS),
      bids: clone(BIDS),
      waybills: clone(WAYBILLS),
      carriers: clone(CARRIERS),
      reviews: clone(REVIEWS),
      analytics: clone(ANALYTICS),
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(DB_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.version === DB_VERSION) return parsed;
      }
    } catch (err) {
      console.warn("[ГрузКрафт] Не удалось прочитать localStorage:", err);
    }
    const fresh = seed();
    save(fresh);
    return fresh;
  }

  function save(db) {
    try {
      localStorage.setItem(DB_KEY, JSON.stringify(db));
    } catch (err) {
      console.warn("[ГрузКрафт] Не удалось сохранить localStorage:", err);
    }
    return db;
  }

  function reset() {
    const fresh = seed();
    save(fresh);
    return fresh;
  }

  const Data = {
    DB_KEY,
    CARGO,
    REGIONS,
    STATUS,
    WAYBILL_STATUS,
    RATING_WEIGHTS,
    BADGE_DEFS,
    ANALYTICS,

    load,
    save,
    reset,

    jobs() {
      return load().jobs;
    },
    job(id) {
      return load().jobs.find((j) => j.id === id) || null;
    },
    addJob(job) {
      const db = load();
      db.jobs.unshift(job);
      save(db);
      return job;
    },
    updateJob(id, patch) {
      const db = load();
      const job = db.jobs.find((j) => j.id === id);
      if (!job) return null;
      Object.assign(job, patch);
      save(db);
      return job;
    },

    bids(jobId) {
      return load().bids.filter((b) => b.jobId === jobId);
    },
    allBids() {
      return load().bids;
    },
    addBid(bid) {
      const db = load();
      db.bids.push(bid);
      save(db);
      return bid;
    },
    updateBid(id, patch) {
      const db = load();
      const bid = db.bids.find((b) => b.id === id);
      if (!bid) return null;
      Object.assign(bid, patch);
      save(db);
      return bid;
    },

    waybills(carrierId) {
      const list = load().waybills || [];
      return carrierId ? list.filter((w) => w.carrierId === carrierId) : list;
    },
    waybill(id) {
      return (load().waybills || []).find((w) => w.id === id) || null;
    },
    addWaybill(waybill) {
      const db = load();
      db.waybills = db.waybills || [];
      db.waybills.unshift(waybill);
      save(db);
      return waybill;
    },
    updateWaybill(id, patch) {
      const db = load();
      const waybill = (db.waybills || []).find((w) => w.id === id);
      if (!waybill) return null;
      Object.assign(waybill, patch);
      save(db);
      return waybill;
    },
    nextWaybillNumber() {
      const nums = (load().waybills || [])
        .map((w) => Number(String(w.number || "").replace(/\D/g, "")))
        .filter((n) => !Number.isNaN(n));
      const next = (nums.length ? Math.max.apply(null, nums) : 340) + 1;
      return String(next).padStart(6, "0");
    },

    carriers() {
      return load().carriers;
    },
    carrier(id) {
      return load().carriers.find((c) => c.id === id) || null;
    },
    reviews(carrierId) {
      return load().reviews[carrierId] || [];
    },

    weighted(rating) {
      const r = rating || {};
      const score =
        (Number(r.timeliness) || 0) * RATING_WEIGHTS.timeliness +
        (Number(r.quality) || 0) * RATING_WEIGHTS.quality +
        (Number(r.docs) || 0) * RATING_WEIGHTS.docs;
      return Math.round(score * 100) / 100;
    },

    badges(carrier) {
      return (carrier.badges || []).map((key) => BADGE_DEFS[key]).filter(Boolean);
    },

    nextJobId() {
      const nums = load()
        .jobs.map((j) => Number(String(j.id).replace(/\D/g, "")))
        .filter((n) => !Number.isNaN(n));
      const next = (nums.length ? Math.max.apply(null, nums) : 2400) + 1;
      return "J-" + next;
    },

    stats() {
      const db = load();
      const active = db.jobs.filter((j) => j.status !== "done");
      const totalBids = db.bids.filter((b) => b.status === "active").length;
      return { jobs: db.jobs.length, active: active.length, bids: totalBids };
    },
  };

  global.Data = Data;
})(window);
