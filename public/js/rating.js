// Rating and feedback in the browser: stars, rating form, trainer cards with reviews. Owner: Aiman (Student 3).
// Rule shown to the user: only a class you attended can be rated (the server checks it too).
(function () {
  'use strict';
  const FZ = (window.FZ = window.FZ || {});
  const { api, el, showMsg, fmtDateTime, fmtDate } = FZ;

  // ★★★★☆ drawn as text (never HTML)
  function stars(n) {
    const box = el('span', { class: 'stars', 'aria-label': n + ' of 5 stars', title: n + ' of 5' });
    for (let i = 1; i <= 5; i++) box.appendChild(el('span', { class: i <= Math.round(n) ? '' : 'off', text: '★' }));
    return box;
  }

  // Rating form under a history row. b = booking row from /api/me/bookings, onSaved = reload callback
  function openRateForm(b, btn, onSaved) {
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
        if (onSaved) await onSaved();
      } catch (e) { showMsg('rate-msg', e.message); send.disabled = false; }
    });
    row.after(el('tr', { class: 'rate-form' }, [el('td', { colspan: '5' }, [
      el('b', { text: 'Rate ' + b.class_name + ' with ' + b.trainer }), pick, comment, el('div', { style: 'margin-top:10px' }, [send])])]));
  }

  // One trainer card with the average rating and a "Show reviews" button
  function trainerCard(t) {
    const reviews = el('div', { class: 'reviews' });
    const ratingLine = el('div', { class: 'rating-line' });
    if (t.review_count) {
      ratingLine.appendChild(stars(t.avg_rating));
      ratingLine.appendChild(el('b', { text: t.avg_rating.toFixed(1) }));
      ratingLine.appendChild(el('small', { class: 'muted', text: '(' + t.review_count + ' ratings)' }));
    } else ratingLine.appendChild(el('small', { class: 'muted', text: 'No ratings yet' }));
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
        el('div', {}, [stars(r.rating), el('small', { class: 'muted', text: ' ' + r.class_name + ' · ' + fmtDate(r.created_at) })]),
        ...(r.comment ? [el('p', { text: r.comment })] : []),
      ])));
    });
    return el('div', { class: 'card' }, [
      el('div', { class: 'avatar', text: t.full_name.charAt(0) }),
      el('h3', { text: t.full_name }),
      el('p', { class: 'muted', text: t.speciality || '' }),
      el('p', { text: t.bio || '' }),
      ratingLine,
      el('span', { class: 'badge ok', text: t.upcoming_sessions + ' classes in 14 days' }),
      el('div', { style: 'margin-top:14px' }, [more]), reviews,
    ]);
  }

  FZ.rating = { stars, openRateForm, trainerCard };
})();
