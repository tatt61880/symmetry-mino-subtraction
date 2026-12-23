(function () {
  'use strict';

  const stage = document.getElementById('icon-animation');
  const canvas = stage.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!stage.showModal || !ctx) return;

  function bind(selector, scene) {
    const button = document.querySelector(selector);
    const image = button.querySelector('img');
    const enable = () => {
      button.disabled = !image.naturalWidth;
    };
    if (image.complete) enable();
    else image.addEventListener('load', enable, { once: true });
    button.addEventListener('click', (event) => play(event, image, scene));
  }

  function ease(t) {
    const v = Math.max(0, Math.min(1, t));
    return v * v * (3 - 2 * v);
  }

  function play(event, image, scene) {
    if (stage.open) return;
    const rect = image.getBoundingClientRect();
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const reduced = motion.matches;
    const controller = new AbortController();
    const { signal } = controller;
    stage.setAttribute('aria-label', scene.label);
    stage.classList.toggle('from-pointer', event.detail > 0);
    stage.showModal();
    const { clientWidth: width, clientHeight: height } = canvas;
    const density = Math.min(window.devicePixelRatio, 3, 2880 / Math.max(width, height));
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    const scale = Math.min(width / 400, height / 400, 1.5);
    const start = performance.now();
    image.style.visibility = 'hidden';
    const x = window.scrollX;
    const y = window.scrollY;
    window.addEventListener(
      'scroll',
      () => {
        if (x !== window.scrollX || y !== window.scrollY) stop();
      },
      { signal },
    );
    for (const type of ['pagehide', 'resize', 'orientationchange']) window.addEventListener(type, stop, { signal });
    motion.addEventListener('change', stop, { signal });
    document.addEventListener('visibilitychange', stop, { signal });
    stage.addEventListener('click', stop, { signal });
    stage.addEventListener('cancel', stop, { signal });
    stage.addEventListener(
      'keydown',
      (e) => {
        if (e.key === 'Tab') stop();
      },
      { signal },
    );
    let frame;
    tick(start);

    function tick(now) {
      const elapsed = Math.max(0, (now - start) / 1000);
      if (elapsed >= scene.duration) return stop();
      const t = reduced ? scene.still : elapsed;
      const amount = ease(Math.min(t, scene.duration - t) / 0.4);
      stage.style.backgroundColor = 'rgba(255,255,255,' + amount + ')';
      ctx.save();
      ctx.scale(density, density);
      ctx.clearRect(0, 0, width + 1, height + 1);
      ctx.translate(
        (rect.left + rect.width / 2) * (1 - amount) + (width / 2) * amount,
        (rect.top + rect.height / 2) * (1 - amount) + (height / 2) * amount,
      );
      const size = (rect.width / scene.size) * (1 - amount) + scale * amount;
      ctx.scale(size, size);
      if (amount < 1) {
        ctx.globalAlpha = 1 - amount;
        ctx.drawImage(image, -scene.size / 2, -scene.size / 2, scene.size, scene.size);
      }
      ctx.globalAlpha = amount;
      scene.draw(t, image);
      ctx.restore();
      frame = reduced ? setTimeout(stop, 1800) : requestAnimationFrame(tick);
    }

    function stop() {
      controller.abort();
      if (reduced) clearTimeout(frame);
      else cancelAnimationFrame(frame);
      image.style.removeProperty('visibility');
      stage.close();
      canvas.width = 0;
    }
  }

  // ヘッダーと同じ5×5の図形。水色の中心は格子点、全体の中心はマスの中央。
  const shape = ['AAAB.', 'A.BBB', 'ABBBA', 'AAB.A', '.AAAA'];
  const pitch = 46;
  const blue = '#0054dc';
  const purple = '#9400bd';

  function dot(x, y, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 2 * Math.PI);
    ctx.fill();
  }

  function blocks(part, angle, pivotX, pivotY) {
    ctx.save();
    ctx.translate(pivotX, pivotY);
    ctx.rotate(angle);
    ctx.translate(-pivotX, -pivotY);
    for (const [row, letters] of shape.entries()) {
      for (const [column, cell] of [...letters].entries()) {
        if (cell === '.' || (part && part !== cell)) continue;
        const x = (column - 2.5) * pitch;
        const y = (row - 2.5) * pitch;
        ctx.fillStyle = cell === 'A' ? '#ffbdce' : '#37e4ee';
        ctx.fillRect(x, y, pitch, pitch);
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = cell === 'A' ? '#dc7994' : '#00acbc';
        ctx.strokeRect(x, y, pitch, pitch);
      }
    }
    ctx.restore();
  }

  function drawBoard(t) {
    const first = ease((t - 0.65) / 1.18) * Math.PI;
    const second = ease((t - 2.55) / 1.26) * Math.PI;
    const whole = t >= 2.3;
    const color = whole ? purple : blue;
    const x = pitch / 2;
    const y = -pitch / 2;
    ctx.lineWidth = 1;
    ctx.strokeStyle = '#acb7ce';
    for (let i = 0; i <= 5; i++) {
      const pos = (i - 2.5) * pitch;
      ctx.beginPath();
      ctx.moveTo(-124, pos);
      ctx.lineTo(124, pos);
      ctx.moveTo(pos, -124);
      ctx.lineTo(pos, 124);
      ctx.stroke();
    }
    ctx.save();
    ctx.globalAlpha *= 0.24;
    blocks('', 0, 0, 0);
    ctx.restore();
    if (!whole) {
      blocks('A', 0, 0, 0);
      blocks('B', first, x, y);
    } else {
      // AとBの色が入れ替わるマスもあるが、外形と穴は元に重なる。
      blocks('', second, 0, 0);
    }

    ctx.save();
    ctx.rotate(second);
    dot(x, y, 9, blue);
    dot(x, y, 5, '#ffffff');
    ctx.restore();
    dot(0, 0, 10, purple);
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    const turn = whole ? second : first;
    const radius = whole ? 171 : 166;
    const cx = whole ? 0 : x;
    const cy = whole ? 0 : y;
    ctx.arc(cx, cy, radius, -Math.PI, -Math.PI + turn);
    ctx.stroke();
    dot(cx - radius, cy, 4, color);
    dot(cx - radius * Math.cos(turn), cy - radius * Math.sin(turn), 6, color);
    ctx.font = 'bold 21px sans-serif';
    ctx.fillStyle = color;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillText((whole ? '全体' : '水色') + '　' + Math.round((turn * 180) / Math.PI) + '°', 0, 180);
  }

  bind('.header-icon', { size: 266, duration: 5.28, still: 4.3, label: stage.getAttribute('aria-label'), draw: drawBoard });
})();
