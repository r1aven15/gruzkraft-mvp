/* ==========================================================================
   ГрузКрафт — auth & validation (MVP)
   Mock session in localStorage + real INN checksum / phone validation.
   ========================================================================== */
(function (global) {
  "use strict";

  const SESSION_KEY = "gruzkraft.session.v1";

  const DEMO_USERS = {
    customer: {
      role: "customer",
      roleLabel: "Заказчик",
      name: "Анна Ветрова",
      company: "ООО «СибирьАгро»",
      inn: "2465001120",
      phone: "+7 391 205-44-10",
      email: "vetrova@sibagro.ru",
      carrierId: null,
      jobId: null,
    },
    carrier: {
      role: "carrier",
      roleLabel: "Перевозчик",
      name: "Дмитрий Орлов",
      company: "ООО «ЕнисейРефТранс»",
      inn: "2463123451",
      phone: "+7 391 222-18-90",
      email: "orlov@eniseyref.ru",
      carrierId: "k1",
      jobId: null,
    },
    driver: {
      role: "driver",
      roleLabel: "Водитель",
      name: "Сергей Кузнецов",
      company: "ООО «ЕнисейРефТранс»",
      inn: "2463123451",
      phone: "+7 913 555-21-40",
      email: "driver@eniseyref.ru",
      carrierId: "k1",
      jobId: "J-2403",
    },
  };

  const ROLE_PAGES = {
    customer: "dashboard-customer.html",
    carrier: "dashboard-carrier.html",
    driver: "driver.html",
  };

  function get() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.role) return parsed;
      }
    } catch (err) {
      console.warn("[ГрузКрафт] Не удалось прочитать сессию:", err);
    }
    return Object.assign({}, DEMO_USERS.customer, { demo: true });
  }

  function set(user) {
    const payload = Object.assign({}, user, { loggedAt: new Date().toISOString() });
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify(payload));
    } catch (err) {
      console.warn("[ГрузКрафт] Не удалось сохранить сессию:", err);
    }
    return payload;
  }

  function logout() {
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch (err) {
      console.warn("[ГрузКрафт] Не удалось очистить сессию:", err);
    }
  }

  function setRole(role) {
    if (!DEMO_USERS[role]) return get();
    const current = get();
    if (current.role === role) return current;
    const next = Object.assign({}, DEMO_USERS[role], { demo: true });
    return set(next);
  }

  function login(fields) {
    const role = fields.role || "customer";
    const base = DEMO_USERS[role] || DEMO_USERS.customer;
    return set({
      role,
      roleLabel: base.roleLabel,
      name: (fields.name || base.name).trim(),
      company: (fields.company || base.company).trim(),
      inn: (fields.inn || base.inn).trim(),
      phone: (fields.phone || base.phone).trim(),
      email: (fields.email || base.email).trim(),
      carrierId: base.carrierId,
      jobId: base.jobId,
      demo: false,
    });
  }

  /* ---------- Validators ---------- */

  function digits(value) {
    return String(value || "").replace(/\D/g, "");
  }

  function innChecksumOk(value) {
    const d = digits(value);
    if (d.length === 10) {
      const coeffs = [2, 4, 10, 3, 5, 9, 4, 6, 8];
      const sum = coeffs.reduce((acc, c, i) => acc + c * Number(d[i]), 0);
      return (sum % 11) % 10 === Number(d[9]);
    }
    if (d.length === 12) {
      const c11 = [7, 2, 4, 10, 3, 5, 9, 4, 6, 8];
      const c12 = [3, 7, 2, 4, 10, 3, 5, 9, 4, 6, 8];
      const s11 = c11.reduce((acc, c, i) => acc + c * Number(d[i]), 0);
      const s12 = c12.reduce((acc, c, i) => acc + c * Number(d[i]), 0);
      return (s11 % 11) % 10 === Number(d[10]) && (s12 % 11) % 10 === Number(d[11]);
    }
    return false;
  }

  function validateINN(value) {
    const d = digits(value);
    if (!d) return { ok: false, message: "Укажите ИНН" };
    if (!/^\d{10}$|^\d{12}$/.test(d)) {
      return { ok: false, message: "ИНН должен содержать 10 цифр (юрлицо) или 12 (ИП)" };
    }
    if (!innChecksumOk(d)) {
      return { ok: false, message: "Неверная контрольная сумма ИНН" };
    }
    return { ok: true, message: "" };
  }

  function normalizePhone(value) {
    let d = digits(value);
    if (!d) return "";
    if (d.length === 11 && d[0] === "8") d = "7" + d.slice(1);
    if (d.length === 10) d = "7" + d;
    return d;
  }

  function validatePhone(value) {
    const d = normalizePhone(value);
    if (!d) return { ok: false, message: "Укажите телефон" };
    if (!/^7[3489]\d{9}$/.test(d)) {
      return { ok: false, message: "Формат: +7 (XXX) XXX-XX-XX" };
    }
    return { ok: true, message: "" };
  }

  function formatPhone(value) {
    const d = normalizePhone(value);
    if (d.length !== 11) return value;
    return `+7 (${d.slice(1, 4)}) ${d.slice(4, 7)}-${d.slice(7, 9)}-${d.slice(9, 11)}`;
  }

  function validateEmail(value) {
    const v = String(value || "").trim();
    if (!v) return { ok: false, message: "Укажите e-mail" };
    if (!/^[^\s@]+@[^\s@]+\.[a-zа-я]{2,}$/i.test(v)) {
      return { ok: false, message: "Проверьте адрес электронной почты" };
    }
    return { ok: true, message: "" };
  }

  function validatePassword(value) {
    if (!value) return { ok: false, message: "Придумайте пароль" };
    if (String(value).length < 6) return { ok: false, message: "Минимум 6 символов" };
    return { ok: true, message: "" };
  }

  global.Auth = {
    SESSION_KEY,
    DEMO_USERS,
    ROLE_PAGES,
    get,
    set,
    logout,
    setRole,
    login,
    digits,
    validateINN,
    validatePhone,
    validateEmail,
    validatePassword,
    formatPhone,
  };
})(window);
