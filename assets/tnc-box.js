if (!customElements.get('tnc-box')) {
  const KEY = 'Agree to the Shipping and Return Policy on';

  const saveAttribute = (value) =>
    fetch((window.Shopify?.routes?.root || '/') + 'cart/update.js', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ attributes: { [KEY]: value } }),
      keepalive: true
    }).catch((err) => console.error('TnC save failed', err));

  customElements.define('tnc-box', class extends HTMLElement {
    connectedCallback() {
      if (this.shadowRoot) return;
      const root = this.attachShadow({ mode: 'open' });
      root.append(this.querySelector('template').content.cloneNode(true));
      this.input = root.querySelector('input');
      this.wrap = root.querySelector('.wrap');
      this.input.checked = sessionStorage.getItem('tnc') === '1';
      this.input.addEventListener('change', () => {
        sessionStorage.setItem('tnc', this.input.checked ? '1' : '0');
        this.wrap.classList.remove('invalid');
        if (!this.input.checked) saveAttribute('');
      });
    }
  });

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[name="checkout"], a[href*="/checkout"]');
    if (!btn) return;
    const area = btn.closest('#ccd-drawer, cart-drawer') || document.querySelector('main');
    const box = area && area.querySelector('tnc-box');
    if (!box || !box.input) return;

    if (!box.input.checked) {
      e.preventDefault();
      e.stopImmediatePropagation();
      box.wrap.classList.add('invalid');
      box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        box.wrap.animate(
          { transform: ['translateX(0)', 'translateX(-6px)', 'translateX(6px)', 'translateX(-4px)', 'translateX(4px)', 'translateX(0)'] },
          { duration: 400, delay: 250, easing: 'ease-in-out' }
        );
      }
      box.wrap.querySelector('.card').animate(
        { boxShadow: ['0 0 0 0 rgba(198,40,40,.6)', '0 0 0 8px rgba(198,40,40,0)'] },
        { duration: 700, delay: 250, iterations: 2 }
      );
      return;
    }

    const stamp = new Date().toString();

    // Cart page: isasabay sa pag-submit ng form
    if (btn.form) {
      const field = document.createElement('input');
      field.type = 'hidden';
      field.name = `attributes[${KEY}]`;
      field.value = stamp;
      btn.form.append(field);
      return;
    }

    // Drawer: i-save muna bago lumipat sa checkout
    e.preventDefault();
    e.stopImmediatePropagation();
    saveAttribute(stamp).finally(() => {
      window.location.href = btn.href || '/checkout';
    });
  }, true);
}