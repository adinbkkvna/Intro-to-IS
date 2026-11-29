// Search and filters for the class list. Owner: Aizere (Student 5).
// Search: type a class, trainer or room. Filters: class, trainer, time of day, only free places.
(function () {
  'use strict';
  const FZ = (window.FZ = window.FZ || {});
  const { el } = FZ;

  const slotOf = (iso) => { const h = new Date(iso).getHours(); return h < 11 ? 'morning' : h < 16 ? 'day' : 'evening'; };

  // boxA = #filters (search and class chips), boxB = #filters2 (trainer, time, free places)
  // getAll() returns the sessions, onChange() redraws the list
  function mount({ boxA, boxB, getAll, onChange }) {
    const state = { q: '', cls: 'All', trainer: 'All', time: 'All', free: false };

    function draw() {
      const all = getAll();
      boxA.replaceChildren();
      const search = el('input', { type: 'search', id: 'f-search', placeholder: 'Search class, trainer or room', 'aria-label': 'Search', maxlength: '50' });
      search.value = state.q;
      search.addEventListener('input', () => { state.q = search.value; onChange(); });
      boxA.appendChild(search);
      ['All', ...new Set(all.map((s) => s.class_name))].forEach((name) => {
        const b = el('button', { class: 'chip' + (name === state.cls ? ' on' : ''), type: 'button', text: name });
        b.addEventListener('click', () => { state.cls = name; draw(); onChange(); });
        boxA.appendChild(b);
      });

      boxB.replaceChildren();
      const tr = el('select', { id: 'f-trainer', 'aria-label': 'Trainer' },
        ['All', ...new Set(all.map((s) => s.trainer))].map((t) => el('option', { value: t, text: t === 'All' ? 'All trainers' : t })));
      tr.value = state.trainer;
      tr.addEventListener('change', () => { state.trainer = tr.value; onChange(); });
      const tm = el('select', { id: 'f-time', 'aria-label': 'Time of day' },
        [['All', 'Any time'], ['morning', 'Morning (07:00)'], ['day', 'Day (12:00)'], ['evening', 'Evening (18:00 and 20:00)']]
          .map(([v, t]) => el('option', { value: v, text: t })));
      tm.value = state.time;
      tm.addEventListener('change', () => { state.time = tm.value; onChange(); });
      const cb = el('input', { type: 'checkbox', id: 'f-free' });
      cb.checked = state.free;
      cb.addEventListener('change', () => { state.free = cb.checked; onChange(); });
      boxB.append(tr, tm, el('label', { class: 'check', for: 'f-free' }, [cb, el('span', { text: 'Only classes with free places' })]));
    }

    // true when the session passes the search and all filters
    function match(s) {
      const q = state.q.trim().toLowerCase();
      if (q && !(s.class_name + ' ' + s.trainer + ' ' + s.room).toLowerCase().includes(q)) return false;
      if (state.cls !== 'All' && s.class_name !== state.cls) return false;
      if (state.trainer !== 'All' && s.trainer !== state.trainer) return false;
      if (state.time !== 'All' && slotOf(s.start_time) !== state.time) return false;
      if (state.free && !(s.free_places > 0 || s.my_booking_id !== null)) return false;
      return true;
    }

    return { draw, match };
  }

  FZ.filters = { mount, slotOf };
})();
