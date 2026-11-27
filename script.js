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
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
        let saved = null;
        try { saved = localStorage.getItem('museo-tema'); } catch (err) {}
        if (!saved) applyTheme(e.matches ? 'dark' : 'light');
      });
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
      const card = cards[index];
      const trackRect = track.getBoundingClientRect();
      const cardRect = card.getBoundingClientRect();
      const delta = cardRect.left - trackRect.left - (trackRect.width - cardRect.width) / 2;
      track.scrollTo({ left: track.scrollLeft + delta, behavior: 'smooth' });
      updateDots(index);
    }

    // Actualización fluida a 60/120fps con requestAnimationFrame durante el deslizamiento con el dedo
    let trackTicking = false;
    const onTrackScroll = () => {
      const trackRect = track.getBoundingClientRect();
      const viewportCenter = trackRect.left + trackRect.width / 2;
      let closestIndex = 0;
      let closestDistance = Infinity;

      cards.forEach((card, i) => {
        const cardRect = card.getBoundingClientRect();
        const cardCenter = cardRect.left + cardRect.width / 2;
        const distance = Math.abs(viewportCenter - cardCenter);
        if (distance < closestDistance) {
          closestDistance = distance;
          closestIndex = i;
        }

        // Parallax fluido para navegadores sin scroll-timeline
        if (!supportsScrollTimeline) {
          const img = card.querySelector('.wc-card-window__img');
          if (img) {
            const offset = (cardCenter - viewportCenter) / trackRect.width;
            const clamped = Math.max(-1, Math.min(1, offset));
            const pos = 50 + clamped * 45;
            img.style.objectPosition = `${pos.toFixed(1)}% 50%`;
          }
        }
      });

      if (closestIndex !== currentIndex) {
        currentIndex = closestIndex;
        updateDots(closestIndex);
      }
      trackTicking = false;
    };

    track.addEventListener('scroll', () => {
      if (!trackTicking) {
        trackTicking = true;
        requestAnimationFrame(onTrackScroll);
      }
    }, { passive: true });
    window.addEventListener('resize', onTrackScroll, { passive: true });
    onTrackScroll();

    // Navegación con teclado
    track.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); scrollToCard(currentIndex + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); scrollToCard(currentIndex - 1); }
    });
    track.setAttribute('tabindex', '0');
  }

  // =====================================================
  // RECORRE EL MUSEO — Cover Flow / Enfoque con profundidad 3D
  // =====================================================
  const wc = document.getElementById('windowCarousel');
  if (wc) {
    const slides = Array.from(wc.querySelectorAll('.wc-slide'));

    let wcTicking = false;
    const updateCoverFlow = () => {
      const wcRect = wc.getBoundingClientRect();
      const viewportCenter = wcRect.left + wcRect.width / 2;

      slides.forEach((slide) => {
        const rect = slide.getBoundingClientRect();
        const slideCenter = rect.left + rect.width / 2;
        // Distancia normalizada al centro (0 = perfectamente centrado)
        const distFromCenter = Math.abs(slideCenter - viewportCenter);
        const maxDist = wcRect.width * 0.75;
        const normalized = Math.min(1, distFromCenter / maxDist); // 0 (centro) a 1 (lejos)
        const focusFactor = 1 - normalized; // 1 (centro) a 0 (lejos)

        // Las imágenes que no están enfocadas se echan un poco para atrás (Cover Flow)
        const scale = 0.85 + (0.17 * focusFactor); // 0.85 cuando está atrás, 1.02 cuando está enfocada
        const opacity = 0.55 + (0.45 * focusFactor); // 0.55 atrás, 1.0 enfocada
        const zIndex = Math.round(focusFactor * 20);

        slide.style.transform = `scale(${scale.toFixed(3)}) translateZ(0)`;
        slide.style.opacity = opacity.toFixed(3);
        slide.style.zIndex = zIndex;

        if (focusFactor > 0.85) {
          slide.style.boxShadow = '0 16px 36px rgba(0, 0, 0, 0.28)';
        } else {
          slide.style.boxShadow = '0 4px 14px rgba(0, 0, 0, 0.1)';
        }

        // Parallax interno de la ventana (para navegadores sin view-timeline)
        if (!supportsScrollTimeline) {
          const img = slide.querySelector('img');
          if (img) {
            const offset = (slideCenter - viewportCenter) / wcRect.width;
            const clamped = Math.max(-1, Math.min(1, offset));
            const pos = 50 + clamped * 45;
            img.style.objectPosition = `${pos.toFixed(1)}% 50%`;
          }
        }
      });
      wcTicking = false;
    };

    wc.addEventListener('scroll', () => {
      if (!wcTicking) {
        wcTicking = true;
        requestAnimationFrame(updateCoverFlow);
      }
    }, { passive: true });
    window.addEventListener('resize', updateCoverFlow, { passive: true });
    updateCoverFlow();

    // Indicador: ocultar la pista cuando el usuario ya deslizó
    const hint = document.querySelector('.wc-hint');
    if (hint) {
      wc.addEventListener('scroll', () => {
        if (wc.scrollLeft > 20) hint.style.opacity = '0';
      }, { passive: true, once: true });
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

  let navTicking = false;
  function updateActiveNav() {
    const scrollPos = window.scrollY + window.innerHeight * 0.35;
    let currentId = sections.length ? sections[0].id : '';

    sections.forEach((section) => {
      if (scrollPos >= section.offsetTop) currentId = section.id;
    });

    navItems.forEach((item) => {
      item.classList.toggle('is-active', item.getAttribute('href') === `#${currentId}`);
    });
    navTicking = false;
  }

  window.addEventListener('scroll', () => {
    if (!navTicking) {
      navTicking = true;
      requestAnimationFrame(updateActiveNav);
    }
  }, { passive: true });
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

    document.querySelectorAll('.info-card, .faq-item, .stat, .monumento-card, .curiosidad-item')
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
  // VISOR DE IMÁGENES A PANTALLA COMPLETA (LIGHTBOX)
  // =====================================================
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxCaption = document.getElementById('lightboxCaption');
  const lightboxClose = document.getElementById('lightboxClose');

  if (lightbox && lightboxImg && lightboxClose) {
    const openLightbox = (src, caption, alt) => {
      lightboxImg.src = src;
      lightboxImg.alt = alt || '';
      lightboxCaption.textContent = caption || '';
      lightbox.hidden = false;
      document.body.style.overflow = 'hidden';
      lightboxClose.focus();
    };

    const closeLightbox = () => {
      lightbox.hidden = true;
      lightboxImg.src = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
      document.body.style.overflow = '';
    };

    document.querySelectorAll('[data-zoom-src]').forEach((el) => {
      el.addEventListener('click', () => {
        openLightbox(
          el.getAttribute('data-zoom-src'),
          el.getAttribute('data-zoom-caption'),
          el.querySelector('img')?.alt || ''
        );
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
