/* ==========================================================================
   ГрузКрафт — app core, landing, customer & carrier dashboards
   Vanilla ES6+. All persistence goes through Data (localStorage).
   ========================================================================== */
(function (global) {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const nf = new Intl.NumberFormat("ru-RU");
  const storeListeners = [];

  const DISTANCES = {
    "Красноярск|Новосибирск": 790,
    "Красноярск|Иркутск": 1060,
    "Красноярск|Москва": 4230,
    "Красноярск|Абакан": 390,
    "Красноярск|Норильск": 1500,
    "Красноярск|Лесосибирск": 300,
    "Красноярск|Кемерово": 560,
    "Красноярск|Томск": 640,
    "Красноярск|Омск": 1200,
    "Красноярск|Барнаул": 840,
    "Красноярск|Санкт-Петербург": 4650,
    "Ачинск|Кемерово": 410,
    "Москва|Санкт-Петербург": 710,
    "Москва|Казань": 820,
    "Москва|Нижний Новгород": 410,
    "Москва|Воронеж": 520,
    "Москва|Ростов-на-Дону": 1080,
    "Москва|Краснодар": 1350,
    "Москва|Екатеринбург": 1780,
    "Москва|Минск": 720,
    "Новосибирск|Екатеринбург": 1500,
    "Новосибирск|Омск": 650,
    "Екатеринбург|Казань": 880,
    "Екатеринбург|Челябинск": 210,
    "Владивосток|Хабаровск": 760,
    "Хабаровск|Якутск": 2100,
    "Краснодар|Сочи": 290,
    "Краснодар|Ростов-на-Дону": 270,
    "Казань|Самара": 460,
    "Ростов-на-Дону|Сочи": 430,
    "Минск|Санкт-Петербург": 780,
    "Алматы|Москва": 3900,
  };

  const CITY_REGION = {
    Красноярск: "kras",
    Норильск: "kras",
    Ачинск: "kras",
    Лесосибирск: "kras",
    Канск: "kras",
    Минусинск: "kras",
    Новосибирск: "sfo",
    Иркутск: "sfo",
    Кемерово: "sfo",
    Абакан: "sfo",
    Томск: "sfo",
    Омск: "sfo",
    Барнаул: "sfo",
    Москва: "cfo",
    Воронеж: "cfo",
    Тула: "cfo",
    Ярославль: "cfo",
    "Санкт-Петербург": "szfo",
    Калининград: "szfo",
    Мурманск: "szfo",
    Архангельск: "szfo",
    Екатеринбург: "ufo",
    Челябинск: "ufo",
    Тюмень: "ufo",
    Курган: "ufo",
    Казань: "pfo",
    Самара: "pfo",
    "Нижний Новгород": "pfo",
    Уфа: "pfo",
    Пермь: "pfo",
    Саратов: "pfo",
    Краснодар: "yufo",
    Сочи: "yufo",
    "Ростов-на-Дону": "yufo",
    Волгоград: "yufo",
    Новороссийск: "yufo",
    Махачкала: "skfo",
    Владикавказ: "skfo",
    Грозный: "skfo",
    Владивосток: "dfo",
    Хабаровск: "dfo",
    Якутск: "dfo",
    Благовещенск: "dfo",
    "Южно-Сахалинск": "dfo",
    Минск: "eaeu",
    Гомель: "eaeu",
    Алматы: "eaeu",
    Астана: "eaeu",
    Бишкек: "eaeu",
    Ереван: "eaeu",
  };

  /* ------------------------------------------------------------------ utils */

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function money(value) {
    const n = Number(value);
    if (!Number.isFinite(n)) return "—";
    return nf.format(Math.round(n)) + " ₽";
  }

  function moneyShort(value) {
    const n = Number(value) || 0;
    if (n >= 1000000) return (n / 1000000).toFixed(1).replace(".0", "") + " млн ₽";
    if (n >= 1000) return Math.round(n / 1000) + " тыс ₽";
    return nf.format(n) + " ₽";
  }

  function dateShort(iso) {
    if (!iso) return "—";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "—";
    return d.toLocaleDateString("ru-RU", { day: "numeric", month: "short" });
  }

  function dateFull(iso) {
    if (!iso) return "—";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "—";
    return d.toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" });
  }

  function timeAgo(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "—";
    const min = Math.max(0, Math.round((Date.now() - d.getTime()) / 60000));
    if (min < 60) return min + " мин назад";
    const h = Math.round(min / 60);
    if (h < 24) return h + " ч назад";
    const days = Math.round(h / 24);
    return days + " дн назад";
  }

  function todayISO() {
    const d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 10);
  }

  function stars(value, size) {
    const v = Math.max(0, Math.min(5, Number(value) || 0));
    const pct = (v / 5) * 100;
    const icons = '<i class="fa-solid fa-star"></i>'.repeat(5);
    return (
      '<span class="stars" style="font-size:' + (size || 12) + 'px" aria-label="Рейтинг ' +
      v.toFixed(1) + ' из 5">' +
      '<span class="stars__base" aria-hidden="true">' + icons + "</span>" +
      '<span class="stars__fill" style="width:' + pct + '%" aria-hidden="true">' + icons + "</span>" +
      "</span>"
    );
  }

  function ratingInline(value, extra) {
    return (
      '<span class="rating-inline">' + stars(value, 11) +
      "<b>" + Number(value).toFixed(1) + "</b>" +
      (extra ? '<span class="muted">' + esc(extra) + "</span>" : "") +
      "</span>"
    );
  }

  function cargoTile(cargo) {
    const c = Data.CARGO[cargo] || Data.CARGO.tent;
    return '<div class="cargo-tile ' + c.tile + '"><i class="fa-solid ' + c.icon + '"></i></div>';
  }

  function statusPill(status) {
    const s = Data.STATUS[status] || Data.STATUS.searching;
    return '<span class="pill ' + s.pill + '">' + s.label + "</span>";
  }

  function badgeList(carrier) {
    return Data.badges(carrier)
      .map(
        (b) =>
          '<span class="badge ' + b.cls + '"><i class="fa-solid ' + b.icon + '"></i>' +
          esc(b.label) + "</span>"
      )
      .join("");
  }

  function docBadges(docs) {
    return (docs || [])
      .map(
        (d) =>
          '<span class="badge badge--epd"><i class="fa-solid fa-file-lines"></i>' +
          esc(d) + "</span>"
      )
      .join("");
  }

  function guessRegion(city) {
    return CITY_REGION[String(city || "").trim()] || "rf";
  }

  function guessDistance(from, to) {
    const a = String(from || "").trim();
    const b = String(to || "").trim();
    return DISTANCES[a + "|" + b] || DISTANCES[b + "|" + a] || 800;
  }

  function estimateBudget(distance, cargo) {
    const rate = {
      general: 95,
      ltl: 120,
      tent: 112,
      ref: 138,
      iso: 122,
      container: 140,
      oversized: 260,
      danger: 150,
    }[cargo] || 120;
    return Math.round((distance * rate) / 500) * 500;
  }

  function routeRegions(job) {
    const from = Data.REGIONS[job.fromRegion] || Data.REGIONS[job.region] || Data.REGIONS.rf;
    const to = Data.REGIONS[job.toRegion] || Data.REGIONS[job.region] || Data.REGIONS.rf;
    if (job.fromRegion && job.toRegion && job.fromRegion !== job.toRegion) {
      return from.short + " → " + to.short;
    }
    return to.label;
  }

  /* --------------------------------------------------------------- toasts */

  function toast(message, opts) {
    const options = opts || {};
    let stack = $(".toast-stack");
    if (!stack) {
      stack = document.createElement("div");
      stack.className = "toast-stack";
      stack.setAttribute("aria-live", "polite");
      document.body.appendChild(stack);
    }
    const type = options.type || "success";
    const icon = type === "error" ? "fa-circle-exclamation" : type === "info" ? "fa-circle-info" : "fa-check";
    const el = document.createElement("div");
    el.className = "toast" + (type === "error" ? " toast--error" : type === "info" ? " toast--info" : "");
    el.innerHTML =
      '<div class="toast__icon"><i class="fa-solid ' + icon + '"></i></div>' +
      '<div class="toast__body"><strong>' + esc(options.title || "Готово") + "</strong>" +
      "<span>" + esc(message) + "</span></div>";
    stack.appendChild(el);
    const remove = () => {
      el.classList.add("is-leaving");
      setTimeout(() => el.remove(), 260);
    };
    setTimeout(remove, options.duration || 4200);
    el.addEventListener("click", remove);
  }

  /* --------------------------------------------------------------- modals */

  function openModal(id) {
    const modal = document.getElementById(id);
    if (!modal) return;
    modal.classList.add("is-open");
    document.body.classList.add("no-scroll");
    const focusable = modal.querySelector("input, select, textarea, button");
    if (focusable) setTimeout(() => focusable.focus(), 60);
  }

  function closeModal(id) {
    const modal = document.getElementById(id);
    if (!modal) return;
    modal.classList.remove("is-open");
    if (!document.querySelector(".modal.is-open")) document.body.classList.remove("no-scroll");
  }

  function confirmDialog(opts) {
    const o = opts || {};
    const modal = document.createElement("div");
    modal.className = "modal modal--sm is-open";
    modal.innerHTML =
      '<div class="modal__backdrop" data-close></div>' +
      '<div class="modal__panel" role="dialog" aria-modal="true" aria-label="' + esc(o.title || "Подтверждение") + '">' +
      '<div class="modal__head"><div><h2>' + esc(o.title || "Подтверждение") + "</h2>" +
      (o.subtitle ? "<p>" + esc(o.subtitle) + "</p>" : "") + "</div>" +
      '<button class="modal__close" data-close aria-label="Закрыть"><i class="fa-solid fa-xmark"></i></button></div>' +
      '<div class="modal__body">' + (o.body || "") + "</div>" +
      '<div class="modal__foot"><button class="btn btn--ghost" data-close>' + esc(o.cancelText || "Отмена") + "</button>" +
      '<button class="btn ' + (o.danger ? "btn--danger" : "") + '" data-confirm>' + esc(o.confirmText || "Подтвердить") + "</button></div>" +
      "</div>";
    document.body.appendChild(modal);
    document.body.classList.add("no-scroll");

    const close = () => {
      modal.remove();
      if (!document.querySelector(".modal.is-open")) document.body.classList.remove("no-scroll");
    };
    modal.addEventListener("click", (e) => {
      if (e.target.closest("[data-close]")) close();
    });
    const confirmBtn = modal.querySelector("[data-confirm]");
    confirmBtn.addEventListener("click", () => {
      close();
      if (typeof o.onConfirm === "function") o.onConfirm();
    });
    const onKey = (e) => {
      if (e.key === "Escape") {
        close();
        document.removeEventListener("keydown", onKey);
      }
    };
    document.addEventListener("keydown", onKey);
    confirmBtn.focus();
  }

  /* ---------------------------------------------------------- validation */

  function fieldOf(input) {
    return input ? input.closest(".form-field") : null;
  }

  function setError(input, message) {
    const field = fieldOf(input);
    if (!field) return;
    field.classList.add("has-error");
    const box = field.querySelector(".form-error");
    if (box) box.textContent = message;
  }

  function clearError(input) {
    const field = fieldOf(input);
    if (!field) return;
    field.classList.remove("has-error");
  }

  function validateInput(input, validator) {
    const res = validator(input.value);
    if (res.ok) clearError(input);
    else setError(input, res.message);
    return res.ok;
  }

  function validateForm(pairs) {
    let firstBad = null;
    pairs.forEach(([input, validator]) => {
      if (!input) return;
      if (!validateInput(input, validator) && !firstBad) firstBad = input;
    });
    if (firstBad) {
      firstBad.focus();
      firstBad.scrollIntoView({ block: "center", behavior: "smooth" });
    }
    return !firstBad;
  }

  /* ------------------------------------------------------------ tabs */

  function initTabs() {
    const buttons = $$("[data-tab-target]");
    if (!buttons.length) return;
    const panels = $$("[data-tab-panel]");

    function activate(id, push) {
      if (!buttons.some((b) => b.dataset.tabTarget === id)) return;
      buttons.forEach((b) => b.classList.toggle("is-active", b.dataset.tabTarget === id));
      panels.forEach((p) => p.classList.toggle("is-active", p.dataset.tabPanel === id));
      if (push && location.hash !== "#" + id) history.replaceState(null, "", "#" + id);
      document.dispatchEvent(new CustomEvent("gk:tab", { detail: { id: id } }));
    }

    buttons.forEach((btn) =>
      btn.addEventListener("click", () => activate(btn.dataset.tabTarget, true))
    );

    const fromHash = location.hash.replace("#", "");
    if (fromHash && buttons.some((b) => b.dataset.tabTarget === fromHash)) activate(fromHash, false);
    else activate(buttons[0].dataset.tabTarget, false);

    window.addEventListener("hashchange", () => {
      const id = location.hash.replace("#", "");
      if (id) activate(id, false);
    });
  }

  /* ------------------------------------------------------------- charts */

  function chart(el, option) {
    if (!el || typeof global.echarts === "undefined") {
      if (el) {
        el.innerHTML =
          '<div class="empty" style="padding:40px 16px"><div class="empty__icon"><i class="fa-solid fa-chart-column"></i></div>' +
          "<strong>График недоступен</strong><p>Не загрузилась библиотека ECharts (CDN). Проверьте подключение.</p></div>";
      }
      return null;
    }
    const inst = global.echarts.getInstanceByDom(el) || global.echarts.init(el);
    inst.setOption(option, true);
    inst.resize();
    return inst;
  }

  const axisLabel = { color: "#8497AB", fontSize: 11 };
  const axisLine = { lineStyle: { color: "#E2E8F0" } };

  function barGradient(colorFrom, colorTo) {
    if (!global.echarts || !global.echarts.graphic) return colorFrom;
    return new global.echarts.graphic.LinearGradient(0, 0, 0, 1, [
      { offset: 0, color: colorTo },
      { offset: 1, color: colorFrom },
    ]);
  }

  /* ------------------------------------------------------------- session */

  function renderChrome() {
    const session = Auth.get();
    const stats = Data.stats();
    const openJobs = Data.jobs().filter((j) => j.status === "searching").length;

    $$("[data-role-switch]").forEach((sel) => {
      sel.value = session.role;
    });

    $$("[data-user-name]").forEach((el) => (el.textContent = session.name));
    $$("[data-user-company]").forEach((el) => (el.textContent = session.company));
    $$("[data-user-role]").forEach((el) => (el.textContent = session.roleLabel || ""));
    $$("[data-user-initials]").forEach((el) => (el.textContent = initials(session.company || session.name)));
    $$("[data-user-avatar]").forEach((el) => (el.textContent = initials(session.name)));

    const nav = $("#sideNav");
    if (nav) nav.innerHTML = sidebarNav(session.role, openJobs, stats);

    $$("[data-open-jobs]").forEach((el) => (el.textContent = openJobs));
  }

  function initials(value) {
    const parts = String(value || "")
      .replace(/[«»"']/g, "")
      .replace(/^(ООО|АО|ИП|ПАО|ЗАО)\s+/i, "")
      .split(/\s+/)
      .filter(Boolean);
    if (!parts.length) return "ГК";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }

  function sidebarNav(role, openJobs, stats) {
    const active = document.body.dataset.nav || "";
    const item = (key, href, icon, label, count) =>
      '<a href="' + href + '" class="' + (active === key ? "is-active" : "") + '">' +
      '<i class="fa-solid ' + icon + '"></i>' + label +
      (count ? '<span class="nav-count">' + count + "</span>" : "") + "</a>";

    if (role === "carrier") {
      return (
        '<div class="sidebar__label">Кабинет перевозчика</div>' +
        item("feed", "dashboard-carrier.html#feed", "fa-gauge-high", "Лента заявок", openJobs) +
        item("mybids", "dashboard-carrier.html#mybids", "fa-gavel", "Мои ставки") +
        item("waybills", "waybills.html", "fa-file-lines", "Путевые листы", Data.waybills("k1").length) +
        item("analytics", "dashboard-carrier.html#analytics", "fa-chart-line", "Аналитика") +
        '<div class="sidebar__label">Компания</div>' +
        item("profile", "profile.html", "fa-building", "Профиль и рейтинг") +
        item("driver", "driver.html", "fa-car-side", "Кабинет водителя")
      );
    }

    if (role === "driver") {
      return (
        '<div class="sidebar__label">Рейсы</div>' +
        item("trip", "driver.html", "fa-route", "Мой рейс") +
        '<div class="sidebar__label">Компания</div>' +
        item("profile", "profile.html", "fa-building", "Профиль перевозчика") +
        item("feed", "dashboard-carrier.html#feed", "fa-gauge-high", "Лента заявок")
      );
    }

    return (
      '<div class="sidebar__label">Кабинет заказчика</div>' +
      item("jobs", "dashboard-customer.html#jobs", "fa-clipboard-list", "Мои заявки", stats.jobs) +
      item("analytics", "dashboard-customer.html#analytics", "fa-chart-line", "Аналитика") +
      '<div class="sidebar__label">Компания</div>' +
      item("profile", "profile.html", "fa-building", "Профиль компании") +
      item("driver", "driver.html", "fa-car-side", "Кабинет водителя")
    );
  }

  function navigateForRole(role) {
    const target = Auth.ROLE_PAGES[role] || "index.html";
    location.href = target;
  }

  /* ------------------------------------------------------- common wiring */

  function initCommon() {
    // Landing nav
    const navToggle = $("#navToggle");
    if (navToggle) {
      navToggle.addEventListener("click", () => {
        const nav = $("#siteNav");
        if (nav) nav.classList.toggle("is-open");
      });
    }

    // Static modal triggers
    document.addEventListener("click", (e) => {
      const open = e.target.closest("[data-modal-open]");
      if (open) {
        e.preventDefault();
        openModal(open.dataset.modalOpen);
      }
      const close = e.target.closest("[data-modal-close]");
      if (close) {
        e.preventDefault();
        const modal = close.closest(".modal");
        if (modal) closeModal(modal.id);
      }
      if (e.target.classList.contains("modal__backdrop")) {
        const modal = e.target.closest(".modal");
        if (modal) closeModal(modal.id);
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        const modal = document.querySelector(".modal.is-open");
        if (modal && modal.id) closeModal(modal.id);
      }
    });

    // Role switch
    $$("[data-role-switch]").forEach((sel) => {
      sel.addEventListener("change", () => {
        const role = sel.value;
        Auth.setRole(role);
        toast("Роль переключена: " + (Auth.DEMO_USERS[role] || {}).roleLabel, {
          title: "Демо-режим",
          type: "info",
        });
        setTimeout(() => navigateForRole(role), 350);
      });
    });

    // Logout
    $$("[data-logout]").forEach((btn) =>
      btn.addEventListener("click", () => {
        Auth.logout();
        location.href = "index.html";
      })
    );

    // Demo reset
    $$("[data-demo-reset]").forEach((btn) =>
      btn.addEventListener("click", () => {
        confirmDialog({
          title: "Сбросить демо-данные?",
          body:
            '<p class="small muted">Все созданные заявки и ставки будут удалены. Вернутся исходные 7 заявок, 5 перевозчиков и стартовые ставки.</p>',
          confirmText: "Сбросить",
          danger: true,
          onConfirm: () => {
            Data.reset();
            toast("Демо-данные восстановлены", { title: "Сброс выполнен" });
            setTimeout(() => location.reload(), 500);
          },
        });
      })
    );

    // Mobile sidebar
    const burger = $("#sidebarBurger");
    const sidebar = $("#sidebar");
    const backdrop = $("#sidebarBackdrop");
    const closeSidebar = () => {
      if (sidebar) sidebar.classList.remove("is-open");
      if (backdrop) backdrop.classList.remove("is-open");
    };
    if (burger && sidebar) {
      burger.addEventListener("click", () => {
        sidebar.classList.add("is-open");
        if (backdrop) backdrop.classList.add("is-open");
      });
    }
    if (backdrop) backdrop.addEventListener("click", closeSidebar);
    const sideClose = $("#sidebarClose");
    if (sideClose) sideClose.addEventListener("click", closeSidebar);

    // Phone / INN masks
    $$("[data-phone]").forEach((input) => {
      input.addEventListener("blur", () => {
        if (input.value.trim()) input.value = Auth.formatPhone(input.value);
      });
    });
    $$("[data-inn]").forEach((input) => {
      input.addEventListener("input", () => {
        input.value = input.value.replace(/\D/g, "").slice(0, 12);
      });
    });

    // Min date = today
    $$("[data-min-today]").forEach((input) => {
      input.min = todayISO();
    });

    // Cross-tab sync
    window.addEventListener("storage", (e) => {
      if (e.key === Data.DB_KEY || e.key === Auth.SESSION_KEY) {
        renderChrome();
        storeListeners.forEach((fn) => fn());
      }
    });

    // Chart resize
    let resizeTimer;
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (!global.echarts) return;
        $$(".chart").forEach((el) => {
          const inst = global.echarts.getInstanceByDom(el);
          if (inst) inst.resize();
        });
      }, 180);
    });

    renderChrome();
  }

  function onStoreChange(fn) {
    storeListeners.push(fn);
  }

  function emitStoreChange() {
    storeListeners.forEach((fn) => fn());
  }

  /* ======================================================================
     LANDING
     ====================================================================== */

  const Landing = {
    init() {
      this.renderLiveBoard();
      this.initMap();
      this.initAuthForm();
      this.renderHeaderState();
    },

    renderLiveBoard() {
      const list = $("#liveBoard");
      if (!list) return;
      const jobs = Data.jobs()
        .filter((j) => j.status === "searching")
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 3);

      list.innerHTML = jobs
        .map((job) => {
          const cargo = Data.CARGO[job.cargo] || Data.CARGO.tent;
          const bids = Data.bids(job.id).filter((b) => b.status === "active");
          const best = bids.length ? Math.min.apply(null, bids.map((b) => b.price)) : job.budget;
          return (
            '<div class="live-row">' +
            '<div class="live-row__route"><i class="fa-solid ' + cargo.icon + '"></i>' +
            esc(job.from) + ' <i class="fa-solid fa-arrow-right-long" style="color:#7f94a9"></i> ' + esc(job.to) + "</div>" +
            '<div class="live-row__meta"><span>' + cargo.short + "</span><span>" + dateShort(job.date) +
            "</span><span>" + job.weight + " т</span></div>" +
            '<div class="live-row__price"><strong>' + money(best) + "</strong><span>" +
            (bids.length ? bids.length + " ставк." : "ориентир") + "</span></div>" +
            "</div>"
          );
        })
        .join("");
    },

    initMap() {
      const mapEl = document.getElementById("routeMap");
      if (!mapEl) return;
      if (typeof global.L === "undefined") {
        mapEl.innerHTML =
          '<div class="empty" style="padding:60px 20px"><div class="empty__icon"><i class="fa-solid fa-map-location-dot"></i></div>' +
          "<strong>Карта недоступна</strong><p>Не загрузился Leaflet (CDN).</p></div>";
        return;
      }
      const map = L.map(mapEl, {
        zoomControl: true,
        scrollWheelZoom: false,
        attributionControl: true,
      }).setView([56.2, 74], 4);

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 18,
        attribution: "© OpenStreetMap",
      }).addTo(map);

      const route = [
        [56.0106, 92.8526],
        [55.0084, 82.9357],
        [54.9885, 73.3242],
        [57.1522, 65.5272],
        [56.8389, 60.6057],
        [55.7963, 49.1088],
        [55.7558, 37.6173],
      ];

      L.polyline(route, { color: "#FF6B2C", weight: 4, opacity: 0.9, lineCap: "round" }).addTo(map);
      L.polyline(route, { color: "#ffffff", weight: 1.5, opacity: 0.5, dashArray: "6 10" }).addTo(map);

      const cityIcon = (label, filled) => {
        const dot = filled ? 14 : 10;
        const dotStyle =
          "width:" + dot + "px;height:" + dot +
          "px;border-radius:50%;background:" + (filled ? "#FF6B2C" : "#fff") +
          ";border:2px solid #FF6B2C;box-shadow:0 0 0 4px rgba(255,107,44,.18)";
        return L.divIcon({
          className: "",
          html:
            '<div style="display:flex;align-items:center;gap:6px;transform:translate(-6px,-6px)">' +
            '<span style="' + dotStyle + '"></span>' +
            '<span style="background:#081B2C;color:#fff;font:600 10px Inter,sans-serif;padding:3px 7px;border-radius:6px;white-space:nowrap">' +
            label + "</span></div>",
          iconSize: [0, 0],
        });
      };

      L.marker(route[0], { icon: cityIcon("Красноярск", true) }).addTo(map);
      L.marker(route[route.length - 1], { icon: cityIcon("Москва", true) }).addTo(map);
      L.marker(route[1], { icon: cityIcon("Новосибирск", false) }).addTo(map);
      L.marker(route[4], { icon: cityIcon("Екатеринбург", false) }).addTo(map);

      map.fitBounds(L.latLngBounds(route), { padding: [40, 40] });
      setTimeout(() => map.invalidateSize(), 250);
    },

    initAuthForm() {
      const form = $("#authForm");
      if (!form) return;

      const tabs = $$("[data-auth-tab]");
      const panels = { register: $("#authRegister"), login: $("#authLogin") };
      tabs.forEach((tab) => {
        tab.addEventListener("click", () => {
          tabs.forEach((t) => t.classList.toggle("is-active", t === tab));
          Object.keys(panels).forEach((key) => {
            if (panels[key]) panels[key].classList.toggle("hidden", key !== tab.dataset.authTab);
          });
        });
      });

      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const isRegister = !panels.register.classList.contains("hidden");
        if (isRegister) this.submitRegister(form);
        else this.submitLogin(form);
      });

      $$("[data-demo-login]").forEach((btn) =>
        btn.addEventListener("click", () => {
          const role = btn.dataset.demoLogin;
          Auth.setRole(role);
          toast("Вход выполнен: " + Auth.DEMO_USERS[role].company, {
            title: "Демо-режим",
            type: "info",
          });
          setTimeout(() => navigateForRole(role), 300);
        })
      );

      // Clear errors while typing
      $$(".input, .select", form).forEach((input) =>
        input.addEventListener("input", () => clearError(input))
      );
    },

    submitRegister(form) {
      const company = $("#regCompany");
      const inn = $("#regInn");
      const phone = $("#regPhone");
      const email = $("#regEmail");
      const password = $("#regPassword");
      const agree = $("#regAgree");
      const role = (form.querySelector('input[name="role"]:checked') || {}).value || "customer";

      const ok = validateForm([
        [company, (v) => (v.trim().length >= 2 ? { ok: true } : { ok: false, message: "Укажите название компании или ИП" })],
        [inn, Auth.validateINN],
        [phone, Auth.validatePhone],
        [email, Auth.validateEmail],
        [password, Auth.validatePassword],
      ]);

      if (!agree.checked) {
        toast("Примите условия сервиса и политику обработки данных", {
          title: "Нужно согласие",
          type: "error",
        });
        return;
      }
      if (!ok) return;

      Auth.login({
        role,
        company: company.value,
        inn: inn.value,
        phone: Auth.formatPhone(phone.value),
        email: email.value,
        name: Auth.DEMO_USERS[role].name,
      });
      toast("Аккаунт создан. Открываем кабинет…", { title: "Добро пожаловать!" });
      setTimeout(() => navigateForRole(role), 700);
    },

    submitLogin(form) {
      const email = $("#loginEmail");
      const password = $("#loginPassword");
      const role = (form.querySelector('input[name="loginRole"]:checked') || {}).value || "customer";

      const ok = validateForm([
        [email, Auth.validateEmail],
        [password, Auth.validatePassword],
      ]);
      if (!ok) return;

      Auth.login({ role, email: email.value });
      toast("Вы вошли в демо-кабинет", { title: "Успешный вход", type: "info" });
      setTimeout(() => navigateForRole(role), 600);
    },

    renderHeaderState() {
      const session = Auth.get();
      const box = $("#landingAuthActions");
      const header = $("#siteHeader");
      if (!box) return;
      const authed = !!(session && !session.demo);
      if (header) header.classList.toggle("is-authed", authed);
      box.innerHTML = authed
        ? '<a class="btn btn--ghost" href="' + Auth.ROLE_PAGES[session.role] + '">' +
          '<i class="fa-solid fa-gauge-high"></i> В кабинет</a>'
        : "";
    },
  };

  /* ======================================================================
     CUSTOMER DASHBOARD
     ====================================================================== */

  const CustomerPage = {
    state: { status: "all" },

    init() {
      this.bindFilters();
      this.initCreateJob();
      this.bindJobActions();
      this.render();
      onStoreChange(() => this.render());
      document.addEventListener("gk:tab", (e) => {
        if (e.detail.id === "analytics") setTimeout(() => this.renderCharts(), 60);
      });
      if (location.hash === "#analytics") setTimeout(() => this.renderCharts(), 120);
    },

    bindFilters() {
      $$("[data-job-filter]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.state.status = btn.dataset.jobFilter;
          $$("[data-job-filter]").forEach((b) => b.classList.toggle("is-active", b === btn));
          this.renderJobs();
        });
      });
    },

    render() {
      this.renderKpis();
      this.renderJobs();
      this.renderCharts();
    },

    jobsForCustomer() {
      const session = Auth.get();
      const jobs = Data.jobs();
      if (session.role === "customer") return jobs.filter((j) => j.customerId === "c-demo" || !j.customerId);
      return jobs;
    },

    renderKpis() {
      const jobs = this.jobsForCustomer();
      const active = jobs.filter((j) => j.status !== "done");
      const allBids = Data.allBids();
      const jobIds = jobs.map((j) => j.id);
      const activeBids = allBids.filter((b) => b.status === "active" && jobIds.indexOf(b.jobId) >= 0);
      const avg = activeBids.length
        ? activeBids.reduce((acc, b) => acc + b.price, 0) / activeBids.length
        : 0;
      const saving = jobs
        .filter((j) => j.status === "searching")
        .reduce((acc, j) => {
          const prices = Data.bids(j.id).filter((b) => b.status === "active").map((b) => b.price);
          if (!prices.length) return acc;
          return acc + Math.max(0, j.budget - Math.min.apply(null, prices));
        }, 0);

      const set = (id, value) => {
        const el = document.getElementById(id);
        if (el) el.innerHTML = value;
      };
      set("kpiActive", active.length);
      set("kpiBids", activeBids.length);
      set("kpiAvg", money(avg));
      set("kpiSaving", money(saving));
      set("jobsCount", jobs.length);
      set("bidsCount", activeBids.length);
    },

    renderJobs() {
      const wrap = $("#jobsList");
      if (!wrap) return;
      const jobs = this.jobsForCustomer().filter(
        (j) => this.state.status === "all" || j.status === this.state.status
      );

      if (!jobs.length) {
        wrap.innerHTML =
          '<div class="panel"><div class="empty"><div class="empty__icon"><i class="fa-solid fa-clipboard-list"></i></div>' +
          "<strong>Заявок нет</strong><p>Измените фильтр или создайте новую заявку — перевозчики увидят её в ленте.</p>" +
          '<button class="btn" data-modal-open="createJobModal"><i class="fa-solid fa-plus"></i> Создать заявку</button></div></div>';
        return;
      }

      wrap.innerHTML = jobs.map((job) => this.jobCard(job)).join("");
    },

    jobCard(job) {
      const cargo = Data.CARGO[job.cargo] || Data.CARGO.tent;
      const bids = Data.bids(job.id).filter((b) => b.status !== "lost");
      const activeBids = bids.filter((b) => b.status === "active");
      const winnerBid = job.selectedBidId
        ? Data.allBids().find((b) => b.id === job.selectedBidId)
        : null;
      const winnerCarrier = winnerBid ? Data.carrier(winnerBid.carrierId) : null;
      const bestPrice = activeBids.length
        ? Math.min.apply(null, activeBids.map((b) => b.price))
        : null;
      const displayPrice = winnerBid ? winnerBid.price : job.budget;

      const head =
        '<div class="job-card__head">' +
        cargoTile(job.cargo) +
        "<div>" +
        '<div class="job-card__route">' + esc(job.from) +
        ' <i class="fa-solid fa-arrow-right-long"></i> ' + esc(job.to) +
        ' <span class="job-card__id">' + esc(job.id) + "</span></div>" +
        '<div class="job-card__meta">' +
        "<span><i class=\"fa-regular fa-calendar\"></i>" + dateFull(job.date) + "</span>" +
        (job.distanceKm ? "<span><i class=\"fa-solid fa-route\"></i>" + nf.format(job.distanceKm) + " км</span>" : "") +
        "<span><i class=\"fa-solid fa-location-dot\"></i>" + routeRegions(job) + "</span>" +
        "</div></div>" +
        '<div class="job-card__head-right">' + statusPill(job.status) +
        '<div class="job-card__price">' + money(displayPrice) +
        "<span>" + (winnerBid ? "ставка" : "бюджет") + "</span></div></div>" +
        "</div>";

      const specs =
        '<div class="job-card__specs">' +
        '<span class="spec"><i class="fa-solid fa-snowflake"></i> <strong>' + cargo.label + "</strong></span>" +
        '<span class="spec"><i class="fa-solid fa-weight-hanging"></i> <strong>' + job.weight + " т</strong></span>" +
        '<span class="spec"><i class="fa-solid fa-cube"></i> <strong>' + job.volume + " м³</strong></span>" +
        (job.temp ? '<span class="spec"><i class="fa-solid fa-temperature-low"></i> ' + esc(job.temp) + "</span>" : "") +
        (job.docs || []).map((d) => '<span class="spec"><i class="fa-solid fa-file-lines"></i> ' + esc(d) + "</span>").join("") +
        "</div>" +
        (job.comment ? '<p class="small muted mb-2">' + esc(job.comment) + "</p>" : "");

      let body = "";
      let foot = "";

      if (job.status === "searching") {
        body =
          activeBids.length
            ? this.bidsTable(job, activeBids, bestPrice)
            : '<div class="bids-empty"><i class="fa-regular fa-hourglass-half"></i> Ставок пока нет — перевозчики видят заявку в ленте.</div>';
        foot =
          '<div class="job-card__foot">' +
          '<span class="bid-count"><i class="fa-solid fa-gavel"></i> <b>' + activeBids.length + "</b> ставок</span>" +
          (bestPrice ? '<span class="small muted">лучшее предложение ' + money(bestPrice) + "</span>" : "") +
          '<span class="spacer"></span>' +
          '<span class="small muted">создана ' + timeAgo(job.createdAt) + "</span>" +
          "</div>";
      } else {
        body =
          '<div class="winner-panel">' +
          '<div class="winner-panel__icon"><i class="fa-solid fa-' +
          (job.status === "done" ? "flag-checkered" : "truck-fast") + '"></i></div>' +
          '<div class="winner-panel__body"><strong>' +
          (job.status === "done" ? "Рейс выполнен: " : "Исполнитель выбран: ") +
          esc(winnerCarrier ? winnerCarrier.name : "—") + "</strong>" +
          (winnerBid ? money(winnerBid.price) + " · " + winnerBid.etaDays + " дн." : "") +
          (job.driver ? " · водитель " + esc(job.driver.name) : "") +
          "</div>" +
          '<span class="spacer"></span>' +
          (job.status === "in_work"
            ? '<button class="btn btn--sm" data-finish-job="' + esc(job.id) + '"><i class="fa-solid fa-flag-checkered"></i> Завершить рейс</button>'
            : '<span class="badge badge--verify"><i class="fa-solid fa-check"></i> Выполнено</span>') +
          "</div>";
        foot =
          '<div class="job-card__foot">' +
          '<span class="bid-count"><i class="fa-solid fa-gavel"></i> ставки скрыты после выбора</span>' +
          '<span class="spacer"></span>' +
          '<span class="small muted">' +
          (job.status === "done" ? "завершена " + dateShort(job.date) : "в работе с " + dateShort(job.date)) +
          "</span></div>";
      }

      return (
        '<article class="job-card" id="' + esc(job.id) + '">' + head +
        '<div class="job-card__body">' + specs + body + "</div>" + foot + "</article>"
      );
    },

    bidsTable(job, bids, bestPrice) {
      const rows = bids
        .slice()
        .sort((a, b) => a.price - b.price)
        .map((bid) => {
          const carrier = Data.carrier(bid.carrierId) || { name: "Перевозчик", rating: {}, trips: 0, docs: {} };
          const weighted = Data.weighted(carrier.rating);
          const isBest = bid.price === bestPrice;
          const perKm = job.distanceKm ? Math.round(bid.price / job.distanceKm) : null;
          return (
            '<tr class="' + (isBest ? "is-best" : "") + '">' +
            "<td><div class=\"carrier-cell\"><div class=\"carrier-cell__logo\">" + initials(carrier.name) + "</div>" +
            "<div><div class=\"carrier-cell__name\">" + esc(carrier.name) +
            (carrier.verified ? ' <i class="fa-solid fa-circle-check" title="Документы проверены"></i>' : "") +
            "</div><div class=\"carrier-cell__sub\">" +
            (isBest ? '<span class="best-tag"><i class="fa-solid fa-bolt"></i> лучшее</span>' : "") +
            "<span>" + carrier.trips + " рейсов</span>" +
            "<span>" + (carrier.docs && carrier.docs.epd ? "ЭПД" : "без ЭПД") + "</span>" +
            "</div></div></div></td>" +
            '<td class="price-cell">' + money(bid.price) +
            (perKm ? "<small>" + perKm + " ₽/км</small>" : "") + "</td>" +
            "<td>" + bid.etaDays + " дн.</td>" +
            "<td>" + ratingInline(weighted) + "</td>" +
            "<td>" + badgeList(carrier) + "</td>" +
            '<td><button class="btn btn--sm" data-select-bid="' + esc(bid.id) + '" data-job="' + esc(job.id) + '">Выбрать</button></td>' +
            "</tr>"
          );
        })
        .join("");

      return (
        '<div class="bids-wrap"><table class="bids-table"><thead><tr>' +
        "<th>Перевозчик</th><th>Цена</th><th>Срок</th><th>Рейтинг</th><th>Документы</th><th></th>" +
        "</tr></thead><tbody>" + rows + "</tbody></table></div>"
      );
    },

    bindJobActions() {
      const wrap = $("#jobsList");
      if (!wrap) return;

      wrap.addEventListener("click", (e) => {
        const selectBtn = e.target.closest("[data-select-bid]");
        if (selectBtn) {
          this.confirmSelect(selectBtn.dataset.job, selectBtn.dataset.selectBid);
          return;
        }
        const finishBtn = e.target.closest("[data-finish-job]");
        if (finishBtn) this.confirmFinish(finishBtn.dataset.finishJob);
      });
    },

    confirmSelect(jobId, bidId) {
      const job = Data.job(jobId);
      const bid = Data.allBids().find((b) => b.id === bidId);
      const carrier = bid ? Data.carrier(bid.carrierId) : null;
      if (!job || !bid || !carrier) return;

      confirmDialog({
        title: "Выбрать исполнителя?",
        subtitle: "Остальные ставки будут скрыты, заявка перейдёт в статус «В работе».",
        body:
          '<div class="confirm-summary">' +
          '<div class="confirm-summary__row"><span>Маршрут</span><strong>' + esc(job.from) + " → " + esc(job.to) + "</strong></div>" +
          '<div class="confirm-summary__row"><span>Перевозчик</span><strong>' + esc(carrier.name) + "</strong></div>" +
          '<div class="confirm-summary__row"><span>Ставка</span><strong>' + money(bid.price) + "</strong></div>" +
          '<div class="confirm-summary__row"><span>Срок</span><strong>' + bid.etaDays + " дн.</strong></div>" +
          '<div class="confirm-summary__row"><span>Рейтинг</span><strong>' + Data.weighted(carrier.rating).toFixed(2) + " / 5</strong></div>" +
          "</div>",
        confirmText: "Подтвердить выбор",
        onConfirm: () => {
          Data.updateJob(jobId, {
            status: "in_work",
            selectedBidId: bidId,
            driver: {
              name: "Сергей Кузнецов",
              phone: "+7 913 555-21-40",
              plate: (carrier.fleet[0] || {}).plate || "—",
              stage: "assigned",
              updatedAt: new Date().toISOString(),
            },
          });
          Data.allBids()
            .filter((b) => b.jobId === jobId)
            .forEach((b) => Data.updateBid(b.id, { status: b.id === bidId ? "won" : "lost" }));

          toast("Заявка " + jobId + " в работе. Перевозчик получил уведомление.", {
            title: "Исполнитель выбран",
          });
          this.render();
          emitStoreChange();
        },
      });
    },

    confirmFinish(jobId) {
      const job = Data.job(jobId);
      if (!job) return;
      confirmDialog({
        title: "Завершить рейс?",
        subtitle: "Заявка перейдёт в статус «Выполнено».",
        body:
          '<p class="small muted">Подтвердите, что груз доставлен, документы подписаны, претензий нет. ' +
          "После завершения заказчик сможет оставить отзыв и оценку перевозчику.</p>",
        confirmText: "Рейс выполнен",
        onConfirm: () => {
          Data.updateJob(jobId, { status: "done" });
          const bid = Data.allBids().find((b) => b.id === job.selectedBidId);
          if (bid) {
            const db = Data.load();
            const carrier = db.carriers.find((c) => c.id === bid.carrierId);
            if (carrier) carrier.trips += 1;
            Data.save(db);
          }
          toast("Рейс " + jobId + " закрыт. Спасибо!", { title: "Выполнено" });
          this.render();
          emitStoreChange();
        },
      });
    },

    initCreateJob() {
      const form = $("#createJobForm");
      if (!form) return;
      const tempToggle = $("#tempToggle");
      const tempFields = $("#tempFields");
      if (tempToggle && tempFields) {
        tempToggle.addEventListener("change", () => {
          tempFields.classList.toggle("hidden", !tempToggle.checked);
          if (tempToggle.checked) {
            const from = $("#tempFrom");
            if (from) setTimeout(() => from.focus(), 50);
          }
        });
      }

      $$(".input, .select, .textarea", form).forEach((input) =>
        input.addEventListener("input", () => clearError(input))
      );

      form.addEventListener("submit", (e) => {
        e.preventDefault();
        this.submitJob(form);
      });

      const openBtn = $("#openCreateJob");
      if (openBtn) openBtn.addEventListener("click", () => openModal("createJobModal"));
    },

    submitJob(form) {
      const from = $("#jobFrom");
      const to = $("#jobTo");
      const date = $("#jobDate");
      const cargo = $("#jobCargo");
      const weight = $("#jobWeight");
      const volume = $("#jobVolume");
      const budget = $("#jobBudget");
      const tempToggle = $("#tempToggle");
      const tempFrom = $("#tempFrom");
      const tempTo = $("#tempTo");
      const comment = $("#jobComment");

      const today = todayISO();
      const ok = validateForm([
        [from, (v) => (v.trim().length >= 2 ? { ok: true } : { ok: false, message: "Укажите город отправления" })],
        [to, (v) => {
          if (v.trim().length < 2) return { ok: false, message: "Укажите город назначения" };
          if (v.trim().toLowerCase() === from.value.trim().toLowerCase()) {
            return { ok: false, message: "Города отправления и назначения совпадают" };
          }
          return { ok: true };
        }],
        [date, (v) => (v && v >= today ? { ok: true } : { ok: false, message: "Дата не может быть в прошлом" })],
        [weight, (v) => {
          const n = Number(v);
          return n >= 0.5 && n <= 40 ? { ok: true } : { ok: false, message: "Вес от 0,5 до 40 т" };
        }],
        [volume, (v) => {
          const n = Number(v);
          return n >= 1 && n <= 120 ? { ok: true } : { ok: false, message: "Объём от 1 до 120 м³" };
        }],
      ]);

      let tempOk = true;
      if (tempToggle && tempToggle.checked) {
        tempOk = validateForm([
          [tempFrom, (v) => (v !== "" && Number.isFinite(Number(v)) ? { ok: true } : { ok: false, message: "Укажите t° от" })],
          [tempTo, (v) => {
            if (v === "" || !Number.isFinite(Number(v))) return { ok: false, message: "Укажите t° до" };
            if (Number(v) <= Number(tempFrom.value)) return { ok: false, message: "Должно быть больше «от»" };
            return { ok: true };
          }],
        ]);
      }
      if (!ok || !tempOk) return;

      const session = Auth.get();
      const distance = guessDistance(from.value, to.value);
      const cargoKey = cargo.value;
      const budgetValue = Number(budget.value) > 0 ? Number(budget.value) : estimateBudget(distance, cargoKey);
      const docs = $$('input[name="jobDocs"]:checked', form).map((c) => c.value);
      const fromRegion = guessRegion(from.value);
      const toRegion = guessRegion(to.value);

      const job = {
        id: Data.nextJobId(),
        customerId: "c-demo",
        customerName: session.company,
        customerPhone: session.phone,
        from: from.value.trim(),
        fromPoint: "",
        to: to.value.trim(),
        toPoint: "",
        region: toRegion,
        fromRegion: fromRegion,
        toRegion: toRegion,
        distanceKm: distance,
        date: date.value,
        cargo: cargoKey,
        weight: Number(weight.value),
        volume: Number(volume.value),
        temp: tempToggle && tempToggle.checked ? tempFrom.value + "…" + tempTo.value + " °C" : null,
        docs: docs,
        budget: budgetValue,
        status: "searching",
        createdAt: new Date().toISOString(),
        selectedBidId: null,
        driver: null,
        comment: comment ? comment.value.trim() : "",
      };

      Data.addJob(job);
      closeModal("createJobModal");
      form.reset();
      const tempFieldsEl = $("#tempFields");
      if (tempFieldsEl) tempFieldsEl.classList.add("hidden");
      this.state.status = "all";
      $$("[data-job-filter]").forEach((b) => b.classList.toggle("is-active", b.dataset.jobFilter === "all"));
      const jobsTab = document.querySelector('[data-tab-target="jobs"]');
      if (jobsTab && !jobsTab.classList.contains("is-active")) jobsTab.click();
      this.render();
      emitStoreChange();
      toast("Заявка " + job.id + " опубликована. Перевозчики увидят её в ленте.", {
        title: "Заявка создана",
      });
      const target = document.getElementById("jobs");
      if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
    },

    renderCharts() {
      const spendEl = document.getElementById("chartSpend");
      const statusEl = document.getElementById("chartStatuses");
      const analytics = Data.ANALYTICS;

      if (spendEl) {
        chart(spendEl, {
          color: ["#FF6B2C"],
          grid: { left: 6, right: 10, top: 26, bottom: 4, containLabel: true },
          tooltip: {
            trigger: "axis",
            backgroundColor: "#081B2C",
            borderWidth: 0,
            textStyle: { color: "#fff", fontSize: 12 },
            valueFormatter: (v) => money(v),
          },
          xAxis: {
            type: "category",
            data: analytics.customerSpend.map((d) => d.label),
            axisLine: axisLine,
            axisTick: { show: false },
            axisLabel: axisLabel,
          },
          yAxis: {
            type: "value",
            splitLine: { lineStyle: { color: "#EEF2F7" } },
            axisLabel: Object.assign({}, axisLabel, { formatter: (v) => Math.round(v / 1000) + "к" }),
          },
          series: [
            {
              type: "bar",
              data: analytics.customerSpend.map((d) => d.value),
              barWidth: "46%",
              itemStyle: {
                borderRadius: [7, 7, 0, 0],
                color: barGradient("#FF6B2C", "#FFB08A"),
              },
            },
          ],
        });
      }

      if (statusEl) {
        const jobs = this.jobsForCustomer();
        const counts = ["searching", "in_work", "done"].map(
          (s) => jobs.filter((j) => j.status === s).length
        );
        chart(statusEl, {
          color: ["#F5A524", "#2F80ED", "#12B886"],
          tooltip: {
            trigger: "item",
            backgroundColor: "#081B2C",
            borderWidth: 0,
            textStyle: { color: "#fff", fontSize: 12 },
          },
          legend: {
            bottom: 0,
            icon: "circle",
            itemWidth: 8,
            itemHeight: 8,
            textStyle: { color: "#5C7086", fontSize: 12 },
          },
          series: [
            {
              type: "pie",
              radius: ["52%", "76%"],
              center: ["50%", "44%"],
              avoidLabelOverlap: true,
              itemStyle: { borderColor: "#fff", borderWidth: 3 },
              label: { show: false },
              data: [
                { value: counts[0], name: "Поиск" },
                { value: counts[1], name: "В работе" },
                { value: counts[2], name: "Выполнено" },
              ],
            },
          ],
        });
      }
    },
  };

  /* ======================================================================
     CARRIER DASHBOARD
     ====================================================================== */

  const CarrierPage = {
    state: { cargo: "all", region: "all", q: "" },

    init() {
      this.bindFilters();
      this.bindBids();
      this.render();
      onStoreChange(() => this.render());
      document.addEventListener("gk:tab", (e) => {
        if (e.detail.id === "analytics") setTimeout(() => this.renderCharts(), 60);
      });
      if (location.hash === "#analytics") setTimeout(() => this.renderCharts(), 120);
    },

    myCarrier() {
      const session = Auth.get();
      return Data.carrier(session.carrierId) || Data.carrier("k1");
    },

    bindFilters() {
      $$("[data-cargo-filter]").forEach((chip) => {
        chip.addEventListener("click", () => {
          this.state.cargo = chip.dataset.cargoFilter;
          $$("[data-cargo-filter]").forEach((c) => c.classList.toggle("is-active", c === chip));
          this.renderFeed();
        });
      });
      const region = $("#regionFilter");
      if (region) {
        region.addEventListener("change", () => {
          this.state.region = region.value;
          this.renderFeed();
        });
      }
      const search = $("#feedSearch");
      if (search) {
        search.addEventListener("input", () => {
          this.state.q = search.value.trim().toLowerCase();
          this.renderFeed();
        });
      }
    },

    bindBids() {
      const feed = $("#carrierFeed");
      if (!feed) return;
      feed.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-bid-submit]");
        if (!btn) return;
        const jobId = btn.dataset.bidSubmit;
        const form = btn.closest(".bid-form");
        const input = form ? form.querySelector("input") : null;
        this.placeBid(jobId, input);
      });
      feed.addEventListener("keydown", (e) => {
        if (e.key !== "Enter") return;
        const input = e.target.closest("[data-bid-input]");
        if (!input) return;
        e.preventDefault();
        const btn = input.closest(".bid-form").querySelector("[data-bid-submit]");
        if (btn) this.placeBid(btn.dataset.bidSubmit, input);
      });
    },

    placeBid(jobId, input) {
      const job = Data.job(jobId);
      if (!job) return;
      if (!input) return;
      const price = Math.round(Number(input.value));
      if (!Number.isFinite(price) || price < 1000) {
        toast("Ставка должна быть не меньше 1 000 ₽", { title: "Проверьте сумму", type: "error" });
        input.focus();
        return;
      }
      if (price > 3000000) {
        toast("Слишком большая ставка — проверьте сумму", { title: "Проверьте сумму", type: "error" });
        input.focus();
        return;
      }

      const carrier = this.myCarrier();
      const existing = Data.allBids().find(
        (b) => b.jobId === jobId && b.carrierId === carrier.id && b.status === "active"
      );
      const etaDays = job.distanceKm ? Math.max(1, Math.ceil(job.distanceKm / 550)) : 2;

      if (existing) {
        Data.updateBid(existing.id, {
          price: price,
          etaDays: etaDays,
          createdAt: new Date().toISOString(),
        });
        toast("Ставка по заявке " + jobId + " обновлена: " + money(price), {
          title: "Ставка изменена",
          type: "info",
        });
      } else {
        Data.addBid({
          id: "b-" + jobId + "-" + Date.now(),
          jobId: jobId,
          carrierId: carrier.id,
          price: price,
          etaDays: etaDays,
          createdAt: new Date().toISOString(),
          status: "active",
        });
        toast("Ставка " + money(price) + " отправлена заказчику по заявке " + jobId, {
          title: "Предложение отправлено",
        });
      }
      this.render();
      emitStoreChange();
    },

    render() {
      this.renderKpis();
      this.renderFeed();
      this.renderMyBids();
      this.renderCharts();
    },

    renderKpis() {
      const carrier = this.myCarrier();
      const session = Auth.get();
      const myBids = Data.allBids().filter((b) => b.carrierId === carrier.id);
      const active = myBids.filter((b) => b.status === "active");
      const set = (id, value) => {
        const el = document.getElementById(id);
        if (el) el.innerHTML = value;
      };
      set("kpiRating", Data.weighted(carrier.rating).toFixed(2));
      set("kpiRatingStars", stars(Data.weighted(carrier.rating), 13));
      set("kpiTrips", carrier.trips);
      set("kpiMyBids", active.length);
      set("kpiFleet", carrier.fleet.length);
      set("carrierName", carrier.name);
      set("carrierCity", carrier.city);
      set("carrierInn", carrier.inn);
      set("carrierSince", carrier.since);
      set("carrierDescription", carrier.description);
      const badges = document.getElementById("carrierBadges");
      if (badges) badges.innerHTML = badgeList(carrier);
      const driverName = document.querySelector("[data-driver-name]");
      if (driverName) driverName.textContent = session.name;
    },

    filteredJobs() {
      return Data.jobs()
        .filter((j) => j.status === "searching")
        .filter((j) => this.state.cargo === "all" || j.cargo === this.state.cargo)
        .filter(
          (j) =>
            this.state.region === "all" ||
            j.region === this.state.region ||
            j.fromRegion === this.state.region ||
            j.toRegion === this.state.region
        )
        .filter((j) => {
          if (!this.state.q) return true;
          return (
            (j.from + " " + j.to + " " + j.id + " " + (j.comment || ""))
              .toLowerCase()
              .indexOf(this.state.q) >= 0
          );
        })
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    },

    renderFeed() {
      const wrap = $("#carrierFeed");
      if (!wrap) return;
      const carrier = this.myCarrier();
      const jobs = this.filteredJobs();

      const countEl = $("#feedCount");
      if (countEl) countEl.textContent = jobs.length;
      const note = $("#feedNote");
      if (note) {
        note.innerHTML = "Доступно <b>" + jobs.length + "</b> заявок в выбранном срезе";
      }

      if (!jobs.length) {
        wrap.innerHTML =
          '<div class="panel"><div class="empty"><div class="empty__icon"><i class="fa-solid fa-truck-fast"></i></div>' +
          "<strong>Под фильтр ничего не подошло</strong><p>Попробуйте расширить регион или сбросить тип груза.</p>" +
          '<button class="btn btn--ghost" id="resetFeedFilters">Сбросить фильтры</button></div></div>';
        const reset = $("#resetFeedFilters");
        if (reset)
          reset.addEventListener("click", () => {
            this.state = { cargo: "all", region: "all", q: "" };
            $$("[data-cargo-filter]").forEach((c) =>
              c.classList.toggle("is-active", c.dataset.cargoFilter === "all")
            );
            const region = $("#regionFilter");
            if (region) region.value = "all";
            const search = $("#feedSearch");
            if (search) search.value = "";
            this.renderFeed();
          });
        return;
      }

      wrap.innerHTML = jobs.map((job) => this.jobCard(job, carrier)).join("");
    },

    jobCard(job, carrier) {
      const cargo = Data.CARGO[job.cargo] || Data.CARGO.tent;
      const bids = Data.bids(job.id).filter((b) => b.status === "active");
      const myBid = bids.find((b) => b.carrierId === carrier.id);
      const best = bids.length ? Math.min.apply(null, bids.map((b) => b.price)) : null;
      const myPrice = myBid ? myBid.price : job.budget;

      return (
        '<article class="job-card" id="' + esc(job.id) + '">' +
        '<div class="job-card__head">' + cargoTile(job.cargo) +
        "<div><div class=\"job-card__route\">" + esc(job.from) +
        ' <i class="fa-solid fa-arrow-right-long"></i> ' + esc(job.to) +
        ' <span class="job-card__id">' + esc(job.id) + "</span></div>" +
        '<div class="job-card__meta">' +
        '<span><i class="fa-regular fa-calendar"></i>' + dateFull(job.date) + "</span>" +
        (job.distanceKm ? '<span><i class="fa-solid fa-route"></i>' + nf.format(job.distanceKm) + " км</span>" : "") +
        '<span><i class="fa-solid fa-location-dot"></i>' + routeRegions(job) + "</span>" +
        "<span><i class=\"fa-regular fa-clock\"></i>" + timeAgo(job.createdAt) + "</span>" +
        "</div></div>" +
        '<div class="job-card__head-right">' +
        '<span class="pill pill--searching">Поиск</span>' +
        '<div class="job-card__price">' + money(job.budget) + "<span>ориентир</span></div></div>" +
        "</div>" +
        '<div class="job-card__body">' +
        '<div class="job-card__specs">' +
        '<span class="spec"><i class="fa-solid fa-snowflake"></i> <strong>' + cargo.label + "</strong></span>" +
        '<span class="spec"><i class="fa-solid fa-weight-hanging"></i> <strong>' + job.weight + " т</strong></span>" +
        '<span class="spec"><i class="fa-solid fa-cube"></i> <strong>' + job.volume + " м³</strong></span>" +
        (job.temp ? '<span class="spec"><i class="fa-solid fa-temperature-low"></i> ' + esc(job.temp) + "</span>" : "") +
        (job.docs || []).map((d) => '<span class="spec"><i class="fa-solid fa-file-lines"></i> ' + esc(d) + "</span>").join("") +
        "</div>" +
        (job.comment ? '<p class="small muted">' + esc(job.comment) + "</p>" : "") +
        "</div>" +
        '<div class="job-card__foot">' +
        '<span class="bid-count"><i class="fa-solid fa-gavel"></i> <b>' + bids.length + "</b> ставок" +
        (best ? ' · лучшая <b>' + money(best) + "</b>" : "") + "</span>" +
        '<span class="spacer"></span>' +
        (myBid
          ? '<span class="my-bid-note"><i class="fa-solid fa-circle-check"></i> Ваша ставка: ' + money(myBid.price) + " · ждёт решения</span>"
          : "") +
        '<div class="bid-form">' +
        '<input class="input" type="number" min="1000" step="500" value="' + myPrice + '" data-bid-input aria-label="Ваша ставка" />' +
        '<button class="btn" data-bid-submit="' + esc(job.id) + '"><i class="fa-solid fa-gavel"></i> ' +
        (myBid ? "Изменить" : "Предложить") + "</button>" +
        "</div></div></article>"
      );
    },

    renderMyBids() {
      const wrap = $("#myBids");
      if (!wrap) return;
      const carrier = this.myCarrier();
      const bids = Data.allBids()
        .filter((b) => b.carrierId === carrier.id)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

      const countEl = $("#myBidsCount");
      if (countEl) countEl.textContent = bids.length;

      if (!bids.length) {
        wrap.innerHTML =
          '<div class="empty"><div class="empty__icon"><i class="fa-solid fa-gavel"></i></div>' +
          "<strong>Ставок пока нет</strong><p>Откройте ленту заявок и предложите цену — заказчик увидит её сразу.</p></div>";
        return;
      }

      const rows = bids
        .map((bid) => {
          const job = Data.job(bid.jobId);
          if (!job) return "";
          const activePrices = Data.bids(job.id)
            .filter((b) => b.status === "active")
            .map((b) => b.price);
          const best = activePrices.length ? Math.min.apply(null, activePrices) : null;

          let label = "Перебита";
          let cls = "pill--lost";
          if (bid.status === "won") {
            label = "Выиграна";
            cls = "pill--won";
          } else if (bid.status === "lost") {
            label = "Проиграна";
            cls = "pill--lost";
          } else if (job.status !== "searching") {
            label = "Закрыта";
            cls = "pill--lost";
          } else if (bid.price === best) {
            label = "Лидирует";
            cls = "pill--won";
          }

          return (
            "<tr>" +
            '<td><div class="carrier-cell__name">' + esc(job.from) + " → " + esc(job.to) +
            '</div><div class="carrier-cell__sub"><span>' + esc(job.id) + "</span><span>" +
            (Data.CARGO[job.cargo] || {}).short + "</span></div></td>" +
            '<td class="price-cell">' + money(bid.price) + "</td>" +
            "<td>" + (best ? money(best) : "—") + "</td>" +
            '<td><span class="pill ' + cls + '">' + label + "</span></td>" +
            "<td>" + dateShort(bid.createdAt) + "</td>" +
            "</tr>"
          );
        })
        .join("");

      wrap.innerHTML =
        '<div class="bids-wrap" style="border-top:0"><table class="bids-table"><thead><tr>' +
        "<th>Заявка</th><th>Моя ставка</th><th>Лучшая</th><th>Статус</th><th>Дата</th>" +
        "</tr></thead><tbody>" + rows + "</tbody></table></div>";
    },

    renderCharts() {
      const dirEl = document.getElementById("chartDirections");
      const dynEl = document.getElementById("chartDynamics");
      const a = Data.ANALYTICS;

      if (dirEl) {
        chart(dirEl, {
          color: ["#2F80ED"],
          grid: { left: 6, right: 18, top: 10, bottom: 4, containLabel: true },
          tooltip: {
            trigger: "axis",
            axisPointer: { type: "shadow" },
            backgroundColor: "#081B2C",
            borderWidth: 0,
            textStyle: { color: "#fff", fontSize: 12 },
            valueFormatter: (v) => money(v),
          },
          xAxis: {
            type: "value",
            splitLine: { lineStyle: { color: "#EEF2F7" } },
            axisLabel: Object.assign({}, axisLabel, { formatter: (v) => Math.round(v / 1000) + "к" }),
          },
          yAxis: {
            type: "category",
            data: a.carrierDirections.map((d) => d.label),
            axisLine: { show: false },
            axisTick: { show: false },
            axisLabel: { color: "#5C7086", fontSize: 11 },
          },
          series: [
            {
              type: "bar",
              data: a.carrierDirections.map((d) => d.value),
              barWidth: "52%",
              itemStyle: {
                borderRadius: [0, 6, 6, 0],
                color: barGradient("#2F80ED", "#8BBCFF"),
              },
            },
          ],
        });
      }

      if (dynEl) {
        chart(dynEl, {
          color: ["#FF6B2C", "#2F80ED"],
          grid: { left: 6, right: 12, top: 34, bottom: 4, containLabel: true },
          tooltip: {
            trigger: "axis",
            backgroundColor: "#081B2C",
            borderWidth: 0,
            textStyle: { color: "#fff", fontSize: 12 },
            valueFormatter: (v) => v + " ₽/км",
          },
          legend: {
            top: 0,
            right: 0,
            icon: "roundRect",
            itemWidth: 10,
            itemHeight: 6,
            textStyle: { color: "#5C7086", fontSize: 11 },
          },
          xAxis: {
            type: "category",
            boundaryGap: false,
            data: a.rateDynamics.labels,
            axisLine: axisLine,
            axisTick: { show: false },
            axisLabel: axisLabel,
          },
          yAxis: {
            type: "value",
            splitLine: { lineStyle: { color: "#EEF2F7" } },
            axisLabel: Object.assign({}, axisLabel, { formatter: "{value}" }),
          },
          series: [
            {
              name: "Реф",
              type: "line",
              smooth: true,
              symbolSize: 6,
              data: a.rateDynamics.ref,
              lineStyle: { width: 2.5 },
              areaStyle: {
                color: {
                  type: "linear",
                  x: 0, y: 0, x2: 0, y2: 1,
                  colorStops: [
                    { offset: 0, color: "rgba(255,107,44,.22)" },
                    { offset: 1, color: "rgba(255,107,44,0)" },
                  ],
                },
              },
            },
            {
              name: "Тент",
              type: "line",
              smooth: true,
              symbolSize: 6,
              data: a.rateDynamics.tent,
              lineStyle: { width: 2.5 },
            },
          ],
        });
      }
    },
  };

  /* ---------------------------------------------------------------- boot */

  const GK = {
    esc,
    money,
    moneyShort,
    dateShort,
    dateFull,
    timeAgo,
    stars,
    ratingInline,
    cargoTile,
    statusPill,
    badgeList,
    docBadges,
    initials,
    toast,
    openModal,
    closeModal,
    confirmDialog,
    setError,
    clearError,
    validateInput,
    validateForm,
    chart,
    initTabs,
    axisLabel,
    axisLine,
    barGradient,
    routeRegions,
    onStoreChange,
    emitStoreChange,
    renderChrome,
    todayISO,
  };

  global.GK = GK;
  global.CustomerPage = CustomerPage;
  global.CarrierPage = CarrierPage;

  document.addEventListener("DOMContentLoaded", () => {
    const page = document.body.dataset.page;
    const pageRole = { customer: "customer", carrier: "carrier", driver: "driver", waybills: "carrier" }[page];
    if (pageRole && Auth.get().role !== pageRole) Auth.setRole(pageRole);

    initCommon();
    initTabs();
    if (page === "landing") Landing.init();
    if (page === "customer") CustomerPage.init();
    if (page === "carrier") CarrierPage.init();
    if (page === "profile" && global.ProfilePage) global.ProfilePage.init();
    if (page === "driver" && global.DriverPage) global.DriverPage.init();
    if (page === "waybills" && global.WaybillsPage) global.WaybillsPage.init();
  });
})(window);
