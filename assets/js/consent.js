/* Solskiego Park – zgoda na statystyki (Google Consent Mode v2).
 * Ładowany w <head> PRZED Google Tag Managerem, bez async/defer: domyślnie wszystko jest wyłączone,
 * Google Analytics zapisze cookies dopiero po kliknięciu „Akceptuję”.
 * Wybór jest pamiętany w localStorage (nie w cookies). Link z [data-cookie-settings] otwiera baner ponownie. */
(() => {
  'use strict';

  const KEY = 'sp-consent'; // 'granted' | 'denied'
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };

  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) { /* tryb prywatny / zablokowany storage */ }

  // reklamy zawsze wyłączone – pytamy tylko o statystyki odwiedzin
  gtag('consent', 'default', {
    analytics_storage: saved === 'granted' ? 'granted' : 'denied',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  });

  // po wycofaniu zgody usuwamy cookies Google Analytics (_ga, _ga_XXXX)
  const dropGaCookies = () => {
    const host = location.hostname.replace(/^www\./, '');
    document.cookie.split(';').map(c => c.split('=')[0].trim()).filter(n => n.startsWith('_ga')).forEach(n => {
      [host, '.' + host, location.hostname].forEach(d => { document.cookie = `${n}=; Max-Age=0; path=/; domain=${d}`; });
      document.cookie = `${n}=; Max-Age=0; path=/`;
    });
  };

  let banner = null;
  const hide = () => { if (banner) { banner.classList.remove('is-shown'); setTimeout(() => { banner.hidden = true; }, 350); } };

  const choose = value => {
    try { localStorage.setItem(KEY, value); } catch (e) { /* trudno – zapytamy przy następnej wizycie */ }
    gtag('consent', 'update', { analytics_storage: value });
    if (value === 'denied') dropGaCookies();
    hide();
  };

  const show = () => {
    if (!banner) {
      banner = document.createElement('div');
      banner.className = 'cookie';
      banner.setAttribute('role', 'region');
      banner.setAttribute('aria-label', 'Zgoda na statystyki odwiedzin');
      banner.innerHTML = `
        <p class="cookie__text"><b>Czy możemy liczyć odwiedziny?</b>
        Za Twoją zgodą użyjemy Google Analytics (pliki cookies), żeby wiedzieć, ile osób odwiedza stronę i skąd przychodzi.
        Bez zgody strona działa tak samo. <a href="polityka-prywatnosci.html#cookies">Szczegóły</a></p>
        <div class="cookie__btns">
          <button type="button" class="btn btn--ghost-light btn--sm" data-consent="denied">Odrzucam</button>
          <button type="button" class="btn btn--accent btn--sm" data-consent="granted">Akceptuję</button>
        </div>`;
      banner.addEventListener('click', e => { const b = e.target.closest('[data-consent]'); if (b) choose(b.dataset.consent); });
      document.body.append(banner);
    }
    banner.hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() => banner.classList.add('is-shown')));
  };

  const init = () => {
    if (saved !== 'granted' && saved !== 'denied') show();
    document.addEventListener('click', e => {
      if (e.target.closest('[data-cookie-settings]')) { e.preventDefault(); show(); }
    });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
