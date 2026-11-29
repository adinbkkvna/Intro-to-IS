// Frontend logic for all pages. Owner: Adina (Student 4).
// Safe by design: text from the server is put into the page with textContent, never innerHTML.
(function () {
  'use strict';

  // ---------- helpers ----------
  async function api(path, method, body) {
    const res = await fetch('/api' + path, {
      method: method || 'GET',
      headers: body ? { 'Content-Type': 'application/json' } : {},
      credentials: 'same-origin',
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.error || 'Something went wrong');
      err.status = res.status;
      throw err;
    }
    return data;
  }

  function el(tag, attrs, children) {
    const node = document.createElement(tag);
    Object.entries(attrs || {}).forEach(([k, v]) => {
      if (k === 'class') node.className = v;
      else if (k === 'text') node.textContent = v;
      else node.setAttribute(k, v);
    });
    (children || []).forEach((c) => node.appendChild(c));
    return node;
  }

  function showMsg(id, text, kind) {
    const box = document.getElementById(id);
    if (!box) return;
    box.textContent = text;
    box.className = 'msg ' + (kind || 'error');
  }

  // ★★★★☆ as text (never HTML)
  function stars(n) {
    const box = el('span', { class: 'stars', 'aria-label': n + ' of 5 stars', title: n + ' of 5' });
    for (let i = 1; i <= 5; i++) box.appendChild(el('span', { class: i <= Math.round(n) ? '' : 'off', text: '★' }));
    return box;
  }

  const fmtTime = (iso) => new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const fmtDay = (iso) => new Date(iso).toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' });
  const fmtDateTime = (iso) => new Date(iso).toLocaleString([], { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

  // ---------- top bar ----------
  async function renderNav() {
    const nav = document.getElementById('nav');
    if (!nav) return null;
    let me = null;
    try { me = (await api('/me')).member; } catch (e) { /* not logged in */ }
    const page = document.body.dataset.page;
    const link = (href, text, key) => el('a', { href, class: 'link' + (page === key ? ' active' : ''), text });
    const inner = el('div', { class: 'nav-inner' }, [
      el('a', { href: '/', class: 'brand' }, [document.createTextNode('Fit'), el('span', { text: 'Zone' })]),
    ]);
    if (me) {
      inner.appendChild(link('/sessions.html', 'Classes', 'sessions'));
      inner.appendChild(link('/trainers.html', 'Trainers', 'trainers'));
      const prof = link('/profile.html', 'Profile', 'profile');
      try {
        const n = (await api('/me/notifications')).unread;
        if (n > 0) prof.appendChild(el('span', { class: 'count', text: String(n) }));
      } catch (e) { /* ignore */ }
      inner.appendChild(prof);
      if (me.role === 'staff' || me.role === 'admin') {
        inner.appendChild(link('/manage.html', 'Schedule', 'manage'));
        inner.appendChild(link('/admin.html', 'Manager report', 'admin'));
      }
      const out = el('button', { class: 'link', type: 'button', text: 'Log out' });
      out.addEventListener('click', async () => { await api('/auth/logout', 'POST', {}); location.href = '/'; });
      inner.appendChild(out);
    } else {
      inner.appendChild(link('/', 'Log in', 'login'));
      inner.appendChild(el('a', { href: '/register.html', class: 'btn small', text: 'Sign up' }));
    }
    nav.replaceChildren(inner);
    return me;
  }

  // ---------- pages ----------
  const pages = {
    async register(me) {
      if (me) { location.href = '/sessions.html'; return; }
      const { plans } = await api('/plans');
      const select = document.getElementById('plan_id');
      plans.forEach((p) => select.appendChild(el('option', { value: p.plan_id, text: p.name + ' ($' + Number(p.price).toFixed(0) + ')' })));

      const pw = document.getElementById('password');
      const rules = {
        len: [(v) => v.length >= 8, 'At least 8 characters'],
        letter: [(v) => /[A-Za-z]/.test(v), 'A letter'],
        digit: [(v) => /[0-9]/.test(v), 'A digit'],
      };
      const box = document.getElementById('pw-rules');
      const chips = {};
      Object.entries(rules).forEach(([k, r]) => { chips[k] = el('span', { text: r[1] }); box.appendChild(chips[k]); });
      pw.addEventListener('input', () => Object.entries(rules).forEach(([k, r]) => chips[k].classList.toggle('met', r[0](pw.value))));

      document.getElementById('form').addEventListener('submit', async (ev) => {
        ev.preventDefault();
        try {
          await api('/auth/register', 'POST', {
            full_name: document.getElementById('full_name').value,
            email: document.getElementById('email').value,
            password: pw.value,
            plan_id: Number(select.value),
          });
          location.href = '/sessions.html';
        } catch (e) { showMsg('msg', e.message); }
      });
    },

    async login(me) {
      if (me) { location.href = '/sessions.html'; return; }
      document.getElementById('form').addEventListener('submit', async (ev) => {
        ev.preventDefault();
        try {
          await api('/auth/login', 'POST', {
            email: document.getElementById('email').value,
            password: document.getElementById('password').value,
          });
          location.href = '/sessions.html';
        } catch (e) { showMsg('msg', e.message); }
      });
    },

    async sessions(me) {
      if (!me) { location.href = '/'; return; }
      const list = document.getElementById('list');
      const filterBox = document.getElementById('filters');
      let filter = 'All';
      let trainerF = 'All', timeF = 'All', freeOnly = false;
      let all = [];
      const CANCEL_MS = 2 * 3600 * 1000;
      function drawFilters() {
        filterBox.replaceChildren();
        ['All', ...new Set(all.map((s) => s.class_name))].forEach((name) => {
          const b = el('button', { class: 'chip' + (name === filter ? ' on' : ''), type: 'button', text: name });
          b.addEventListener('click', () => { filter = name; drawFilters(); draw(); });
          filterBox.appendChild(b);
        });
      }
      function drawFilters2() {
        const box = document.getElementById('filters2');
        box.replaceChildren();
        const tr = el('select', { id: 'f-trainer', 'aria-label': 'Trainer' }, ['All', ...new Set(all.map((s) => s.trainer))].map((t) => el('option', { value: t, text: t === 'All' ? 'All trainers' : t })));
        tr.value = trainerF;
        tr.addEventListener('change', () => { trainerF = tr.value; draw(); });
        const tm = el('select', { id: 'f-time', 'aria-label': 'Time of day' }, [['All', 'Any time'], ['morning', 'Morning (07:00)'], ['day', 'Day (12:00)'], ['evening', 'Evening (18:00 and 20:00)']].map(([v, t]) => el('option', { value: v, text: t })));
        tm.value = timeF;
        tm.addEventListener('change', () => { timeF = tm.value; draw(); });
        const cb = el('input', { type: 'checkbox', id: 'f-free' });
        cb.checked = freeOnly;
        cb.addEventListener('change', () => { freeOnly = cb.checked; draw(); });
        box.append(tr, tm, el('label', { class: 'check', for: 'f-free' }, [cb, el('span', { text: 'Only classes with free places' })]));
      }
      const slotOf = (iso) => { const h = new Date(iso).getHours(); return h < 11 ? 'morning' : h < 16 ? 'day' : 'evening'; };
      async function load() {
        all = (await api('/sessions')).sessions;
        drawFilters();
        drawFilters2();
        draw();
      }
      function draw() {
        const sessions = all.filter((s) => (filter === 'All' || s.class_name === filter)
          && (trainerF === 'All' || s.trainer === trainerF) && (timeF === 'All' || slotOf(s.start_time) === timeF)
          && (!freeOnly || s.free_places > 0 || s.my_booking_id !== null));
        list.replaceChildren();
        let lastDay = '';
        let dayBox = null;
        sessions.forEach((s) => {
          const day = fmtDay(s.start_time);
          if (day !== lastDay) {
            lastDay = day;
            dayBox = el('div', { class: 'day' }, [el('h3', { text: day })]);
            list.appendChild(dayBox);
          }
          const booked = s.my_booking_id !== null;
          const full = s.free_places <= 0;
          const waiting = s.my_waitlist_position !== null;
          const badge = booked ? el('span', { class: 'badge mine', text: 'Booked' })
            : waiting ? el('span', { class: 'badge low', text: 'Waiting list #' + s.my_waitlist_position })
            : full ? el('span', { class: 'badge full', text: 'Full' + (s.waitlist_count ? ' · ' + s.waitlist_count + ' waiting' : '') })
            : el('span', { class: 'badge ' + (s.free_places <= 3 ? 'low' : 'ok'), text: s.free_places + ' places left' });
          const label = booked ? 'Cancel' : waiting ? 'Leave list' : full ? 'Join waiting list' : 'Book';
          const btn = el('button', { class: 'btn small' + (booked ? ' danger' : waiting ? ' secondary' : ''), type: 'button', text: label });
          if (booked && new Date(s.start_time) - Date.now() < CANCEL_MS) { btn.disabled = true; btn.textContent = 'Locked'; btn.title = 'Cancelling closes 2 hours before the class'; }
          btn.addEventListener('click', async () => {
            btn.disabled = true;
            try {
              let text = 'Booked. See you there!';
              if (booked) { await api('/bookings/' + s.my_booking_id, 'DELETE'); text = 'Booking cancelled'; }
              else if (waiting) { await api('/waitlist/' + s.session_id, 'DELETE'); text = 'You left the waiting list'; }
              else if (full) { const w = await api('/waitlist', 'POST', { session_id: s.session_id }); text = 'You are number ' + w.position + ' on the waiting list. We will book you when a place is free.'; }
              else await api('/bookings', 'POST', { session_id: s.session_id });
              showMsg('msg', text, 'ok');
              all = (await api('/sessions')).sessions; draw();
            } catch (e) { showMsg('msg', e.message); btn.disabled = false; }
          });
          dayBox.appendChild(el('div', { class: 'session' }, [
            el('div', { class: 'time', text: fmtTime(s.start_time) }),
            el('div', { class: 'info' }, [
              el('b', { text: s.class_name }),
              el('div', { class: 'muted', text: s.trainer + ' · ' + s.room }),
            ]),
            badge, btn,
          ]));
        });
        if (sessions.length === 0) list.appendChild(el('p', { class: 'muted', text: 'No classes match these filters.' }));
      }
      await load();
    },

    async profile(me) {
      if (!me) { location.href = '/'; return; }
      const MS2H = 2 * 3600 * 1000;
      const money = (v) => '$' + Number(v).toFixed(0);
      const { plans } = await api('/plans');
      const select = document.getElementById('plan_id');
      plans.forEach((p) => select.appendChild(el('option', { value: p.plan_id, text: p.name })));

      function fill(m) {
        document.getElementById('hello').textContent = 'Hello, ' + m.full_name.split(' ')[0];
        document.getElementById('full_name').value = m.full_name;
        document.getElementById('email').value = m.email;
        document.getElementById('phone').value = m.phone || '';
        select.value = m.plan_id;
        const st = document.getElementById('status');
        const sub = m.subscription_status;
        st.textContent = sub === 'inactive' ? 'Account not active' : sub === 'unpaid' ? 'Unpaid · ended ' + m.valid_until
          : sub === 'trial' ? 'Trial until ' + m.valid_until : 'Paid until ' + m.valid_until;
        st.className = 'badge ' + (sub === 'paid' ? 'ok' : sub === 'trial' ? 'trial' : 'full');
        const sb = document.getElementById('sub-badge');
        sb.textContent = sub === 'paid' ? 'PAID' : sub === 'trial' ? 'TRIAL' : sub === 'unpaid' ? 'UNPAID' : 'INACTIVE';
        sb.className = st.className;
        document.getElementById('auto-renew').checked = !!m.auto_renew;
        document.getElementById('plan-now').textContent = m.plan_name + ' plan · ' + (sub === 'unpaid' ? 'ended on ' : 'valid until ') + m.valid_until + (sub === 'unpaid' ? '. Pay below to book classes again.' : '');
      }
      fill((await api('/me')).member);

      // ----- level, points, streak, badges (gamification) -----
      async function loadStats() {
        const s = (await api('/me/stats')).stats;
        document.getElementById('level').textContent = s.level;
        document.getElementById('points').textContent = String(s.points);
        document.getElementById('attended').textContent = String(s.attended);
        document.getElementById('streak').textContent = s.streak_weeks + (s.streak_weeks === 1 ? ' week' : ' weeks');
        document.getElementById('progress-bar').setAttribute('style', 'width:' + s.progress_pct + '%');
        document.getElementById('progress-text').textContent = s.next_level
          ? (s.next_level_points - s.points) + ' points to ' + s.next_level : 'Top level reached';
        const box = document.getElementById('badges');
        box.replaceChildren();
        s.badges.forEach((b) => box.appendChild(el('div', { class: 'tile' + (b.earned ? ' earned' : '') }, [
          el('b', { text: (b.earned ? '✓ ' : '') + b.title }),
          el('span', { class: 'muted', text: b.text }),
          el('small', { text: b.earned ? 'Earned' : b.progress + ' of ' + b.target }),
        ])));
        document.getElementById('rules').textContent = '+' + s.rules.attended + ' points for every attended class, ' + s.rules.no_show + ' for a no-show.';
      }

      // ----- payments (demo) -----
      async function loadPayments() {
        const { payments } = await api('/payments');
        const body = document.getElementById('payments');
        body.replaceChildren();
        payments.forEach((p) => body.appendChild(el('tr', {}, [
          el('td', { text: fmtDateTime(p.paid_at) }), el('td', { text: p.plan_name || '-' }),
          el('td', { text: money(p.amount) }), el('td', { text: p.status }),
        ])));
        if (payments.length === 0) body.appendChild(el('tr', {}, [el('td', { text: 'No payments yet', colspan: '4' })]));
      }
      const payBox = document.getElementById('pay-buttons');
      const partSel = document.getElementById('pay-part');
      const amountOf = (p) => Math.round(Number(p.price) * Number(partSel.value) * 100) / 100;
      const payBtns = [];
      function labelPay() { payBtns.forEach(({ b, p }) => { b.textContent = 'Pay $' + String(amountOf(p)) + ' · ' + p.name; }); }
      partSel.addEventListener('change', labelPay);
      plans.forEach((p) => {
        const b = el('button', { class: 'btn small', type: 'button', text: 'Pay ' + money(p.price) + ' · ' + p.name });
        payBtns.push({ b, p });
        b.addEventListener('click', async () => {
          b.disabled = true;
          try {
            const r = await api('/payments', 'POST', { plan_id: p.plan_id, amount: amountOf(p) });
            showMsg('pay-msg', 'Payment received (demo). +' + r.days_added + ' days. Membership paid until ' + r.valid_until, 'ok');
            fill((await api('/me')).member);
            await Promise.all([loadPayments(), loadNotes()]);
          } catch (e) { showMsg('pay-msg', e.message); }
          b.disabled = false;
        });
        payBox.appendChild(b);
      });
      labelPay();

      document.getElementById('auto-renew').addEventListener('change', async (ev) => {
        try {
          const r = await api('/payments/subscription', 'PATCH', { auto_renew: ev.target.checked });
          showMsg('sub-msg', r.auto_renew ? 'Automatic renewal is on' : 'Automatic renewal is off. Your paid time stays valid until ' + r.valid_until, 'ok');
        } catch (e) { ev.target.checked = !ev.target.checked; showMsg('sub-msg', e.message); }
      });

      // ----- notifications -----
      async function loadNotes() {
        const { notifications, unread } = await api('/me/notifications');
        const box = document.getElementById('notes');
        box.replaceChildren();
        notifications.forEach((n) => box.appendChild(el('div', { class: 'note' + (n.read_at ? '' : ' unread') }, [
          el('span', { text: n.message }), el('small', { class: 'muted', text: fmtDateTime(n.created_at) }),
        ])));
        if (notifications.length === 0) box.appendChild(el('p', { class: 'muted', text: 'No messages yet.' }));
        document.getElementById('unread').textContent = unread ? unread + ' new' : '';
      }
      document.getElementById('read-all').addEventListener('click', async () => { await api('/me/notifications/read', 'POST', {}); await loadNotes(); });

      // ----- details and password -----
      document.getElementById('form').addEventListener('submit', async (ev) => {
        ev.preventDefault();
        try {
          const r = await api('/me', 'PATCH', {
            full_name: document.getElementById('full_name').value,
            phone: document.getElementById('phone').value,
            plan_id: Number(select.value),
          });
          fill(r.member);
          showMsg('msg', 'Profile saved', 'ok');
        } catch (e) { showMsg('msg', e.message); }
      });
      document.getElementById('pw-form').addEventListener('submit', async (ev) => {
        ev.preventDefault();
        try {
          await api('/me/password', 'POST', {
            current_password: document.getElementById('current_password').value,
            new_password: document.getElementById('new_password').value,
          });
          ev.target.reset();
          showMsg('pw-msg', 'Password changed', 'ok');
        } catch (e) { showMsg('pw-msg', e.message); }
      });

      // ----- rating form under a history row -----
      function openRateForm(b, btn) {
        const row = btn.closest('tr');
        if (row.nextSibling && row.nextSibling.classList.contains('rate-form')) { row.nextSibling.remove(); return; }
        let value = 0;
        const pick = el('div', { class: 'pick' });
        const starBtns = [1, 2, 3, 4, 5].map((n) => {
          const sb = el('button', { class: 'star', type: 'button', text: '★', 'aria-label': n + ' stars' });
          sb.addEventListener('click', () => { value = n; starBtns.forEach((x, i) => x.classList.toggle('on', i < n)); });
          pick.appendChild(sb);
          return sb;
        });
        const comment = el('input', { type: 'text', maxlength: '300', placeholder: 'Comment (optional, up to 300 characters)' });
        const send = el('button', { class: 'btn small', type: 'button', text: 'Send rating' });
        send.addEventListener('click', async () => {
          if (!value) { showMsg('rate-msg', 'Choose from 1 to 5 stars'); return; }
          send.disabled = true;
          try {
            await api('/reviews', 'POST', { session_id: b.session_id, rating: value, comment: comment.value });
            showMsg('rate-msg', 'Thank you! Your rating for ' + b.trainer + ' was saved.', 'ok');
            await loadBookings();
          } catch (e) { showMsg('rate-msg', e.message); send.disabled = false; }
        });
        const form = el('tr', { class: 'rate-form' }, [el('td', { colspan: '5' }, [
          el('b', { text: 'Rate ' + b.class_name + ' with ' + b.trainer }), pick, comment, el('div', { style: 'margin-top:10px' }, [send])])]);
        row.after(form);
      }

      // ----- bookings: upcoming (with cancel and waiting lists) and history -----
      async function loadBookings() {
        const [{ bookings }, { waitlist }] = await Promise.all([api('/me/bookings'), api('/me/waitlist')]);
        const up = document.getElementById('upcoming');
        const hist = document.getElementById('bookings');
        up.replaceChildren(); hist.replaceChildren();
        const now = Date.now();
        bookings.filter((b) => b.status === 'booked' && new Date(b.start_time) > now).reverse().forEach((b) => {
          const locked = new Date(b.start_time) - now < MS2H;
          const btn = el('button', { class: 'btn small danger', type: 'button', text: locked ? 'Locked' : 'Cancel' });
          if (locked) { btn.disabled = true; btn.title = 'Cancelling closes 2 hours before the class'; }
          btn.addEventListener('click', async () => {
            try { await api('/bookings/' + b.booking_id, 'DELETE'); showMsg('book-msg', 'Booking cancelled. The place goes to the next person.', 'ok'); }
            catch (e) { showMsg('book-msg', e.message); }
            await Promise.all([loadBookings(), loadStats()]);
          });
          up.appendChild(el('tr', {}, [el('td', { text: b.class_name }), el('td', { text: fmtDateTime(b.start_time) }),
            el('td', { text: b.trainer }), el('td', { text: 'booked' }), el('td', {}, [btn])]));
        });
        waitlist.forEach((w) => {
          const btn = el('button', { class: 'btn small secondary', type: 'button', text: 'Leave list' });
          btn.addEventListener('click', async () => { await api('/waitlist/' + w.session_id, 'DELETE'); await loadBookings(); });
          up.appendChild(el('tr', {}, [el('td', { text: w.class_name }), el('td', { text: fmtDateTime(w.start_time) }),
            el('td', { text: w.trainer }), el('td', { text: 'waiting list #' + w.position }), el('td', {}, [btn])]));
        });
        if (!up.children.length) up.appendChild(el('tr', {}, [el('td', { text: 'No upcoming classes. Book one on the Classes page.', colspan: '5' })]));
        const nextB = bookings.filter((b) => b.status === 'booked' && new Date(b.start_time) > now && !b.class_cancelled).pop();
        const nc = document.getElementById('next-class');
        if (nextB) {
          const hours = Math.round((new Date(nextB.start_time) - now) / 3600000);
          nc.textContent = nextB.class_name + ' with ' + nextB.trainer + ', ' + fmtDateTime(nextB.start_time) + ' (in ' + (hours < 48 ? hours + ' hours' : Math.round(hours / 24) + ' days') + ')';
        } else nc.textContent = 'No class booked yet. Choose one on the Classes page.';
        bookings.filter((b) => !(b.status === 'booked' && new Date(b.start_time) > now)).forEach((b) => {
          const what = b.class_cancelled ? 'class cancelled' : b.status.replace('_', '-');
          const rateCell = el('td', {});
          if (b.my_rating) rateCell.appendChild(stars(b.my_rating));
          else if (b.status === 'attended') {
            const btn = el('button', { class: 'btn small secondary', type: 'button', text: 'Rate' });
            btn.addEventListener('click', () => openRateForm(b, btn));
            rateCell.appendChild(btn);
          } else rateCell.textContent = '-';
          hist.appendChild(el('tr', {}, [el('td', { text: b.class_name }), el('td', { text: fmtDateTime(b.start_time) }),
            el('td', { text: b.trainer }), el('td', { text: what }), rateCell]));
        });
        if (!hist.children.length) hist.appendChild(el('tr', {}, [el('td', { text: 'No history yet', colspan: '5' })]));
      }
      await Promise.all([loadStats(), loadPayments(), loadNotes(), loadBookings()]);
    },

    async trainers(me) {
      if (!me) { location.href = '/'; return; }
      const { trainers } = await api('/trainers');
      const box = document.getElementById('list');
      trainers.forEach((t) => {
        const reviews = el('div', { class: 'reviews' });
        const ratingLine = el('div', { class: 'rating-line' });
        if (t.review_count) { ratingLine.appendChild(stars(t.avg_rating)); ratingLine.appendChild(el('b', { text: t.avg_rating.toFixed(1) })); ratingLine.appendChild(el('small', { class: 'muted', text: '(' + t.review_count + ' ratings)' })); }
        else ratingLine.appendChild(el('small', { class: 'muted', text: 'No ratings yet' }));
        const more = el('button', { class: 'btn small secondary', type: 'button', text: 'Show reviews' });
        let open = false;
        more.addEventListener('click', async () => {
          open = !open;
          reviews.replaceChildren();
          more.textContent = open ? 'Hide reviews' : 'Show reviews';
          if (!open) return;
          const d = await api('/reviews/trainer/' + t.trainer_id);
          if (!d.reviews.length) reviews.appendChild(el('p', { class: 'muted', text: 'Nobody has rated this trainer yet. Attend a class and be the first.' }));
          d.reviews.forEach((r) => reviews.appendChild(el('div', { class: 'review' }, [
            el('div', {}, [stars(r.rating), el('small', { class: 'muted', text: ' ' + r.class_name + ' · ' + new Date(r.created_at).toLocaleDateString() })]),
            ...(r.comment ? [el('p', { text: r.comment })] : []),
          ])));
        });
        box.appendChild(el('div', { class: 'card' }, [
          el('div', { class: 'avatar', text: t.full_name.charAt(0) }),
          el('h3', { text: t.full_name }),
          el('p', { class: 'muted', text: t.speciality || '' }),
          el('p', { text: t.bio || '' }),
          ratingLine,
          el('span', { class: 'badge ok', text: t.upcoming_sessions + ' classes in 14 days' }),
          el('div', { style: 'margin-top:14px' }, [more]), reviews,
        ]));
      });
    },

    async admin(me) {
      if (!me) { location.href = '/'; return; }
      let r;
      try { r = await api('/admin/report'); } catch (e) {
        document.getElementById('report').replaceChildren(el('p', { class: 'msg error', text: e.message }));
        return;
      }
      const k = r.kpi;
      const kpi = (label, value, sub, cls) => el('div', { class: 'kpi ' + (cls || '') }, [
        el('small', { text: label }), el('b', { text: value }), el('small', { text: sub }),
      ]);
      document.getElementById('kpis').replaceChildren(
        kpi('Fill rate', k.fill_rate_pct + '%', 'target ' + r.target_fill_pct + '%', k.fill_rate_pct < r.target_fill_pct ? 'bad' : ''),
        kpi('No-show rate', k.no_show_pct + '%', 'limit 10%', k.no_show_pct > 10 ? 'bad' : 'warn'),
        kpi('Sessions needing action', String(k.needing_action), 'of ' + k.sessions + ' sessions', 'bad'),
        kpi('Almost full', String(k.almost_full), 'sessions at 90% or more', ''),
      );
      document.getElementById('kpis2').replaceChildren(
        kpi('Revenue, 30 days', '$' + r.revenue.total, 'demo payments', ''),
        kpi('Cancellation rate', r.cancellations.rate_pct + '%', r.cancellations.cancelled + ' of ' + r.cancellations.total + ' bookings', r.cancellations.rate_pct > 15 ? 'warn' : ''),
        kpi('Waiting lists', String(r.waitlist.waiting), 'people in ' + r.waitlist.sessions + ' classes', r.waitlist.waiting > 0 ? 'warn' : ''),
        kpi('Sessions finished', String(k.sessions), 'in the last 14 days', ''),
      );
      document.getElementById('kpis2').append(
        kpi('Unpaid members', String(r.subscriptions.unpaid), r.subscriptions.paid + ' paid · ' + r.subscriptions.trial + ' trial', r.subscriptions.unpaid > 0 ? 'warn' : ''),
        kpi('Average rating', r.ratings.n ? r.ratings.avg + ' / 5' : '-', r.ratings.n + ' ratings', r.ratings.n && r.ratings.avg < 4 ? 'warn' : ''),
      );
      const bars = document.getElementById('bars');
      bars.replaceChildren();
      r.by_time_slot.forEach((s) => {
        const cls = s.fill_rate_pct < 50 ? 'low' : s.fill_rate_pct < r.target_fill_pct ? 'mid' : '';
        bars.appendChild(el('div', { class: 'bar-col' }, [
          el('b', { text: s.fill_rate_pct + '%' }),
          el('div', { class: 'bar ' + cls, style: 'height:' + Math.round(s.fill_rate_pct * 1.9) + 'px' }),
          el('span', { text: s.time_slot }),
        ]));
      });
      const line = el('div', { class: 'target-line', style: 'bottom:' + (Math.round(r.target_fill_pct * 1.9) + 32) + 'px' }, [el('span', { text: 'Target ' + r.target_fill_pct + '%' })]);
      bars.appendChild(line);

      // fill rate by class and by trainer: a table with a small bar in each row
      function rank(id, list) {
        const body = document.getElementById(id);
        body.replaceChildren();
        list.forEach((x) => body.appendChild(el('tr', {}, [
          el('td', { text: x.name }),
          el('td', {}, [el('div', { class: 'hbar' }, [el('i', { style: 'width:' + Math.min(100, x.fill_rate_pct || 0) + '%' })]), el('small', { text: (x.fill_rate_pct ?? 0) + '%' })]),
          el('td', { text: x.no_show_pct === null ? '-' : x.no_show_pct + '%' }),
          el('td', { text: String(x.sessions) }),
          ...(x.reviews !== undefined ? [el('td', {}, x.reviews ? [stars(x.avg_rating), el('small', { text: ' ' + x.avg_rating.toFixed(1) + ' (' + x.reviews + ')' })] : [el('small', { class: 'muted', text: '-' })])] : []),
        ])));
      }
      rank('by-class', r.by_class);
      rank('by-trainer', r.by_trainer);

      const rev = document.getElementById('revenue');
      rev.replaceChildren();
      r.revenue.by_plan.forEach((p) => rev.appendChild(el('tr', {}, [el('td', { text: p.plan }), el('td', { text: String(p.payments) }), el('td', { text: '$' + Math.round(p.amount) })])));
      if (r.revenue.by_plan.length === 0) rev.appendChild(el('tr', {}, [el('td', { text: 'No payments yet', colspan: '3' })]));

      // subscriptions: who paid and who did not
      const filterBox = document.getElementById('sub-filter');
      async function loadMembers(status) {
        const { members } = await api('/admin/members' + (status ? '?status=' + status : ''));
        const mb = document.getElementById('members');
        mb.replaceChildren();
        members.forEach((m) => mb.appendChild(el('tr', {}, [
          el('td', {}, [el('div', { text: m.full_name }), el('small', { class: 'muted', text: m.email })]),
          el('td', { text: m.plan }), el('td', { text: m.valid_until }), el('td', { text: m.auto_renew ? 'on' : 'off' }),
          el('td', {}, [el('span', { class: 'badge ' + (m.subscription_status === 'paid' ? 'ok' : m.subscription_status === 'trial' ? 'trial' : 'full'), text: m.subscription_status.toUpperCase() })]),
        ])));
        if (!members.length) mb.appendChild(el('tr', {}, [el('td', { text: 'No members', colspan: '5' })]));
      }
      [['All', ''], ['Unpaid', 'unpaid'], ['Trial', 'trial'], ['Paid', 'paid']].forEach(([label, v]) => {
        const b = el('button', { class: 'btn small secondary', type: 'button', text: label });
        b.addEventListener('click', () => loadMembers(v));
        filterBox.appendChild(b);
      });
      await loadMembers('unpaid');

      // latest feedback
      let lowOnly = false;
      async function loadFeedback() {
        const { reviews } = await api('/admin/reviews' + (lowOnly ? '?low=1' : ''));
        const fb = document.getElementById('feedback');
        fb.replaceChildren();
        reviews.forEach((x) => fb.appendChild(el('tr', {}, [el('td', { text: x.trainer }), el('td', { text: x.class_name }),
          el('td', {}, [stars(x.rating)]), el('td', { text: x.comment || '' })])));
        if (!reviews.length) fb.appendChild(el('tr', {}, [el('td', { text: 'No feedback yet', colspan: '4' })]));
        document.getElementById('low-only').textContent = lowOnly ? 'Show all ratings' : 'Show low ratings only';
      }
      document.getElementById('low-only').addEventListener('click', () => { lowOnly = !lowOnly; loadFeedback(); });
      await loadFeedback();

      const body = document.getElementById('actions');
      body.replaceChildren();
      r.action_list.forEach((a) => body.appendChild(el('tr', {}, [
        el('td', { text: a.class_name + ' · ' + fmtDateTime(a.start_time) }),
        el('td', { text: a.fill_rate_pct + '%' }),
        el('td', { text: a.no_show_pct === null ? '-' : a.no_show_pct + '%' }),
        el('td', { text: [a.fill_flag, a.no_show_flag].filter((x) => x !== 'OK').join(', ') }),
      ])));
    },

    // Schedule management for staff and admin: new class, cancel a class, mark attendance.
    async manage(me) {
      if (!me) { location.href = '/'; return; }
      if (me.role !== 'staff' && me.role !== 'admin') { document.getElementById('manage').replaceChildren(el('p', { class: 'msg error', text: 'Only staff can open this page' })); return; }
      const opts = await api('/admin/options');
      const fillSelect = (id, list, val, label) => { const s = document.getElementById(id); list.forEach((o) => s.appendChild(el('option', { value: o[val], text: o[label] }))); };
      fillSelect('class_id', opts.classes, 'class_id', 'name');
      fillSelect('trainer_id', opts.trainers, 'trainer_id', 'full_name');
      fillSelect('room_id', opts.rooms, 'room_id', 'name');
      const start = document.getElementById('start_time');
      const tomorrow = new Date(Date.now() + 24 * 3600 * 1000);
      tomorrow.setHours(18, 0, 0, 0);
      const pad = (n) => String(n).padStart(2, '0');
      start.value = tomorrow.getFullYear() + '-' + pad(tomorrow.getMonth() + 1) + '-' + pad(tomorrow.getDate()) + 'T18:00';

      document.getElementById('form').addEventListener('submit', async (ev) => {
        ev.preventDefault();
        try {
          await api('/admin/sessions', 'POST', {
            class_id: Number(document.getElementById('class_id').value), trainer_id: Number(document.getElementById('trainer_id').value),
            room_id: Number(document.getElementById('room_id').value), start_time: start.value,
            duration_min: Number(document.getElementById('duration').value), capacity: Number(document.getElementById('capacity').value),
          });
          showMsg('msg', 'Class created', 'ok');
          await loadUpcoming();
        } catch (e) { showMsg('msg', e.message); }
      });

      async function loadUpcoming() {
        const { sessions } = await api('/admin/sessions?scope=upcoming');
        const body = document.getElementById('upcoming');
        body.replaceChildren();
        sessions.forEach((s) => {
          const btn = el('button', { class: 'btn small danger', type: 'button', text: s.is_cancelled ? 'Cancelled' : 'Cancel class' });
          if (s.is_cancelled) btn.disabled = true;
          let armed = false;
          btn.addEventListener('click', async () => {
            if (!armed) { armed = true; btn.textContent = 'Click again to confirm'; setTimeout(() => { armed = false; if (!s.is_cancelled) btn.textContent = 'Cancel class'; }, 4000); return; }
            try {
              const r = await api('/admin/sessions/' + s.session_id + '/cancel', 'POST', {});
              showMsg('list-msg', 'Class cancelled. ' + r.bookings_cancelled + ' bookings cancelled, members informed.', 'ok');
            } catch (e) { showMsg('list-msg', e.message); }
            await loadUpcoming();
          });
          body.appendChild(el('tr', {}, [
            el('td', { text: s.class_name + ' · ' + fmtDateTime(s.start_time) }), el('td', { text: s.trainer + ' · ' + s.room }),
            el('td', { text: s.booked + ' / ' + s.capacity }), el('td', { text: String(s.waiting) }), el('td', {}, [btn]),
          ]));
        });
        if (!sessions.length) body.appendChild(el('tr', {}, [el('td', { text: 'No classes in the next 14 days', colspan: '5' })]));
      }

      async function loadPast() {
        const { sessions } = await api('/admin/sessions?scope=past');
        const box = document.getElementById('past');
        box.replaceChildren();
        sessions.filter((s) => !s.is_cancelled).slice(0, 12).forEach((s) => {
          const roster = el('div', { class: 'roster' });
          const head = el('button', { class: 'chip', type: 'button', text: s.class_name + ' · ' + fmtDateTime(s.start_time) + (s.pending ? ' · ' + s.pending + ' to mark' : ' · done') });
          head.addEventListener('click', async () => {
            if (roster.children.length) { roster.replaceChildren(); return; }
            const { roster: rows } = await api('/admin/sessions/' + s.session_id + '/roster');
            rows.forEach((p) => {
              const state = el('span', { class: 'badge ' + (p.status === 'attended' ? 'ok' : p.status === 'no_show' ? 'full' : 'low'), text: p.status.replace('_', '-') });
              const mark = (status, text) => {
                const b = el('button', { class: 'btn small secondary', type: 'button', text });
                b.addEventListener('click', async () => {
                  try { await api('/admin/bookings/' + p.booking_id, 'PATCH', { status }); state.textContent = status.replace('_', '-'); state.className = 'badge ' + (status === 'attended' ? 'ok' : 'full'); }
                  catch (e) { showMsg('past-msg', e.message); }
                });
                return b;
              };
              roster.appendChild(el('div', { class: 'row' }, [el('span', { text: p.full_name }), state, mark('attended', 'Attended'), mark('no_show', 'No-show')]));
            });
            if (!rows.length) roster.appendChild(el('p', { class: 'muted', text: 'Nobody booked this class.' }));
          });
          box.appendChild(el('div', {}, [head, roster]));
        });
        if (!box.children.length) box.appendChild(el('p', { class: 'muted', text: 'No finished classes in the last 14 days.' }));
      }
      await Promise.all([loadUpcoming(), loadPast()]);
    },
  };

  document.addEventListener('DOMContentLoaded', async () => {
    const me = await renderNav();
    const run = pages[document.body.dataset.page];
    if (run) run(me).catch((e) => console.error(e));
  });
})();
