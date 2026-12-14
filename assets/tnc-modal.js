(() => {
  if (window.tncModalReady) return;
  window.tncModalReady = true;

  const KEY = 'Agree to the Shipping and Return Policy on';
  let dialog, input, targetUrl;

  function pacificStamp(date = new Date()) {
    const parts = (options) => Object.fromEntries(
      new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', ...options })
        .formatToParts(date)
        .map((p) => [p.type, p.value])
    );
    const t = parts({
      weekday: 'short', month: 'short', day: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit', second: '2-digit',
      hourCycle: 'h23', timeZoneName: 'longOffset'
    });
    const offset = t.timeZoneName.replace(':', '');
    const zone = parts({ timeZoneName: 'long' }).timeZoneName;
    return `${t.weekday} ${t.month} ${t.day} ${t.year} ${t.hour}:${t.minute}:${t.second} ${offset} (${zone})`;
  }

  const MOTION = { duration: 450, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' };
  const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let closing = false;

  function slideIn() {
    dialog.showModal();
    if (still()) return;
    dialog.animate({ transform: ['translateY(100%)', 'translateY(0)'] }, MOTION);
    dialog.animate({ opacity: [0, 1] }, { ...MOTION, pseudoElement: '::backdrop' });
  }

  function slideOut() {
    if (closing) return;
    if (still()) return dialog.close();
    closing = true;
    const options = { ...MOTION, duration: 350, fill: 'forwards' };
    const panel = dialog.animate({ transform: ['translateY(0)', 'translateY(100%)'] }, options);
    const shade = dialog.animate({ opacity: [1, 0] }, { ...options, pseudoElement: '::backdrop' });
    panel.finished.finally(() => {
      dialog.close();
      panel.cancel();
      shade.cancel();
      closing = false;
    });
  }

  function build() {
    const host = document.createElement('tnc-popup');
    const root = host.attachShadow({ mode: 'open' });
    root.innerHTML = `
      <style>
        dialog { width: min(420px, 100%); max-width: 100%; margin: auto auto 0; padding: 0; border: 0; border-radius: 16px 16px 0 0; background: #fff; color: #222; font-family: inherit; text-align: left; will-change: transform; }
        dialog::backdrop { background: rgba(0,0,0,.5); }
        @media (max-width: 600px) { dialog { width: 100%; } }
        .head { display: flex; justify-content: space-between; align-items: center; padding: 14px 16px; border-bottom: 1px solid #eee; font-size: 16px; font-weight: 600; }
        button { border: 0; background: none; font-size: 24px; line-height: 1; cursor: pointer; color: #222; }
        .row { display: flex; gap: 14px; align-items: flex-start; margin: 16px; padding: 14px; background: #fafafa; border: 1px solid #eee; font-size: 14px; line-height: 1.5; cursor: pointer; -webkit-tap-highlight-color: transparent; }
        input { width: 20px; height: 20px; margin: 1px 0 0; flex-shrink: 0; accent-color: #111; cursor: pointer; }
        a { color: #111; font-weight: 500; }
        .note { margin: 0 16px 16px; font-size: 12px; color: #777; }
      </style>
      <dialog aria-labelledby="title">
        <div class="head"><span id="title">Before you continue</span><button type="button" aria-label="Close">&times;</button></div>
        <label class="row">
          <input type="checkbox" id="agree">
          <span>I have read and agree to the
            <a href="/policies/shipping-policy" target="_blank">Shipping Policy</a> and
            <a href="/policies/refund-policy" target="_blank">Return Policy</a>.</span>
        </label>
        <p class="note">Tick the box to go to checkout.</p>
      </dialog>`;
    document.body.append(host);
    dialog = root.querySelector('dialog');
    input = root.querySelector('input');
    root.querySelector('button').addEventListener('click', slideOut);
    dialog.addEventListener('cancel', (e) => { e.preventDefault(); slideOut(); });
    dialog.addEventListener('click', (e) => { if (e.target === dialog) slideOut(); });
    root.querySelectorAll('a').forEach((a) => a.addEventListener('click', (e) => e.stopPropagation()));
    input.addEventListener('change', () => {
      if (!input.checked) return;
      input.disabled = true;
      const params = new URLSearchParams({
        [`attributes[${KEY}]`]: pacificStamp(),
        payment: 'shop_pay'
      });
      window.location.href = `${targetUrl}?${params}`;
    });
  }

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.tnc-buy-now');
    if (!btn) return;
    const form = btn.closest('form');
    if (!form || form.querySelector('[name="add"]')?.disabled) return;
    const data = new FormData(form);
    const id = data.get('id');
    if (!id) return;
    targetUrl = `/cart/${id}:${data.get('quantity') || 1}`;
    if (!dialog) build();
    input.checked = false;
    input.disabled = false;
    slideIn();
  });

  window.addEventListener('pageshow', () => dialog?.close());
})();