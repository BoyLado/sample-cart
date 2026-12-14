(() => {
  if (window.tncPolicyReady) return;
  window.tncPolicyReady = true;

  const cache = new Map();
  let dialog, title, body, current;

  const MOTION = { duration: 350, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' };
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
    const options = { ...MOTION, duration: 250, easing: 'ease-in', fill: 'forwards' };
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
    const host = document.createElement('tnc-policy');
    const root = host.attachShadow({ mode: 'open' });
    root.innerHTML = `
      <style>
        dialog { width: min(420px, 100%); max-width: 100%; height: min(640px, 85vh); margin: auto auto 0; padding: 0; border: 0; border-radius: 16px 16px 0 0; background: #fff; color: #222; font-family: inherit; text-align: left; overflow: hidden; }
        dialog[open] { display: flex; flex-direction: column; }
        dialog::backdrop { background: rgba(0,0,0,.5); }
        .head { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 14px 16px; border-bottom: 1px solid #eee; font-size: 16px; font-weight: 600; }
        button { border: 0; background: none; padding: 4px 8px; font-size: 26px; line-height: 1; cursor: pointer; color: #222; }
        .body { flex: 1; overflow-y: auto; overscroll-behavior: contain; padding: 16px; font-size: 14px; line-height: 1.6; overflow-wrap: break-word; }
        .body h1, .body h2, .body h3 { font-size: 15px; line-height: 1.4; }
        .body img, .body table { max-width: 100%; }
        a { color: #111; }
        @media (max-width: 600px) { dialog { width: 100%; } }
      </style>
      <dialog aria-labelledby="title">
        <div class="head"><span id="title"></span><button type="button" aria-label="Close">&times;</button></div>
        <div class="body" tabindex="0"></div>
      </dialog>`;
    document.body.append(host);
    dialog = root.querySelector('dialog');
    title = root.querySelector('#title');
    body = root.querySelector('.body');
    root.querySelector('button').addEventListener('click', slideOut);
    dialog.addEventListener('cancel', (e) => { e.preventDefault(); slideOut(); });
    dialog.addEventListener('click', (e) => { if (e.target === dialog) slideOut(); });
    // Para hindi magsara ang cart drawer kapag nag-click o nag-Esc dito
    ['click', 'keydown', 'keyup'].forEach((type) => host.addEventListener(type, (e) => e.stopPropagation()));
  }

  async function load(url) {
    if (cache.has(url)) return cache.get(url);
    const res = await fetch(url);
    if (!res.ok) throw new Error(res.status);
    const doc = new DOMParser().parseFromString(await res.text(), 'text/html');
    const content = doc.querySelector('.shopify-policy__body, .shopify-policy__container, main .rte');
    if (!content) throw new Error('No policy content');
    content.querySelectorAll('script, style').forEach((el) => el.remove());
    cache.set(url, content.innerHTML);
    return content.innerHTML;
  }

  async function open(url, label) {
    if (!dialog) build();
    current = url;
    title.textContent = label;
    body.textContent = 'Loading...';
    body.scrollTop = 0;
    slideIn();
    try {
      const html = await load(url);
      if (current === url) body.innerHTML = html;
    } catch (err) {
      if (current !== url) return;
      body.textContent = 'Could not load the policy here. ';
      const link = document.createElement('a');
      link.href = url;
      link.target = '_blank';
      link.textContent = 'Open in a new tab';
      body.append(link);
    }
  }

  document.addEventListener('click', (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    const path = e.composedPath();
    if (!path.some((el) => el.tagName === 'TNC-BOX' || el.tagName === 'TNC-POPUP')) return;
    const link = path.find((el) => el.tagName === 'A' && el.getAttribute('href')?.includes('/policies/'));
    if (!link) return;
    e.preventDefault();
    e.stopPropagation();
    open(link.href, link.textContent.trim());
  }, true);
})();