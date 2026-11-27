(() => {
  'use strict';
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;
  const nav = document.querySelector('.navigation');
  const menuButton = document.querySelector('.menu-button');
  const currentPage = document.body.dataset.page;
  nav?.querySelectorAll('a').forEach(link => { if (link.getAttribute('aria-current') === 'page') link.classList.add('is-active'); });

  // Mobile navigation
  menuButton?.addEventListener('click', () => {
    const isOpen = nav.classList.toggle('is-open');
    menuButton.setAttribute('aria-expanded', String(isOpen));
  });
  nav?.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
    nav.classList.remove('is-open');
    menuButton?.setAttribute('aria-expanded', 'false');
  }));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      nav?.classList.remove('is-open');
      menuButton?.setAttribute('aria-expanded', 'false');
    }
  });

  // Scroll reveals, with a safe fallback for older browsers.
  const revealItems = [...document.querySelectorAll('.reveal')];
  revealItems.forEach((item, index) => item.style.setProperty('--delay', `${(index % 3) * 75}ms`));
  if (!reducedMotion && 'IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -35px 0px' });
    revealItems.forEach(item => revealObserver.observe(item));
  } else {
    revealItems.forEach(item => item.classList.add('is-visible'));
  }

  // Reading progress indicator
  const progressBar = document.querySelector('.scroll-progress span');
  let scrollQueued = false;
  const updateProgress = () => {
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = maxScroll > 0 ? window.scrollY / maxScroll : 0;
    if (progressBar) progressBar.style.transform = `scaleX(${Math.min(1, Math.max(0, ratio))})`;
    scrollQueued = false;
  };
  window.addEventListener('scroll', () => {
    if (!scrollQueued) {
      window.requestAnimationFrame(updateProgress);
      scrollQueued = true;
    }
  }, { passive: true });
  updateProgress();

  // Subtle pointer light on desktop only.
  const pointerGlow = document.querySelector('.pointer-glow');
  if (finePointer && pointerGlow && !reducedMotion) {
    window.addEventListener('pointermove', event => {
      pointerGlow.style.left = `${event.clientX}px`;
      pointerGlow.style.top = `${event.clientY}px`;
      pointerGlow.style.opacity = '1';
    }, { passive: true });
    document.addEventListener('pointerleave', () => { pointerGlow.style.opacity = '0'; });
  }

  // Lightweight animated network canvas; no Three.js or build dependency required.
  const canvas = document.getElementById('network-canvas');
  if (canvas && !reducedMotion) {
    const context = canvas.getContext('2d', { alpha: true });
    if (context) {
      let width = 0;
      let height = 0;
      let particles = [];
      let frame = 0;
      let animationId = 0;
      const pointer = { x: -1000, y: -1000 };
      const dpr = Math.min(window.devicePixelRatio || 1, 1.6);

      const resize = () => {
        const rect = canvas.getBoundingClientRect();
        width = rect.width;
        height = rect.height;
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        context.setTransform(dpr, 0, 0, dpr, 0, 0);
        const count = Math.max(28, Math.min(76, Math.round(width / 17)));
        particles = Array.from({ length: count }, () => ({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - .5) * .22,
          vy: (Math.random() - .5) * .22,
          radius: Math.random() * 1.3 + .45
        }));
      };
      const draw = () => {
        context.clearRect(0, 0, width, height);
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          p.x += p.vx;
          p.y += p.vy;
          if (p.x < -10 || p.x > width + 10) p.vx *= -1;
          if (p.y < -10 || p.y > height + 10) p.vy *= -1;
          const dxp = p.x - pointer.x;
          const dyp = p.y - pointer.y;
          const distanceToPointer = Math.hypot(dxp, dyp);
          if (distanceToPointer < 110 && distanceToPointer > 0) {
            p.x += (dxp / distanceToPointer) * .16;
            p.y += (dyp / distanceToPointer) * .16;
          }
          context.beginPath();
          context.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          context.fillStyle = 'rgba(198,226,123,.58)';
          context.fill();
          for (let j = i + 1; j < particles.length; j++) {
            const q = particles[j];
            const dx = p.x - q.x;
            const dy = p.y - q.y;
            const distance = Math.hypot(dx, dy);
            if (distance < 115) {
              context.beginPath();
              context.moveTo(p.x, p.y);
              context.lineTo(q.x, q.y);
              context.strokeStyle = `rgba(166,190,151,${(1 - distance / 115) * .22})`;
              context.lineWidth = .7;
              context.stroke();
            }
          }
        }
        frame++;
        animationId = window.requestAnimationFrame(draw);
      };
      const onPointer = event => {
        const rect = canvas.getBoundingClientRect();
        pointer.x = event.clientX - rect.left;
        pointer.y = event.clientY - rect.top;
      };
      resize();
      draw();
      window.addEventListener('resize', resize, { passive: true });
      canvas.addEventListener('pointermove', onPointer, { passive: true });
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) window.cancelAnimationFrame(animationId);
        else draw();
      });
    }
  }

  // Current year in the footer.
  const year = document.getElementById('current-year');
  if (year) year.textContent = String(new Date().getFullYear());
})();

// Gentle pointer-driven 3D tilt on cards for mouse/trackpad users.
(() => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      !window.matchMedia('(pointer: fine)').matches) return;
  document.querySelectorAll('.interest-card, .project-card').forEach(card => {
    card.addEventListener('pointermove', event => {
      const rect = card.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      card.style.transform = `perspective(1100px) rotateX(${(-y * 3).toFixed(2)}deg) rotateY(${(x * 3).toFixed(2)}deg) translateY(-4px)`;
    });
    card.addEventListener('pointerleave', () => { card.style.transform = ''; });
  });
})();
