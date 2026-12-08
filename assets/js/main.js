/* Solskiego Park – v1.1 · vanilla JS, zero zależności */
(async () => {
  'use strict';

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fmtPrice = n => n ? n.toLocaleString('pl-PL').replace(/,/g, ' ') + ' zł' : '—';
  const fmtArea = n => n.toFixed(2).replace('.', ',') + ' m²';
  const onScroll = fn => { let t = false; addEventListener('scroll', () => { if (!t) { t = true; requestAnimationFrame(() => { fn(); t = false; }); } }, { passive: true }); fn(); };

  /* ---------------------------------------------------------
     DANE (statyczne – prototyp)
     --------------------------------------------------------- */
  const TYPES = {
    A: { kind: 'bliźniak', area: 65.88, bedrooms: 2, baths: 2, parter: 34.18, pietro: 31.70 },
  };
  const STATUS = { available: 'Dostępny', reserved: 'Rezerwacja', sold: 'Sprzedany' };
  const STATUS_ORDER = { available: 0, reserved: 1, sold: 2 };

  // aktualne statusy i ceny: data/units.json (edytuje go panel admin.php);
  // gdy pliku nie da się pobrać, zostają wartości z RAW poniżej
  const LIVE = await fetch('data/units.json', { cache: 'no-cache', signal: AbortSignal.timeout?.(4000) })
    .then(r => r.ok ? r.json() : null).then(d => d?.units || {}).catch(() => ({}));

  // [id, typ, status, cena] – wartości zapasowe
  const RAW = [
    ['A1', 'A', 'available', 529000], ['A2', 'A', 'available', 529000], ['A3', 'A', 'available', 529000],
    ['A4', 'A', 'available', 529000], ['A5', 'A', 'available', 529000], ['A6', 'A', 'available', 529000],
    ['A7', 'A', 'available', 529000], ['A8', 'A', 'available', 529000], ['A9', 'A', 'available', 529000],
    ['A10', 'A', 'available', 529000],
  ];

  // Obrysy domów na wizualizacji 1920×1080
  // makieta: 5 bliźniaków, każdy podzielony w połowie (filar między drzwiami) na 2 domy; A1 = najbliżej, A10 = najdalej
  // (lewy bok A9 omija fragment zasłonięty przez dom A7/A8)
  const POLY = {"A1":[[152,471],[464,357],[660,367],[660,766],[373,792],[179,719],[179,483]],"A2":[[660,367],[663,368],[914,474],[909,484],[894,486],[894,754],[660,766]],"A3":[[914,474],[1070,418],[1190,428],[1258,453],[1258,705],[1112,725],[894,656],[894,486],[909,484]],"A4":[[1258,453],[1386,501],[1383,506],[1372,508],[1372,691],[1258,705]],"A5":[[1345,486],[1442,458],[1498,462],[1576,493],[1576,659],[1503,666],[1371,641],[1372,508],[1383,506],[1386,501]],"A6":[[1576,493],[1647,522],[1640,528],[1640,650],[1576,659]],"A7":[[1582,495],[1647,481],[1677,483],[1752,514],[1752,642],[1688,647],[1643,626],[1643,529],[1640,528],[1647,522]],"A8":[[1752,514],[1796,533],[1789,538],[1789,635],[1752,642]],"A9":[[1738,508],[1785,493],[1807,493],[1878,524],[1878,630],[1830,634],[1793,622],[1793,538],[1789,538],[1796,533],[1752,514]],"A10":[[1878,524],[1908,537],[1904,540],[1904,622],[1878,630]]};

  // każdy bliźniak = 2 lokale: nieparzyste numery to lewa połówka, parzyste prawa (patrząc od ulicy)
  const SIDE = { L: 'lewy', R: 'prawy' };
  const UNITS = RAW.map(([id, type, status, price]) => {
    const l = LIVE[id];
    if (l && STATUS[l.status]) status = l.status;
    if (l && l.price > 0) price = l.price;
    if (status === 'sold') price = null; // sprzedany: bez ceny na stronie (lista sortuje je na koniec)
    return { id, type, status, price, t: TYPES[type], area: TYPES[type].area, poly: POLY[id], num: +id.slice(1), side: +id.slice(1) % 2 ? 'L' : 'R' };
  });
  const byId = id => UNITS.find(u => u.id === id);
  const freeCount = UNITS.filter(u => u.status === 'available').length;
  $$('[data-free-count]').forEach(el => el.textContent = freeCount);
  // "X lokali mieszkalnych czeka na właścicieli" – z odmianą (1 / 2–4 / 5+, ale 12–14 jak 5+)
  const few = n => n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14);
  $$('[data-free-badge]').forEach(el => el.textContent =
    freeCount === 0 ? 'Wszystkie lokale znalazły właścicieli'
    : freeCount === 1 ? 'Ostatni wolny lokal czeka na właściciela'
    : few(freeCount) ? `${freeCount} lokale mieszkalne czekają na właścicieli`
    : `${freeCount} lokali mieszkalnych czeka na właścicieli`);

  const POSTS = [
    { m: 'Wrzesień 2026', img: null, title: 'Budynki rosną w górę', text: 'Stropy nad parterem gotowe we wszystkich pięciu bliźniakach. Trwa murowanie ścian piętra.' },
    { m: 'Sierpień 2026', img: null, title: 'Fundamenty zakończone', text: 'Ławy i ściany fundamentowe są gotowe, izolacje wykonane. Na placu stanął żuraw, który przyspieszy murowanie ścian.' },
    { m: 'Lipiec 2026', img: null, title: 'Roboty ziemne i przyłącza', text: 'Wylewamy ławy fundamentowe. Uruchomiliśmy przyłącza wody i prądu, a biuro sprzedaży przeniosło się na teren inwestycji.' },
    { m: 'Czerwiec 2026', img: null, title: 'Pierwsza łopata wbita', text: 'Oficjalny start budowy I etapu: geodezyjne wytyczenie budynków, ogrodzenie terenu i droga technologiczna.' },
    { m: 'Maj 2026', img: null, title: 'Pozwolenie na budowę', text: 'Otrzymaliśmy prawomocne pozwolenie na budowę całego osiedla i rozpoczęliśmy przedsprzedaż domów.' },
  ];

  /* ---------------------------------------------------------
     HEADER + MENU + DOCK
     --------------------------------------------------------- */
  const header = $('#header');
  const burger = $('.header__burger');
  const menu = $('#menu');
  const dock = $('[data-dock]');
  const hero = $('.hero');

  onScroll(() => {
    const y = scrollY;
    header.classList.toggle('is-top', y < 40 && menu.hidden);
    dock.classList.toggle('is-shown', y > hero.offsetHeight * .6);
  });

  const toggleMenu = open => {
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'Zamknij menu' : 'Otwórz menu');
    menu.hidden = !open;
    document.body.classList.toggle('menu-open', open);
    document.body.classList.toggle('is-locked', open);
    header.classList.toggle('is-top', !open && scrollY < 40);
  };
  burger.addEventListener('click', () => toggleMenu(menu.hidden));
  menu.addEventListener('click', e => { if (e.target.closest('a')) toggleMenu(false); });

  const navLinks = $$('.header__nav a');
  const secIO = new IntersectionObserver(entries => {
    entries.forEach(en => { if (en.isIntersecting) navLinks.forEach(a => a.classList.toggle('is-current', a.getAttribute('href') === '#' + en.target.id)); });
  }, { rootMargin: '-45% 0px -50% 0px' });
  navLinks.map(a => $(a.getAttribute('href'))).filter(Boolean).forEach(s => secIO.observe(s));

  /* ---------------------------------------------------------
     REVEAL + COUNTERS
     --------------------------------------------------------- */
  const countUp = el => {
    const to = +el.dataset.countTo;
    if (reduceMotion || to === 0) { el.textContent = to; return; }
    const t0 = performance.now(), dur = 1400;
    const step = t => { const p = Math.min(1, (t - t0) / dur); el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); };
    el.textContent = 0; requestAnimationFrame(step);
  };
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      en.target.classList.add('is-in');
      $$('[data-count-to]', en.target).forEach(countUp);
      io.unobserve(en.target);
    });
  }, { threshold: .12, rootMargin: '0px 0px -40px 0px' });
  $$('.reveal').forEach(el => io.observe(el));

  /* ---------------------------------------------------------
     MAPA
     --------------------------------------------------------- */
  const svgNS = 'http://www.w3.org/2000/svg';
  const mapEl = $('[data-map]');
  const gUnits = $('[data-units]');
  const tip = $('[data-tip]');
  const unitEls = {}, rowEls = {};

  UNITS.forEach(u => {
    const g = document.createElementNS(svgNS, 'g');
    g.setAttribute('class', `unit unit--${u.status}`);
    g.setAttribute('tabindex', '0');
    g.setAttribute('role', 'button');
    g.setAttribute('aria-label', `Dom ${u.id}, lokal ${SIDE[u.side]}, ${STATUS[u.status]}${u.price ? ', ' + fmtPrice(u.price) : ''}`);
    g.dataset.id = u.id;
    const p = document.createElementNS(svgNS, 'polygon');
    p.setAttribute('points', u.poly.map(pt => pt.join(',')).join(' '));
    const t = document.createElementNS(svgNS, 'text');
    t.setAttribute('x', u.poly.reduce((s, pt) => s + pt[0], 0) / u.poly.length);
    t.setAttribute('y', u.poly.reduce((s, pt) => s + pt[1], 0) / u.poly.length);
    t.textContent = u.id;
    g.append(p, t);
    gUnits.append(g);
    unitEls[u.id] = g;
  });

  const mapImg = $('image[data-src]', mapEl);
  new IntersectionObserver(([en], obs) => {
    if (!en.isIntersecting) return;
    mapImg.setAttribute('href', innerWidth * devicePixelRatio > 1400 ? mapImg.dataset.src : mapImg.dataset.srcSm);
    obs.disconnect();
  }, { rootMargin: '800px 0px' }).observe(mapEl);

  const mapScroll = $('.map__scroll');
  // na wąskim ekranie start od lewej, tak żeby pierwszy dom (A1/A2) był od razu widoczny (domy zaczynają się ok. 7% szerokości makiety)
  requestAnimationFrame(() => { mapScroll.scrollLeft = Math.min(mapScroll.scrollWidth - mapScroll.clientWidth, mapScroll.scrollWidth * .05); });

  const hot = (id, on) => { unitEls[id]?.classList.toggle('is-hot', on); rowEls[id]?.classList.toggle('is-hot', on); };

  let tipId = null; // dom, dla którego tooltip jest otwarty (po kliknięciu)
  const showTip = (u, evt) => {
    tip.innerHTML = `
      <h4>Dom ${u.id} <span class="status status--${u.status}">${STATUS[u.status]}</span></h4>
      <p class="type">Lokal ${SIDE[u.side]} · ${u.t.kind}</p>
      <dl><dt>Pow. użytkowa</dt><dd>${fmtArea(u.area)}</dd><dt>Sypialnie</dt><dd>${u.t.bedrooms}</dd><dt>Łazienki</dt><dd>${u.t.baths}</dd></dl>
      <p class="price">${u.status === 'sold' ? 'Sprzedany' : fmtPrice(u.price)}</p>
      <button type="button" class="more" data-tip-open>Zobacz kartę domu →</button>`;
    tipId = u.id;
    tip.hidden = false;
    moveTip(evt);
  };
  const moveTip = evt => {
    const r = mapEl.getBoundingClientRect();
    let x, y;
    if (evt.clientX) { x = evt.clientX - r.left; y = evt.clientY - r.top; }
    else { const b = evt.target.getBoundingClientRect(); x = b.left + b.width / 2 - r.left; y = b.top - r.top; }
    const w = tip.offsetWidth, h = tip.offsetHeight;
    x = Math.max(w / 2 + 10, Math.min(r.width - w / 2 - 10, x));
    if (y - h - 18 < 10) y = h + 28;
    tip.style.left = x + 'px'; tip.style.top = y + 'px';
  };
  const hideTip = () => { tip.hidden = true; tipId = null; $$('.is-hot').forEach(el => el.classList.remove('is-hot')); };

  const revealRow = id => {
    const tr = rowEls[id];
    if (!wide.matches || tr.classList.contains('is-hidden')) return;
    const top = tr.offsetTop - tableBox.clientHeight / 2 + tr.offsetHeight / 2;
    tableBox.scrollTo({ top, behavior: reduceMotion ? 'auto' : 'smooth' });
  };
  // najechanie: tylko podświetlenie domu i wiersza; tooltip pokazuje się dopiero po kliknięciu
  gUnits.addEventListener('pointerover', e => { const g = e.target.closest('.unit'); if (g) { hot(g.dataset.id, true); revealRow(g.dataset.id); } });
  gUnits.addEventListener('pointerout', e => { const g = e.target.closest('.unit'); if (g && g.dataset.id !== tipId) hot(g.dataset.id, false); });
  gUnits.addEventListener('focusin', e => { const g = e.target.closest('.unit'); if (g) hot(g.dataset.id, true); });
  gUnits.addEventListener('focusout', e => { const g = e.target.closest('.unit'); if (g && g.dataset.id !== tipId) hot(g.dataset.id, false); });
  gUnits.addEventListener('click', e => {
    const g = e.target.closest('.unit');
    if (!g) return;
    e.stopPropagation();
    const id = g.dataset.id;
    // mobile (tooltip ukryty w CSS) albo drugie kliknięcie w ten sam dom → karta domu
    if (matchMedia('(max-width: 860px)').matches || tipId === id) { hideTip(); openModal(id); return; }
    hideTip();
    hot(id, true);
    showTip(byId(id), e);
  });
  tip.addEventListener('click', e => { if (e.target.closest('[data-tip-open]')) { const id = tipId; hideTip(); openModal(id); } });
  document.addEventListener('click', e => { if (!tip.hidden && !tip.contains(e.target)) hideTip(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !tip.hidden) hideTip(); });
  gUnits.addEventListener('keydown', e => { const g = e.target.closest('.unit'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openModal(g.dataset.id); } });
  addEventListener('scroll', () => { if (!tip.hidden) hideTip(); }, { passive: true });

  /* ---------------------------------------------------------
     LISTA DOMÓW (sortowanie, filtry, "pokaż wszystkie")
     --------------------------------------------------------- */
  const list = $('#lista');
  const tbody = $('[data-table]');
  const moreBtn = $('[data-more]');
  const LIMIT = 8;
  const wide = matchMedia('(min-width: 1101px)');
  const tableBox = $('.list__table');
  $('[data-show-all]').addEventListener('change', e => mapEl.classList.toggle('show-all', e.target.checked));
  const state = { status: 'all', side: 'all', sort: 'id', dir: 1, open: false };

  UNITS.forEach(u => {
    const tr = document.createElement('tr');
    tr.dataset.id = u.id;
    tr.innerHTML = `<td>${u.id}</td><td>${SIDE[u.side]}</td><td>${fmtArea(u.area)}</td>
      <td><span class="status status--${u.status}">${STATUS[u.status]}</span></td><td>${fmtPrice(u.price)}</td>
      <td><span class="see">Karta domu <i class="arrow"></i></span></td>`;
    rowEls[u.id] = tr;
  });

  const render = () => {
    const key = state.sort;
    const sorted = [...UNITS].sort((a, b) => {
      if (key === 'price' && !a.price !== !b.price) return a.price ? -1 : 1; // sprzedane zawsze na końcu
      const va = key === 'id' ? a.num : key === 'status' ? STATUS_ORDER[a.status] : key === 'price' ? (a.price || Infinity) : a[key];
      const vb = key === 'id' ? b.num : key === 'status' ? STATUS_ORDER[b.status] : key === 'price' ? (b.price || Infinity) : b[key];
      return (va > vb ? 1 : va < vb ? -1 : a.num - b.num) * state.dir;
    });
    const match = u => (state.status === 'all' || u.status === state.status) && (state.side === 'all' || u.side === state.side);
    const filtered = state.status !== 'all' || state.side !== 'all';
    let shown = 0, matched = 0;
    sorted.forEach(u => {
      const ok = match(u);
      if (ok) matched++;
      const visible = ok && (state.open || wide.matches || shown < LIMIT);
      if (visible) shown++;
      rowEls[u.id].classList.toggle('is-hidden', !visible);
      tbody.append(rowEls[u.id]);
      unitEls[u.id].classList.toggle('is-dim', !ok);
      unitEls[u.id].classList.toggle('is-match', ok && filtered);
    });
    $('[data-empty]').hidden = matched > 0;
    moreBtn.hidden = matched <= LIMIT || wide.matches;
    moreBtn.firstChild.textContent = state.open ? 'Zwiń listę ' : `Pokaż wszystkie (${matched}) `;
    list.classList.toggle('is-open', state.open);
    const free = UNITS.filter(u => match(u) && u.status === 'available');
    $('[data-summary]').textContent = free.length
      ? `${free.length} ${free.length === 1 ? 'dom dostępny' : free.length < 5 ? 'domy dostępne' : 'domów dostępnych'} · od ${fmtPrice(Math.min(...free.map(u => u.price)))}`
      : 'Brak dostępnych domów w tym wyborze';
    $$('[data-sort]').forEach(b => { b.classList.toggle('is-asc', b.dataset.sort === key && state.dir === 1); b.classList.toggle('is-desc', b.dataset.sort === key && state.dir === -1); });
  };

  $$('[data-filter]').forEach(b => b.addEventListener('click', () => { state.status = b.dataset.filter; $$('[data-filter]').forEach(x => x.classList.toggle('is-active', x === b)); render(); }));
  $$('[data-sort]').forEach(b => b.addEventListener('click', () => { state.dir = state.sort === b.dataset.sort ? -state.dir : 1; state.sort = b.dataset.sort; render(); }));
  moreBtn.addEventListener('click', () => { state.open = !state.open; render(); if (!state.open) list.scrollIntoView({ block: 'start' }); });

  tbody.addEventListener('pointerover', e => { const tr = e.target.closest('tr'); if (tr) hot(tr.dataset.id, true); });
  tbody.addEventListener('pointerout', e => { const tr = e.target.closest('tr'); if (tr) hot(tr.dataset.id, false); });
  tbody.addEventListener('click', e => { const tr = e.target.closest('tr'); if (tr) openModal(tr.dataset.id); });
  render();
  wide.addEventListener('change', render);

  const showSide = key => {
    state.side = key; state.status = 'available'; state.open = true;
    $$('[data-filter]').forEach(x => x.classList.toggle('is-active', x.dataset.filter === 'available'));
    render();
    $('#domy').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
  };

  /* ---------------------------------------------------------
     MODAL
     --------------------------------------------------------- */
  const modal = $('[data-modal]');
  const dialog = $('.modal__dialog', modal);
  const planImg = $('[data-modal-plan]');
  let current = null, lastFocus = null;

  const setFloor = floor => {
    $$('[data-floor]', modal).forEach(b => { const on = b.dataset.floor === floor; b.classList.toggle('is-active', on); b.setAttribute('aria-selected', on); });
    planImg.src = `assets/img/plany/lokal-${SIDE[current.side]}-${floor}.webp`;
    planImg.alt = `Rzut ${floor === 'parter' ? 'parteru' : 'piętra'} – dom ${current.id}`;
  };

  function openModal(id) {
    const u = current = byId(id);
    const st = $('[data-modal-status]');
    st.className = `status status--${u.status}`; st.textContent = STATUS[u.status];
    $('[data-modal-title]').textContent = `Dom ${u.id}`;
    $('[data-modal-type]').textContent = `Lokal ${SIDE[u.side]} · ${u.t.kind}`;
    $('[data-modal-spec]').innerHTML = [
      ['Pow. użytkowa', fmtArea(u.area)], ['Sypialnie', u.t.bedrooms], ['Parter', fmtArea(u.t.parter)],
      ['Piętro', fmtArea(u.t.pietro)], ['Łazienki', u.t.baths], ['Ogród', 'własny'],
    ].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
    $('[data-modal-price]').innerHTML = u.status === 'sold'
      ? 'Sprzedany<small>Sprawdź podobne dostępne domy na liście</small>'
      : `${fmtPrice(u.price)}<small>${Math.round(u.price / u.area).toLocaleString('pl-PL')} zł/m² · 2 miejsca postojowe w cenie</small>`;
    $('[data-modal-ask]').style.display = u.status === 'sold' ? 'none' : '';
    setFloor('parter');
    lastFocus = document.activeElement;
    modal.hidden = false; document.body.classList.add('is-locked');
    dialog.focus();
    hideTip();
  }
  const closeModal = () => { modal.hidden = true; document.body.classList.remove('is-locked'); lastFocus?.focus?.({ preventScroll: true }); };
  modal.addEventListener('click', e => {
    if (e.target.closest('[data-close]')) closeModal();
    const fb = e.target.closest('[data-floor]'); if (fb) setFloor(fb.dataset.floor);
  });
  $('[data-modal-ask]').addEventListener('click', e => {
    e.preventDefault(); closeModal();
    prefill(`Dzień dobry, interesuje mnie dom ${current.id} (lokal ${SIDE[current.side]}, ${fmtArea(current.area)}). Proszę o kontakt.`, current.id, 'Wybór domu');
  });

  // podgląd rzutów: parter i piętro obok siebie, z podpisami
  const lb = $('[data-lightbox]');
  const FLOORS = [['parter', 'Parter', 'parteru'], ['pietro', 'Piętro', 'piętra']];
  const openPlans = (img, name, from) => {
    $('[data-lightbox-title]', lb).textContent = name;
    $('[data-lightbox-plans]', lb).innerHTML = FLOORS.map(([f, label, gen]) => `
      <figure><img src="assets/img/plany/${img}-${f}.webp" alt="Rzut ${gen} – ${name}">
      <figcaption>${label} · ${fmtArea(TYPES.A[f])}</figcaption></figure>`).join('');
    lastFocus = from; lb.hidden = false; document.body.classList.add('is-locked'); lb.scrollTop = 0; $('.modal__close', lb).focus();
  };
  const closeLb = () => { lb.hidden = true; document.body.classList.remove('is-locked'); lastFocus?.focus?.({ preventScroll: true }); };
  lb.addEventListener('click', closeLb);
  addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (!modal.hidden) closeModal();
    if (!lb.hidden) closeLb();
    if (!menu.hidden) toggleMenu(false);
  });

  /* ---------------------------------------------------------
     TYPY DOMÓW – kafle
     --------------------------------------------------------- */
  // 2 karty: lewy i prawy lokal (pliki: plany/{img}-{parter|pietro}.webp)
  const T = TYPES.A;
  const PILLS = ['salon z otwartą kuchnią', '2 osobne sypialnie', `${T.baths} łazienki`, 'ogród', 'własna działka', '2 miejsca parkingowe'];
  const PLANS = [
    { key: 'L', name: 'Lokal lewy', img: 'lokal-lewy', area: fmtArea(T.area), meta: PILLS },
    { key: 'R', name: 'Lokal prawy', img: 'lokal-prawy', area: fmtArea(T.area), meta: PILLS },
  ];
  const planById = Object.fromEntries(PLANS.map(p => [p.key, p]));
  const typesGrid = $('[data-types]');
  typesGrid.innerHTML = PLANS.map(p => {
    const all = UNITS.filter(u => p.key === 'all' || u.side === p.key), free = all.filter(u => u.status === 'available');
    const min = free.length ? Math.min(...free.map(u => u.price)) : 0;
    const ids = p.key === 'all' ? 'lokale lewy i prawy' : `domy ${all.map(u => u.id).join(', ')}`;
    return `
    <article class="type reveal" data-type="${p.key}">
      <div class="type__plan">
        <div class="seg seg--light" role="tablist" aria-label="Kondygnacja – ${p.name}">
          <button role="tab" class="is-active" aria-selected="true" data-tfloor="parter">Parter</button>
          <button role="tab" aria-selected="false" data-tfloor="pietro">Piętro</button>
        </div>
        <button class="type__zoom" aria-label="Powiększ rzut – ${p.name}">
          <img src="assets/img/plany/${p.img}-parter.webp" alt="Rzut parteru – ${p.name}" loading="lazy">
        </button>
      </div>
      <div class="type__body">
        <p class="type__name">${p.name} · ${ids}</p>
        <p class="type__area">${p.area}</p>
        <div class="type__meta">${p.meta.map(m => `<span>${m}</span>`).join('')}</div>
        <div class="type__foot">
          <div class="type__price"><small>Cena od</small><b>${free.length ? fmtPrice(min) : 'wyprzedane'}</b><span class="type__free">${free.length} z ${all.length} wolnych</span></div>
          <button class="btn btn--dark btn--sm" data-show-type="${p.key}"${free.length ? '' : ' disabled'}>Wolne domy</button>
        </div>
      </div>
    </article>`;
  }).join('');
  $$('.type', typesGrid).forEach(el => io.observe(el));

  typesGrid.addEventListener('click', e => {
    const card = e.target.closest('.type'); if (!card) return;
    const key = card.dataset.type;
    const fb = e.target.closest('[data-tfloor]');
    if (fb) {
      $$('[data-tfloor]', card).forEach(b => { const on = b === fb; b.classList.toggle('is-active', on); b.setAttribute('aria-selected', on); });
      const zoom = $('.type__zoom', card), img = $('img', zoom);
      zoom.classList.add('is-swapping');
      setTimeout(() => {
        img.src = `assets/img/plany/${planById[key].img}-${fb.dataset.tfloor}.webp`;
        img.alt = `Rzut ${fb.dataset.tfloor === 'parter' ? 'parteru' : 'piętra'} – ${planById[key].name}`;
        img.onload = () => zoom.classList.remove('is-swapping');
      }, 200);
    }
    const z = e.target.closest('.type__zoom');
    if (z) openPlans(planById[key].img, planById[key].name, z);
    if (e.target.closest('[data-show-type]')) showSide(key);
  });

  /* ---------------------------------------------------------
     TIMELINE – linia postępu
     --------------------------------------------------------- */
  const tl = $('[data-timeline]');
  if (tl) {
    const items = $$('li', tl);
    onScroll(() => {
      const r = tl.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (innerHeight * .75 - r.top) / (r.height + innerHeight * .1)));
      tl.style.setProperty('--fill', p.toFixed(3));
      items.forEach((li, i) => li.classList.toggle('is-done', p >= i / (items.length - 1) - .02));
    });
  }

  /* ---------------------------------------------------------
     WYKOŃCZENIE – crossfade
     --------------------------------------------------------- */
  const fade = $('[data-fade]');
  if (fade && !reduceMotion) {
    const imgs = [...fade.children]; let i = 0, timer;
    const run = () => { timer = setInterval(() => { imgs[i].classList.remove('is-active'); i = (i + 1) % imgs.length; imgs[i].classList.add('is-active'); }, 5000); };
    new IntersectionObserver(([en]) => { clearInterval(timer); if (en.isIntersecting) run(); }).observe(fade);
  }

  /* ---------------------------------------------------------
     RELACJA Z BUDOWY – karuzela
     --------------------------------------------------------- */
  const car = $('[data-carousel]');
  car.innerHTML = POSTS.map((p, i) => `
    <article class="post${i === 0 ? ' post--new' : ''}">
      ${p.img
        ? `<img src="${p.img}" alt="${p.title}" loading="lazy">`
        : `<div class="post__ph" role="img" aria-label="Brak zdjęcia – ${p.m}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg><span>Zdjęcie z budowy – do dodania</span><small>${p.m} · 16:10, min. 1200 px</small></div>`}
      <div class="post__body"><span class="post__date">${i === 0 ? 'Najnowszy · ' : ''}${p.m}</span><h3>${p.title}</h3><p>${p.text}</p></div>
    </article>`).join('');
  const carDots = $('[data-car-dots]');
  const posts = $$('.post', car);
  const perView = () => Math.max(1, Math.round(car.clientWidth / (posts[0].offsetWidth + 18)));
  const pages = () => Math.max(1, posts.length - perView() + 1);
  const carIdx = () => Math.round(car.scrollLeft / (posts[0].offsetWidth + 18));
  const paintDots = () => {
    if (carDots.children.length !== pages()) carDots.innerHTML = Array.from({ length: pages() }, () => '<i></i>').join('');
    $$('i', carDots).forEach((d, i) => d.classList.toggle('on', i === Math.min(carIdx(), pages() - 1)));
  };
  $$('[data-car]').forEach(b => b.addEventListener('click', () => {
    car.scrollBy({ left: (posts[0].offsetWidth + 18) * +b.dataset.car, behavior: reduceMotion ? 'auto' : 'smooth' });
  }));
  car.addEventListener('scroll', () => requestAnimationFrame(paintDots), { passive: true });
  addEventListener('resize', paintDots);
  paintDots();

  /* ---------------------------------------------------------
     FORMULARZ
     --------------------------------------------------------- */
  const form = $('[data-form]');
  const unitSelect = $('[data-unit-select]');
  unitSelect.innerHTML += UNITS.filter(u => u.status !== 'sold')
    .map(u => `<option value="${u.id}">Dom ${u.id} · lokal ${SIDE[u.side]} · ${fmtArea(u.area)}${u.status === 'reserved' ? ' (rezerwacja)' : ''}</option>`).join('');

  function prefill(msg, unitId, topic) {
    $('[data-message]').value = msg;
    if (unitId) unitSelect.value = unitId;
    if (topic) { const r = $(`input[name="topic"][value="${topic}"]`, form); if (r) r.checked = true; }
    $('#kontakt').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
    setTimeout(() => $('input[name="name"]', form).focus({ preventScroll: true }), 800);
  }
  $$('[data-prefill]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); prefill(a.dataset.prefill, null, a.dataset.topic); }));

  const all = $('[data-all]', form);
  const boxes = $$('.consents input:not([data-all])', form);
  all.addEventListener('change', () => boxes.forEach(b => b.checked = all.checked));
  boxes.forEach(b => b.addEventListener('change', () => all.checked = boxes.every(x => x.checked)));

  form.addEventListener('submit', e => {
    e.preventDefault();
    let ok = true;
    $$('input[required]', form).forEach(inp => {
      const valid = inp.checkValidity();
      (inp.closest('.fl') || inp.closest('.check')).classList.toggle('is-invalid', !valid);
      if (!valid && ok) { inp.focus(); ok = false; }
    });
    if (!ok) return;
    const btn = $('button[type="submit"]', form), err = $('[data-form-err]', form);
    btn.disabled = true; btn.firstChild.textContent = 'Wysyłanie… '; err.hidden = true;
    // wysyłka do send.php (PHP na hostingu); odpowiedź: {"ok": true|false}
    fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
      .then(r => r.json().catch(() => ({ ok: false })))
      .then(res => {
        if (!res.ok) throw new Error('send failed');
        $('.form__ok', form).hidden = false; form.reset();
      })
      .catch(() => { err.hidden = false; })
      .finally(() => { btn.disabled = false; btn.firstChild.textContent = 'Wyślij zapytanie '; });
  });
  form.addEventListener('input', e => (e.target.closest('.fl') || e.target.closest('.check'))?.classList.remove('is-invalid'));
  $('[data-again]', form).addEventListener('click', () => { $('.form__ok', form).hidden = true; });
})();
