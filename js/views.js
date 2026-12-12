/* ==========================================================================
   ГрузКрафт — profile / weighted rating / driver mobile view
   ========================================================================== */
(function (global) {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const W = Data.RATING_WEIGHTS;

  const MARKET_AVG = { timeliness: 4.5, quality: 4.4, docs: 4.2 };

  const ProfilePage = {
    init() {
      this.session = Auth.get();
      this.render();
      GK.onStoreChange(() => this.render());
      document.addEventListener("gk:tab", (e) => {
        if (e.detail.id === "rating") setTimeout(() => this.renderCharts(), 60);
      });
      if (!location.hash || location.hash === "#rating") {
        setTimeout(() => this.renderCharts(), 150);
      }
    },

    isCarrierView() {
      return this.session.role === "carrier" || this.session.role === "driver";
    },

    carrier() {
      return Data.carrier(this.session.carrierId) || Data.carrier("k1");
    },

    render() {
      const root = $("#profileRoot");
      if (!root) return;
      if (this.isCarrierView()) this.renderCarrier(root);
      else this.renderCustomer(root);
      this.bindActions(root);
    },

    bindActions(root) {
      $$("[data-doc-upload]", root).forEach((btn) =>
        btn.addEventListener("click", () => {
          const doc = btn.dataset.docUpload;
          GK.toast("Документ «" + doc + "» отправлен на верификацию. Проверка — до 2 часов.", {
            title: "Загружено",
            type: "info",
          });
        })
      );
    },

    /* ---------------------------------------------------------- carrier */

    renderCarrier(root) {
      const carrier = this.carrier();
      const weighted = Data.weighted(carrier.rating);
      const reviews = Data.reviews(carrier.id);
      const docs = carrier.docs || {};

      const hero =
        '<section class="profile-hero"><div class="profile-hero__inner">' +
        '<div class="profile-hero__avatar">' + GK.initials(carrier.name) + "</div>" +
        '<div class="profile-hero__meta"><h1>' + GK.esc(carrier.name) +
        (carrier.verified ? ' <i class="fa-solid fa-circle-check" title="Документы проверены"></i>' : "") +
        "</h1><p><span><i class=\"fa-solid fa-location-dot\"></i> " + GK.esc(carrier.city) + "</span>" +
        "<span>ИНН " + GK.esc(carrier.inn) + "</span><span>на рынке с " + carrier.since + " г.</span></p>" +
        '<div class="profile-hero__badges">' + GK.badgeList(carrier) + "</div></div>" +
        '<div class="profile-hero__score"><div class="value">' + weighted.toFixed(2) +
        "<span> / 5</span></div>" + '<div class="label">Взвешенный рейтинг</div>' +
        '<div style="margin-top:6px">' + GK.stars(weighted, 14) + "</div></div>" +
        "</div></section>";

      const tabs =
        '<div class="tabs">' +
        '<button class="tab-btn" data-tab-target="rating"><i class="fa-solid fa-star"></i> Рейтинг</button>' +
        '<button class="tab-btn" data-tab-target="docs"><i class="fa-solid fa-file-shield"></i> Документы</button>' +
        '<button class="tab-btn" data-tab-target="fleet"><i class="fa-solid fa-truck"></i> Парк техники</button>' +
        '<button class="tab-btn" data-tab-target="reviews"><i class="fa-solid fa-comment-dots"></i> Отзывы' +
        '<span class="count">' + reviews.length + "</span></button>" +
        "</div>";

      root.innerHTML = hero + tabs + this.ratingPanel(carrier, weighted) + this.docsPanel(carrier, docs) + this.fleetPanel(carrier) + this.reviewsPanel(reviews);

      GK.initTabs();
      this.renderCharts();
    },

    ratingPanel(carrier, weighted) {
      const r = carrier.rating;
      const row = (label, hint, key, value, cls) =>
        '<div class="score-item"><div class="score-item__top">' +
        '<div class="score-item__label">' + label + "<span>" + hint + "</span></div>" +
        '<div class="score-item__value">' + Number(value).toFixed(1) + " / 5</div></div>" +
        '<div class="score-track ' + cls + '"><span style="width:' + (value / 5) * 100 + '%"></span></div>' +
        '<div class="score-item__hint">Вес в итоговом рейтинге: ' + Math.round(W[key] * 100) + "%</div></div>";

      return (
        '<div class="tab-panel" data-tab-panel="rating">' +
        '<div class="grid-side">' +
        '<div class="stack">' +
        '<div class="panel"><div class="panel__head"><div><h3>Из чего складывается рейтинг</h3>' +
        "<p>Не просто «5 звёзд»: считаем три независимых фактора</p></div>" +
        '<span class="badge badge--verify"><i class="fa-solid fa-shield-halved"></i> Проверено</span></div>' +
        '<div class="panel__body">' +
        '<div class="weights-legend">' +
        '<div class="weight-pill"><b>40%</b><span>Время в пути</span></div>' +
        '<div class="weight-pill"><b>30%</b><span>Качество</span></div>' +
        '<div class="weight-pill"><b>30%</b><span>Документы</span></div>' +
        "</div>" +
        '<div class="score-breakdown">' +
        row("Время в пути", "соблюдение сроков", "timeliness", r.timeliness, "") +
        row("Качество", "отзывы заказчиков", "quality", r.quality, "score-track--green") +
        row("Документы", "ЭПД / ТТН / страховка", "docs", r.docs, "score-track--orange") +
        "</div>" +
        '<div class="demo-hint mt-2"><i class="fa-solid fa-calculator"></i><div>' +
        "<b>Формула:</b> 0,4 × " + Number(r.timeliness).toFixed(1) + " + 0,3 × " +
        Number(r.quality).toFixed(1) + " + 0,3 × " + Number(r.docs).toFixed(1) +
        " = <b>" + Data.weighted(r).toFixed(2) + "</b>" +
        "<br />Рейтинг пересчитывается после каждого закрытого рейса." +
        "</div></div>" +
        "</div></div>" +
        '<div class="panel"><div class="panel__head"><h3>Профиль надёжности</h3></div><div class="panel__body">' +
        '<div class="grid-2"><div><div id="ratingGauge" class="chart" style="height:220px"></div></div>' +
        '<div><div id="ratingRadar" class="chart" style="height:220px"></div></div></div>' +
        "</div></div>" +
        "</div>" +
        '<div class="stack">' +
        '<div class="panel"><div class="panel__head"><h3>Операционные показатели</h3></div>' +
        '<div class="panel__body"><div class="grid-2">' +
        this.miniStat("Рейсов", carrier.trips) +
        this.miniStat("В срок", carrier.onTimePct + "%") +
        this.miniStat("Ответ", carrier.responseMin + " мин") +
        this.miniStat("Машин", carrier.fleet.length) +
        "</div></div></div>" +
        '<div class="panel"><div class="panel__head"><h3>Бейджи</h3></div><div class="panel__body">' +
        (Data.badges(carrier).length
          ? '<div class="flex wrap gap-1">' + GK.badgeList(carrier) + "</div>"
          : '<p class="small muted">Бейджи появятся после верификации документов и 10 рейсов без задержек.</p>') +
        '<p class="small muted mt-2">Бейджи видны заказчику в ленте ставок и влияют на выбор исполнителя.</p>' +
        "</div></div>" +
        "</div></div></div>"
      );
    },

    miniStat(label, value) {
      return (
        '<div class="weight-pill"><b>' + GK.esc(value) + "</b><span>" + GK.esc(label) + "</span></div>"
      );
    },

    docsPanel(carrier, docs) {
      const doc = (name, ok, hint) =>
        '<div class="doc-row"><div class="doc-row__icon"><i class="fa-solid fa-file-lines"></i></div>' +
        '<div class="doc-row__body"><strong>' + name + "</strong><span>" + hint + "</span></div>" +
        (ok
          ? '<span class="doc-row__status"><i class="fa-solid fa-circle-check"></i> Проверено</span>'
          : '<button class="btn btn--sm btn--soft" data-doc-upload="' + name + '"><i class="fa-solid fa-upload"></i> Загрузить</button>') +
        "</div>";

      return (
        '<div class="tab-panel" data-tab-panel="docs">' +
        '<div class="grid-side"><div class="panel"><div class="panel__head"><div><h3>Документы компании</h3>' +
        "<p>Верификация повышает вес рейтинга и открывает бейджи</p></div></div>" +
        '<div class="panel__body"><div class="doc-list">' +
        doc("Свидетельство о регистрации ТС (СТС)", docs.sts, "Парк техники подтверждён") +
        doc("Страховка груза", docs.insurance, docs.insurance ? "Полис до 31.12.2026" : "Полис не загружен") +
        doc("ЭПД / ТТН", docs.epd, docs.epd ? "Электронный документооборот подключён" : "Требуется подключение ЭПД") +
        doc("Реестр перевозчиков «ГосЛог»", true, "Демо-проверка допуска · обязателен с 01.03.2027") +
        doc("Договор транспортной экспедиции", true, "Подписан электронной подписью") +
        "</div></div></div>" +
        '<div class="stack"><div class="panel"><div class="panel__head"><h3>Зачем это нужно</h3></div>' +
        '<div class="panel__body"><p class="small muted">Заказчик видит, что документы проверены, и принимает ставку быстрее. ' +
        "Вес документов в рейтинге — 30%.</p>" +
        '<div class="demo-hint mt-2"><i class="fa-solid fa-circle-info"></i><div>В MVP загрузка имитируется. ' +
        "В боевой версии — защищённое хранилище, антивирус-скан и ручная модерация.</div></div>" +
        "</div></div></div></div></div>"
      );
    },

    fleetPanel(carrier) {
      const icons = { ref: "fa-snowflake", tent: "fa-truck", iso: "fa-temperature-half", oversized: "fa-trailer" };
      const items = carrier.fleet
        .map((v) => {
          const cargo = Data.CARGO[v.type] || Data.CARGO.tent;
          return (
            '<div class="fleet-item"><div class="fleet-item__icon"><i class="fa-solid ' +
            (icons[v.type] || cargo.icon) + '"></i></div><div><strong>' + GK.esc(v.model) +
            "</strong><span>" + GK.esc(v.plate) + " · " + v.capacity + " т · " + cargo.label + "</span></div></div>"
          );
        })
        .join("");

      return (
        '<div class="tab-panel" data-tab-panel="fleet">' +
        '<div class="panel"><div class="panel__head"><div><h3>Парк техники</h3>' +
        "<p>" + carrier.fleet.length + " единиц в собственности и аренде</p></div>" +
        '<span class="badge badge--cold"><i class="fa-solid fa-snowflake"></i> ' +
        carrier.fleet.filter((v) => v.type === "ref").length + " рефов</span></div>" +
        '<div class="panel__body"><div class="fleet-grid">' + items + "</div></div></div></div>"
      );
    },

    reviewsPanel(reviews) {
      const body = reviews.length
        ? reviews
            .map(
              (r) =>
                '<div class="review"><div class="review__head"><div class="review__avatar">' +
                GK.initials(r.author) + '</div><div class="review__meta"><strong>' + GK.esc(r.author) +
                "</strong><span>" + GK.dateFull(r.date) + "</span></div>" + GK.stars(r.rating, 12) +
                '</div><p>' + GK.esc(r.text) + "</p></div>"
            )
            .join("")
        : '<div class="empty"><div class="empty__icon"><i class="fa-solid fa-comment-dots"></i></div>' +
          "<strong>Отзывов пока нет</strong><p>Первый отзыв появится после закрытого рейса.</p></div>";

      return (
        '<div class="tab-panel" data-tab-panel="reviews">' +
        '<div class="panel"><div class="panel__head"><div><h3>Отзывы заказчиков</h3>' +
        "<p>Учитываются в блоке «Качество» с весом 30%</p></div>" +
        '<div class="rating-inline">' + GK.stars(this.carrier().rating.quality, 13) +
        "<b>" + Number(this.carrier().rating.quality).toFixed(1) + "</b></div></div>" +
        '<div class="panel__body">' + body + "</div></div></div>"
      );
    },

    /* --------------------------------------------------------- customer */

    renderCustomer(root) {
      const session = this.session;
      const jobs = Data.jobs();
      const bids = Data.allBids();
      const jobsWithBids = jobs.filter((j) => bids.some((b) => b.jobId === j.id)).length;

      const hero =
        '<section class="profile-hero"><div class="profile-hero__inner">' +
        '<div class="profile-hero__avatar">' + GK.initials(session.company) + "</div>" +
        '<div class="profile-hero__meta"><h1>' + GK.esc(session.company) +
        ' <i class="fa-solid fa-circle-check" title="Аккаунт подтверждён"></i></h1>' +
        "<p><span><i class=\"fa-solid fa-user\"></i> " + GK.esc(session.name) + "</span>" +
        "<span>ИНН " + GK.esc(session.inn) + "</span><span>" + GK.esc(session.phone) + "</span></p>" +
        '<div class="profile-hero__badges"><span class="badge badge--verify"><i class="fa-solid fa-building-circle-check"></i> Проверенный заказчик</span>' +
        '<span class="badge badge--epd"><i class="fa-solid fa-file-signature"></i> ЭПД</span></div></div>' +
        '<div class="profile-hero__score"><div class="value">' + jobs.length + "</div>" +
        '<div class="label">Заявок размещено</div></div></div></section>';

      const tabs =
        '<div class="tabs">' +
        '<button class="tab-btn" data-tab-target="rating"><i class="fa-solid fa-chart-simple"></i> Как мы оцениваем</button>' +
        '<button class="tab-btn" data-tab-target="contacts"><i class="fa-solid fa-address-card"></i> Реквизиты</button>' +
        "</div>";

      const rating =
        '<div class="tab-panel" data-tab-panel="rating">' +
        '<div class="grid-side"><div class="panel"><div class="panel__head"><div><h3>Взвешенный рейтинг перевозчиков</h3>' +
        "<p>Прозрачная формула вместо «5 звёзд» из отзывов</p></div></div><div class=\"panel__body\">" +
        '<div class="weights-legend">' +
        '<div class="weight-pill"><b>40%</b><span>Время в пути</span></div>' +
        '<div class="weight-pill"><b>30%</b><span>Качество</span></div>' +
        '<div class="weight-pill"><b>30%</b><span>Документы</span></div></div>' +
        '<div class="score-breakdown">' +
        '<div class="score-item"><div class="score-item__top"><div class="score-item__label">Время в пути<span>соблюдение сроков</span></div></div>' +
        '<div class="score-track"><span style="width:80%"></span></div><div class="score-item__hint">Сравниваем плановое и фактическое время по каждому рейсу.</div></div>' +
        '<div class="score-item"><div class="score-item__top"><div class="score-item__label">Качество<span>отзывы заказчиков</span></div></div>' +
        '<div class="score-track score-track--green"><span style="width:60%"></span></div><div class="score-item__hint">Оценка после закрытия рейса, с защитой от накрутки.</div></div>' +
        '<div class="score-item"><div class="score-item__top"><div class="score-item__label">Документы<span>ЭПД / ТТН / страховка</span></div></div>' +
        '<div class="score-track score-track--orange"><span style="width:60%"></span></div><div class="score-item__hint">Верификация СТС, полиса и электронных перевозочных документов.</div></div>' +
        "</div></div></div>" +
        '<div class="stack"><div class="panel"><div class="panel__head"><h3>Ваша активность</h3></div><div class="panel__body">' +
        '<div class="grid-2">' + this.miniStat("Заявок", jobs.length) +
        this.miniStat("Со ставками", jobsWithBids) +
        this.miniStat("Ставок", bids.length) +
        this.miniStat("В работе", jobs.filter((j) => j.status === "in_work").length) +
        "</div></div></div>" +
        '<div class="panel"><div class="panel__head"><h3>Почему это работает</h3></div><div class="panel__body">' +
        '<p class="small muted">Рейтинг нельзя купить: он складывается из фактических рейсов и проверенных документов. ' +
        "Поэтому в сложных грузах — рефах и негабарите — вы выбираете не самую низкую цену, а надёжного исполнителя.</p>" +
        "</div></div></div></div></div>";

      const contacts =
        '<div class="tab-panel" data-tab-panel="contacts"><div class="grid-side">' +
        '<div class="panel"><div class="panel__head"><h3>Реквизиты и контакты</h3></div><div class="panel__body">' +
        '<div class="doc-list">' +
        '<div class="doc-row"><div class="doc-row__icon"><i class="fa-solid fa-building"></i></div><div class="doc-row__body"><strong>Компания</strong><span>' + GK.esc(session.company) + "</span></div></div>" +
        '<div class="doc-row"><div class="doc-row__icon"><i class="fa-solid fa-hashtag"></i></div><div class="doc-row__body"><strong>ИНН</strong><span>' + GK.esc(session.inn) + "</span></div></div>" +
        '<div class="doc-row"><div class="doc-row__icon"><i class="fa-solid fa-phone"></i></div><div class="doc-row__body"><strong>Телефон</strong><span>' + GK.esc(session.phone) + "</span></div></div>" +
        '<div class="doc-row"><div class="doc-row__icon"><i class="fa-solid fa-envelope"></i></div><div class="doc-row__body"><strong>E-mail</strong><span>' + GK.esc(session.email) + "</span></div></div>" +
        "</div></div></div>" +
        '<div class="panel"><div class="panel__head"><h3>Документы заказчика</h3></div><div class="panel__body">' +
        '<div class="doc-list">' +
        '<div class="doc-row"><div class="doc-row__icon"><i class="fa-solid fa-file-signature"></i></div><div class="doc-row__body"><strong>ЭПД</strong><span>Подключён</span></div><span class="doc-row__status"><i class="fa-solid fa-circle-check"></i> Активен</span></div>' +
        '<div class="doc-row"><div class="doc-row__icon"><i class="fa-solid fa-shield-halved"></i></div><div class="doc-row__body"><strong>Договор с платформой</strong><span>Оферта принята</span></div><span class="doc-row__status"><i class="fa-solid fa-circle-check"></i> Активен</span></div>' +
        "</div></div></div></div></div>";

      root.innerHTML = hero + tabs + rating + contacts;
      GK.initTabs();
    },

    /* ----------------------------------------------------------- charts */

    renderCharts() {
      const carrier = this.carrier();
      const gaugeEl = document.getElementById("ratingGauge");
      const radarEl = document.getElementById("ratingRadar");
      if (!gaugeEl && !radarEl) return;
      const weighted = Data.weighted(carrier.rating);

      if (gaugeEl) {
        GK.chart(gaugeEl, {
          series: [
            {
              type: "gauge",
              startAngle: 220,
              endAngle: -40,
              min: 0,
              max: 5,
              radius: "94%",
              center: ["50%", "58%"],
              progress: { show: true, width: 14, roundCap: true, itemStyle: { color: "#FF6B2C" } },
              axisLine: { lineStyle: { width: 14, color: [[1, "#EEF2F7"]] } },
              axisTick: { show: false },
              splitLine: { show: false },
              axisLabel: { show: false },
              pointer: { show: false },
              anchor: { show: false },
              title: { show: false },
              detail: {
                valueAnimation: true,
                offsetCenter: [0, "-4%"],
                fontSize: 38,
                fontWeight: 800,
                color: "#0B1B2B",
                formatter: (v) => v.toFixed(2),
              },
              data: [{ value: weighted }],
            },
          ],
        });
      }

      if (radarEl) {
        GK.chart(radarEl, {
          color: ["#FF6B2C", "#8497AB"],
          tooltip: {
            backgroundColor: "#081B2C",
            borderWidth: 0,
            textStyle: { color: "#fff", fontSize: 12 },
          },
          legend: {
            bottom: 0,
            icon: "circle",
            itemWidth: 8,
            itemHeight: 8,
            textStyle: { color: "#5C7086", fontSize: 11 },
          },
          radar: {
            radius: "62%",
            center: ["50%", "46%"],
            splitNumber: 4,
            indicator: [
              { name: "Сроки", max: 5 },
              { name: "Качество", max: 5 },
              { name: "Документы", max: 5 },
            ],
            axisName: { color: "#5C7086", fontSize: 11 },
            splitLine: { lineStyle: { color: "#E2E8F0" } },
            splitArea: { areaStyle: { color: ["#fff", "#FAFCFE"] } },
            axisLine: { lineStyle: { color: "#E2E8F0" } },
          },
          series: [
            {
              type: "radar",
              symbolSize: 5,
              data: [
                {
                  value: [carrier.rating.timeliness, carrier.rating.quality, carrier.rating.docs],
                  name: "Перевозчик",
                  areaStyle: { color: "rgba(255,107,44,.18)" },
                  lineStyle: { width: 2 },
                },
                {
                  value: [MARKET_AVG.timeliness, MARKET_AVG.quality, MARKET_AVG.docs],
                  name: "Среднее по рынку",
                  lineStyle: { type: "dashed", width: 1.5 },
                },
              ],
            },
          ],
        });
      }
    },
  };

  /* ======================================================================
     DRIVER (mobile)
     ====================================================================== */

  const STAGES = [
    { key: "assigned", label: "Рейс назначен", icon: "fa-clipboard-check" },
    { key: "loading", label: "На погрузке", icon: "fa-boxes-stacked" },
    { key: "in_transit", label: "В пути", icon: "fa-truck-fast" },
    { key: "delivered", label: "Доставлено", icon: "fa-flag-checkered" },
  ];

  const DriverPage = {
    init() {
      this.render();
      GK.onStoreChange(() => this.render());
    },

    currentJob() {
      const session = Auth.get();
      const jobs = Data.jobs();
      let job = session.jobId ? Data.job(session.jobId) : null;
      if (!job) job = jobs.find((j) => j.status === "in_work" && j.driver);
      if (!job) job = jobs.find((j) => j.status === "in_work");
      return job || null;
    },

    render() {
      const root = $("#driverRoot");
      if (!root) return;
      const job = this.currentJob();
      const actions = $("#driverActions");

      if (!job) {
        root.innerHTML =
          '<div class="driver-card"><div class="empty"><div class="empty__icon"><i class="fa-solid fa-truck-fast"></i></div>' +
          "<strong>Активного рейса нет</strong><p>Когда перевозчик назначит вас на рейс, он появится здесь.</p>" +
          '<a class="btn" href="dashboard-carrier.html#feed"><i class="fa-solid fa-list"></i> Открыть ленту заявок</a></div></div>';
        if (actions) actions.innerHTML = "";
        return;
      }

      const cargo = Data.CARGO[job.cargo] || Data.CARGO.tent;
      const driver = job.driver || { stage: "assigned" };
      const stageIndex = Math.max(0, STAGES.findIndex((s) => s.key === driver.stage));

      const hero =
        '<section class="driver-card"><div class="driver-trip">' +
        '<div class="driver-trip__top"><span class="pill ' + (job.status === "done" ? "pill--done" : "pill--work") + '">' +
        (job.status === "done" ? "Выполнено" : "В работе") + "</span>" +
        '<span class="small" style="color:#93a8bd">' + GK.esc(job.id) + "</span></div>" +
        '<div class="driver-trip__route"><span>Маршрут</span>' + GK.esc(job.from) +
        ' <i class="fa-solid fa-arrow-right-long"></i> ' + GK.esc(job.to) + "</div>" +
        '<div class="driver-trip__meta">' +
        '<span class="driver-chip"><i class="fa-solid fa-' + cargo.icon + '"></i> ' + cargo.label + "</span>" +
        '<span class="driver-chip"><i class="fa-regular fa-calendar"></i> ' + GK.dateShort(job.date) + "</span>" +
        '<span class="driver-chip"><i class="fa-solid fa-weight-hanging"></i> ' + job.weight + " т</span>" +
        (job.temp ? '<span class="driver-chip"><i class="fa-solid fa-temperature-low"></i> ' + GK.esc(job.temp) + "</span>" : "") +
        "</div></div></section>";

      const waybill = Data.waybills().find((w) => w.jobId === job.id);
      const waybillInfo = waybill ? Data.WAYBILL_STATUS[waybill.status] : null;
      const waybillCard =
        '<section class="driver-card"><div class="panel__head"><h3>Путевой лист</h3>' +
        (waybillInfo ? '<span class="pill ' + waybillInfo.pill + '">' + waybillInfo.label + "</span>" : '<span class="pill pill--searching">Не оформлен</span>') +
        '</div><div class="panel__body">' +
        (waybill
          ? '<div class="waybill-card__route"><strong>№ ' + GK.esc(waybill.number) + "</strong><span>" +
            (waybill.mode === "electronic" ? "ЭПЛ" : "Бумажный") + "</span></div>" +
            '<div class="waybill-card__checks">' +
            '<span class="wb-check ' + (waybill.med && waybill.med.passed ? "is-ok" : "is-warn") + '"><i class="fa-solid fa-stethoscope"></i>Медосмотр</span>' +
            '<span class="wb-check ' + (waybill.tech && waybill.tech.passed ? "is-ok" : "is-warn") + '"><i class="fa-solid fa-screwdriver-wrench"></i>Техконтроль</span>' +
            '<span class="wb-check ' + (waybill.gis && waybill.gis.sent ? "is-ok" : "is-neutral") + '"><i class="fa-solid fa-cloud"></i>ГИС ЭПД</span>' +
            "</div>"
          : '<p class="small muted">Перевозчик ещё не оформил документ. Перед выездом нужны медосмотр и техконтроль.</p>') +
        '<a class="btn btn--ghost btn--sm mt-2" href="waybills.html"><i class="fa-solid fa-file-lines"></i> ' +
        (waybill ? "Открыть путевой лист" : "Оформить путевой лист") + "</a></div></section>";

      const timeline =
        '<section class="driver-card"><div class="panel__head"><h3>Статус рейса</h3>' +
        '<span class="small muted">' + GK.timeAgo(driver.updatedAt || job.createdAt) + "</span></div>" +
        '<div class="panel__body"><div class="timeline">' +
        STAGES.map((stage, idx) => {
          const cls = idx < stageIndex ? "is-done" : idx === stageIndex ? "is-current" : "";
          return (
            '<div class="timeline__step ' + cls + '"><div class="timeline__dot">' +
            '<i class="fa-solid ' + (idx < stageIndex ? "fa-check" : stage.icon) + '"></i></div>' +
            '<div class="timeline__body"><strong>' + stage.label + "</strong><span>" +
            (idx < stageIndex ? "Выполнено" : idx === stageIndex ? "Текущий этап" : "Ожидает") +
            "</span></div></div>"
          );
        }).join("") +
        "</div></div></section>";

      const contacts =
        '<section class="driver-card"><div class="panel__head"><h3>Контакты и документы</h3></div>' +
        '<div class="contact-row"><div class="contact-row__icon"><i class="fa-solid fa-user-tie"></i></div>' +
        '<div class="contact-row__body"><span>Заказчик</span><strong>' + GK.esc(job.customerName) + "</strong></div>" +
        '<a class="icon-btn" href="tel:' + GK.esc(job.customerPhone.replace(/[^\d+]/g, "")) + '" aria-label="Позвонить заказчику">' +
        '<i class="fa-solid fa-phone"></i></a></div>' +
        '<div class="contact-row"><div class="contact-row__icon"><i class="fa-solid fa-id-card"></i></div>' +
        '<div class="contact-row__body"><span>Ваш автомобиль</span><strong>' +
        GK.esc(driver.plate || "—") + "</strong></div></div>" +
        '<div class="contact-row"><div class="contact-row__icon"><i class="fa-solid fa-file-signature"></i></div>' +
        '<div class="contact-row__body"><span>Документы</span><strong>ЭПД · ТТН</strong></div>' +
        '<button class="btn btn--sm btn--ghost" id="uploadTtn"><i class="fa-solid fa-camera"></i> Фото ТТН</button></div>' +
        "</section>";

      const history =
        '<section class="driver-card"><div class="panel__head"><h3>Последние рейсы</h3></div>' +
        '<div class="panel__body">' +
        Data.jobs()
          .filter((j) => j.status === "done")
          .slice(0, 3)
          .map(
            (j) =>
              '<div class="contact-row" style="padding-left:0;padding-right:0"><div class="contact-row__icon">' +
              '<i class="fa-solid fa-check"></i></div><div class="contact-row__body"><span>' +
              GK.dateShort(j.date) + "</span><strong>" + GK.esc(j.from) + " → " + GK.esc(j.to) +
              "</strong></div><span class=\"badge badge--verify\">Выполнен</span></div>"
          )
          .join("") +
        "</div></section>";

      root.innerHTML = hero + waybillCard + timeline + contacts + history;

      const upload = $("#uploadTtn");
      if (upload)
        upload.addEventListener("click", () =>
          GK.toast("Фото ТТН прикреплено к рейсу " + job.id, { title: "Документ загружен" })
        );

      this.renderActions(job, stageIndex);
    },

    renderActions(job, stageIndex) {
      const actions = $("#driverActions");
      if (!actions) return;
      const next = STAGES[stageIndex + 1];
      const isDone = job.status === "done" || stageIndex >= STAGES.length - 1;

      actions.innerHTML =
        (isDone
          ? '<button class="status-btn" disabled><i class="fa-solid fa-flag-checkered"></i> Рейс завершён</button>'
          : '<button class="status-btn" id="nextStage"><i class="fa-solid ' + next.icon + '"></i> ' +
            next.label + "</button>") +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' +
        '<a class="status-btn status-btn--secondary" href="tel:' +
        GK.esc(job.customerPhone.replace(/[^\d+]/g, "")) + '"><i class="fa-solid fa-phone"></i> Позвонить</a>' +
        '<a class="status-btn status-btn--secondary" target="_blank" rel="noopener" href="' +
        "https://yandex.ru/maps/?rtext=" + encodeURIComponent(job.from + " " + job.to) +
        '"><i class="fa-solid fa-diamond-turn-right"></i> Навигация</a></div>';

      const nextBtn = $("#nextStage");
      if (nextBtn) nextBtn.addEventListener("click", () => this.advance(job, stageIndex));
    },

    advance(job, stageIndex) {
      const next = STAGES[stageIndex + 1];
      if (!next) return;
      const patch = {
        driver: Object.assign({}, job.driver, {
          stage: next.key,
          updatedAt: new Date().toISOString(),
        }),
      };
      if (next.key === "delivered") patch.status = "done";
      Data.updateJob(job.id, patch);
      GK.toast(
        next.key === "delivered"
          ? "Рейс " + job.id + " доставлен. Заказчик получил уведомление."
          : "Статус обновлён: " + next.label.toLowerCase(),
        { title: "Готово" }
      );
      GK.emitStoreChange();
      this.render();
    },
  };

  global.ProfilePage = ProfilePage;
  global.DriverPage = DriverPage;
})(window);
