// Only enable hosted product pages after sample and fulfillment checks.
// Keep URLs empty for any concepts. Checkout never runs on this site.
(() => {
  const shop = document.getElementById('merch');
  if (!shop) return;
  const productURLs = {
    summit: '',
    pines: '',
    eagle: '',
    jersey: '',
    tee: '',
  };
  const hosts = ['shop.parkeddiscgolf.net'];
  const discs = {
    summit: ['Summit · Electric lime', 'Lime disc with a mountain sunrise stamp'],
    pines: ['Pines · Forest green', 'Green disc with a gold basket and pine trees'],
    eagle: ['Eagle · Blaze orange', 'Blaze orange disc with a soaring eagle stamp'],
  };

  function verifiedURL(value) {
    if (!value) return null;
    try {
      const url = new URL(value);
      if (
        url.protocol !== 'https:' ||
        !hosts.includes(url.hostname) ||
        url.username ||
        url.password ||
        url.port ||
        url.pathname === '/'
      )
        return null;
      return url.href;
    } catch {
      return null;
    }
  }

  const anyLive = Object.values(productURLs).some(verifiedURL);
  function updateProduct(item) {
    const url = verifiedURL(productURLs[item.dataset.product]);
    item.querySelector('.store-link')?.remove();
    if (!anyLive) return;
    const action = document.createElement(url ? 'a' : 'p');
    action.className = 'store-link';
    if (url) {
      action.href = url;
      action.classList.add('text-link');
      action.textContent =
        'Shop ' + (discs[item.dataset.product]?.[0] || item.querySelector('h3').textContent) + ' ↗';
    } else {
      action.textContent = 'Coming soon';
    }
    item.append(action);
  }

  const selector = shop.querySelector('fieldset');
  const disc = selector.closest('article');
  function selectDisc() {
    const variant = selector.querySelector('input:checked').value;
    const [name, alt] = discs[variant];
    disc.dataset.product = variant;
    disc.querySelector('#variant-name').textContent = name;
    disc.querySelector('img').alt = alt;
    disc.querySelector('[data-zoom]').setAttribute('aria-label', 'Enlarge the ' + name + ' disc');
    updateProduct(disc);
  }
  selector.hidden = false;
  selector.addEventListener('change', selectDisc);
  window.addEventListener('pageshow', selectDisc);
  if (anyLive) {
    shop.dataset.shopState = 'open';
    shop.querySelector('#shop-status').textContent = 'Shop the collection';
    shop.querySelector('#gear-about').textContent =
      'Check the shop for current prices, sizes and delivery options. Designs marked coming soon are previews.';
    shop.querySelectorAll('article').forEach(updateProduct);
  }
})();
