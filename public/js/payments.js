// Payments in the browser: pay in full or in part, auto-renew, payment history. Owner: Tomiris (Student 2).
// Demo only: the page sends a plan id and an amount. It never asks for card data.
(function () {
  'use strict';
  const FZ = (window.FZ = window.FZ || {});
  const { api, el, showMsg, fmtDateTime } = FZ;
  const money = (v) => '$' + Number(v).toFixed(0);

  // plans = list from /api/plans. onChange() is called after a payment (the page refreshes its status).
  function mount({ plans, onChange }) {
    const payBox = document.getElementById('pay-buttons');
    const partSel = document.getElementById('pay-part');
    const amountOf = (p) => Math.round(Number(p.price) * Number(partSel.value) * 100) / 100;
    const btns = [];
    const label = () => btns.forEach(({ b, p }) => { b.textContent = 'Pay $' + String(amountOf(p)) + ' · ' + p.name; });
    partSel.addEventListener('change', label);

    async function reload() {
      const { payments } = await api('/payments');
      const body = document.getElementById('payments');
      body.replaceChildren();
      payments.forEach((p) => body.appendChild(el('tr', {}, [
        el('td', { text: fmtDateTime(p.paid_at) }), el('td', { text: p.plan_name || '-' }),
        el('td', { text: '$' + Number(p.amount).toFixed(2).replace(/\.00$/, '') }), el('td', { text: p.status }),
      ])));
      if (payments.length === 0) body.appendChild(el('tr', {}, [el('td', { text: 'No payments yet', colspan: '4' })]));
    }

    plans.forEach((p) => {
      const b = el('button', { class: 'btn small', type: 'button', text: 'Pay ' + money(p.price) + ' · ' + p.name });
      btns.push({ b, p });
      b.addEventListener('click', async () => {
        b.disabled = true;
        try {
          const r = await api('/payments', 'POST', { plan_id: p.plan_id, amount: amountOf(p) });
          showMsg('pay-msg', 'Payment received (demo). +' + r.days_added + ' days. Membership paid until ' + r.valid_until, 'ok');
          await reload();
          if (onChange) await onChange();
        } catch (e) { showMsg('pay-msg', e.message); }
        b.disabled = false;
      });
      payBox.appendChild(b);
    });
    label();

    document.getElementById('auto-renew').addEventListener('change', async (ev) => {
      try {
        const r = await api('/payments/subscription', 'PATCH', { auto_renew: ev.target.checked });
        showMsg('sub-msg', r.auto_renew ? 'Automatic renewal is on' : 'Automatic renewal is off. Your paid time stays valid until ' + r.valid_until, 'ok');
      } catch (e) { ev.target.checked = !ev.target.checked; showMsg('sub-msg', e.message); }
    });

    return { reload };
  }

  FZ.payments = { mount };
})();
