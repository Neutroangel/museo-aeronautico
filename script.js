// ===========================
// MUSEO AERONÁUTICO — INTERACCIONES
// ===========================
document.addEventListener('DOMContentLoaded', () => {

  const supportsScrollTimeline = CSS.supports('animation-timeline: view()');

  // =====================================================
  // MODO OSCURO / CLARO (preferencia guardada)
  // =====================================================
  const themeToggle = document.getElementById('themeToggle');
  if (themeToggle) {
    const applyTheme = (theme) => {
      document.documentElement.setAttribute('data-theme', theme);
      themeToggle.setAttribute('aria-label',
        theme === 'dark' ? 'Activar modo claro' : 'Activar modo oscuro');
      themeToggle.title = theme === 'dark' ? 'Activar modo claro' : 'Activar modo oscuro';
      try { localStorage.setItem('museo-tema', theme); } catch (e) {}
    };

    themeToggle.addEventListener('click', () => {
      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      applyTheme(isDark ? 'light' : 'dark');
    });

    // Seguir el sistema solo si el usuario no eligió manualmente
    if (window.matchMedia) {
      const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
      const onSchemeChange = (e) => {
        let saved = null;
        try { saved = localStorage.getItem('museo-tema'); } catch (err) {}
        if (!saved) applyTheme(e.matches ? 'dark' : 'light');
      };
      if (darkQuery.addEventListener) darkQuery.addEventListener('change', onSchemeChange);
      else if (darkQuery.addListener) darkQuery.addListener(onSchemeChange);
    }
  }

  // =====================================================
  // CARRUSEL DE FICHAS TÉCNICAS (Deslizamiento fluido con el dedo)
  // =====================================================
  const track = document.getElementById('carouselTrack');
  const dotsContainer = document.getElementById('carouselDots');

  if (track && dotsContainer) {
    const cards = Array.from(track.querySelectorAll('.carousel__card'));
    const totalCards = cards.length;
    let currentIndex = 0;
    let centers = []; // centros de cada tarjeta, medidos en el espacio de scroll

    // Medir una sola vez (y al cambiar el tamaño): leer la geometría de
    // todas las tarjetas en cada frame de scroll provoca recálculo de
    // layout y tirones al deslizar.
    const measureCards = () => {
      const trackRect = track.getBoundingClientRect();
      centers = cards.map((card) => {
        const rect = card.getBoundingClientRect();
        return rect.left - trackRect.left + track.scrollLeft + rect.width / 2;
      });
    };

    cards.forEach((_, i) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.classList.add('carousel__dot');
      dot.setAttribute('aria-label', `Ir a la aeronave ${i + 1}`);
      if (i === 0) dot.classList.add('carousel__dot--active');
      dot.addEventListener('click', () => scrollToCard(i));
      dotsContainer.appendChild(dot);
    });

    const dots = Array.from(dotsContainer.querySelectorAll('.carousel__dot'));

    function updateDots(index) {
      dots.forEach((dot, i) => {
        dot.classList.toggle('carousel__dot--active', i === index);
      });
    }

    function scrollToCard(index) {
      if (index < 0) index = 0;
      if (index >= totalCards) index = totalCards - 1;
      currentIndex = index;
      if (!centers.length) measureCards();
      track.scrollTo({
        left: centers[index] - track.clientWidth / 2,
        behavior: 'smooth'
      });
      updateDots(index);
    }

    let trackTicking = false;
    const onTrackScroll = () => {
      trackTicking = false;
      if (!centers.length) return;

      const center = track.scrollLeft + track.clientWidth / 2;
      let closestIndex = 0;
      let closestDistance = Infinity;

      for (let i = 0; i < centers.length; i += 1) {
        const distance = Math.abs(center - centers[i]);
        if (distance < closestDistance) {
          closestDistance = distance;
          closestIndex = i;
        }
      }

      if (closestIndex !== currentIndex) {
        currentIndex = closestIndex;
        updateDots(closestIndex);
      }
    };

    track.addEventListener('scroll', () => {
      if (!trackTicking) {
        trackTicking = true;
        requestAnimationFrame(onTrackScroll);
      }
    }, { passive: true });

    let trackResizeTicking = false;
    window.addEventListener('resize', () => {
      if (trackResizeTicking) return;
      trackResizeTicking = true;
      requestAnimationFrame(() => {
        trackResizeTicking = false;
        measureCards();
        onTrackScroll();
      });
    }, { passive: true });

    measureCards();
    onTrackScroll();

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(measureCards).catch(() => {});
    }

    // Navegación con teclado
    track.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); scrollToCard(currentIndex + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); scrollToCard(currentIndex - 1); }
    });
    track.setAttribute('tabindex', '0');
  }

  // =====================================================
  // RECORRE EL MUSEO — Cover Flow / profundidad 3D
  // -----------------------------------------------------
  // Con soporte de view-timeline el efecto lo resuelve el CSS, en el
  // compositor y sin JavaScript por frame. El JS solo actúa de respaldo.
  // =====================================================
  const wc = document.getElementById('windowCarousel');

  if (wc) {
    const slides = Array.from(wc.querySelectorAll('.wc-slide'));

    // Indicador: ocultar la pista cuando el usuario ya deslizó
    const hint = document.querySelector('.wc-hint');
    if (hint) {
      wc.addEventListener('scroll', () => {
        if (wc.scrollLeft > 20) hint.style.opacity = '0';
      }, { passive: true, once: true });
    }

    if (!supportsScrollTimeline) {
      let centers = [];

      const measureSlides = () => {
        const wcRect = wc.getBoundingClientRect();
        centers = slides.map((slide) => {
          const rect = slide.getBoundingClientRect();
          return rect.left - wcRect.left + wc.scrollLeft + rect.width / 2;
        });
      };

      let wcTicking = false;
      const updateCoverFlow = () => {
        wcTicking = false;
        if (!centers.length) return;

        const center = wc.scrollLeft + wc.clientWidth / 2;
        const maxDist = wc.clientWidth * 0.75;

        for (let i = 0; i < slides.length; i += 1) {
          const distance = Math.abs(centers[i] - center);
          if (distance > wc.clientWidth * 1.5) continue; // ni se toca

          const focus = 1 - Math.min(1, distance / maxDist);
          const slide = slides[i];

          slide.style.transform = `scale(${(0.85 + 0.17 * focus).toFixed(3)})`;
          slide.style.opacity = (0.55 + 0.45 * focus).toFixed(3);
          slide.style.zIndex = String(Math.round(focus * 20));
          slide.classList.toggle('is-focused', focus > 0.85);

          const img = slide.querySelector('img');
          if (img) {
            const offset = Math.max(-1, Math.min(1, (centers[i] - center) / wc.clientWidth));
            img.style.transform =
              `scale(1.12) translate3d(${(offset * 3.5).toFixed(2)}%, 0, 0)`;
          }
        }
      };

      wc.addEventListener('scroll', () => {
        if (!wcTicking) {
          wcTicking = true;
          requestAnimationFrame(updateCoverFlow);
        }
      }, { passive: true });

      let wcResizeTicking = false;
      window.addEventListener('resize', () => {
        if (wcResizeTicking) return;
        wcResizeTicking = true;
        requestAnimationFrame(() => {
          wcResizeTicking = false;
          measureSlides();
          updateCoverFlow();
        });
      }, { passive: true });

      measureSlides();
      updateCoverFlow();
    }
  }

  // =====================================================
  // IMAGE REVEAL — fallback con IntersectionObserver
  // =====================================================
  const revealImages = document.querySelectorAll('.revealing-image');

  if (!supportsScrollTimeline && 'IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-revealed');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });

    revealImages.forEach((img) => {
      // Si la imagen ya está en pantalla al cargar, no la ocultamos
      const rect = img.getBoundingClientRect();
      if (rect.top < window.innerHeight) {
        img.classList.add('is-revealed');
      } else {
        img.classList.add('reveal-fallback');
        revealObserver.observe(img);
      }
    });
  }

  // =====================================================
  // NAVEGACIÓN INFERIOR — estado activo
  // =====================================================
  const navItems = Array.from(document.querySelectorAll('.bottom-nav__item'));
  const sections = Array.from(document.querySelectorAll('.section'));
  let sectionTops = [];
  let activeSectionId = '';
  let navTicking = false;

  // Las posiciones se miden una vez (y al redimensionar): leer
  // offsetTop de 10 secciones en cada frame fuerza recálculo de layout.
  const measureSections = () => {
    sectionTops = sections.map((section) => section.getBoundingClientRect().top + window.scrollY);
  };

  const updateActiveNav = () => {
    navTicking = false;
    if (!sections.length) return;

    const scrollPos = window.scrollY + window.innerHeight * 0.35;
    let index = 0;
    for (let i = 0; i < sectionTops.length; i += 1) {
      if (scrollPos >= sectionTops[i]) index = i;
    }

    const id = sections[index].id;
    if (id === activeSectionId) return; // sin cambios: no se toca el DOM
    activeSectionId = id;

    navItems.forEach((item) => {
      item.classList.toggle('is-active', item.getAttribute('href') === `#${id}`);
    });
  };

  const requestNavUpdate = () => {
    if (navTicking) return;
    navTicking = true;
    requestAnimationFrame(updateActiveNav);
  };

  window.addEventListener('scroll', requestNavUpdate, { passive: true });
  window.addEventListener('load', () => {
    measureSections();
    requestNavUpdate();
  });
  window.addEventListener('resize', () => {
    measureSections();
    requestNavUpdate();
  }, { passive: true });

  measureSections();
  updateActiveNav();

  // =====================================================
  // ANIMACIONES AL SCROLL (contenido)
  // =====================================================
  if ('IntersectionObserver' in window) {
    const observerOptions = { threshold: 0.08, rootMargin: '0px 0px -30px 0px' };

    const contentObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          contentObserver.unobserve(entry.target);
        }
      });
    }, observerOptions);

    document.querySelectorAll('.info-card, .faq-item, .stat, .monumento-card, .curiosidad-item, .plane-card, .lugar, .parte, .plane-line')
      .forEach((el) => {
        el.classList.add('animate-on-scroll');
        contentObserver.observe(el);
      });

    document.querySelectorAll('.stat').forEach((el, i) => {
      el.style.transitionDelay = `${i * 0.03}s`;
    });
    document.querySelectorAll('.info-card').forEach((el, i) => {
      el.style.transitionDelay = `${i * 0.03}s`;
    });
    document.querySelectorAll('.faq-item').forEach((el, i) => {
      el.style.transitionDelay = `${i * 0.02}s`;
    });
    document.querySelectorAll('.monumento-card').forEach((el, i) => {
      el.style.transitionDelay = `${i * 0.03}s`;
    });
    document.querySelectorAll('.curiosidad-item').forEach((el, i) => {
      el.style.transitionDelay = `${i * 0.02}s`;
    });
  }

  // =====================================================
  // LÍNEA DE TIEMPO — aparición progresiva al hacer scroll
  // =====================================================
  const timelineItems = Array.from(document.querySelectorAll('.timeline__item'));

  if (!supportsScrollTimeline && 'IntersectionObserver' in window && timelineItems.length) {
    const timeline = document.querySelector('.timeline');
    if (timeline) timeline.classList.add('has-fallback');

    const timelineObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-revealed');
          timelineObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });

    timelineItems.forEach((item, i) => {
      item.classList.add('timeline-fallback');
      item.style.transitionDelay = `${i * 0.08}s`;
      timelineObserver.observe(item);
    });
  }

  // =====================================================
  // RED DE SEGURIDAD — animaciones ligadas al scroll
  // Algunos navegadores anuncian soporte de view-timeline pero nunca
  // avanzan la animación (contenedores embebidos). Se compara el
  // progreso real antes y después de desplazarse: solo si no varió nada
  // se muestra el contenido sin animación.
  // =====================================================
  if (supportsScrollTimeline && timelineItems.length) {
    const scrollInicial = window.scrollY;
    let referencia = null;
    let comprobado = false;

    const leerProgreso = (el) => {
      const anims = el.getAnimations ? el.getAnimations() : [];
      if (!anims.length || anims[0].currentTime == null) return null;
      const t = parseFloat(String(anims[0].currentTime));
      return Number.isFinite(t) ? t : null;
    };

    window.addEventListener('scroll', () => {
      if (comprobado) return;

      if (!referencia) {
        if (Math.abs(window.scrollY - scrollInicial) < 300) return;
        const el = timelineItems.find((item) => {
          const r = item.getBoundingClientRect();
          return r.top < window.innerHeight * 0.55 && r.bottom > window.innerHeight * 0.45;
        });
        if (!el) return;
        const t = leerProgreso(el);
        // Solo sirve como referencia si está a mitad de recorrido
        if (t === null || t <= 1 || t >= 99) return;
        referencia = { el, t, y: window.scrollY };
        return;
      }

      if (Math.abs(window.scrollY - referencia.y) < 250) return;

      const t = leerProgreso(referencia.el);
      if (t === null || t <= 1 || t >= 99) {
        referencia = null; // se salió del rango medible: se reintenta luego
        return;
      }

      comprobado = true;
      if (Math.abs(t - referencia.t) < 0.5) {
        document.documentElement.classList.add('sin-scroll-anim');
      }
    }, { passive: true });
  }

  // =====================================================
  // VISOR DE IMÁGENES A PANTALLA COMPLETA (LIGHTBOX)
  // =====================================================
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxCaption = document.getElementById('lightboxCaption');
  const lightboxClose = document.getElementById('lightboxClose');

  if (lightbox && lightboxImg && lightboxClose) {
    let lastTrigger = null;
    const PLACEHOLDER = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

    const openLightbox = (src, caption, alt, trigger) => {
      lastTrigger = trigger || null;
      lightboxImg.decoding = 'async';
      lightboxImg.src = src;
      lightboxImg.alt = alt || '';
      lightboxCaption.textContent = caption || '';
      lightbox.hidden = false;
      // Bloquear el desplazamiento del fondo sin crear un contenedor de
      // scroll en el body (eso congelaría las animaciones de scroll)
      document.documentElement.classList.add('lightbox-open');
      lightboxClose.focus({ preventScroll: true });
    };

    const closeLightbox = () => {
      lightbox.hidden = true;
      lightboxImg.src = PLACEHOLDER;
      document.documentElement.classList.remove('lightbox-open');
      if (lastTrigger) lastTrigger.focus({ preventScroll: true });
      lastTrigger = null;
    };

    document.querySelectorAll('[data-zoom-src]').forEach((el) => {
      const open = () => {
        openLightbox(
          el.getAttribute('data-zoom-src'),
          el.getAttribute('data-zoom-caption'),
          el.querySelector('img')?.alt || '',
          el
        );
      };

      // Accesible también con teclado
      if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '0');
      el.setAttribute('role', 'button');
      el.setAttribute('aria-label',
        `Ampliar imagen: ${el.getAttribute('data-zoom-caption') || ''}`.trim());

      el.addEventListener('click', open);
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          open();
        }
      });
    });

    lightboxClose.addEventListener('click', closeLightbox);
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) closeLightbox();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !lightbox.hidden) closeLightbox();
    });
  }
});
