/* i18n.js — motor de idioma del sitio. Carga primero (antes que los data/*.js
   y los demás scripts) para que window.I18N esté listo cuando lo necesiten.

   Estrategia: nada de re-render en caliente. Cambiar de idioma guarda la
   preferencia y recarga la página (location.reload): todo el sitio está
   construido alrededor de builders que corren una sola vez en
   DOMContentLoaded (fases, carrusel, hover del titular…) y volver a
   invocarlos a mano duplicaría listeners y hooks de JOURNEY. Con un reload
   cada escena se construye una sola vez, limpia, en el idioma correcto — y
   la escena actual se conserva porque journey.js ya guarda el hash en la URL.

   API (window.I18N):
     lang                      'es' | 'en', ya resuelto desde localStorage
     pick(es, en)              devuelve uno de los dos según el idioma actual
     t(key)                    busca window.STRINGS[lang][key] (con fallback a es)
     toggle()                  cambia de idioma, lo guarda y recarga */
(function () {
  const KEY = 'lab-creatividad-lang';
  let lang = 'es';
  try { lang = localStorage.getItem(KEY) === 'en' ? 'en' : 'es'; } catch (_) { /* almacenamiento bloqueado */ }
  document.documentElement.lang = lang;

  function pick(es, en) { return lang === 'en' ? en : es; }

  function t(key) {
    const dict = window.STRINGS;
    if (!dict) return key;
    const bucket = dict[lang] || dict.es;
    if (bucket && key in bucket) return bucket[key];
    return (dict.es && dict.es[key]) || key;
  }

  function toggle() {
    const next = lang === 'en' ? 'es' : 'en';
    try { localStorage.setItem(KEY, next); } catch (_) { /* almacenamiento bloqueado */ }
    location.reload();
  }

  window.I18N = { lang, pick, t, toggle };

  // resuelve los globals de datos según idioma (cada data/*.js define _ES y _EN)
  function resolveData() {
    window.PHASES = window.PHASES_EN && lang === 'en' ? window.PHASES_EN : window.PHASES_ES;
    window.REFERENCES = window.REFERENCES_EN && lang === 'en' ? window.REFERENCES_EN : window.REFERENCES_ES;
    window.CHALLENGES = window.CHALLENGES_EN && lang === 'en' ? window.CHALLENGES_EN : window.CHALLENGES_ES;
  }

  // aplica data/strings.js al DOM estático antes de que el resto de scripts construya nada
  function applyStrings() {
    if (document.title) document.title = t('pageTitle');
    document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.getAttribute('data-i18n')); });
    document.querySelectorAll('[data-i18n-html]').forEach((el) => { el.innerHTML = t(el.getAttribute('data-i18n-html')); });
    document.querySelectorAll('[data-i18n-aria-label]').forEach((el) => { el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria-label'))); });
    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => { el.setAttribute('placeholder', t(el.getAttribute('data-i18n-placeholder'))); });
    document.querySelectorAll('[data-i18n-title]').forEach((el) => { el.setAttribute('title', t(el.getAttribute('data-i18n-title'))); });
    document.querySelectorAll('[data-i18n-cursor]').forEach((el) => { el.setAttribute('data-cursor', t(el.getAttribute('data-i18n-cursor'))); });
    document.querySelectorAll('[data-i18n-label]').forEach((el) => { el.setAttribute('data-label', t(el.getAttribute('data-i18n-label'))); });
  }

  function initToggle() {
    const btn = document.querySelector('.lang-toggle');
    if (!btn) return;
    const sync = () => {
      btn.textContent = lang === 'en' ? 'ES' : 'EN';
      btn.setAttribute('aria-label', lang === 'en' ? t('langToggleToEs') : t('langToggleToEn'));
      btn.setAttribute('data-cursor', lang === 'en' ? 'ES' : 'EN');
    };
    sync();
    btn.addEventListener('click', toggle);
  }

  document.addEventListener('DOMContentLoaded', () => {
    resolveData();
    applyStrings();
    initToggle();
  });
})();
