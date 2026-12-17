(() => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = document.querySelector('[data-matrix]');

  if (canvas) {
    const ctx = canvas.getContext('2d');
    const glyphs = [...'0123456789ABCDEF'];
    const spacing = 21;
    const canvasOverscan = 320;
    let width = 0;
    let height = 0;
    let columns = [];
    let lastFrame = 0;

    function paint(elapsed = 0, time = 0) {
      ctx.clearRect(0, 0, width, height);
      ctx.font = '16px ui-monospace, SFMono-Regular, Consolas, monospace';
      ctx.textAlign = 'center';
      columns.forEach((column, index) => {
        column.row += elapsed * column.speed;
        if (column.row * spacing > column.endY + 13 * spacing) {
          column.row = -Math.random() * 18;
          column.endY = streamEnd();
        }
        for (let trail = 0; trail < 13; trail++) {
          const row = Math.floor(column.row) - trail;
          const y = row * spacing;
          if (y < -spacing || y > column.endY) continue;
          const glyphIndex = Math.abs(index * 17 + row * 11 + (trail === 0 ? Math.floor(time / 300) : 0)) % glyphs.length;
          const alpha = trail === 0 ? 0.96 : Math.max(0.2, 0.76 - trail * 0.045);
          ctx.fillStyle = `rgba(255, ${trail === 0 ? 238 : 181}, ${trail === 0 ? 247 : 224}, ${alpha})`;
          ctx.fillText(glyphs[glyphIndex], column.x, y);
        }
      });
    }

    function streamEnd() {
      return Math.max(spacing * 12, height - canvasOverscan - 10 - Math.random() * 600);
    }

    function resize() {
      const bounds = canvas.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = bounds.width;
      height = bounds.height;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      columns = Array.from({ length: Math.ceil(width / spacing) }, (_, index) => {
        const endY = streamEnd();
        return {
          x: index * spacing + spacing / 2,
          row: Math.random() * (endY / spacing + 4),
          endY,
          speed: 2 + Math.random() * 2.5
        };
      });
      paint();
    }

    function animate(time) {
      const elapsed = lastFrame ? Math.min((time - lastFrame) / 1000, 0.05) : 0;
      lastFrame = time;
      paint(elapsed, time);
      requestAnimationFrame(animate);
    }

    resize();
    new ResizeObserver(resize).observe(canvas);
    if (!reducedMotion) requestAnimationFrame(animate);
  }

  if (reducedMotion || !('IntersectionObserver' in window)) return;

  document.documentElement.classList.add('motion-ready');
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -25px 0px' });
  document.querySelectorAll('.reveal').forEach((item) => observer.observe(item));

  const cards = [...document.querySelectorAll('.interest-card')];
  let frame = 0;
  function updateScrollMotion() {
    frame = 0;
    cards.forEach((card) => {
      const rect = card.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > window.innerHeight) return;
      const center = rect.top + rect.height / 2;
      const proximity = 1 - Math.min(1, Math.abs(center - window.innerHeight / 2) / window.innerHeight);
      card.style.setProperty('--scroll-scale', (0.975 + proximity * 0.025).toFixed(3));
    });
  }
  function requestUpdate() {
    if (!frame) frame = requestAnimationFrame(updateScrollMotion);
  }
  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', requestUpdate);
  requestUpdate();
})();
