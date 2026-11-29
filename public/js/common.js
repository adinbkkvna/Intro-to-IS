// Shared helpers for every page. Owner: Adina (Student 4, frontend).
// Safe by design: text from the server is put into the page with textContent, never innerHTML.
(function () {
  'use strict';
  const FZ = (window.FZ = window.FZ || {});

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

  // dates follow the chosen language (set by i18n.js)
  const loc = () => (FZ.lang && FZ.lang() === 'ru' ? 'ru-RU' : undefined);
  const fmtTime = (iso) => new Date(iso).toLocaleTimeString(loc(), { hour: '2-digit', minute: '2-digit' });
  const fmtDay = (iso) => new Date(iso).toLocaleDateString(loc(), { weekday: 'long', day: 'numeric', month: 'long' });
  const fmtDateTime = (iso) => new Date(iso).toLocaleString(loc(), { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const fmtDate = (iso) => new Date(iso).toLocaleDateString(loc());

  Object.assign(FZ, { api, el, showMsg, fmtTime, fmtDay, fmtDateTime, fmtDate });
})();
