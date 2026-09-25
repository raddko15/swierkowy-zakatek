/* Świerkowy Zakątek – v1.1 · vanilla JS, zero zależności */
(() => {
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
    A: { name: 'Typ A', kind: 'szeregowy', area: 86.31, rooms: 5, baths: 2, parter: 44.62, pietro: 41.69, plot: '≈ 190 m²', garden: 'ogród od 96 m²' },
    B: { name: 'Typ B', kind: 'szeregowy z dużym ogrodem', area: 105.52, rooms: 4, baths: 2, parter: 55.18, pietro: 50.34, plot: '≈ 320 m²', garden: 'ogród od 198 m²', featured: true },
    C: { name: 'Typ C', kind: 'skrajny, bliźniaczy', area: 112.02, rooms: 6, baths: 2, parter: 57.93, pietro: 54.09, plot: '≈ 480 m²', garden: 'ogród od 312 m²' },
  };
  const STATUS = { available: 'Dostępny', reserved: 'Rezerwacja', sold: 'Sprzedany' };
  const STATUS_ORDER = { available: 0, reserved: 1, sold: 2 };

  // [id, typ, ogród m², status, cena]
  const RAW = [
    ['A1', 'C', 312, 'sold', 0], ['A2', 'A', 118, 'available', 599000], ['A3', 'A', 96, 'reserved', 589000],
    ['A4', 'A', 96, 'sold', 0], ['A5', 'A', 96, 'available', 589000], ['A6', 'A', 96, 'available', 589000],
    ['A7', 'A', 96, 'reserved', 589000], ['A8', 'A', 98, 'available', 594000], ['A9', 'A', 98, 'sold', 0],
    ['A10', 'A', 98, 'available', 594000], ['A11', 'A', 102, 'available', 594000], ['A12', 'A', 104, 'reserved', 599000],
    ['A13', 'A', 142, 'available', 619000],
    ['B1', 'C', 386, 'available', 829000], ['B2', 'B', 214, 'sold', 0], ['B3', 'B', 198, 'sold', 0],
    ['B4', 'B', 198, 'available', 719000], ['B5', 'B', 198, 'available', 719000], ['B6', 'B', 205, 'reserved', 724000],
    ['B7', 'B', 205, 'sold', 0], ['B8', 'B', 210, 'available', 729000], ['B9', 'B', 210, 'available', 729000],
    ['B10', 'B', 215, 'sold', 0], ['B11', 'B', 218, 'available', 739000], ['B12', 'B', 224, 'reserved', 744000],
    ['B13', 'B', 292, 'available', 769000],
  ];

  // Obrysy domów na wizualizacji 1920×1080
  const POLY = {"A1":[[102,344],[170,285],[277,308],[357,337],[385,352],[385,483],[250,507],[118,480],[118,352]],"A2":[[385,455],[385,352],[357,337],[280,310],[315,279],[488,247],[543,308],[543,417]],"A3":[[543,417],[543,308],[488,247],[500,245],[643,217],[693,276],[693,375]],"A4":[[693,375],[693,276],[643,217],[643,217],[774,190],[822,248],[822,334]],"A5":[[822,334],[822,248],[774,190],[892,165],[933,219],[933,307]],"A6":[[933,307],[933,219],[892,165],[950,153],[997,145],[1033,195],[1033,280]],"A7":[[1033,280],[1033,195],[997,145],[1087,130],[1118,176],[1118,253]],"A8":[[1118,253],[1118,176],[1087,130],[1170,116],[1196,158],[1196,232]],"A9":[[1196,232],[1196,158],[1170,116],[1217,108],[1240,104],[1263,143],[1263,210]],"A10":[[1263,210],[1263,143],[1240,104],[1304,95],[1323,131],[1323,193]],"A11":[[1323,193],[1323,131],[1304,95],[1364,85],[1380,118],[1380,180]],"A12":[[1380,180],[1380,118],[1364,85],[1417,77],[1430,108],[1430,169]],"A13":[[1430,169],[1430,108],[1417,77],[1465,70],[1475,98],[1474,160]],"B1":[[609,507],[682,422],[960,500],[1032,535],[1030,625],[1012,705],[895,760],[632,667],[632,522]],"B2":[[1032,640],[1032,535],[960,500],[810,457],[875,418],[1076,356],[1151,439],[1151,575]],"B3":[[1151,575],[1151,439],[1076,356],[1188,321],[1272,390],[1272,512]],"B4":[[1272,512],[1272,390],[1177,312],[1305,270],[1388,338],[1388,448]],"B5":[[1388,448],[1388,338],[1305,270],[1390,242],[1470,301],[1470,403]],"B6":[[1470,403],[1470,301],[1389,241],[1476,212],[1550,267],[1550,359]],"B7":[[1550,359],[1550,267],[1476,212],[1541,189],[1612,240],[1612,324]],"B8":[[1612,324],[1612,240],[1541,189],[1605,167],[1671,215],[1671,293]],"B9":[[1671,293],[1671,215],[1605,167],[1654,150],[1721,193],[1721,268]],"B10":[[1721,268],[1721,193],[1652,149],[1703,132],[1767,172],[1767,245]],"B11":[[1767,245],[1767,172],[1703,132],[1742,118],[1804,156],[1804,229]],"B12":[[1804,229],[1804,156],[1742,118],[1780,105],[1838,141],[1838,214]],"B13":[[1838,214],[1838,141],[1780,105],[1810,95],[1864,129],[1864,202]]};

  const UNITS = RAW.map(([id, type, garden, status, price]) => ({ id, type, garden, status, price, t: TYPES[type], area: TYPES[type].area, poly: POLY[id], num: +id.slice(1) + (id[0] === 'B' ? 100 : 0) }));
  const byId = id => UNITS.find(u => u.id === id);
  const freeCount = UNITS.filter(u => u.status === 'available').length;
  $$('[data-free-count]').forEach(el => el.textContent = freeCount);

  const POSTS = [
    { m: 'Wrzesień 2026', img: 'assets/img/ext-5.webp', title: 'Rząd A rośnie w górę', text: 'Stropy nad parterem gotowe we wszystkich trzynastu domach rzędu A. Trwa murowanie ścian poddasza, a w rzędzie B – ścian parteru.' },
    { m: 'Sierpień 2026', img: 'assets/img/ext-4.webp', title: 'Fundamenty zakończone', text: 'Ławy i ściany fundamentowe są gotowe, izolacje wykonane. Na placu stanął drugi żuraw, który przyspieszy prace w rzędzie B.' },
    { m: 'Lipiec 2026', img: 'assets/img/ext-3.webp', title: 'Roboty ziemne i przyłącza', text: 'Wylewamy ławy fundamentowe. Uruchomiliśmy przyłącza wody i prądu, a biuro sprzedaży przeniosło się na teren inwestycji.' },
    { m: 'Czerwiec 2026', img: 'assets/img/ext-1.webp', title: 'Pierwsza łopata wbita', text: 'Oficjalny start budowy I etapu: geodezyjne wytyczenie budynków, ogrodzenie terenu i droga technologiczna.' },
    { m: 'Maj 2026', img: 'assets/img/ext-2.webp', title: 'Pozwolenie na budowę', text: 'Otrzymaliśmy prawomocne pozwolenie na budowę całego osiedla i rozpoczęliśmy przedsprzedaż domów.' },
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
    g.setAttribute('aria-label', `Dom ${u.id}, ${u.t.name}, ${STATUS[u.status]}${u.price ? ', ' + fmtPrice(u.price) : ''}`);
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
  requestAnimationFrame(() => { mapScroll.scrollLeft = (mapScroll.scrollWidth - mapScroll.clientWidth) * .45; });

  const hot = (id, on) => { unitEls[id]?.classList.toggle('is-hot', on); rowEls[id]?.classList.toggle('is-hot', on); };

  const showTip = (u, evt) => {
    if (matchMedia('(max-width: 860px)').matches) return;
    tip.innerHTML = `
      <h4>Dom ${u.id} <span class="status status--${u.status}">${STATUS[u.status]}</span></h4>
      <p class="type">${u.t.name} · ${u.t.kind}</p>
      <dl><dt>Pow. użytkowa</dt><dd>${fmtArea(u.area)}</dd><dt>Pokoje</dt><dd>${u.t.rooms}</dd><dt>Ogród</dt><dd>${u.garden} m²</dd></dl>
      <p class="price">${u.status === 'sold' ? 'Sprzedany' : fmtPrice(u.price)}</p>
      <p class="more">Kliknij, aby zobaczyć kartę domu →</p>`;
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
  const hideTip = () => { tip.hidden = true; $$('.is-hot').forEach(el => el.classList.remove('is-hot')); };

  const revealRow = id => {
    const tr = rowEls[id];
    if (!wide.matches || tr.classList.contains('is-hidden')) return;
    const top = tr.offsetTop - tableBox.clientHeight / 2 + tr.offsetHeight / 2;
    tableBox.scrollTo({ top, behavior: reduceMotion ? 'auto' : 'smooth' });
  };
  gUnits.addEventListener('pointerover', e => { const g = e.target.closest('.unit'); if (g) { hot(g.dataset.id, true); showTip(byId(g.dataset.id), e); revealRow(g.dataset.id); } });
  gUnits.addEventListener('pointermove', e => { if (!tip.hidden) moveTip(e); });
  gUnits.addEventListener('pointerout', e => { const g = e.target.closest('.unit'); if (g) { hot(g.dataset.id, false); tip.hidden = true; } });
  gUnits.addEventListener('focusin', e => { const g = e.target.closest('.unit'); if (g) { hot(g.dataset.id, true); showTip(byId(g.dataset.id), { target: g }); } });
  gUnits.addEventListener('focusout', hideTip);
  gUnits.addEventListener('click', e => { const g = e.target.closest('.unit'); if (g) openModal(g.dataset.id); });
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
  const state = { status: 'all', type: 'all', sort: 'id', dir: 1, open: false };

  UNITS.forEach(u => {
    const tr = document.createElement('tr');
    tr.dataset.id = u.id;
    tr.innerHTML = `<td>${u.id}</td><td>${u.type}</td><td>${fmtArea(u.area)}</td><td>${u.garden} m²</td>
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
    const match = u => (state.status === 'all' || u.status === state.status) && (state.type === 'all' || u.type === state.type);
    const filtered = state.status !== 'all' || state.type !== 'all';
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
  $$('[data-tfilter]').forEach(b => b.addEventListener('click', () => { state.type = b.dataset.tfilter; $$('[data-tfilter]').forEach(x => x.classList.toggle('is-active', x === b)); render(); }));
  $$('[data-sort]').forEach(b => b.addEventListener('click', () => { state.dir = state.sort === b.dataset.sort ? -state.dir : 1; state.sort = b.dataset.sort; render(); }));
  moreBtn.addEventListener('click', () => { state.open = !state.open; render(); if (!state.open) list.scrollIntoView({ block: 'start' }); });

  tbody.addEventListener('pointerover', e => { const tr = e.target.closest('tr'); if (tr) hot(tr.dataset.id, true); });
  tbody.addEventListener('pointerout', e => { const tr = e.target.closest('tr'); if (tr) hot(tr.dataset.id, false); });
  tbody.addEventListener('click', e => { const tr = e.target.closest('tr'); if (tr) openModal(tr.dataset.id); });
  render();
  wide.addEventListener('change', render);

  const showType = key => {
    state.type = key; state.status = 'available'; state.open = true;
    $$('[data-tfilter]').forEach(x => x.classList.toggle('is-active', x.dataset.tfilter === key));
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
    planImg.src = `assets/img/plany/typ-${current.type.toLowerCase()}-${floor}.webp`;
    planImg.alt = `Rzut ${floor === 'parter' ? 'parteru' : 'poddasza'} – dom ${current.id}`;
  };

  function openModal(id) {
    const u = current = byId(id);
    const st = $('[data-modal-status]');
    st.className = `status status--${u.status}`; st.textContent = STATUS[u.status];
    $('[data-modal-title]').textContent = `Dom ${u.id}`;
    $('[data-modal-type]').textContent = `${u.t.name} · ${u.t.kind} · rząd ${u.id[0]}`;
    $('[data-modal-spec]').innerHTML = [
      ['Pow. użytkowa', fmtArea(u.area)], ['Pokoje', u.t.rooms], ['Parter', fmtArea(u.t.parter)],
      ['Poddasze', fmtArea(u.t.pietro)], ['Ogród', u.garden + ' m²'], ['Łazienki', u.t.baths],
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
    prefill(`Dzień dobry, interesuje mnie dom ${current.id} (${current.t.name}, ${fmtArea(current.area)}). Proszę o kontakt.`, current.id, 'Wybór domu');
  });

  const lb = $('[data-lightbox]'), lbImg = $('[data-lightbox-img]');
  const openLb = (src, alt, from) => { lbImg.src = src; lbImg.alt = alt; lastFocus = from; lb.hidden = false; document.body.classList.add('is-locked'); $('.modal__close', lb).focus(); };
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
  const typesGrid = $('[data-types]');
  typesGrid.innerHTML = Object.entries(TYPES).map(([key, t]) => {
    const all = UNITS.filter(u => u.type === key), free = all.filter(u => u.status === 'available');
    const min = free.length ? Math.min(...free.map(u => u.price)) : 0;
    return `
    <article class="type reveal${t.featured ? ' type--featured' : ''}" data-type="${key}">
      ${t.featured ? '<span class="type__flag">Najczęściej wybierany</span>' : ''}
      <div class="type__plan">
        <div class="seg seg--light" role="tablist" aria-label="Kondygnacja – ${t.name}">
          <button role="tab" class="is-active" aria-selected="true" data-tfloor="parter">Parter</button>
          <button role="tab" aria-selected="false" data-tfloor="pietro">Poddasze</button>
        </div>
        <button class="type__zoom" aria-label="Powiększ rzut – ${t.name}">
          <img src="assets/img/plany/typ-${key.toLowerCase()}-parter.webp" alt="Rzut parteru – ${t.name}" loading="lazy">
        </button>
      </div>
      <div class="type__body">
        <p class="type__name">${t.name} · ${t.kind}</p>
        <p class="type__area">${fmtArea(t.area)}</p>
        <div class="type__meta"><span>${t.rooms} pokoi</span><span>${t.baths} łazienki</span><span>${t.garden}</span><span>działka ${t.plot}</span></div>
        <div class="type__foot">
          <div class="type__price"><small>Cena od</small><b>${free.length ? fmtPrice(min) : 'wyprzedane'}</b><span class="type__free">${free.length} z ${all.length} wolnych</span></div>
          <button class="btn btn--dark btn--sm" data-show-type="${key}"${free.length ? '' : ' disabled'}>Wolne domy</button>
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
        img.src = `assets/img/plany/typ-${key.toLowerCase()}-${fb.dataset.tfloor}.webp`;
        img.alt = `Rzut ${fb.dataset.tfloor === 'parter' ? 'parteru' : 'poddasza'} – ${TYPES[key].name}`;
        img.onload = () => zoom.classList.remove('is-swapping');
      }, 200);
    }
    const z = e.target.closest('.type__zoom');
    if (z) { const img = $('img', z); openLb(img.src, img.alt, z); }
    if (e.target.closest('[data-show-type]')) showType(key);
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
      <img src="${p.img}" alt="${p.title}" loading="lazy">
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
    .map(u => `<option value="${u.id}">Dom ${u.id} · ${u.t.name} · ${fmtArea(u.area)}${u.status === 'reserved' ? ' (rezerwacja)' : ''}</option>`).join('');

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
    const btn = $('button[type="submit"]', form);
    btn.disabled = true; btn.firstChild.textContent = 'Wysyłanie… ';
    setTimeout(() => { $('.form__ok', form).hidden = false; form.reset(); btn.disabled = false; btn.firstChild.textContent = 'Wyślij zapytanie '; }, 900);
  });
  form.addEventListener('input', e => (e.target.closest('.fl') || e.target.closest('.check'))?.classList.remove('is-invalid'));
  $('[data-again]', form).addEventListener('click', () => { $('.form__ok', form).hidden = true; });
})();
