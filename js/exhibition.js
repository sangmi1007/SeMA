/* 전시 목록 : 필터 상자 + 선택한 조건 + 목록 걸러내기 */
(() => {
  'use strict';

  const TODAY = new Date();                       // 오늘 날짜 (현재/예정/과거 판단 기준)
  TODAY.setHours(0, 0, 0, 0);

  const $  = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  const panel    = $('#filterPanel');
  const openBtn  = $('#filterOpen');
  const closeBtn = $('#filterClose');
  const chipsEl  = $('#chips');
  const emptyEl  = $('#exEmpty');
  const cards    = $$('.excard');
  const keyword  = $('#keyword');
  const applyBtn = $('#applyBtn');
  const dateFrom = $('#dateFrom');
  const dateTo   = $('#dateTo');

  if (!panel || !openBtn) return;

  const inputs = (name) => $$('input[name="' + name + '"]');
  const labelOf = (input) => input.closest('label').querySelector('span').textContent.replace('ⓘ', '').trim();

  /* 1) 필터 상자 열고 닫기 */
  function setOpen(open) {
    panel.hidden = !open;
    openBtn.hidden = open;                         // 열려 있는 동안엔 "필터 보기" 버튼을 숨김
    openBtn.setAttribute('aria-expanded', open);
    if (open) closeBtn.focus();
    else openBtn.focus();
  }
  openBtn.addEventListener('click', () => setOpen(true));
  closeBtn.addEventListener('click', () => setOpen(false));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) setOpen(false); });

  /* 2) 체크박스 서로 연결 */
  // 어디서 / 누가 : "모두" ↔ 나머지
  ['where', 'who'].forEach((name) => {
    const all  = $('input[name="' + name + '"][data-all]');
    const rest = inputs(name).filter((i) => i !== all);
    all.addEventListener('change', () => rest.forEach((i) => { i.checked = all.checked; }));
    rest.forEach((i) => i.addEventListener('change', () => { all.checked = rest.every((r) => r.checked); }));
  });

  // 무엇을 : "교육프로그램" ↔ 아래 세부 항목
  const parent   = $('input[name="what"][data-parent]');
  const children = $$('input[name="what"][data-child]');
  parent.addEventListener('change', () => children.forEach((c) => { c.checked = parent.checked; }));
  children.forEach((c) => c.addEventListener('change', () => { parent.checked = children.every((x) => x.checked); }));

  // 언제 : "직접입력"일 때만 날짜 칸 사용
  inputs('when').forEach((r) => r.addEventListener('change', () => {
    const custom = $('input[name="when"]:checked').value === 'custom';
    dateFrom.disabled = !custom;
    dateTo.disabled = !custom;
  }));

  /* 3) 현재 선택 읽기 */
  const parseYmd = (v) => {
    const m = /^(\d{4})(\d{2})(\d{2})$/.exec((v || '').trim());
    return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
  };
  const toDate = (s) => (s ? new Date(s + 'T00:00:00') : null);

  function readState() {
    const checkedRest = (name) => inputs(name).filter((i) => i.checked && !i.hasAttribute('data-all'));
    const whereRest = inputs('where').filter((i) => !i.hasAttribute('data-all'));
    const whereSel  = checkedRest('where');

    return {
      where: whereSel.length === whereRest.length ? null : whereSel.map((i) => i.value),   // 전부 선택이면 거르지 않음
      who:   checkedRest('who').length ? checkedRest('who').map((i) => i.value) : null,
      what:  inputs('what').filter((i) => i.checked).length
               ? [...new Set(inputs('what').filter((i) => i.checked).map((i) => i.value))] : null,
      when:  $('input[name="when"]:checked').value,
      from:  parseYmd(dateFrom.value),
      to:    parseYmd(dateTo.value),
      keyword: keyword.value.trim().toLowerCase()
    };
  }

  function statusOf(card) {                        // 상시(날짜 없음)는 항상 현재
    const s = toDate(card.dataset.start);
    const e = toDate(card.dataset.end);
    if (!s && !e) return 'current';
    if (s > TODAY) return 'upcoming';
    if (e < TODAY) return 'past';
    return 'current';
  }

  function matches(card, st) {
    if (st.where && !st.where.includes(card.dataset.place)) return false;
    if (st.what && !st.what.includes(card.dataset.kind)) return false;
    if (st.who && !st.who.some((w) => card.dataset.who.split(' ').includes(w))) return false;

    if (st.when === 'custom') {
      const s = toDate(card.dataset.start);
      const e = toDate(card.dataset.end);
      if (st.from && e && e < st.from) return false;
      if (st.to && s && s > st.to) return false;
    } else if (st.when !== 'all' && statusOf(card) !== st.when) {
      return false;
    }

    if (st.keyword && !$('.excard__info', card).textContent.toLowerCase().includes(st.keyword)) return false;
    return true;
  }

  /* 4) 왼쪽 "선택한 조건" 칩 */
  function buildChips(st) {
    const chips = [];
    const add = (label, undo) => chips.push({ label, undo });

    // 무엇을 : 교육프로그램을 통째로 골랐으면 하나로, 아니면 고른 항목마다
    inputs('what').forEach((i) => {
      if (i.hasAttribute('data-child')) return;
      if (i.checked) add(labelOf(i), () => { i.checked = false; if (i === parent) children.forEach((c) => { c.checked = false; }); });
    });
    if (!parent.checked) children.filter((c) => c.checked).forEach((c) => add(labelOf(c), () => { c.checked = false; }));

    // 언제
    if (st.when !== 'all') {
      const names = { current: '현재', upcoming: '예정', past: '과거' };
      const label = st.when === 'custom'
        ? (dateFrom.value || '…') + ' ~ ' + (dateTo.value || '…')
        : names[st.when];
      add(label, () => {
        $('input[name="when"][value="all"]').checked = true;
        dateFrom.value = dateTo.value = '';
        dateFrom.disabled = dateTo.disabled = true;
      });
    }

    // 누가 : 고른 항목마다
    inputs('who').filter((i) => i.checked && !i.hasAttribute('data-all')).forEach((i) =>
      add(labelOf(i), () => { i.checked = false; $('input[name="who"][data-all]').checked = false; }));

    // 어디서 : 전부 선택이면 칩 없음
    if (st.where) {
      inputs('where').filter((i) => i.checked && !i.hasAttribute('data-all')).forEach((i) =>
        add(labelOf(i), () => { i.checked = false; $('input[name="where"][data-all]').checked = false; }));
    }

    // 키워드
    if (st.keyword) add('“' + keyword.value.trim() + '”', () => { keyword.value = ''; });

    chipsEl.replaceChildren(...chips.map((c) => {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chip';
      btn.setAttribute('aria-label', c.label + ' 조건 해제');
      btn.innerHTML = '<span></span><i class="chip__x" aria-hidden="true"></i>';
      btn.firstChild.textContent = c.label;
      btn.addEventListener('click', () => { c.undo(); apply(); });
      li.append(btn);
      return li;
    }));
  }

  /* 5) 적용 : 목록 걸러내기 + 칩 갱신 */
  function apply() {
    const st = readState();
    let shown = 0;
    cards.forEach((card) => {
      const ok = matches(card, st);
      card.hidden = !ok;
      if (ok) shown += 1;
    });
    emptyEl.hidden = shown > 0;
    buildChips(st);
  }

  applyBtn.addEventListener('click', apply);
  keyword.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); apply(); } });

  apply();                                          // 처음 한 번 (기본값: 전시 + 현재 + 모두)
})();

