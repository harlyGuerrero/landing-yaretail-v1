/* ============================================================
   Ya! Retail — interacciones de la landing
   Sin dependencias. Menú, aparición de títulos, cotización y eventos GA4.
   ============================================================ */

(function () {
  "use strict";

  const header = document.getElementById("header");
  const nav = document.getElementById("nav");
  const menuBtn = document.querySelector(".menu-btn");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Header con sombra al hacer scroll ---------- */

  function onScroll() {
    if (header) header.classList.toggle("is-scrolled", window.scrollY > 8);
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Menú móvil ---------- */

  function setMenu(open, returnFocus) {
    if (!nav || !menuBtn) return;
    nav.classList.toggle("is-open", open);
    menuBtn.setAttribute("aria-expanded", String(open));
    menuBtn.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
    if (!open && returnFocus) menuBtn.focus();
  }

  if (menuBtn && nav) {
    menuBtn.addEventListener("click", function () {
      setMenu(menuBtn.getAttribute("aria-expanded") !== "true");
    });

    nav.addEventListener("click", function (event) {
      if (event.target.closest("a")) setMenu(false);
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && nav.classList.contains("is-open")) setMenu(false, true);
    });

    document.addEventListener("click", function (event) {
      if (!nav.classList.contains("is-open")) return;
      if (event.target.closest(".site-header")) return;
      setMenu(false);
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 980) setMenu(false);
    });
  }

  /* ---------- Aparición de títulos de sección ---------- */

  const revealItems = document.querySelectorAll(".reveal");

  if ("IntersectionObserver" in window && !reduceMotion) {
    const observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.1 }
    );

    revealItems.forEach(function (item) {
      observer.observe(item);
    });
  } else {
    revealItems.forEach(function (item) {
      item.classList.add("is-visible");
    });
  }

  /* ---------- Acordeón: solo una respuesta abierta ---------- */

  const faqItems = document.querySelectorAll(".faq__item");
  faqItems.forEach(function (item) {
    item.addEventListener("toggle", function () {
      if (!item.open) return;
      faqItems.forEach(function (other) {
        if (other !== item) other.open = false;
      });
    });
  });

  /* ---------- Botones "Cotizar" ---------- */

  const messageField = document.getElementById("message");
  const nameField = document.getElementById("name");
  const quoteSection = document.getElementById("cotizar");

  document.querySelectorAll("[data-quote]").forEach(function (button) {
    button.addEventListener("click", function () {
      const product = button.getAttribute("data-quote");
      if (messageField) {
        messageField.value = "Me interesa: " + product + ". Quisiera una cotización.";
      }
      if (quoteSection) {
        quoteSection.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
      }
      if (nameField) {
        window.setTimeout(function () {
          nameField.focus({ preventScroll: true });
        }, reduceMotion ? 0 : 450);
      }
      track("select_item", { item_name: product, item_category: "producto" });
    });
  });

  /* ---------- Tarjetas por tipo de negocio ---------- */

  document.querySelectorAll("[data-business]").forEach(function (button) {
    button.addEventListener("click", function () {
      const business = button.getAttribute("data-business");
      const select = document.getElementById("business");
      if (select) {
        select.value = business;
        select.removeAttribute("aria-invalid");
        const error = document.getElementById("business-error");
        if (error) error.hidden = true;
      }
      if (quoteSection) {
        quoteSection.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
      }
      if (nameField) {
        window.setTimeout(function () {
          nameField.focus({ preventScroll: true });
        }, reduceMotion ? 0 : 450);
      }
      track("select_content", { content_type: "tipo_negocio", item_id: business });
    });
  });

  /* ---------- Formulario -> WhatsApp ---------- */

  const form = document.getElementById("quote-form");
  const status = document.getElementById("form-status");
  const phoneField = document.getElementById("phone");
  const businessField = document.getElementById("business");
  const destination = "51938991265";

  function setFieldError(field, invalid) {
    if (!field) return;
    const error = document.getElementById(field.id + "-error");
    if (invalid) {
      field.setAttribute("aria-invalid", "true");
    } else {
      field.removeAttribute("aria-invalid");
    }
    if (error) error.hidden = !invalid;
  }

  /* Celular peruano: 9 dígitos que empiezan con 9; acepta el prefijo +51. */
  function normalizePhone(value) {
    let digits = value.replace(/\D/g, "");
    if (digits.length === 11 && digits.indexOf("51") === 0) digits = digits.slice(2);
    return digits;
  }

  function isValidPhone(value) {
    return /^9\d{8}$/.test(normalizePhone(value));
  }

  const checks = [
    { field: nameField, valid: function () { return nameField.value.trim().length >= 2; } },
    { field: phoneField, valid: function () { return isValidPhone(phoneField.value); } },
    { field: businessField, valid: function () { return Boolean(businessField.value); } }
  ];

  function validate() {
    const errors = [];
    checks.forEach(function (check) {
      if (!check.field) return;
      const ok = check.valid();
      setFieldError(check.field, !ok);
      if (!ok) errors.push(check.field);
    });
    return errors;
  }

  if (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      const errors = validate();

      if (errors.length) {
        if (status) {
          status.textContent = errors.length === 1
            ? "Falta corregir 1 campo para enviar tu solicitud."
            : "Faltan corregir " + errors.length + " campos para enviar tu solicitud.";
          status.classList.add("is-error");
        }
        errors[0].focus();
        return;
      }

      const name = nameField.value.trim();
      const phone = normalizePhone(phoneField.value);
      const business = businessField.value;
      const detail = messageField && messageField.value.trim()
        ? messageField.value.trim()
        : "Quisiera asesoría para equipar mi tienda.";

      const text =
        "Hola Ya! Retail, soy " + name + ".\n" +
        "Tipo de negocio: " + business + ".\n" +
        "Mi WhatsApp: " + phone + ".\n" +
        "Necesito: " + detail;

      const url = "https://wa.me/" + destination + "?text=" + encodeURIComponent(text);

      track("generate_lead", { business_type: business, method: "whatsapp" });

      if (status) {
        status.classList.remove("is-error");
        status.textContent = "Abrimos WhatsApp con tu solicitud. Si no se abrió, escríbenos al +51 938 991 265.";
      }

      const link = document.createElement("a");
      link.href = url;
      link.target = "_blank";
      link.rel = "noopener";
      document.body.appendChild(link);
      link.click();
      link.remove();
    });

    /* Al corregir un campo marcado, se revalida en vivo para quitar el error. */
    checks.forEach(function (check) {
      if (!check.field) return;
      ["input", "change"].forEach(function (type) {
        check.field.addEventListener(type, function () {
          if (check.field.getAttribute("aria-invalid") === "true" && check.valid()) {
            setFieldError(check.field, false);
            if (status && !form.querySelector('[aria-invalid="true"]')) {
              status.textContent = "";
              status.classList.remove("is-error");
            }
          }
        });
      });
    });
  }

  /* ---------- Eventos de medición ---------- */

  function track(name, params) {
    if (typeof window.gtag === "function") {
      window.gtag("event", name, params || {});
    }
  }

  document.querySelectorAll('a[href*="wa.me"]').forEach(function (link) {
    link.addEventListener("click", function () {
      track("whatsapp_click", { link_text: (link.textContent || "WhatsApp").trim().slice(0, 60) });
    });
  });

  document.querySelectorAll('a[href^="tel:"]').forEach(function (link) {
    link.addEventListener("click", function () {
      track("phone_click", { phone: link.getAttribute("href") });
    });
  });
})();
