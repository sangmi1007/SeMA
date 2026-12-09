/* 미술관 분관 소개
   - images/seoul-map.svg 를 불러와 지도에 넣기
   - 핀 또는 지도의 구를 누르면 : 구 강조 + 오른쪽 사진·정보 교체
   - 주소창 끝에 ?debug 를 붙이면 지도의 모든 모양에 번호가 표시돼요 */
(() => {
  'use strict';

  /* 구 코드 → SVG에서 찾을 이름 (이름이나 행정구역 코드가 SVG에 적혀 있으면 자동 연결) */
  const DISTRICTS = {
    jung: ['중구', 'jung-gu', 'junggu', 'jung_gu', '11140'],
    nowon: ['노원구', 'nowon', '11350'],
    geumcheon: ['금천구', 'geumcheon', '11545'],
    jongno: ['종로구', 'jongno', '11110'],
    dobong: ['도봉구', 'dobong', '11320'],
    gwanak: ['관악구', 'gwanak', '11620'],
    mapo: ['마포구', 'mapo', '11440']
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

  const PIN_GAP = 56;
  const PIN_GAP_Y = 20;                                               // 한 구에 핀이 2개일 때 서로 벌리는 간격(px)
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

    /* 3) 핀을 해당 구의 안쪽에 놓기
          - 구 모양 안에 있는 점만 골라서 놓아요 (구가 구불구불해도 핀이 옆 구로 넘어가지 않아요)
          - 한 구에 핀이 2개면 모양 안에서 서로 PIN_GAP 이상 떨어뜨려요 */
    const STEP = 6;       // 구 안쪽을 훑는 간격(px)
    const MARGIN = 10;    // 구 경계에서 이만큼은 안쪽에 놓기(px)

    function placePins() {
      if (window.matchMedia('(max-width: 1024px)').matches) return;
      const mapRect = map.getBoundingClientRect();
      const byDistrict = {};                                     // { jongno: [핀, 핀], ... }
      pins.forEach((p) => { (byDistrict[p.dataset.district] = byDistrict[p.dataset.district] || []).push(p); });

      // 화면 좌표 (x, y)가 구 모양 안인지 확인
      function makeInside(els) {
        const inv = els.map((el) => {
          const m = el.getScreenCTM();
          return m ? m.inverse() : null;
        });
        return (x, y) => els.some((el, i) => {
          if (!inv[i] || typeof el.isPointInFill !== 'function') return false;
          return el.isPointInFill(new DOMPoint(x, y).matrixTransform(inv[i]));
        });
      }

      Object.keys(byDistrict).forEach((code) => {
        const els = zones[code];
        if (!els || !els.length) return;                         // 구를 못 찾았으면 핀은 숨김 유지
        const list = byDistrict[code];

        // 구 전체를 감싸는 사각형
        let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
        els.forEach((el) => {
          const r = el.getBoundingClientRect();
          left = Math.min(left, r.left);
          top = Math.min(top, r.top);
          right = Math.max(right, r.right);
          bottom = Math.max(bottom, r.bottom);
        });
        const cx = (left + right) / 2;
        const cy = (top + bottom) / 2;

        // 구 안쪽 점 모으기
        const inside = makeInside(els);
        const pts = [];
        for (let y = top; y <= bottom; y += STEP) {
          for (let x = left; x <= right; x += STEP) {
            if (inside(x, y)) pts.push({ x, y });
          }
        }
        // 경계에서 조금 떨어진 점만 (없으면 전체 사용)
        const inner = pts.filter((p) =>
          inside(p.x - MARGIN, p.y) && inside(p.x + MARGIN, p.y) &&
          inside(p.x, p.y - MARGIN) && inside(p.x, p.y + MARGIN));
        const pool = inner.length ? inner : pts;

        const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
        let spots = [];

        if (!pool.length) {
          // 모양을 못 읽으면 예전처럼 한가운데에서 가로로 벌림
          spots = list.map((_, k) => ({ x: cx + (k - (list.length - 1) / 2) * PIN_GAP, y: cy }));
        } else {
          // 첫 핀 : 한가운데에서 가장 가까운 안쪽 점
          const center = { x: cx, y: cy };
          const first = pool.reduce((best, p) => (dist(p, center) < dist(best, center) ? p : best), pool[0]);
          spots.push(first);

          // 나머지 핀 : 첫 핀의 아래쪽 안쪽 점 중 가장 가까운 곳 (아래가 막혀 있으면 옆, 그것도 안 되면 가장 먼 곳)
          for (let k = 1; k < list.length; k++) {
            const last = spots[spots.length - 1];
            const nearest = (arr) => arr.reduce((best, p) => (dist(p, last) < dist(best, last) ? p : best), arr[0]);
            const farthest = (arr) => arr.reduce((best, p) => (dist(p, last) > dist(best, last) ? p : best), arr[0]);

            const below = pool.filter((p) => p.y - last.y >= PIN_GAP_Y && Math.abs(p.x - last.x) <= PIN_GAP);
            const beside = pool.filter((p) => Math.abs(p.x - last.x) >= PIN_GAP || Math.abs(p.y - last.y) >= PIN_GAP_Y);

            if (below.length) spots.push(nearest(below));
            else if (beside.length) spots.push(nearest(beside));
            else spots.push(farthest(pool));
          }
          spots.sort((a, b) => a.y - b.y || a.x - b.x);          // 위쪽 핀부터 순서대로 (같은 높이면 왼쪽부터)                       // 왼쪽 핀부터 순서대로
        }

        list.forEach((pin, k) => {
          const dx = Number(pin.dataset.dx) || 0;                // 필요하면 data-dx / data-dy(px)로 미세 조정
          const dy = Number(pin.dataset.dy) || 0;
          pin.style.left = (spots[k].x - mapRect.left + dx) + 'px';
          pin.style.top = (spots[k].y - mapRect.top + dy) + 'px';
          pin.classList.add('is-placed');                        // 위치가 잡힌 핀만 보임
        });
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
    document.querySelectorAll('[data-branch-step]').forEach((button) => {
      button.addEventListener('click', () => {
        const step = Number(button.dataset.branchStep);
        const next = (current + step + slides.length) % slides.length;
        select(next);
      });
    });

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