/* ---------- 헤더 : 내리면 숨기고, 올리면 흰 배경으로 나타남 ---------- */
(() => {
  const header = document.getElementById('header');
  const hero = document.getElementById('hero');
  if (!header) return;

  const THRESHOLD = 6;           // 이 거리(px)보다 작은 움직임은 무시
  let lastY = window.scrollY;
  let ticking = false;

  function update() {
    ticking = false;
    const y = window.scrollY;
    const heroEnd = hero ? hero.offsetHeight - header.offsetHeight : 0;

    // 히어로를 벗어나면 흰 배경 (히어로 위에서는 투명 유지)
    header.classList.toggle('is-solid', y > heroEnd);

    if (y <= header.offsetHeight) {                 // 맨 위 근처는 항상 보임
      header.classList.remove('is-hidden');
      lastY = y;
      return;
    }
    if (Math.abs(y - lastY) < THRESHOLD) return;

    header.classList.toggle('is-hidden', y > lastY); // 내리면 숨김, 올리면 보임
    lastY = y;
  }

  window.addEventListener('scroll', () => {
    if (!ticking) { requestAnimationFrame(update); ticking = true; }
  }, { passive: true });

  header.addEventListener('focusin', () => header.classList.remove('is-hidden'));  // 키보드로 접근하면 보임

  update();
})();

