(function () {
  'use strict';

  const FZ = window.FZ;
  const { api, el, showMsg, fmtTime, fmtDay, fmtDateTime } = FZ;
  const { stars } = FZ.rating;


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
    inner.appendChild(FZ.langSwitch());
    nav.replaceChildren(inner);
    return me;
  }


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
      let all = [];
      const CANCEL_MS = 2 * 3600 * 1000;
      // search and filters: see filters.js
      const flt = FZ.filters.mount({ boxA: document.getElementById('filters'), boxB: document.getElementById('filters2'), getAll: () => all, onChange: () => draw() });
      async function load() {
        all = (await api('/sessions')).sessions;
        flt.draw();
        draw();
      }
      function draw() {
        const sessions = all.filter(flt.match);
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

    
      const pay = FZ.payments.mount({ plans, onChange: async () => { fill((await api('/me')).member); await loadNotes(); } });
      const loadPayments = pay.reload;

      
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
            btn.addEventListener('click', () => FZ.rating.openRateForm(b, btn, loadBookings));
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
      trainers.forEach((t) => box.appendChild(FZ.rating.trainerCard(t))); // card with stars: see rating.js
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

      // edit mode: the same form is used to change a class that is not started yet
      let editing = null;
      const saveBtn = document.getElementById('save-btn');
      const stopBtn = document.getElementById('cancel-edit');
      function stopEditing() {
        editing = null; saveBtn.textContent = 'Create class'; stopBtn.hidden = true;
      }
      stopBtn.addEventListener('click', stopEditing);
      function startEditing(s) {
        editing = s.session_id; saveBtn.textContent = 'Save changes'; stopBtn.hidden = false;
        document.getElementById('class_id').value = s.class_id; document.getElementById('trainer_id').value = s.trainer_id;
        document.getElementById('room_id').value = s.room_id; document.getElementById('duration').value = s.minutes;
        document.getElementById('capacity').value = s.capacity;
        const d = new Date(s.start_time);
        start.value = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes());
        showMsg('msg', 'Editing ' + s.class_name + '. Change the fields and press Save changes.', 'ok');
        document.getElementById('form').scrollIntoView({ behavior: 'smooth' });
      }

      document.getElementById('form').addEventListener('submit', async (ev) => {
        ev.preventDefault();
        try {
          const payload = {
            class_id: Number(document.getElementById('class_id').value), trainer_id: Number(document.getElementById('trainer_id').value),
            room_id: Number(document.getElementById('room_id').value), start_time: start.value,
            duration_min: Number(document.getElementById('duration').value), capacity: Number(document.getElementById('capacity').value),
          };
          if (editing) { await api('/admin/sessions/' + editing, 'PATCH', payload); stopEditing(); showMsg('msg', 'Class updated. Booked members were told about the change.', 'ok'); }
          else { await api('/admin/sessions', 'POST', payload); showMsg('msg', 'Class created', 'ok'); }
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
          const editBtn = el('button', { class: 'btn small secondary', type: 'button', text: 'Edit' });
          editBtn.addEventListener('click', () => startEditing(s));
          // delete asks for a second click; the server refuses if the class has bookings
          const delBtn = el('button', { class: 'btn small danger', type: 'button', text: 'Delete' });
          let delArmed = false;
          delBtn.addEventListener('click', async () => {
            if (!delArmed) { delArmed = true; delBtn.textContent = 'Click again to delete'; setTimeout(() => { delArmed = false; delBtn.textContent = 'Delete'; }, 4000); return; }
            try { await api('/admin/sessions/' + s.session_id, 'DELETE'); showMsg('list-msg', 'Class deleted.', 'ok'); }
            catch (e) { showMsg('list-msg', e.message); }
            await loadUpcoming();
          });
          body.appendChild(el('tr', {}, [
            el('td', { text: s.class_name + ' · ' + fmtDateTime(s.start_time) }), el('td', { text: s.trainer + ' · ' + s.room }),
            el('td', { text: s.booked + ' / ' + s.capacity }), el('td', { text: String(s.waiting) }), el('td', {}, [btn, ...(s.is_cancelled ? [] : [editBtn, delBtn])]),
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
