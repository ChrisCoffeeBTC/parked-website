(() => {
  const header = document.querySelector('.site-header');
  const toggle = document.querySelector('.menu-toggle');
  const menu = document.getElementById('site-menu');
  if (!header || !toggle || !menu) return;
  const mobile = window.matchMedia('(max-width: 960px)');
  function setOpen(open) {
    toggle.setAttribute('aria-expanded', String(open));
    menu.hidden = mobile.matches && !open;
    toggle.querySelector('[data-menu-label]').textContent = open ? 'Close' : 'Menu';
  }
  function reset() {
    toggle.hidden = !mobile.matches;
    setOpen(false);
  }
  toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
  menu.addEventListener('click', (event) => {
    if (event.target.closest('a') && mobile.matches) setOpen(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && mobile.matches && !menu.hidden) {
      setOpen(false);
      toggle.focus();
    }
  });
  document.addEventListener('click', (event) => {
    if (mobile.matches && !header.contains(event.target)) setOpen(false);
  });
  header.addEventListener('focusout', (event) => {
    if (mobile.matches && event.relatedTarget && !header.contains(event.relatedTarget)) setOpen(false);
  });
  mobile.addEventListener('change', reset);
  reset();
})();

// Pair each explanation with screens from the app. The native disclosures
// and the first screen pair are still useful if JavaScript is off.
(() => {
  const scene = document.querySelector('.device-scene');
  if (!scene) return;
  const details = document.querySelectorAll('.features details');
  const screens = {
    near: 'Nearby courses in Parked, including Maple Hill Gold',
    pin: 'Course details at Maple Hill Gold with a link to directions',
    birdie: 'Logging a birdie on the third hole',
    parked: 'Marking the tee shot as parked on hole 3',
  };
  function show(item) {
    if (!item.open) return;
    const front = item.dataset.preview;
    const back = front === 'near' ? 'parked' : 'pin';
    for (const other of details) {
      if (other !== item) other.open = false;
    }
    for (const [position, name] of Object.entries({ front, back })) {
      const img = scene.querySelector('.' + position + ' img');
      const path = '/images/app/' + name + '.webp';
      if (img.getAttribute('src') === path) continue;
      img.src = path;
      img.alt = screens[name];
    }
  }
  details.forEach((item) => item.addEventListener('toggle', () => show(item)));
})();

// Leave each link's normal destination available for older browsers, new
// tabs and no-script visits. Movies have music and on-screen text only.
(() => {
  const dialog = document.getElementById('viewer');
  if (!dialog?.showModal) return;
  const heading = dialog.querySelector('h2');
  const body = dialog.querySelector('.viewer-content');
  let retry;
  let objectURL;

  function movie(link) {
    const live = link.dataset.film === 'live';
    const vertical = live || matchMedia('(orientation: portrait)').matches;
    const ratio = vertical ? '9x16' : '16x9';
    const player = document.createElement('video');
    player.playsInline = true;
    player.controls = true;
    if (vertical) player.className = 'portrait';
    if (!live) player.poster = '/images/trailer-' + ratio + '.webp';
    player.src = live ? link.href : '/films/parked-' + ratio + '.mp4';
    heading.textContent = live ? 'Go Live preview' : 'Parked Disc Golf trailer';
    player.setAttribute('aria-label', heading.textContent);
    const description = document.createElement('p');
    description.id = 'film-description';
    description.className = 'sr';
    description.textContent =
      'Music plays over an example round. ' +
      (live
        ? 'Maya taps Go Live and Share with friends. The Clubhouse updates as she parks hole 3 and moves to hole 4. A friend comments on the park job.'
        : 'A disc lands by the third basket. Maya marks the birdie as parked. Friends see her live card and ask how she took five on the next par three. She replies, “That tree moved.” Parked shows directions to Maple Hill Gold and an 18-hole scorecard ready to share.');
    player.setAttribute('aria-describedby', description.id);
    const source = player.src;
    function unavailable() {
      const message = document.createElement('p');
      const direct = document.createElement('a');
      direct.href = source;
      direct.textContent = 'Open the MP4';
      message.append('The video couldn’t play here. ', direct);
      body.replaceChildren(message);
    }
    // Some static hosts return the entire MP4 to a byte-range request.
    // Give players that require ranges a seekable local URL on failure.
    player.addEventListener(
      'error',
      async () => {
        if (!player.isConnected) return;
        retry = new AbortController();
        try {
          const response = await fetch(source, { signal: retry.signal });
          if (!response.ok) throw new Error('Video unavailable');
          const blob = await response.blob();
          if (!player.isConnected) return;
          objectURL = URL.createObjectURL(blob);
          player.addEventListener('error', unavailable, { once: true });
          player.src = objectURL;
          player.play().catch(() => {});
        } catch {
          if (player.isConnected) unavailable();
        }
      },
      { once: true },
    );
    body.append(player, description);
    player.play().catch(() => {}); // Controls remain available for manual playback.
  }

  function still(link) {
    if (link.hasAttribute('data-zoom')) {
      const item = link.closest('article');
      const view = document.createElement('div');
      view.className = 'product';
      view.dataset.product = item.dataset.product;
      const img = link.querySelector('img').cloneNode(false);
      img.loading = 'eager';
      view.append(img);
      body.append(view);
      heading.textContent =
        item.querySelector('h3').textContent + ' · ' + item.querySelector('p').textContent;
    } else {
      const img = new Image();
      img.src = link.href;
      img.alt = document.querySelector('.card img').alt;
      body.append(img);
      heading.textContent = 'Sample scorecard';
    }
  }

  document.querySelectorAll('[data-film], [data-enlarge], [data-zoom]').forEach((link) => {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      dialog.showModal();
      if (link.dataset.film) movie(link);
      else still(link);
    });
  });
  dialog.querySelector('.dismiss').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    retry?.abort();
    body.querySelector('video')?.pause();
    body.replaceChildren();
    if (objectURL) URL.revokeObjectURL(objectURL);
    objectURL = null;
  });
})();
