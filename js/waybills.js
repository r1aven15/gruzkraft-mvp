(function (global) {
  "use strict";

  const $ = (selector, root) => (root || document).querySelector(selector);
  const $$ = (selector, root) => Array.from((root || document).querySelectorAll(selector));
  const esc = GK.esc;
  const dateShort = GK.dateShort;
  const toast = GK.toast;
  const openModal = GK.openModal;
  const closeModal = GK.closeModal;
  const setError = GK.setError;
  const clearError = GK.clearError;

  const CARRIER_ID = "k1";
  const state = { status: "all", query: "", editId: null, detailId: null, closeId: null };

  const statusInfo = (key) => Data.WAYBILL_STATUS[key] || Data.WAYBILL_STATUS.draft;

  function pill(status) {
    const info = statusInfo(status);
    return '<span class="pill ' + info.pill + '">' + esc(info.label) + "</span>";
  }

  function fmtDateTime(value) {
    if (!value) return "—";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return esc(value);
    return date.toLocaleString("ru-RU", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  function carrier() {
    return Data.carrier(CARRIER_ID) || { name: "Перевозчик", inn: "", city: "", phone: "", fleet: [] };
  }

  function list() {
    return Data.waybills(CARRIER_ID);
  }

  function jobOf(waybill) {
    return waybill ? Data.job(waybill.jobId) : null;
  }

  function checkBadge(ok, label, warnLabel) {
    return (
      '<span class="wb-check ' + (ok ? "is-ok" : "is-warn") + '">' +
      '<i class="fa-solid ' + (ok ? "fa-circle-check" : "fa-circle-exclamation") + '"></i>' +
      esc(ok ? label : warnLabel || label) +
      "</span>"
    );
  }

  function cardHtml(waybill) {
    const job = jobOf(waybill);
    const driver = waybill.driver || {};
    const vehicle = waybill.vehicle || {};
    const sent = waybill.gis && waybill.gis.sent;
    return (
      '<article class="waybill-card" data-wb-id="' + esc(waybill.id) + '">' +
      '<div class="waybill-card__top"><div class="waybill-card__number">' +
      '<span class="mono">№ ' + esc(waybill.number) + "</span>" +
      pill(waybill.status) +
      '<span class="waybill-card__job">' + esc(waybill.jobId) + "</span>" +
      "</div>" +
      '<span class="waybill-card__mode"><i class="fa-solid ' + (waybill.mode === "electronic" ? "fa-cloud" : "fa-print") + '"></i> ' +
      (waybill.mode === "electronic" ? "ЭПЛ" : "Бумажный") +
      "</span></div>" +
      '<div class="waybill-card__route"><strong>' + esc(waybill.from) + " → " + esc(waybill.to) + "</strong>" +
      "<span>" + dateShort(waybill.dateFrom) + (waybill.dateTo !== waybill.dateFrom ? " — " + dateShort(waybill.dateTo) : "") + "</span></div>" +
      '<div class="waybill-card__meta">' +
      '<span><i class="fa-solid fa-user"></i>' + esc(driver.name || "Водитель не указан") + "</span>" +
      '<span><i class="fa-solid fa-truck"></i>' + esc(vehicle.model || "ТС не выбрано") + (vehicle.plate ? " · " + esc(vehicle.plate) : "") + "</span>" +
      (job ? '<span><i class="fa-solid fa-boxes-stacked"></i>' + esc((Data.CARGO[job.cargo] || {}).short || "") + ", " + esc(job.weight) + " т</span>" : "") +
      "</div>" +
      '<div class="waybill-card__checks">' +
      checkBadge(waybill.med && waybill.med.passed, "Медосмотр", "Нет медосмотра") +
      checkBadge(waybill.tech && waybill.tech.passed, "Техконтроль", "Нет техконтроля") +
      checkBadge(waybill.released, "Выпуск разрешён", "Не выпущен") +
      (waybill.mode === "electronic"
        ? checkBadge(sent, "В ГИС ЭПД", "Не отправлен")
        : '<span class="wb-check is-neutral"><i class="fa-solid fa-print"></i>Бумажный носитель</span>') +
      "</div>" +
      '<div class="waybill-card__actions">' +
      (waybill.status === "draft"
        ? '<button class="btn btn--ghost btn--sm" data-wb-action="edit" data-wb-id="' + esc(waybill.id) + '"><i class="fa-solid fa-pen"></i> Заполнить</button>' +
          '<button class="btn btn--sm" data-wb-action="issue" data-wb-id="' + esc(waybill.id) + '"><i class="fa-solid fa-road"></i> Выпустить</button>'
        : "") +
      (waybill.status === "issued"
        ? (waybill.mode === "electronic" && !sent
            ? '<button class="btn btn--ghost btn--sm" data-wb-action="gis" data-wb-id="' + esc(waybill.id) + '"><i class="fa-solid fa-cloud-arrow-up"></i> В ГИС ЭПД</button>'
            : "") +
          '<button class="btn btn--ghost btn--sm" data-wb-action="close" data-wb-id="' + esc(waybill.id) + '"><i class="fa-solid fa-flag-checkered"></i> Закрыть рейс</button>'
        : "") +
      '<button class="btn btn--ghost btn--sm" data-wb-action="open" data-wb-id="' + esc(waybill.id) + '"><i class="fa-solid fa-eye"></i> Открыть</button>' +
      '<button class="btn btn--ghost btn--sm" data-wb-action="print" data-wb-id="' + esc(waybill.id) + '"><i class="fa-solid fa-print"></i> Печать</button>' +
      "</div></article>"
    );
  }

  function render() {
    const all = list();
    const counts = {
      draft: all.filter((w) => w.status === "draft").length,
      issued: all.filter((w) => w.status === "issued").length,
      closed: all.filter((w) => w.status === "closed").length,
      sent: all.filter((w) => w.gis && w.gis.sent).length,
    };
    $("#wbKpiDraft").textContent = counts.draft;
    $("#wbKpiIssued").textContent = counts.issued;
    $("#wbKpiClosed").textContent = counts.closed;
    $("#wbKpiSent").textContent = counts.sent;
    $("#wbCountAll").textContent = all.length;

    const query = state.query.trim().toLowerCase();
    const order = { draft: 0, issued: 1, closed: 2 };
    const rows = all
      .filter((w) => state.status === "all" || w.status === state.status)
      .filter((w) => {
        if (!query) return true;
        return [w.number, w.jobId, w.from, w.to, w.route, w.driver && w.driver.name, w.vehicle && w.vehicle.plate]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(query);
      })
      .sort((a, b) => (order[a.status] - order[b.status]) || (new Date(b.createdAt) - new Date(a.createdAt)));

    $$("[data-wb-filter]").forEach((button) => {
      button.classList.toggle("is-active", button.dataset.wbFilter === state.status);
    });

    const listEl = $("#waybillList");
    if (!rows.length) {
      listEl.innerHTML =
        '<div class="empty-state"><div class="empty-state__icon"><i class="fa-solid fa-file-circle-plus"></i></div>' +
        "<h3>Путевых листов пока нет</h3>" +
        "<p>Создайте документ для рейса в работе: медосмотр и техконтроль обязательны перед выпуском.</p>" +
        '<button class="btn" data-wb-action="create"><i class="fa-solid fa-plus"></i> Создать путевой лист</button></div>';
      return;
    }
    listEl.innerHTML = rows.map(cardHtml).join("");
    if (GK.renderChrome) GK.renderChrome();
  }

  /* --------------------------------------------------------------- form */

  function clearFormErrors() {
    $$("#waybillForm .form-field").forEach((field) => {
      field.classList.remove("has-error");
      const error = field.querySelector(".form-error");
      if (error) error.textContent = "";
    });
  }

  function availableJobs(currentId) {
    const bids = Data.allBids();
    const jobs = Data.jobs().filter((job) => {
      const winner = bids.find((bid) => bid.id === job.selectedBidId);
      return job.status === "in_work" && winner && winner.carrierId === CARRIER_ID;
    });
    const current = currentId ? Data.job(currentId) : null;
    if (current && !jobs.some((job) => job.id === current.id)) jobs.unshift(current);
    const busy = new Set(
      list()
        .filter((w) => w.status !== "closed" && w.id !== state.editId)
        .map((w) => w.jobId)
    );
    const free = jobs.filter((job) => !busy.has(job.id));
    return free.length ? free : jobs;
  }

  function populateJobs(selectedId) {
    const select = $("#wbJob");
    const jobs = availableJobs(selectedId);
    select.innerHTML =
      '<option value="">Выберите рейс</option>' +
      jobs
        .map(
          (job) =>
            '<option value="' + esc(job.id) + '">' + esc(job.id) + " · " + esc(job.from) + " → " + esc(job.to) +
            " · " + esc(dateShort(job.date)) + "</option>"
        )
        .join("");
    if (selectedId) select.value = selectedId;
  }

  function vehicleOptions(selected) {
    const fleet = carrier().fleet || [];
    const options = fleet.map((item) => ({
      value: item.model + "||" + item.plate,
      model: item.model,
      plate: item.plate,
      label: item.model + " · " + item.plate,
    }));
    if (selected && selected.model && !options.some((item) => item.plate === selected.plate)) {
      options.unshift({
        value: selected.model + "||" + selected.plate,
        model: selected.model,
        plate: selected.plate,
        label: selected.model + " · " + selected.plate,
      });
    }
    return options;
  }

  function populateVehicles(selected) {
    const select = $("#wbVehicle");
    select.innerHTML =
      '<option value="">Выберите транспорт</option>' +
      vehicleOptions(selected)
        .map((item) => '<option value="' + esc(item.value) + '">' + esc(item.label) + "</option>")
        .join("");
    if (selected && selected.model) select.value = selected.model + "||" + selected.plate;
  }

  function fillFromJob(job) {
    if (!job) return;
    $("#wbDateFrom").value = job.date || "";
    $("#wbDateTo").value = job.date || "";
    $("#wbTripType").value = Number(job.distanceKm) > 900 ? "route" : "daily";
    $("#wbDriver").value = (job.driver && job.driver.name) || "";
    $("#wbLicense").value = (job.driver && job.driver.license) || "";
    $("#wbSnils").value = (job.driver && job.driver.snils) || "";
    const plate = job.driver && job.driver.plate;
    if (plate) {
      const vehicle = (carrier().fleet || []).find((item) => item.plate === plate);
      if (vehicle) $("#wbVehicle").value = vehicle.model + "||" + vehicle.plate;
    }
  }

  function openForm(waybill) {
    state.editId = waybill ? waybill.id : null;
    const form = $("#waybillForm");
    form.reset();
    clearFormErrors();
    $("#waybillModalTitle").textContent = waybill ? "Редактировать путевой лист" : "Новый путевой лист";
    populateJobs(waybill ? waybill.jobId : "");
    populateVehicles(waybill ? waybill.vehicle : null);

    if (waybill) {
      $("#wbTripType").value = waybill.tripType || "daily";
      $("#wbDateFrom").value = waybill.dateFrom || "";
      $("#wbDateTo").value = waybill.dateTo || "";
      $("#wbOdo").value = waybill.odometerStart == null ? "" : waybill.odometerStart;
      $("#wbFuel").value = waybill.fuelStart == null ? "" : waybill.fuelStart;
      $("#wbDriver").value = (waybill.driver && waybill.driver.name) || "";
      $("#wbLicense").value = (waybill.driver && waybill.driver.license) || "";
      $("#wbSnils").value = (waybill.driver && waybill.driver.snils) || "";
      $("#wbMed").checked = !!(waybill.med && waybill.med.passed);
      $("#wbMedBy").value = (waybill.med && waybill.med.by) || "";
      $("#wbTech").checked = !!(waybill.tech && waybill.tech.passed);
      $("#wbTechBy").value = (waybill.tech && waybill.tech.by) || "";
      $("#wbMode").value = waybill.mode || "electronic";
      $("#wbOperator").value = (waybill.gis && waybill.gis.operator) || "Оператор ИС ЭПД (демо)";
    } else {
      const jobs = availableJobs();
      if (jobs.length) {
        $("#wbJob").value = jobs[0].id;
        fillFromJob(jobs[0]);
      }
      $("#wbMode").value = "electronic";
    }
    openModal("waybillModal");
  }

  function selectedVehicle() {
    const option = $("#wbVehicle").selectedOptions[0];
    if (!option || !option.value) return { model: "", plate: "", trailer: "" };
    const parts = option.value.split("||");
    return { model: parts[0] || "", plate: parts[1] || "", trailer: "" };
  }

  function readForm() {
    const job = Data.job($("#wbJob").value);
    const vehicle = selectedVehicle();
    const medPassed = $("#wbMed").checked;
    const techPassed = $("#wbTech").checked;
    const mode = $("#wbMode").value;
    const existing = state.editId ? Data.waybill(state.editId) : null;
    return {
      id: existing ? existing.id : "PL-" + Date.now(),
      number: existing ? existing.number : Data.nextWaybillNumber(),
      carrierId: CARRIER_ID,
      jobId: job ? job.id : "",
      status: existing ? existing.status : "draft",
      mode: mode,
      form: "4-С",
      tripType: $("#wbTripType").value,
      dateFrom: $("#wbDateFrom").value,
      dateTo: $("#wbDateTo").value,
      route: job ? job.from + " — " + job.to : "",
      from: job ? job.from : "",
      to: job ? job.to : "",
      vehicle: vehicle,
      driver: {
        name: $("#wbDriver").value.trim(),
        license: $("#wbLicense").value.trim(),
        snils: $("#wbSnils").value.trim(),
      },
      odometerStart: $("#wbOdo").value === "" ? null : Number($("#wbOdo").value),
      odometerEnd: existing ? existing.odometerEnd : null,
      fuelStart: $("#wbFuel").value === "" ? null : Number($("#wbFuel").value),
      fuelEnd: existing ? existing.fuelEnd : null,
      med: {
        passed: medPassed,
        at: medPassed ? (existing && existing.med && existing.med.at) || new Date().toISOString() : "",
        by: medPassed ? $("#wbMedBy").value.trim() : "",
      },
      tech: {
        passed: techPassed,
        at: techPassed ? (existing && existing.tech && existing.tech.at) || new Date().toISOString() : "",
        by: techPassed ? $("#wbTechBy").value.trim() : "",
      },
      released: existing ? existing.released : false,
      releasedAt: existing ? existing.releasedAt : null,
      releasedBy: existing ? existing.releasedBy : "",
      gis: existing ? existing.gis : { sent: false, operator: "", sentAt: null, id: "" },
      createdAt: existing ? existing.createdAt : new Date().toISOString(),
    };
  }

  function validateForIssue(waybill) {
    let ok = true;
    if (!waybill.driver.name) {
      setError($("#wbDriver"), "Укажите ФИО водителя");
      ok = false;
    }
    if (!/^\d{2}\s?\d{2}\s?\d{6}$/.test(waybill.driver.license)) {
      setError($("#wbLicense"), "Формат: 24 20 774512");
      ok = false;
    }
    if (!/^\d{3}-\d{3}-\d{3}\s?\d{2}$/.test(waybill.driver.snils)) {
      setError($("#wbSnils"), "Формат: 654-321-987 00");
      ok = false;
    }
    if (!waybill.odometerStart || waybill.odometerStart <= 0) {
      setError($("#wbOdo"), "Укажите показания одометра");
      ok = false;
    }
    if (!waybill.med.passed || !waybill.med.by) {
      toast("Нужен предрейсовый медосмотр и подпись медработника", { title: "Выпуск запрещён", type: "error" });
      ok = false;
    }
    if (!waybill.tech.passed || !waybill.tech.by) {
      toast("Нужен техконтроль и подпись механика", { title: "Выпуск запрещён", type: "error" });
      ok = false;
    }
    return ok;
  }

  function saveForm(issue) {
    clearFormErrors();
    const job = Data.job($("#wbJob").value);
    if (!job) {
      setError($("#wbJob"), "Выберите рейс");
      toast("Сначала выберите рейс в работе", { title: "Проверьте поля", type: "error" });
      return;
    }
    if (!$("#wbDateFrom").value) setError($("#wbDateFrom"), "Укажите дату начала");
    if (!$("#wbDateTo").value) setError($("#wbDateTo"), "Укажите дату окончания");
    if ($("#wbDateFrom").value && $("#wbDateTo").value && $("#wbDateTo").value < $("#wbDateFrom").value) {
      setError($("#wbDateTo"), "Дата окончания раньше начала");
    }
    if ($$("#waybillForm .has-error").length) {
      toast("Проверьте даты и обязательные поля", { title: "Не сохранено", type: "error" });
      return;
    }

    const waybill = readForm();
    if (issue) {
      if (!validateForIssue(waybill)) return;
      waybill.status = "issued";
      waybill.released = true;
      waybill.releasedAt = waybill.releasedAt || new Date().toISOString();
      waybill.releasedBy = waybill.tech.by || "Диспетчер";
    }
    if (waybill.mode === "paper") {
      waybill.gis = { sent: false, operator: "", sentAt: null, id: "" };
    } else if (issue) {
      waybill.gis = { sent: false, operator: $("#wbOperator").value, sentAt: null, id: "" };
    }

    if (state.editId) Data.updateWaybill(state.editId, waybill);
    else Data.addWaybill(waybill);
    state.editId = null;
    closeModal("waybillModal");
    render();
    toast(
      issue
        ? "Путевой лист № " + waybill.number + " выпущен. Можно передавать водителю."
        : "Путевой лист № " + waybill.number + " сохранён как черновик.",
      { title: issue ? "Выпуск разрешён" : "Черновик сохранён" }
    );
  }

  /* ------------------------------------------------------------- actions */

  function issueWaybill(id) {
    const waybill = Data.waybill(id);
    if (!waybill) return;
    if (!(waybill.med && waybill.med.passed) || !(waybill.tech && waybill.tech.passed) || !waybill.odometerStart) {
      toast("Откройте «Заполнить», добавьте медосмотр, техконтроль и одометр.", {
        title: "Выпуск пока невозможен",
        type: "error",
      });
      openForm(waybill);
      return;
    }
    if (!validateForIssue(waybill)) {
      openForm(waybill);
      return;
    }
    Data.updateWaybill(id, {
      status: "issued",
      released: true,
      releasedAt: waybill.releasedAt || new Date().toISOString(),
      releasedBy: waybill.tech.by || "Диспетчер",
      gis: waybill.mode === "electronic" ? waybill.gis : { sent: false, operator: "", sentAt: null, id: "" },
    });
    render();
    toast("Путевой лист № " + waybill.number + " выпущен на линию.", { title: "Готов к рейсу" });
  }

  function sendGis(id) {
    const waybill = Data.waybill(id);
    if (!waybill) return;
    if (waybill.mode !== "electronic") {
      toast("Бумажный путевой лист не передаётся в ГИС ЭПД.", { title: "Не требуется", type: "info" });
      return;
    }
    if (waybill.status === "draft") {
      toast("Сначала выпустите путевой лист.", { title: "Документ не выпущен", type: "error" });
      return;
    }
    Data.updateWaybill(id, {
      gis: {
        sent: true,
        operator: waybill.gis.operator || "Оператор ИС ЭПД (демо)",
        sentAt: new Date().toISOString(),
        id: "EPD-PL-" + waybill.number,
      },
    });
    render();
    if (state.detailId === id) showDetail(id);
    toast("Демо: документ передан оператору ИС ЭПД и отмечен как отправленный.", {
      title: "ГИС ЭПД",
      type: "info",
    });
  }

  function openClose(id) {
    const waybill = Data.waybill(id);
    if (!waybill) return;
    state.closeId = id;
    const job = jobOf(waybill);
    $("#wbOdoEnd").value = waybill.odometerStart && job ? waybill.odometerStart + Number(job.distanceKm || 0) : "";
    $("#wbFuelEnd").value = waybill.fuelStart ? waybill.fuelStart : "";
    closeError("#wbOdoEnd");
    openModal("waybillCloseModal");
  }

  function closeError(selector) {
    const input = $(selector);
    if (input) clearError(input);
  }

  function closeWaybill(event) {
    event.preventDefault();
    const waybill = Data.waybill(state.closeId);
    if (!waybill) return;
    const odometerEnd = Number($("#wbOdoEnd").value);
    const fuelEnd = $("#wbFuelEnd").value === "" ? null : Number($("#wbFuelEnd").value);
    if (!odometerEnd || odometerEnd <= Number(waybill.odometerStart || 0)) {
      setError($("#wbOdoEnd"), "Одометр на возвращении должен быть больше выезда");
      toast("Проверьте показания одометра", { title: "Не закрыто", type: "error" });
      return;
    }
    Data.updateWaybill(waybill.id, { status: "closed", odometerEnd: odometerEnd, fuelEnd: fuelEnd });
    state.closeId = null;
    closeModal("waybillCloseModal");
    if (state.detailId) closeModal("waybillDetailModal");
    render();
    toast("Путевой лист № " + waybill.number + " закрыт. Пробег: " + (odometerEnd - waybill.odometerStart) + " км.", {
      title: "Рейс завершён",
    });
  }

  function detailRow(label, value) {
    return '<div class="waybill-detail__row"><span>' + esc(label) + "</span><strong>" + value + "</strong></div>";
  }

  function showDetail(id) {
    const waybill = Data.waybill(id);
    if (!waybill) return;
    state.detailId = id;
    const job = jobOf(waybill);
    const driver = waybill.driver || {};
    const vehicle = waybill.vehicle || {};
    const gis = waybill.gis || {};
    $("#waybillDetailTitle").textContent = "Путевой лист № " + waybill.number;
    $("#waybillDetailSubtitle").textContent = "Форма " + waybill.form + " · " + (waybill.mode === "electronic" ? "электронный" : "бумажный") + " · " + waybill.jobId;
    $("#waybillDetailBody").innerHTML =
      '<div class="waybill-detail__hero">' +
      '<div><span class="waybill-detail__status">' + pill(waybill.status) + "</span>" +
      '<div class="waybill-detail__route">' + esc(waybill.from) + " → " + esc(waybill.to) + "</div>" +
      "<p>" + dateShort(waybill.dateFrom) + (waybill.dateTo !== waybill.dateFrom ? " — " + dateShort(waybill.dateTo) : "") + " · " + esc(waybill.tripType === "route" ? "маршрутный" : "сменный") + "</p></div>" +
      '<div class="waybill-detail__qr"><i class="fa-solid fa-qrcode"></i><span>QR ГИС ЭПД</span><small>' + (gis.sent ? "демо-код" : "после отправки") + "</small></div>" +
      "</div>" +
      '<div class="waybill-detail__grid">' +
      '<section class="waybill-detail__card"><h4>Рейс и груз</h4>' +
      detailRow("Заявка", esc(waybill.jobId)) +
      (job ? detailRow("Груз", esc((Data.CARGO[job.cargo] || {}).label || "")) + detailRow("Вес / объём", esc(job.weight) + " т / " + esc(job.volume) + " м³") : "") +
      detailRow("Маршрут", esc(waybill.route || "—")) +
      "</section>" +
      '<section class="waybill-detail__card"><h4>Транспорт</h4>' +
      detailRow("Модель", esc(vehicle.model || "—")) +
      detailRow("Госномер", esc(vehicle.plate || "—")) +
      detailRow("Прицеп", esc(vehicle.trailer || "—")) +
      detailRow("Пробег", waybill.odometerStart == null ? "—" : esc(waybill.odometerStart) + (waybill.odometerEnd ? " → " + esc(waybill.odometerEnd) + " км" : " км")) +
      "</section>" +
      '<section class="waybill-detail__card"><h4>Водитель</h4>' +
      detailRow("ФИО", esc(driver.name || "—")) +
      detailRow("ВУ", esc(driver.license || "—")) +
      detailRow("СНИЛС", esc(driver.snils || "—")) +
      "</section>" +
      '<section class="waybill-detail__card"><h4>Контроль</h4>' +
      detailRow("Медосмотр", waybill.med && waybill.med.passed ? "Пройден · " + esc(waybill.med.by || "") : "Не пройден") +
      detailRow("Техконтроль", waybill.tech && waybill.tech.passed ? "Пройден · " + esc(waybill.tech.by || "") : "Не пройден") +
      detailRow("Выпуск", waybill.released ? "Разрешён · " + fmtDateTime(waybill.releasedAt) : "Не разрешён") +
      "</section>" +
      '<section class="waybill-detail__card"><h4>ГИС ЭПД</h4>' +
      detailRow("Формат", waybill.mode === "electronic" ? "Электронный (ЭПЛ)" : "Бумажный") +
      detailRow("Статус", gis.sent ? "Отправлен" : waybill.mode === "electronic" ? "Не отправлен" : "Не требуется") +
      detailRow("Оператор", esc(gis.operator || "—")) +
      detailRow("Идентификатор", esc(gis.id || "—")) +
      "</section>" +
      "</div>" +
      '<div class="waybill-detail__note"><i class="fa-solid fa-circle-info"></i><span>Демо-документ. Юридически значимый ЭПЛ формируется только через аккредитованного оператора ИС ЭПД и подписывается УКЭП/УНЭП.</span></div>';

    let actions = "";
    if (waybill.status === "draft") {
      actions =
        '<button class="btn btn--ghost" data-wb-action="edit" data-wb-id="' + esc(waybill.id) + '"><i class="fa-solid fa-pen"></i> Заполнить</button>' +
        '<button class="btn" data-wb-action="issue" data-wb-id="' + esc(waybill.id) + '"><i class="fa-solid fa-road"></i> Выпустить</button>';
    } else if (waybill.status === "issued") {
      actions =
        (waybill.mode === "electronic" && !gis.sent
          ? '<button class="btn btn--ghost" data-wb-action="gis" data-wb-id="' + esc(waybill.id) + '"><i class="fa-solid fa-cloud-arrow-up"></i> В ГИС ЭПД</button>'
          : "") +
        '<button class="btn" data-wb-action="close" data-wb-id="' + esc(waybill.id) + '"><i class="fa-solid fa-flag-checkered"></i> Закрыть рейс</button>';
    }
    actions +=
      '<button class="btn btn--ghost" data-wb-action="print" data-wb-id="' + esc(waybill.id) + '"><i class="fa-solid fa-print"></i> Печать</button>';
    $("#waybillDetailFoot").innerHTML = actions;
    openModal("waybillDetailModal");
  }

  /* --------------------------------------------------------------- print */

  function printWaybill(id) {
    const waybill = Data.waybill(id);
    if (!waybill) return;
    const job = jobOf(waybill);
    const org = carrier();
    const driver = waybill.driver || {};
    const vehicle = waybill.vehicle || {};
    $("#printArea").innerHTML =
      '<div class="wb-print__head"><div><strong>' + esc(org.name) + "</strong><br>ИНН " + esc(org.inn) + " · " + esc(org.city) + " · " + esc(org.phone) + "</div>" +
      "<div class=\"wb-print__title\">ПУТЕВОЙ ЛИСТ № " + esc(waybill.number) + "<br><small>форма " + esc(waybill.form) + " · " + (waybill.mode === "electronic" ? "электронный" : "бумажный") + "</small></div></div>" +
      '<div class="wb-print__meta">Срок действия: ' + esc(dateShort(waybill.dateFrom)) + " — " + esc(dateShort(waybill.dateTo)) + " · " + esc(waybill.route) + "</div>" +
      '<table class="wb-print__table"><tr><th>Транспортное средство</th><td>' + esc(vehicle.model) + ", " + esc(vehicle.plate) + (vehicle.trailer ? ", прицеп " + esc(vehicle.trailer) : "") + "</td></tr>" +
      "<tr><th>Водитель</th><td>" + esc(driver.name) + " · ВУ " + esc(driver.license) + " · СНИЛС " + esc(driver.snils) + "</td></tr>" +
      "<tr><th>Заявка / груз</th><td>" + esc(waybill.jobId) + (job ? " · " + esc((Data.CARGO[job.cargo] || {}).label || "") + " · " + esc(job.weight) + " т / " + esc(job.volume) + " м³" : "") + "</td></tr>" +
      "<tr><th>Одометр</th><td>Выезд: " + esc(waybill.odometerStart == null ? "—" : waybill.odometerStart) + " км; возвращение: " + esc(waybill.odometerEnd == null ? "—" : waybill.odometerEnd) + " км</td></tr>" +
      "<tr><th>Топливо</th><td>Выезд: " + esc(waybill.fuelStart == null ? "—" : waybill.fuelStart) + " л; возвращение: " + esc(waybill.fuelEnd == null ? "—" : waybill.fuelEnd) + " л</td></tr>" +
      "<tr><th>Медосмотр</th><td>" + (waybill.med && waybill.med.passed ? "Пройден · " + esc(waybill.med.by) : "Не пройден") + "</td></tr>" +
      "<tr><th>Техконтроль</th><td>" + (waybill.tech && waybill.tech.passed ? "Пройден · " + esc(waybill.tech.by) : "Не пройден") + "</td></tr>" +
      "<tr><th>Выпуск на линию</th><td>" + (waybill.released ? "Разрешён · " + esc(waybill.releasedBy) : "Не разрешён") + "</td></tr></table>" +
      '<div class="wb-print__signatures"><div>Водитель ____________ / ' + esc(driver.name) + "</div><div>Механик ____________ / " + esc((waybill.tech && waybill.tech.by) || "") + "</div><div>Медработник ____________ / " + esc((waybill.med && waybill.med.by) || "") + "</div></div>" +
      '<div class="wb-print__foot">ДЕМО · Не является юридически значимым электронным путевым листом. Для реальной перевозки используйте аккредитованного оператора ИС ЭПД.</div>';
    setTimeout(() => global.print(), 80);
  }

  /* ---------------------------------------------------------------- init */

  function bind() {
    $$("[data-wb-filter]").forEach((button) => {
      button.addEventListener("click", () => {
        state.status = button.dataset.wbFilter;
        render();
      });
    });

    const search = $("#waybillSearch");
    if (search) {
      search.addEventListener("input", () => {
        state.query = search.value;
        render();
      });
    }

    document.addEventListener("click", (event) => {
      const trigger = event.target.closest('[data-modal-open="waybillModal"]');
      if (trigger) openForm();
    });

    $("#wbJob").addEventListener("change", () => {
      const job = Data.job($("#wbJob").value);
      if (job) fillFromJob(job);
    });

    $("#wbSaveDraft").addEventListener("click", () => saveForm(false));
    $("#waybillForm").addEventListener("submit", (event) => {
      event.preventDefault();
      saveForm(true);
    });

    $("#waybillCloseForm").addEventListener("submit", closeWaybill);

    $("#waybillList").addEventListener("click", (event) => {
      const button = event.target.closest("[data-wb-action]");
      if (!button) return;
      const action = button.dataset.wbAction;
      const id = button.dataset.wbId;
      if (action === "create") return openForm();
      if (action === "open") return showDetail(id);
      if (action === "edit") return openForm(Data.waybill(id));
      if (action === "issue") return issueWaybill(id);
      if (action === "close") return openClose(id);
      if (action === "gis") return sendGis(id);
      if (action === "print") return printWaybill(id);
    });

    $("#waybillDetailFoot").addEventListener("click", (event) => {
      const button = event.target.closest("[data-wb-action]");
      if (!button) return;
      const action = button.dataset.wbAction;
      const id = button.dataset.wbId;
      if (action === "edit") {
        closeModal("waybillDetailModal");
        openForm(Data.waybill(id));
      }
      if (action === "issue") issueWaybill(id);
      if (action === "close") openClose(id);
      if (action === "gis") sendGis(id);
      if (action === "print") printWaybill(id);
    });
  }

  const WaybillsPage = {
    init() {
      bind();
      render();
      GK.onStoreChange(render);
    },
  };

  global.WaybillsPage = WaybillsPage;
})(window);
