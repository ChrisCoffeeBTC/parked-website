(() => {
  const cv = document.getElementById('course');
  const ctx = cv.getContext('2d');
  const W = 640,
    H = 600;
  cv.width = W * 2;
  cv.height = H * 2;
  ctx.scale(2, 2);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const banner = document.getElementById('banner');
  const presets = document.getElementById('presets');
  const fields = ['sp', 'gl', 'tu', 'fa'];
  let lastFrame, timer;
  let scale, lastShot;
  const history = [];

  function val(id) {
    return parseFloat(document.getElementById(id).value);
  }
  function set(id, t) {
    document.getElementById(id).textContent = t;
  }

  function updateControls() {
    const ratings = fields.map(val).join(',');
    for (const button of presets.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', button.dataset.d === ratings);
    }
    set('spv', val('sp'));
    set('glv', val('gl'));
    set('tuv', val('tu'));
    set('fav', val('fa'));
    set('pwv', Math.round(val('pw')) + '%');
    const h = val('hz');
    set('hzv', h === 0 ? 'flat' : h > 0 ? h + '\u00B0 hyzer' : -h + '\u00B0 anhyzer');
    set('pinv', Math.round(val('pin')) + ' ft');
  }

  function simulate() {
    var sp = val('sp'),
      gl = val('gl'),
      tu = val('tu'),
      fa = val('fa');
    var pw = val('pw') / 100,
      hz = val('hz');
    var underpower = Math.max(0, 0.95 - pw) * 5;
    var tEff = tu + underpower + hz * 0.09;
    var fEff = Math.max(0, fa + hz * 0.07 + underpower * 0.4);
    if (hz < 0) tEff += hz * 0.05;
    var dist = (110 + sp * 22 + gl * 14) * (0.35 + 0.65 * pw);
    dist *= 1 - Math.abs(hz) * 0.0045;
    if (tEff < -2.5) dist *= 1 + (Math.abs(tEff) - 2.5) * 0.02;
    var pts = [],
      x = 0,
      N = 120;
    var spdScale = Math.min(1, (sp * pw) / 9);
    for (var i = 0; i <= N; i++) {
      var s = i / N;
      var tw = Math.exp(-Math.pow((s - 0.35) / 0.18, 2));
      var fw = s > 0.55 ? Math.pow((s - 0.55) / 0.45, 2) : 0;
      x += (-tEff * tw * 1.05 * spdScale - fEff * fw * 1.5) * (dist / N) * 0.16;
      pts.push({ x: x, y: s * dist });
    }
    return { pts: pts, dist: dist };
  }

  const x = (feet) => W / 2 + scale * feet;
  const y = (feet) => H - 42 - scale * feet;
  function circle(cx, cy, r, color, fill = false) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    if (fill) {
      ctx.fillStyle = color;
      ctx.fill();
    } else {
      ctx.strokeStyle = color;
      ctx.stroke();
    }
  }

  function course() {
    const cx = x(0),
      pinY = y(val('pin'));
    ctx.clearRect(0, 0, W, H);
    ctx.lineWidth = 1.4;
    // Contour lines at the edges of the fairway.
    ctx.strokeStyle = '#95ebac26';
    for (const side of [0, W]) {
      const dir = side === 0 ? 1 : -1;
      for (let i = 0; i < 9; i++) {
        const inset = side + dir * i * 16;
        ctx.beginPath();
        ctx.moveTo(inset, -8);
        ctx.bezierCurveTo(inset - dir * 150, 315, inset + dir * 180, 215, inset - dir * 25, 640);
        ctx.stroke();
      }
    }

    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.setLineDash([5, 8]);
    ctx.strokeStyle = '#c5f4d661';
    ctx.fillStyle = '#cce2d5';
    for (let d = 100; y(d) >= 25; d += 100) {
      ctx.beginPath();
      ctx.moveTo(28, y(d));
      ctx.lineTo(W - 28, y(d));
      ctx.stroke();
      ctx.fillText(d + ' ft', 28, y(d) - 8);
    }
    ctx.setLineDash([]);
    ctx.lineWidth = 2;
    circle(cx, pinY, 66 * scale, '#c7ebce80');
    circle(cx, pinY, 33 * scale, '#d8fbdaab');
    circle(cx, pinY, 11 * scale, '#dcfc57');
    circle(cx, pinY, 6, '#ffb14d', true);
    ctx.fillStyle = '#d1eddd';
    ctx.fillText('C2', cx + 66 * scale + 10, pinY - 12);
    ctx.fillText('C1', cx + 33 * scale + 10, pinY + 20);
    ctx.fillStyle = '#dcfc57';
    ctx.fillText('11 ft', cx - 11 * scale - 52, pinY + 5);
    circle(cx, y(0), 7, '#f8f8ef', true);
    ctx.fillStyle = '#f8f8ef';
    ctx.fillText('Tee', cx + 14, y(0) + 7);
  }

  function path(shot, fraction, ghost) {
    ctx.lineWidth = ghost ? 2.5 : 4;
    ctx.strokeStyle = ghost ? '#ffffff59' : '#dcfc57';
    const i = Math.round((shot.pts.length - 1) * fraction);
    ctx.beginPath();
    ctx.moveTo(x(0), y(0));
    for (let n = 0; n <= i; n++) ctx.lineTo(x(shot.pts[n].x), y(shot.pts[n].y));
    ctx.stroke();
    if (!ghost) circle(x(shot.pts[i].x), y(shot.pts[i].y), 7, '#fff', true);
  }

  function draw(shot, fraction = 1) {
    course();
    for (const prev of history) path(prev, 1, true);
    if (shot) path(shot, fraction, false);
  }

  function resetResult() {
    clearTimeout(timer);
    banner.classList.remove('show');
    for (const id of ['stDist', 'stDrift', 'stPin', 'stRes']) set(id, '—');
    document.getElementById('stRes').classList.remove('parked');
  }

  function score(shot, celebrate) {
    const end = shot.pts[shot.pts.length - 1];
    const distance = Math.hypot(end.x, end.y - val('pin'));
    const drift = Math.round(end.x);
    set('stDist', Math.round(end.y) + ' ft');
    set('stDrift', drift > 0 ? drift + ' ft R' : drift < 0 ? -drift + ' ft L' : '0 ft');
    set('stPin', Math.round(distance) + ' ft');
    set(
      'stRes',
      distance <= 11 ? 'Parked' : distance <= 33 ? 'Circle 1' : distance <= 66 ? 'Circle 2' : 'Fairway',
    );
    document.getElementById('stRes').classList.toggle('parked', distance <= 11);
    if (distance <= 11 && celebrate) {
      banner.classList.add('show');
      timer = setTimeout(() => banner.classList.remove('show'), 1800);
    }
  }

  function fitFlight(shot) {
    // Leave room for the longest throws, including all paths being compared.
    scale = (H - 84) / Math.max(480, shot?.dist || 0, ...history.map((item) => item.dist));
  }

  function throwDisc() {
    cancelAnimationFrame(lastFrame);
    resetResult();
    if (lastShot) history.push(lastShot);
    if (history.length > 10) history.shift();
    lastShot = null;
    const shot = simulate();
    fitFlight(shot);
    const results = document.querySelector('.results');
    if (results.getBoundingClientRect().bottom > innerHeight) {
      results.scrollIntoView({ block: 'nearest', behavior: reduced.matches ? 'instant' : 'smooth' });
    }
    const start = performance.now();
    function step(now) {
      const frac = reduced.matches ? 1 : Math.min(1, Math.max(0, (now - start) / 1800));
      draw(shot, 1 - Math.pow(1 - frac, 2.2));
      if (frac < 1) {
        lastFrame = requestAnimationFrame(step);
      } else {
        lastFrame = null;
        lastShot = shot;
        score(shot, true);
      }
    }
    step(start);
  }

  function clearShots() {
    cancelAnimationFrame(lastFrame);
    lastFrame = null;
    lastShot = null;
    history.length = 0;
    resetResult();
    fitFlight();
    draw();
  }

  presets.addEventListener('click', (event) => {
    const btn = event.target.closest('button');
    if (!btn) return;
    const ratings = btn.dataset.d.split(',');
    fields.forEach((field, i) => (document.getElementById(field).value = ratings[i]));
    updateControls();
  });
  for (const input of document.querySelectorAll('input[type=range]')) {
    input.addEventListener('input', updateControls);
  }
  document.getElementById('pin').addEventListener('input', () => {
    if (lastFrame != null) return;
    resetResult();
    draw(lastShot);
    if (lastShot) score(lastShot, false);
  });
  document.getElementById('throwBtn').addEventListener('click', throwDisc);
  document.getElementById('clearBtn').addEventListener('click', clearShots);
  updateControls();
  clearShots();
})();
