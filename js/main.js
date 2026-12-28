// Page behavior: scroll positions for the 3D layer, the budget form and the contact form.
(() => {
  'use strict';
  const cfg = Object.assign({ email: '', phone: '', monthlyFee: '', formEndpoint: '', minBudget: 500, maxBudget: 20000, startBudget: 3000 }, window.ADNEXXA);
  const $ = (id) => document.getElementById(id);
  const usd = (n) => '$' + Math.round(n).toLocaleString('en-US');
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

  /* ---------- Budget ---------- */
  const state = { amount: clamp(cfg.startBudget, cfg.minBudget, cfg.maxBudget), mode: 'both' };
  const range = $('budget-range'), amount = $('amount'), country = $('country'), forIran = $('for-iran'), go = $('go');
  const modes = [...document.querySelectorAll('[data-mode]')];
  range.min = cfg.minBudget; range.max = cfg.maxBudget; range.value = state.amount;
  $('min').textContent = usd(cfg.minBudget); $('max').textContent = usd(cfg.maxBudget);

  function renderBudget(keepText) {
    const blocked = country.value === 'iran' || forIran.checked, ask = !blocked && country.value === 'other';
    range.value = state.amount;
    if (!keepText) amount.value = state.amount.toLocaleString('en-US');
    $('per-day').textContent = 'About ' + usd(state.amount / 30) + ' a day';
    modes.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === state.mode)));
    $('split').textContent = state.mode === 'both'
      ? usd(state.amount / 2) + ' to each to start. We shift it as results come in.'
      : 'All ' + usd(state.amount) + ' to ' + (state.mode === 'gpt' ? 'ChatGPT Ads.' : 'Google Ads.');
    go.disabled = blocked;
    go.textContent = blocked ? 'Not available' : ask ? 'Ask us to check' : 'Start today';
    $('go-note').textContent = blocked
      ? "Google bars ads for businesses in Iran, even through someone else, and OpenAI's country list doesn't include Iran."
      : ask ? "We'll compare your country with each platform's current list."
      : 'We check your company first, then open accounts in your name.' + (cfg.monthlyFee ? ' Our fee, ' + cfg.monthlyFee + ', is separate.' : '');
    store.dirty = true;
  }
  const setAmount = (n) => { state.amount = clamp(n, cfg.minBudget, cfg.maxBudget); };

  range.addEventListener('input', () => { setAmount(+range.value); renderBudget(); });
  amount.addEventListener('input', () => { amount.value = amount.value.replace(/[^0-9,]/g, ''); setAmount(+amount.value.replace(/,/g, '') || cfg.minBudget); renderBudget(true); });
  amount.addEventListener('blur', () => renderBudget());
  country.addEventListener('change', () => renderBudget());
  forIran.addEventListener('change', () => renderBudget());
  modes.forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.mode; renderBudget(); }));
  document.querySelectorAll('[data-pick]').forEach((a) => a.addEventListener('click', () => { state.mode = a.dataset.pick; renderBudget(); }));

  // "Start today" carries the visitor's choices into the contact form
  go.addEventListener('click', () => {
    const where = { both: 'ChatGPT Ads and Google Ads', gpt: 'ChatGPT Ads', google: 'Google Ads' }[state.mode];
    $('message').value = "I'd like to start with " + usd(state.amount) + ' a month on ' + where + '. Company registered in: ' + country.selectedOptions[0].text + '.';
    $('contact').scrollIntoView();
    $('name').focus({ preventScroll: true });
  });

  /* ---------- Contact ---------- */
  const form = $('contact-form'), sent = $('sent');
  const direct = [cfg.email && ['mailto:' + cfg.email, cfg.email], cfg.phone && ['tel:' + cfg.phone.replace(/[^+\d]/g, ''), cfg.phone]].filter(Boolean);
  if (direct.length) {
    const p = $('direct'); p.hidden = false; p.textContent = 'Or reach us directly: ';
    direct.forEach(([href, text], i) => { if (i) p.append(' · '); const a = document.createElement('a'); a.href = href; a.textContent = text; p.append(a); });
  }
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!cfg.formEndpoint) { sent.textContent = "This form isn't connected yet, so nothing was sent."; return; }
    const button = form.querySelector('button'); button.disabled = true; sent.textContent = 'Sending…';
    try {
      const r = await fetch(cfg.formEndpoint, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
      if (!r.ok) throw new Error(r.status);
      store.wink = 1; form.reset(); sent.textContent = "Thanks. We'll get back to you soon.";
    } catch (err) {
      sent.textContent = "That didn't go through. Please try again" + (cfg.email ? ' or email ' + cfg.email + '.' : '.');
    }
    button.disabled = false;
  });

  /* ---------- Link between the page and the 3D layer ---------- */
  const sections = [...document.querySelectorAll('[data-sec]')], eyeBox = $('eye-box'), head = document.querySelector('.head');
  const copy = [0, 1, 2, 3].map((k) => { const el = document.querySelector('[data-lit="' + k + '"]'); return { el, parts: [...el.querySelectorAll('[data-in]')] }; });
  const store = {
    x: null, y: null, wink: 0, dirty: true,
    read() {
      const q = range.getBoundingClientRect(), b = eyeBox.getBoundingClientRect();
      return {
        s: window.scrollY,
        T: sections.map((e) => e.offsetTop),
        thumb: { x: q.left + 28 + (q.width - 56) * (state.amount - cfg.minBudget) / (cfg.maxBudget - cfg.minBudget), y: q.top + q.height / 2 },
        eye: { x: b.left + b.width / 2, y: b.top + b.height / 2, s: Math.min(b.width * 0.44, b.height * 0.76) }
      };
    },
    // the menu follows the page when it turns from dark to paper
    day(d) { head.classList.toggle('day', d > 0.5); },
    // the copy waits until the whole headline is lit, then comes in piece by piece
    light(k, v, out) {
      const { el, parts } = copy[k], shown = k === 0 || v > 0.8;
      el.style.opacity = 1 - out; el.style.visibility = !shown || out >= 1 ? 'hidden' : 'visible';
      parts.forEach((p) => { const n = clamp((v - 0.8 - 0.05 * (p.dataset.in - 1)) / 0.09, 0, 1), z = n * n * (3 - 2 * n); p.style.opacity = z; p.style.transform = z < 1 ? 'translateY(' + (1 - z) * 36 + 'px)' : 'none'; });
    }
  };
  addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; store.x = e.clientX / innerWidth; store.y = e.clientY / innerHeight; });
  document.documentElement.addEventListener('pointerleave', () => { store.x = store.y = null; });

  renderBudget();
  new window.Projector($('light'), $('ink'), store);
})();
