/* 미술관 분관 소개
   - images/seoul-map.svg 를 불러와 지도에 넣기
   - 핀 또는 지도의 구를 누르면 : 구 강조 + 오른쪽 사진·정보 교체
   - 주소창 끝에 ?debug 를 붙이면 지도의 모든 모양에 번호가 표시돼요 */
(() => {
  'use strict';

  /* 구 코드 → SVG에서 찾을 이름 (이름이나 행정구역 코드가 SVG에 적혀 있으면 자동 연결) */
  const DISTRICTS = {
    jung:      ['중구', 'jung-gu', 'junggu', 'jung_gu', '11140'],
    nowon:     ['노원구', 'nowon', '11350'],
    geumcheon: ['금천구', 'geumcheon', '11545'],
    jongno:    ['종로구', 'jongno', '11110'],
    dobong:    ['도봉구', 'dobong', '11320'],
    gwanak:    ['관악구', 'gwanak', '11620'],
    mapo:      ['마포구', 'mapo', '11440']
  };

  /* 자동 연결이 안 될 때 : ?debug 화면에서 확인한 번호를 여기에 적어 주세요
     예)  geumcheon: 14,
          jongno: [5, 6],      ← 한 구가 조각 여러 개면 배열로 */
  const MANUAL = {
    jung: 22,
    nowon: 8,
    geumcheon: 7,
    jongno: 21,
    dobong: 9,
    gwanak: 4,
    mapo: 12
  };

  const PIN_GAP = 56;                                              // 한 구에 핀이 2개일 때 서로 벌리는 간격(px)
  const DEBUG = new URLSearchParams(location.search).has('debug'); // ?debug 면 번호 표시

  /* SVG 파일 불러오기 */
  async function loadSvg(map) {
    const url = map.dataset.svg;
    if (!url || map.querySelector('svg')) return;

    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(res.status + ' ' + res.statusText);

      map.insertAdjacentHTML('afterbegin', await res.text());
      const svg = map.querySelector('svg');
      if (!svg) throw new Error('파일 안에서 <svg>를 찾지 못했어요');

      if (!svg.getAttribute('viewBox')) {                          // 크기에 맞춰 늘고 줄어들게
        const w = parseFloat(svg.getAttribute('width'));
        const h = parseFloat(svg.getAttribute('height'));
        if (w && h) svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
      }
      svg.removeAttribute('width');
      svg.removeAttribute('height');
      console.log('[branch] 지도 SVG 불러오기 완료: ' + url);
    } catch (err) {
      console.warn('[branch] 지도 SVG를 불러오지 못했어요 (' + url + '). 파일 경로를 확인하고, Live Server로 실행해 주세요.', err);
    }
  }

  /* 모양 하나의 이름표 글자 모으기 (좌표 데이터는 빼고) */
  const SKIP_ATTRS = ['d', 'points', 'style', 'transform', 'viewbox'];
  function describe(el) {
    const values = [...el.attributes]
      .filter((a) => !SKIP_ATTRS.includes(a.name.toLowerCase()))
      .map((a) => a.value);
    const title = el.querySelector('title');
    const group = el.closest('g[id]');
    return [...values, title ? title.textContent : '', group ? group.id : ''].join(' ').toLowerCase();
  }

  async function run() {
    const map = document.getElementById('branchMap');
    const pins = [...document.querySelectorAll('.branch__pin')];
    const slides = [...document.querySelectorAll('.branch__slide')];

    if (!map || !pins.length || !slides.length) {
      console.warn('[branch] 필요한 요소를 찾지 못했어요:', {
        '#branchMap': !!map, '핀': pins.length, '슬라이드': slides.length
      });
      return;
    }
    if (pins.length !== slides.length) {
      console.warn('[branch] 핀(' + pins.length + '개)과 슬라이드(' + slides.length + '개) 개수가 달라요.');
    }

    await loadSvg(map);

    /* 1) SVG의 구(區)에 코드 붙이기 */
    const zones = {};                                              // { geumcheon: [요소, ...], ... }
    const svg = map.querySelector('svg');
    let shapes = [];

    function tag(el, code) {
      if (el.dataset.district) return;                             // 이미 연결된 모양은 건너뜀
      el.dataset.district = code;
      el.classList.add('branch-zone');
      (zones[code] = zones[code] || []).push(el);
    }

    if (svg) {
      shapes = [...svg.querySelectorAll('path, polygon, polyline, rect, circle, ellipse')];
      console.log('[branch] 지도 안의 모양 개수: ' + shapes.length);

      // (a) 번호로 직접 지정한 것 먼저
      Object.keys(MANUAL).forEach((code) => {
        [].concat(MANUAL[code]).forEach((n) => {
          if (shapes[n]) tag(shapes[n], code);
          else console.warn('[branch] MANUAL의 ' + code + ': ' + n + '번 모양이 없어요.');
        });
      });

      // (b) 이름 / 코드로 자동 연결
      shapes.forEach((el) => {
        const preset = el.getAttribute('data-district');           // 직접 달아 둔 경우
        if (preset) return tag(el, preset);

        const text = describe(el);
        const code = Object.keys(DISTRICTS).find((key) =>
          DISTRICTS[key].some((name) => text.includes(name.toLowerCase()))
        );
        if (code) tag(el, code);
      });

      Object.keys(DISTRICTS).forEach((code) => {
        if (zones[code]) console.log('[branch] 지역 연결 완료: ' + code);
        else console.warn('[branch] "' + code + '" 지역을 찾지 못했어요. 주소 끝에 ?debug 를 붙여 번호를 확인한 뒤 MANUAL에 적어 주세요.');
      });
    }

    /* 2) 번호 보기 모드 (?debug) */
    function drawDebug() {
      map.querySelectorAll('.branch-debug').forEach((n) => n.remove());
      const mapRect = map.getBoundingClientRect();

      shapes.forEach((el, i) => {
        const r = el.getBoundingClientRect();
        const label = document.createElement('span');
        label.className = 'branch-debug';
        label.textContent = i;
        label.style.cssText =
          'position:absolute;z-index:5;pointer-events:none;padding:1px 4px;border-radius:3px;' +
          'background:#ffe14d;color:#000;font:700 11px/1.2 sans-serif;transform:translate(-50%,-50%);' +
          'left:' + ((r.left + r.right) / 2 - mapRect.left) + 'px;' +
          'top:' + ((r.top + r.bottom) / 2 - mapRect.top) + 'px;';
        map.appendChild(label);
      });
    }

    if (DEBUG) {
      console.table(shapes.map((el, i) => ({
        번호: i,
        id: el.id,
        이름: el.getAttribute('data-name') || '',
        class: el.getAttribute('class') || ''
      })));
      console.log('[branch] 번호 보기 모드: 지도 위의 노란 번호를 확인해 주세요.');
    }

    /* 3) 핀을 해당 구의 한가운데에 놓기 */
    function placePins() {
      const mapRect = map.getBoundingClientRect();
      const counts = {};
      const seen = {};
      pins.forEach((p) => { counts[p.dataset.district] = (counts[p.dataset.district] || 0) + 1; });

      pins.forEach((pin) => {
        const code = pin.dataset.district;
        const els = zones[code];
        if (!els || !els.length) return;                           // 구를 못 찾았으면 핀은 숨김 유지

        let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
        els.forEach((el) => {
          const r = el.getBoundingClientRect();
          left = Math.min(left, r.left);
          top = Math.min(top, r.top);
          right = Math.max(right, r.right);
          bottom = Math.max(bottom, r.bottom);
        });

        const k = seen[code] = (seen[code] === undefined ? 0 : seen[code] + 1);
        const spread = (k - (counts[code] - 1) / 2) * PIN_GAP;     // 같은 구의 핀은 가로로 벌림
        const dx = Number(pin.dataset.dx) || 0;                    // 필요하면 data-dx / data-dy(px)로 미세 조정
        const dy = Number(pin.dataset.dy) || 0;

        pin.style.left = ((left + right) / 2 - mapRect.left + spread + dx) + 'px';
        pin.style.top = ((top + bottom) / 2 - mapRect.top + dy) + 'px';
        pin.classList.add('is-placed');                            // 위치가 잡힌 핀만 보임
      });

      if (DEBUG) drawDebug();
    }

    /* 4) 선택 : 핀, 구 강조, 오른쪽 슬라이드를 한꺼번에 바꿈 */
    let current = 0;

    function select(index) {
      current = index;
      const code = pins[index].dataset.district;

      pins.forEach((pin, i) => {
        const on = i === index;
        pin.classList.toggle('is-active', on);
        pin.setAttribute('aria-pressed', on);
      });
      slides.forEach((slide, i) => slide.classList.toggle('is-active', i === index));
      Object.keys(zones).forEach((key) => {
        zones[key].forEach((el) => el.classList.toggle('is-active', key === code));
      });
    }

    pins.forEach((pin, i) => pin.addEventListener('click', () => select(i)));

    /* 지도의 구를 누르면 : 그 구의 분관 선택 (한 구에 분관이 2개면 누를 때마다 번갈아) */
    Object.keys(zones).forEach((code) => {
      zones[code].forEach((el) => {
        el.addEventListener('click', () => {
          const list = pins.map((p, i) => (p.dataset.district === code ? i : -1)).filter((i) => i >= 0);
          if (!list.length) return;
          const pos = list.indexOf(current);
          select(pos === -1 ? list[0] : list[(pos + 1) % list.length]);
        });
      });
    });

    /* 처음 선택 : is-active가 붙은 핀 (없으면 첫 번째) */
    select(Math.max(pins.findIndex((p) => p.classList.contains('is-active')), 0));
    placePins();

    window.addEventListener('resize', placePins);
    window.addEventListener('load', placePins);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', run);
  } else {
    run();
  }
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