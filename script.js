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

  /* ---------- Carrusel por tipo de negocio ---------- */

  document.querySelectorAll("[data-slider]").forEach(function (slider) {
    const track = slider.querySelector(".biz-track");
    const section = slider.closest("section");
    const pauseBtn = section.querySelector("[data-slider-pause]");
    const prevBtn = section.querySelector("[data-slider-prev]");
    const nextBtn = section.querySelector("[data-slider-next]");
    const DELAY = 3200;
    let timer = null;
    let userPaused = reduceMotion;
    let hovering = false;
    let focused = false;
    let onScreen = false;

    function step() {
      const slide = track.querySelector(".biz-slide");
      const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      return slide ? slide.getBoundingClientRect().width + gap : track.clientWidth;
    }

    function atEnd() {
      return track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
    }

    function next() {
      if (atEnd()) track.scrollTo({ left: 0 });
      else track.scrollBy({ left: step() });
    }

    function prev() {
      if (track.scrollLeft <= 4) track.scrollTo({ left: track.scrollWidth });
      else track.scrollBy({ left: -step() });
    }

    function sync() {
      const shouldRun = !userPaused && !hovering && !focused && onScreen && !document.hidden;
      if (shouldRun && !timer) timer = window.setInterval(next, DELAY);
      if (!shouldRun && timer) {
        window.clearInterval(timer);
        timer = null;
      }
    }

    function setPaused(paused) {
      userPaused = paused;
      if (pauseBtn) {
        pauseBtn.setAttribute("aria-pressed", String(paused));
        pauseBtn.setAttribute("aria-label", paused ? "Reanudar carrusel" : "Pausar carrusel");
      }
      sync();
    }

    /* Contador y barra de progreso */
    const slides = track.querySelectorAll(".biz-slide");
    const currentEl = slider.querySelector("[data-slider-current]");
    const totalEl = slider.querySelector("[data-slider-total]");
    const thumb = slider.querySelector("[data-slider-thumb]");
    const pad = function (n) { return String(n).padStart(2, "0"); };
    if (totalEl) totalEl.textContent = pad(slides.length);

    function updateProgress() {
      const visible = Math.max(1, Math.round(track.clientWidth / step()));
      const maxIndex = Math.max(0, slides.length - visible);
      const index = Math.min(maxIndex, Math.round(track.scrollLeft / step()));
      if (currentEl) currentEl.textContent = pad(index + 1);
      if (thumb) {
        const ratio = Math.min(1, visible / slides.length);
        thumb.style.width = ratio * 100 + "%";
        thumb.style.transform = "translateX(" + (maxIndex ? (index / maxIndex) * ((1 - ratio) / ratio) * 100 : 0) + "%)";
      }
    }

    let raf = 0;
    track.addEventListener("scroll", function () {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(updateProgress);
    }, { passive: true });
    window.addEventListener("resize", updateProgress);
    updateProgress();

    if (nextBtn) nextBtn.addEventListener("click", next);
    if (prevBtn) prevBtn.addEventListener("click", prev);
    if (pauseBtn) pauseBtn.addEventListener("click", function () { setPaused(!userPaused); });

    slider.addEventListener("pointerenter", function () { hovering = true; sync(); });
    slider.addEventListener("pointerleave", function () { hovering = false; sync(); });
    slider.addEventListener("focusin", function () { focused = true; sync(); });
    slider.addEventListener("focusout", function () { focused = false; sync(); });
    /* Al deslizar con el dedo, el usuario toma el control: se pausa. */
    track.addEventListener("touchstart", function () { setPaused(true); }, { passive: true });

    track.addEventListener("keydown", function (event) {
      if (event.key === "ArrowRight") { event.preventDefault(); next(); }
      if (event.key === "ArrowLeft") { event.preventDefault(); prev(); }
    });

    document.addEventListener("visibilitychange", sync);

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        onScreen = entries[0].isIntersecting;
        sync();
      }, { threshold: 0.3 }).observe(slider);
    } else {
      onScreen = true;
    }

    setPaused(userPaused);
  });

  /* ---------- Cuenta regresiva de ofertas ---------- */

  document.querySelectorAll("[data-deadline]").forEach(function (box) {
    const end = new Date(box.getAttribute("data-deadline")).getTime();
    const parts = {};
    ["d", "h", "m", "s"].forEach(function (k) {
      parts[k] = box.querySelector('[data-cd="' + k + '"]');
    });
    const label = box.querySelector(".countdown__label");
    const pad = function (n) { return String(n).padStart(2, "0"); };
    let timer = null;

    function tick() {
      const left = Math.max(0, end - Date.now());
      if (!left || isNaN(end)) {
        box.classList.add("is-over");
        if (label) label.textContent = "Ofertas hasta agotar stock";
        if (timer) window.clearInterval(timer);
        return;
      }
      const sec = Math.floor(left / 1000);
      parts.d.textContent = pad(Math.floor(sec / 86400));
      parts.h.textContent = pad(Math.floor((sec % 86400) / 3600));
      parts.m.textContent = pad(Math.floor((sec % 3600) / 60));
      parts.s.textContent = pad(sec % 60);
    }

    tick();
    timer = window.setInterval(tick, 1000);
  });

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
