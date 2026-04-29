window.ADAPTARIA_CONFIG = {
  emailEncoded: "YWRhcHRhcmlhbGVnYWxAZ21haWwuY29t",
  endpoints: {
    diagnostico: "",
    contacto: "",
    recurso: ""
  }
};

document.addEventListener("DOMContentLoaded", () => {
  const decodeEmail = () => atob(window.ADAPTARIA_CONFIG.emailEncoded || "");

  document.querySelectorAll("[data-current-year]").forEach(node => {
    node.textContent = new Date().getFullYear();
  });

  const reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.06, rootMargin: "0px 0px -8% 0px" });
    reveals.forEach(el => {
      const rect = el.getBoundingClientRect();
      const tooTall = Math.max(el.offsetHeight, rect.height) > window.innerHeight * 1.35;
      if (tooTall) el.classList.add("is-visible");
      else observer.observe(el);
    });
  } else {
    reveals.forEach(el => el.classList.add("is-visible"));
  }

  const toggle = document.querySelector("[data-nav-toggle]");
  const menu = document.querySelector("[data-mobile-menu]");
  if (toggle && menu) {
    toggle.addEventListener("click", () => {
      const open = document.body.classList.toggle("menu-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    menu.querySelectorAll("a").forEach(link => {
      link.addEventListener("click", () => {
        document.body.classList.remove("menu-open");
        toggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  document.querySelectorAll(".faq-item").forEach(item => {
    const button = item.querySelector(".faq-button");
    if (!button) return;
    button.addEventListener("click", () => item.classList.toggle("open"));
  });

  if (document.body.classList.contains("home")) {
    const panels = Array.from(document.querySelectorAll("main .panel"));
    let scrollLock = false;
    let touchStartY = 0;
    let touchStartX = 0;
    let touchActive = false;

    const getVisiblePanelIndex = () => {
      let bestIndex = 0;
      let bestRatio = -1;
      panels.forEach((panel, index) => {
        const rect = panel.getBoundingClientRect();
        const visible = Math.max(0, Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0));
        const ratio = visible / Math.min(rect.height || 1, window.innerHeight || 1);
        if (ratio > bestRatio) {
          bestRatio = ratio;
          bestIndex = index;
        }
      });
      return bestIndex;
    };

    const scrollToPanel = (targetIndex) => {
      if (targetIndex < 0 || targetIndex >= panels.length) return;
      scrollLock = true;
      const headerHeight = parseInt(getComputedStyle(document.documentElement).getPropertyValue("--header-height")) || 0;
      const alertBand = document.querySelector(".site-home-topline") || document.querySelector(".home-alert-band");
      const bandHeight = alertBand ? alertBand.offsetHeight : 0;
      const top = Math.max(0, panels[targetIndex].offsetTop - headerHeight - bandHeight + 2);
      window.scrollTo({ top, behavior: "smooth" });
      window.setTimeout(() => { scrollLock = false; }, 760);
    };

    const moveToPanel = (direction, options = {}) => {
      const { allowTouch = false } = options;
      if (scrollLock || !panels.length) return;
      if (!allowTouch && window.innerWidth <= 920) return;
      const index = getVisiblePanelIndex();
      const targetIndex = Math.min(panels.length - 1, Math.max(0, index + direction));
      if (targetIndex === index) return;
      scrollToPanel(targetIndex);
    };

    document.addEventListener("keydown", (event) => {
      const tag = document.activeElement?.tagName;
      if (["INPUT", "TEXTAREA", "SELECT", "BUTTON"].includes(tag) || document.body.classList.contains("menu-open")) return;
      if (event.key === "ArrowDown" || event.key === "PageDown") {
        event.preventDefault();
        moveToPanel(1);
      }
      if (event.key === "ArrowUp" || event.key === "PageUp") {
        event.preventDefault();
        moveToPanel(-1);
      }
    });

    const isInteractiveTarget = (node) => !!node.closest("a, button, input, textarea, select, label, .mobile-menu, .site-header");
    window.addEventListener("touchstart", (event) => {
      if (!event.touches || event.touches.length !== 1) return;
      if (document.body.classList.contains("menu-open")) return;
      if (isInteractiveTarget(event.target)) return;
      touchStartY = event.touches[0].clientY;
      touchStartX = event.touches[0].clientX;
      touchActive = true;
    }, { passive: true });
    window.addEventListener("touchend", (event) => {
      if (!touchActive || !event.changedTouches || event.changedTouches.length !== 1) return;
      touchActive = false;
      const endY = event.changedTouches[0].clientY;
      const endX = event.changedTouches[0].clientX;
      const deltaY = touchStartY - endY;
      const deltaX = touchStartX - endX;
      const threshold = window.innerWidth <= 560 ? 44 : 60;
      if (Math.abs(deltaY) < threshold || Math.abs(deltaY) <= Math.abs(deltaX) * 1.2) return;
      if (deltaY > 0) moveToPanel(1, { allowTouch: true });
      else moveToPanel(-1, { allowTouch: true });
    }, { passive: true });
  }

  document.querySelectorAll("form[data-form-type]").forEach(form => {
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const formType = form.dataset.formType;
      const status = form.querySelector(".form-status");
      const data = new FormData(form);
      data.append("_subject", ({ diagnostico: "Solicitud de diagnóstico inicial", contacto: "Consulta desde sitio web Adaptaria", recurso: "Solicitud de recurso o guía" })[formType] || "Consulta web Adaptaria");
      data.append("_captcha", "false");
      data.append("_template", "table");
      const endpoint = window.ADAPTARIA_CONFIG.endpoints[formType];
      const email = decodeEmail();
      if (status) {
        status.textContent = "Enviando…";
        status.classList.remove("success", "error");
      }
      try {
        const target = endpoint || `https://formsubmit.co/ajax/${encodeURIComponent(email)}`;
        const response = await fetch(target, {
          method: "POST",
          headers: endpoint ? {} : { "Accept": "application/json" },
          body: data
        });
        if (!response.ok) throw new Error("error");
        if (status) {
          status.textContent = "Gracias. Hemos recibido su solicitud y la revisaremos a la brevedad.";
          status.classList.add("success");
        }
        form.reset();
      } catch (e) {
        if (status) {
          status.textContent = "No se pudo enviar automáticamente. Reintenta en unos minutos o usa el formulario de contacto.";
          status.classList.add("error");
        }
      }
    });
  });

  const countdownRoot = document.querySelector("[data-countdown-date]");
  if (countdownRoot) {
    const targetDate = new Date(countdownRoot.dataset.countdownDate);
    const updateCountdown = () => {
      const now = new Date();
      let diff = targetDate - now;
      if (diff < 0) diff = 0;
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const minutes = Math.floor((diff / (1000 * 60)) % 60);
      const seconds = Math.floor((diff / 1000) % 60);
      const map = { days, hours, minutes, seconds };
      Object.entries(map).forEach(([key, value]) => {
        const node = countdownRoot.querySelector(`[data-${key}]`);
        if (node) node.textContent = key === "days" ? String(value) : String(value).padStart(2, "0");
      });
    };
    updateCountdown();
    window.setInterval(updateCountdown, 1000);
  }

  document.querySelectorAll("[data-quick-test]").forEach((quickTest) => {
    const form = quickTest.querySelector("form[data-test-form]");
    const resultBox = quickTest.querySelector("[data-test-result]");
    if (!form || !resultBox) return;
    const emailForm = quickTest.querySelector("[data-test-email-form]");
    const resultBadge = quickTest.querySelector("[data-result-badge]");
    const resultTitle = quickTest.querySelector("[data-result-title]");
    const resultText = quickTest.querySelector("[data-result-text]");
    const scoreNode = quickTest.querySelector("[data-result-score]");
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      let score = 0;
      ["people", "website", "hr", "vendors", "sensitive"].forEach((name) => {
        const v = fd.get(name);
        if (v === "yes") score += 2;
        if (v === "maybe") score += 1;
      });
      resultBox.classList.remove("result-red", "result-amber", "result-green");
      if (score >= 6) {
        resultBox.classList.add("result-red");
        resultBadge.textContent = "Aplicación probable";
        resultBadge.className = "test-badge badge-red";
        resultTitle.textContent = "Es muy probable que esta ley ya importe en su organización";
        resultText.textContent = "Su organización ya muestra varios indicadores típicos de tratamiento de datos personales. Conviene revisar sus obligaciones y definir un punto de partida.";
      } else if (score >= 3) {
        resultBox.classList.add("result-amber");
        resultBadge.textContent = "Conviene revisar";
        resultBadge.className = "test-badge badge-amber";
        resultTitle.textContent = "Hay señales suficientes para revisar esta materia";
        resultText.textContent = "La información entregada sugiere que podría haber obligaciones relevantes en protección de datos personales. Conviene revisar el caso con más detalle.";
      } else {
        resultBox.classList.add("result-green");
        resultBadge.textContent = "Revisión básica";
        resultBadge.className = "test-badge badge-green";
        resultTitle.textContent = "Puede bastar una revisión inicial";
        resultText.textContent = "La información entregada no muestra de inmediato un escenario de alta complejidad, pero igual puede ser útil una revisión breve para descartar brechas.";
      }
      if (scoreNode) scoreNode.textContent = String(score);
      resultBox.hidden = false;
      if (emailForm) emailForm.hidden = false;
    });
  });

  const embeddedForm = document.querySelector("[data-embedded-diagnosis]");
  if (embeddedForm) {
    let currentSection = 1;
    const totalSections = 5;
    const sections = embeddedForm.querySelectorAll(".section");
    const progressFill = embeddedForm.querySelector("[data-form-progress-fill]");
    const currentLabel = embeddedForm.querySelector("[data-form-current]");
    const prevBtn = embeddedForm.querySelector("[data-prev]");
    const nextBtn = embeddedForm.querySelector("[data-next]");
    const submitBtn = embeddedForm.querySelector("[data-submit]");
    const success = document.querySelector("[data-form-success]");

    const updateDisplay = () => {
      sections.forEach(sec => sec.classList.remove("active"));
      const target = embeddedForm.querySelector(`.section[data-section="${currentSection}"]`);
      if (target) target.classList.add("active");
      if (progressFill) progressFill.style.width = `${(currentSection / totalSections) * 100}%`;
      if (currentLabel) currentLabel.textContent = `Sección ${currentSection} de ${totalSections}`;
      if (prevBtn) prevBtn.style.display = currentSection > 1 ? "inline-flex" : "none";
      if (nextBtn) nextBtn.style.display = currentSection < totalSections ? "inline-flex" : "none";
      if (submitBtn) submitBtn.style.display = currentSection === totalSections ? "inline-flex" : "none";
      window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const validateSection = (n) => {
      const current = embeddedForm.querySelector(`.section[data-section="${n}"]`);
      if (!current) return true;
      for (const field of current.querySelectorAll("[required]")) {
        if (field.type === "radio") continue;
        if (!field.value || !String(field.value).trim()) return false;
      }
      if (n === 5) {
        const checked = embeddedForm.querySelector('input[name="authorization"]:checked');
        if (!checked || checked.value !== "Sí") return false;
      }
      return true;
    };

    if (prevBtn) prevBtn.addEventListener("click", () => { if (currentSection > 1) { currentSection -= 1; updateDisplay(); } });
    if (nextBtn) nextBtn.addEventListener("click", () => {
      if (!validateSection(currentSection)) {
        alert("Revise los campos obligatorios de esta sección antes de continuar.");
        return;
      }
      if (currentSection < totalSections) { currentSection += 1; updateDisplay(); }
    });

    embeddedForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!validateSection(totalSections)) {
        alert("Debe completar los campos obligatorios y autorizar el tratamiento de datos para enviar el formulario.");
        return;
      }
      const fd = new FormData(embeddedForm);
      fd.append("_subject", "Formulario de diagnóstico inicial - Adaptaria Legal");
      fd.append("_captcha", "false");
      fd.append("_template", "table");
      try {
        const response = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(decodeEmail())}`, {
          method: "POST",
          headers: { "Accept": "application/json" },
          body: fd
        });
        if (!response.ok) throw new Error("error");
        if (success) success.classList.add("show");
        embeddedForm.reset();
        currentSection = 1;
        updateDisplay();
      } catch (err) {
        alert("No se pudo enviar automáticamente. Intente de nuevo o contáctenos desde la página de contacto.");
      }
    });
    updateDisplay();
  }
});


document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll("[data-countdown-date]").forEach((countdownRoot) => {
    const targetDate = new Date(countdownRoot.dataset.countdownDate);
    const updateCountdownSecondLevel = () => {
      let diff = targetDate - new Date();
      if (diff < 0) diff = 0;
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const minutes = Math.floor((diff / (1000 * 60)) % 60);
      const seconds = Math.floor((diff / 1000) % 60);
      const parts = {days, hours, minutes, seconds};
      Object.entries(parts).forEach(([k,v]) => {
        countdownRoot.querySelectorAll(`[data-${k}]`).forEach(node => {
          node.textContent = String(v).padStart(k === "days" ? 1 : 2, "0");
        });
      });
    };
    updateCountdownSecondLevel();
    window.setInterval(updateCountdownSecondLevel, 1000);
  });

  if (document.body.classList.contains("screen-page")) {
    const panels = Array.from(document.querySelectorAll("main .screen-panel"));
    let scrollLock = false;
    let touchStartY = 0;
    let touchStartX = 0;
    let touchActive = false;

    const getVisiblePanelIndex = () => {
      let bestIndex = 0;
      let bestRatio = -1;
      panels.forEach((panel, index) => {
        const rect = panel.getBoundingClientRect();
        const visible = Math.max(0, Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0));
        const ratio = visible / Math.min(rect.height || 1, window.innerHeight || 1);
        if (ratio > bestRatio) { bestRatio = ratio; bestIndex = index; }
      });
      return bestIndex;
    };

    const scrollToPanel = (targetIndex) => {
      if (targetIndex < 0 || targetIndex >= panels.length) return;
      scrollLock = true;
      const headerHeight = parseInt(getComputedStyle(document.documentElement).getPropertyValue("--header-height")) || 0;
      const top = Math.max(0, panels[targetIndex].offsetTop - headerHeight + 2);
      window.scrollTo({ top, behavior: "smooth" });
      window.setTimeout(() => { scrollLock = false; }, 760);
    };

    const moveToPanel = (direction, options = {}) => {
      const { allowTouch = false } = options;
      if (scrollLock || !panels.length) return;
      if (!allowTouch && window.innerWidth <= 920) return;
      const index = getVisiblePanelIndex();
      const targetIndex = Math.min(panels.length - 1, Math.max(0, index + direction));
      if (targetIndex === index) return;
      scrollToPanel(targetIndex);
    };

    document.addEventListener("keydown", (event) => {
      const tag = document.activeElement?.tagName;
      if (["INPUT", "TEXTAREA", "SELECT", "BUTTON"].includes(tag) || document.body.classList.contains("menu-open")) return;
      if (event.key === "ArrowDown" || event.key === "PageDown") { event.preventDefault(); moveToPanel(1); }
      if (event.key === "ArrowUp" || event.key === "PageUp") { event.preventDefault(); moveToPanel(-1); }
    });

    const isInteractiveTarget = (node) => !!node.closest("a, button, input, textarea, select, label, .mobile-menu, .site-header");

    window.addEventListener("touchstart", (event) => {
      if (!event.touches || event.touches.length !== 1) return;
      if (document.body.classList.contains("menu-open")) return;
      if (isInteractiveTarget(event.target)) return;
      touchStartY = event.touches[0].clientY;
      touchStartX = event.touches[0].clientX;
      touchActive = true;
    }, { passive: true });

    window.addEventListener("touchend", (event) => {
      if (!touchActive || !event.changedTouches || event.changedTouches.length !== 1) return;
      touchActive = false;
      const endY = event.changedTouches[0].clientY;
      const endX = event.changedTouches[0].clientX;
      const deltaY = touchStartY - endY;
      const deltaX = touchStartX - endX;
      const threshold = window.innerWidth <= 560 ? 44 : 60;
      if (Math.abs(deltaY) < threshold || Math.abs(deltaY) <= Math.abs(deltaX) * 1.2) return;
      if (deltaY > 0) moveToPanel(1, { allowTouch: true });
      else moveToPanel(-1, { allowTouch: true });
    }, { passive: true });
  }
});

document.addEventListener("DOMContentLoaded", () => {
  const countdownRootV21 = document.querySelector("[data-countdown-date]");
  if (countdownRootV21) {
    const targetDate = new Date(countdownRootV21.dataset.countdownDate);
    const updateCountdownV21 = () => {
      const now = new Date();
      let diff = targetDate - now;
      if (diff < 0) diff = 0;
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const minutes = Math.floor((diff / (1000 * 60)) % 60);
      const seconds = Math.floor((diff / 1000) % 60);
      const set = (sel, val, pad=true) => { const n = countdownRootV21.querySelector(sel); if (n) n.textContent = pad?String(val).padStart(2,'0'):String(val); };
      set('[data-days]', days, false);
      set('[data-hours]', hours); set('[data-minutes]', minutes); set('[data-seconds]', seconds);
    };
    updateCountdownV21();
    window.setInterval(updateCountdownV21, 1000);
  }

  const quick = document.getElementById("lpdpQuickTest");
  if (quick) {
    const resultPanel = document.getElementById("testResultPanel");
    const badge = document.getElementById("testResultBadge");
    const title = document.getElementById("testResultTitle");
    const text = document.getElementById("testResultText");
    const caution = document.getElementById("testResultCaution");
    const cta = document.getElementById("testResultCTA");
    const values = (name) => Array.from(quick.querySelectorAll(`input[name="${name}"]:checked`)).map(i => i.value);

    quick.addEventListener("submit", (e) => {
      e.preventDefault();
      const q1 = values("q1"), q2 = values("q2"), q3 = values("q3");
      const q4 = quick.querySelector('input[name="q4"]:checked')?.value;
      const q5 = quick.querySelector('input[name="q5"]:checked')?.value;
      const q6 = quick.querySelector('input[name="q6"]:checked')?.value;
      const q7 = quick.querySelector('input[name="q7"]:checked')?.value;
      let score = 0;
      if (q1.includes("basic")) score += 2;
      if (q2.includes("special")) score += 4;
      if (q3.includes("people")) score += 2;
      if (q4 === "yes") score += 1; else if (q4 === "unknown") score += 0.5;
      if (q5 === "yes") score += 1; else if (q5 === "unknown") score += 0.5;
      if (q6 === "yes") score += 1; else if (q6 === "unknown") score += 0.5;
      if (q7 === "no") score += 2; else if (q7 === "partial") score += 1; else if (q7 === "unknown") score += 0.5;
      let level = "green";
      if (q2.includes("special") || score >= 7) level = "red";
      else if (q1.includes("basic") || q3.includes("people") || score >= 3) level = "yellow";
      badge.className = `test-semaphore ${level}`;
      if (level === "red") {
        badge.textContent = "Resultado orientativo: revisión prioritaria";
        title.textContent = "Probablemente existen obligaciones que exigen atención reforzada";
        text.textContent = "Las respuestas sugieren que tu organización probablemente trata datos que requieren especial atención o realiza actividades que aumentan su nivel de exigencia. Conviene revisar obligaciones reforzadas con mayor prioridad.";
        caution.textContent = "Este resultado es orientativo y no reemplaza una revisión jurídica específica del caso.";
        cta.textContent = "Solicite su diagnóstico"; cta.href = "diagnostico.html";
      } else if (level === "yellow") {
        badge.textContent = "Resultado orientativo: revisión general";
        title.textContent = "Probablemente existen obligaciones generales de cumplimiento";
        text.textContent = "Las respuestas sugieren que tu organización probablemente trata datos personales generales y debiera revisar obligaciones básicas de cumplimiento, documentación y respuesta ante solicitudes de personas.";
        caution.textContent = "Este resultado es orientativo y no reemplaza una revisión jurídica específica del caso.";
        cta.textContent = "Solicite su diagnóstico"; cta.href = "diagnostico.html";
      } else {
        badge.textContent = "Resultado orientativo: revisión inicial";
        title.textContent = "No se observan de inmediato indicios intensos, pero conviene una revisión inicial";
        text.textContent = "Las respuestas no muestran de inmediato señales intensas de tratamiento de datos personales, o bien la información es mínima o incierta. Aun así, no conviene asumir que la ley no aplica sin una revisión inicial.";
        caution.textContent = "Este resultado es orientativo y no equivale a una conclusión definitiva sobre el caso.";
        cta.textContent = "Haga una consulta"; cta.href = "contacto.html";
      }
      resultPanel.hidden = false;
      resultPanel.scrollIntoView({behavior:'smooth', block:'start'});
    });
    const reset = document.getElementById("testReset");
    if (reset) reset.addEventListener("click", () => { resultPanel.hidden = true; });
  }
});