/* ---------- 마우스 포인터 : 점 (어두운 배경에서는 흰색) ---------- */
(() => {
  // 마우스가 있는 기기에서만 사용 (터치 기기는 그대로)
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

  const dot = document.createElement('div');
  dot.className = 'dot-cursor';
  dot.setAttribute('aria-hidden', 'true');
  document.body.appendChild(dot);
  document.documentElement.classList.add('has-dot-cursor');

  const CLICKABLE  = 'a, button, [role="button"], .cube-stage, .poster';
  const TEXT_FIELD = 'input, textarea, select';
  const LIGHT_BOX  = '.info';                    // 어두운 섹션 안에 있지만 배경이 밝은 상자

  // 포인터 뒤 배경이 어두운가?  (data-header="white" 인 섹션 = 어두운 배경)
  function isDark(target) {
    if (target.closest(LIGHT_BOX)) return false;

    const bar = target.closest('#header');
    if (bar) return bar.classList.contains('is-white');          // 헤더는 자기 글자색이 흰색일 때 어두운 배경

    const sec = target.closest('[data-header]');
    if (!sec) return false;
    const theme = (sec.id === 'hero' && typeof heroTheme === 'function')
      ? heroTheme(sec.dataset.header)                            // 히어로는 지금 슬라이드의 색
      : sec.dataset.header;
    return theme === 'white';
  }

  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    dot.style.transform = `translate(${e.clientX}px, ${e.clientY}px) translate(-50%, -50%)`;

    const target = e.target instanceof Element ? e.target : null;
    if (!target) return;
    dot.classList.toggle('is-visible', !target.closest(TEXT_FIELD));   // 입력 칸 위에서는 점을 숨김
    dot.classList.toggle('is-big', !!target.closest(CLICKABLE));
    dot.classList.toggle('is-on-dark', isDark(target));
  }, { passive: true });

  window.addEventListener('pointerdown', () => { dot.style.opacity = '0.6'; });
  window.addEventListener('pointerup', () => { dot.style.opacity = ''; });
  document.documentElement.addEventListener('mouseleave', () => dot.classList.remove('is-visible'));   // 창 밖으로 나가면 숨김
})();
/* 전시 페이지 모바일 메뉴 */
(() => {
  const header = document.getElementById('header');
  const toggle = header.querySelector('.ex-menu-toggle');
  const mobile = window.matchMedia('(max-width: 1024px)');

  function setMenuOpen(open) {
    header.classList.toggle('is-menu-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
  }

  toggle.addEventListener('click', () => {
    setMenuOpen(toggle.getAttribute('aria-expanded') === 'false');
  });

  document.addEventListener('click', (event) => {
    if (!header.contains(event.target) || event.target.closest('#ex-menu a')) {
      setMenuOpen(false);
    }
  });

  header.addEventListener('focusout', (event) => {
    if (event.relatedTarget && !header.contains(event.relatedTarget)) setMenuOpen(false);
  });

  header.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !header.classList.contains('is-menu-open')) return;
    event.stopPropagation();
    setMenuOpen(false);
    toggle.focus();
  });

  mobile.addEventListener('change', () => setMenuOpen(false));
})();
