/* ---------- 1. 헤더 글자색 전환 ---------- */
const header = document.getElementById('header');
const themeSections = [...document.querySelectorAll('[data-header]')]
  .filter((el) => !el.classList.contains('slide'));        // 겹쳐 있는 슬라이드는 따로 계산

// 지금 보이는 히어로 슬라이드의 헤더 색 (슬라이드에 data-theme 또는 data-header 로 적어 둔 값)
function heroTheme(fallback) {
  const active = document.querySelector('.slide.active');
  const t = active && (active.dataset.theme || active.dataset.header);
  return t === 'black' || t === 'white' ? t : fallback;
}

function updateHeaderTheme() {
  // 헤더 세로 중앙선 아래에 어떤 섹션이 있는지 확인
  const y = header.getBoundingClientRect().top + header.offsetHeight / 2;
  let theme = 'black';

  themeSections.forEach((sec) => {
    const r = sec.getBoundingClientRect();
    if (r.top <= y && r.bottom > y) {
      theme = sec.id === 'hero' ? heroTheme(sec.dataset.header) : sec.dataset.header;
    }
  });

  header.classList.toggle('is-white', theme === 'white');
  header.classList.toggle('is-black', theme === 'black');
}

window.addEventListener('scroll', updateHeaderTheme, { passive: true });
window.addEventListener('resize', updateHeaderTheme);
updateHeaderTheme();


/* ---------- 2. 히어로 슬라이드 ---------- */
const slides = [...document.querySelectorAll('.slide')];
const prevBtn = document.querySelector('.hero__arrow--prev');
const nextBtn = document.querySelector('.hero__arrow--next');
const progressFill = document.querySelector('.hero__progress-fill');

const info = document.getElementById('info');
const infoToggle = info.querySelector('.info__toggle');
const infoClose = info.querySelector('.info__close');
const infoTitle = info.querySelector('.info__title');
const infoMuseum = info.querySelector('.info__museum');
const infoDate = info.querySelector('.info__date');

const AUTOPLAY = true;   // 자동 재생 끄려면 false
const DELAY = 5000;      // 전환 간격(ms)

let current = 0;
let timer = null;

function goTo(index) {
  current = (index + slides.length) % slides.length;

  slides.forEach((s, i) => s.classList.toggle('active', i === current));

  // 설명 박스 색상/텍스트를 현재 슬라이드에 맞춤
  const d = slides[current].dataset;
  info.style.setProperty('--box', d.box);
  infoTitle.textContent = d.title;
  infoMuseum.textContent = d.museum;
  infoDate.textContent = d.date;

  progressFill.style.width = ((current + 1) / slides.length) * 100 + '%';

  updateHeaderTheme();                       // 슬라이드가 바뀌면 헤더 글자색도 바꿈
}

function stopAuto() {
  clearInterval(timer);
  timer = null;
}

function startAuto() {
  stopAuto();
  if (!AUTOPLAY || info.classList.contains('is-open')) return;
  timer = setInterval(() => goTo(current + 1), DELAY);
}

prevBtn.addEventListener('click', () => { goTo(current - 1); startAuto(); });
nextBtn.addEventListener('click', () => { goTo(current + 1); startAuto(); });


/* ---------- 3. 설명 박스 열기/닫기 ---------- */
infoToggle.addEventListener('click', () => {
  info.classList.add('is-open');
  stopAuto();            // 읽는 동안 슬라이드가 넘어가지 않게
});

infoClose.addEventListener('click', () => {
  info.classList.remove('is-open');
  startAuto();
});

if (window.matchMedia('(max-width: 1024px)').matches) {
  info.classList.add('is-open');
}

goTo(0);
startAuto();
goTo(0);
startAuto();

/* ---------- 3. 전시와 프로그램 캐러셀 ---------- */
(() => {
  // 포스터 정보 : 탭마다 7개씩. 이미지 경로와 문구를 채워 주세요.
  const DATA = {
    exhibition: [
      { img: 'images/exhibition-1.jpg', title: '신진작가전 《탈피하지 못하는 뱀은》', place: '서울시립 서서울미술관', date: '2026/11/05 ~ 2027/02/28' },
      { img: 'images/exhibition-2.jpg', title: '《메가트론 랩소디》', place: '서울시립 백남준을 기억하는 집', date: '상시' },
      { img: 'images/exhibition-3.jpg', title: '《린 허쉬만 리슨: 나의 [나]들》', place: '서울시립미술관 서소문본관', date: '2026/10/21 ~ 2027/02/21' },
      { img: 'images/exhibition-4.jpg', title: '유휴공간 프로젝트 전시 《몸을 위한 간주곡 ― 소목장세미》', place: '서울시립 북서울미술관', date: '2026/04/02 ~ 2027/05/30' },
      { img: 'images/exhibition-5.jpg', title: '서울시립 서서울미술관 뉴미디어 국제전 《셰자드 다우드: 미래의 기억》', place: '서울시립 서서울미술관', date: '2026/12/03 ~ 2027/02/28' },
      { img: 'images/exhibition-6.jpg', title: '포토 디스커버리 프로젝트 《기계적 시선: 접촉하여 보기》', place: '서울시립 사진미술관', date: '2026/10/28 ~ 2026/12/20' },
      { img: 'images/exhibition-7.jpg', title: '자치구 협력전시 《SeMA Collection: 시선의 결》', place: '노원아트뮤지엄', date: '2026/10/15 ~ 2026/11/29' }
    ],
    education: [
      { img: 'images/education-1.jpg', title: '[Seo SeMA 뉴미디어 키즈랩] 어린이 프로그램 〈미술관 속 숨은 코드를 찾아서!〉', place: '서울시립 서서울미술관', date: '2026/10/17 ~ 2026/12/12' },
      { img: 'images/education-2.jpg', title: '[Seo SeMA 뉴미디어 패밀리랩] 어린이 가족 프로그램 〈빛으로 그리는 우리의 시간〉', place: '서울시립 서서울미술관', date: '2026/11/14 ~ 2026/11/28' },
      { img: 'images/education-3.jpg', title: '2026 포토세마 사진아카데미 〈줄다리기〉', place: '서울시립 사진미술관', date: '2026/11/01 ~ 2026/12/06' },
      { img: 'images/education-4.jpg', title: '《빛과 유령의 항로》 셰자드 다우드: 미래의 기억 전시 연계 스크리닝 시리즈', place: '서울시립 서서울미술관', date: '상시모집' },
      { img: 'images/education-5.jpg', title: '[학급] 《권병준: 내 마음속에 너는》 연계 〈미술관 학습 꾸러미〉', place: '서울시립 북서울미술관', date: '2026/11/03 ~ 2026/12/13' },
      { img: 'images/education-6.jpg', title: '[Seo SeMA 뉴미디어 아트 리딩] 성인 프로그램 〈뉴미디어를 읽는 여덟 번의 테이블〉', place: '서울시립 서서울미술관', date: '2026/10/20 ~ 2026/12/08' },
      { img: 'images/education-7.jpg', title: '《린 허쉬만 리슨: 나의 [나]들》 전시 연계 워크숍 〈나 아닌 [나]의 얼굴〉', place: '서울시립미술관 서소문본관', date: '2026/11/12 ~ 2026/11/28' }
    ]
  };

  const stage = document.getElementById('posterStage');
  const tabs = document.querySelectorAll('.program__tab');
  const DRAG_LIMIT = window.matchMedia('(max-width: 1024px)').matches ? 36 : 80;

  let items = [];
  let current = 0;

  // 포스터 만들기
  function build(key) {
    stage.innerHTML = DATA[key].map((d) => `
      <article class="poster">
        <img src="${d.img}" alt="" draggable="false">
        <div class="poster__blur"><i></i><i></i><i></i><i></i></div>
        <div class="poster__shade"></div>
        <div class="poster__desc">
          <h3 class="poster__title">${d.title}</h3>
          <p class="poster__place">${d.place}</p>
          <p class="poster__date">${d.date}</p>
        </div>
      </article>`).join('');
    items = [...stage.querySelectorAll('.poster')];
    current = 0;
    render();
  }

  // 현재 가운데 기준으로 각 포스터의 위치(-3 ~ 3) 지정
  function render() {
    const n = items.length;
    const half = Math.floor(n / 2);
    items.forEach((el, i) => {
      const off = (((i - current + half) % n) + n) % n - half;
      el.dataset.pos = Math.max(-3, Math.min(3, off));
    });
  }

  function go(index) {
    const n = items.length;
    current = ((index % n) + n) % n;
    render();
  }

  /* ----- 드래그 ----- */
  let dragging = false;
  let justDragged = false;
  let startX = 0;
  let dx = 0;

  stage.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    dragging = true;
    justDragged = false;
    startX = e.clientX;
    dx = 0;
    stage.classList.add('is-dragging');
  });

  window.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    dx = e.clientX - startX;
    stage.style.setProperty('--drag', dx * 0.4 + 'px');   // 손가락을 살짝 따라와요
  });

  function endDrag() {
    if (!dragging) return;
    dragging = false;
    stage.classList.remove('is-dragging');
    stage.style.setProperty('--drag', '0px');

    if (Math.abs(dx) > 5) {
      justDragged = true;                                  // 드래그 직후 클릭은 무시
      setTimeout(() => { justDragged = false; }, 50);
    }
    if (dx <= -DRAG_LIMIT) go(current + 1);                // 오른쪽→왼쪽 : 오른쪽 포스터가 가운데로
    else if (dx >= DRAG_LIMIT) go(current - 1);
  }
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);

  /* ----- 옆 포스터 클릭 → 가운데로 ----- */
  stage.addEventListener('click', (e) => {
    if (justDragged) return;
    const el = e.target.closest('.poster');
    if (!el) return;
    const pos = Number(el.dataset.pos);
    if (pos !== 0 && Math.abs(pos) <= 2) go(current + pos);
  });

  /* ----- 탭 전환 ----- */
  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      if (tab.classList.contains('is-active')) return;

      tabs.forEach((t) => {
        const on = t === tab;
        t.classList.toggle('is-active', on);
        t.setAttribute('aria-selected', on);
      });

      stage.classList.add('is-switching');                 // 살짝 사라졌다가
      setTimeout(() => {
        build(tab.dataset.tab);                            // 새 포스터로 교체
        stage.classList.remove('is-switching');
      }, 300);
    });
  });

  build('exhibition');
})();

/* ---------- 4. 미술관 아코디언 ---------- */
(() => {
  const mobile = window.matchMedia('(max-width: 1024px)');
  const items = [...document.querySelectorAll('.museum__item')];
  const photos = [...document.querySelectorAll('.museum__photos img')];

  function openItem(index) {
    items.forEach((item, i) => {
      const isOpen = i === index;

      item.classList.toggle('is-open', isOpen);
      item.querySelector('.museum__btn')
        .setAttribute('aria-expanded', String(isOpen));
    });

    photos.forEach((photo, i) => {
      photo.classList.toggle('is-active', i === index);
    });
  }

  items.forEach((item, i) => {
    const button = item.querySelector('.museum__btn');
    const detail = item.querySelector('.museum__info');
    const photo = photos[i].cloneNode();

    photo.className = 'museum__mobile-photo';
    photo.loading = i === 0 ? 'eager' : 'lazy';

    detail.id = `museum-info-${i + 1}`;
    detail.prepend(photo);

    button.setAttribute('aria-controls', detail.id);
    button.setAttribute('aria-label', item.querySelector('.museum__name').textContent);

    button.addEventListener('click', () => {
      if (!item.classList.contains('is-open')) {
        openItem(i);
      } else if (mobile.matches) {
        openItem(-1);
      }
    });
  });

  mobile.addEventListener('change', () => {
    const hasOpenItem = items.some((item) => item.classList.contains('is-open'));

    if (!mobile.matches && !hasOpenItem) {
      openItem(0);
    }
  });
})();

/* ---------- 5. 소장품 3D 육면체 ---------- */
(() => {
  // 작품 이미지 : 4개 이상이면 되고, 많을수록 좋아요. 무한 반복돼요.
  const ARTS = [
    'images/collection-1.jpg',
    'images/collection-2.jpg',
    'images/collection-3.jpg',
    'images/collection-4.jpg',
    'images/collection-5.jpg',
    'images/collection-6.jpg',
    'images/collection-7.jpg',
    'images/collection-8.jpg'
  ];
  const N = ARTS.length;

  const stage = document.getElementById('cubeStage');
  const cube = document.getElementById('cube');
  const faces = [...cube.querySelectorAll('.cube__face--side')];

  const SENSITIVITY = 0.3;   // 드래그 민감도 (클수록 많이 돌아가요)
  const START = -45;         // 처음엔 모서리가 정면을 향하게 (두 면이 보임)

  let rot = START;
  let vel = 0;               // 놓은 뒤 이어지는 회전 속도
  let target = null;         // 멈출 때 맞출 각도
  let dragging = false;
  let lastX = 0;
  const laps = [];

  // 회전 적용 + 뒤로 넘어간 면의 작품 교체
  function render() {
    cube.style.transform = `rotateX(var(--cube-tilt, -8deg)) rotateY(${rot}deg)`;

    faces.forEach((face, i) => {
      // 면이 뒤쪽(180도)을 지날 때마다 n이 바뀜 → 그때 다음 작품으로 교체
      const n = Math.floor((i * 90 + rot + 180) / 360);
      if (laps[i] === n) return;
      laps[i] = n;
      const idx = (((i + 4 * n) % N) + N) % N;
      face.querySelector('img').src = ARTS[idx];
    });
  }

  // 매 프레임 : 관성 → 가까운 모서리 각도로 부드럽게 멈춤
  function tick() {
    if (!dragging) {
      if (Math.abs(vel) > 0.1) {
        rot += vel;
        vel *= 0.94;
        target = null;
      } else {
        if (target === null) target = Math.round((rot - START) / 90) * 90 + START;
        const diff = target - rot;
        if (Math.abs(diff) > 0.01) rot += diff * 0.1;
      }
      render();
    }
    requestAnimationFrame(tick);
  }

  /* ----- 드래그 ----- */
  stage.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    dragging = true;
    lastX = e.clientX;
    vel = 0;
    target = null;
    stage.classList.add('is-dragging');
  });

  window.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const d = (e.clientX - lastX) * SENSITIVITY;
    lastX = e.clientX;
    rot += d;
    vel = d;
    render();
  });

  function endDrag() {
    if (!dragging) return;
    dragging = false;
    stage.classList.remove('is-dragging');
  }
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);

  render();
  tick();
})();

/* ---------- 6. 보도자료 슬라이더 ---------- */
(() => {
  const track = document.getElementById('pressTrack');
  const prev = document.getElementById('pressPrev');
  const next = document.getElementById('pressNext');
  const cards = [...track.querySelectorAll('.press__card')];

  const GAP = 24;
  const PEEK = 40;         // 양쪽 버튼 너비 = 걸쳐 보이는 조각 너비
  const VISIBLE = 3;       // 완전히 보이는 카드 수
  const maxIndex = Math.max(0, cards.length - VISIBLE);
  let index = 0;

  function update() {
    const viewport = track.closest('.press__viewport');

    if (window.matchMedia('(max-width: 1024px)').matches) {
      track.style.removeProperty('transform');
      return;
    }

    viewport.scrollLeft = 0;
    const step = cards[0].offsetWidth + GAP;
    const margin = parseFloat(getComputedStyle(track).paddingLeft);   // 240

    let x = 0;
    if (index > 0) {
      // 이동 후 : 첫 번째로 보이는 카드가 (PEEK + GAP)=64px 위치에 오도록
      x = -(margin + (index - 1) * step) - step + (PEEK + GAP) + step - margin;
      x = (PEEK + GAP) - (margin + index * step);
    }
    track.style.transform = `translateX(${x}px)`;

    prev.classList.toggle('is-hidden', index === 0);
    next.classList.toggle('is-hidden', index >= maxIndex);
  }

  prev.addEventListener('click', () => { index = Math.max(0, index - 1); update(); });
  next.addEventListener('click', () => { index = Math.min(maxIndex, index + 1); update(); });
  window.addEventListener('resize', update);

  update();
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

  const CLICKABLE = 'a, button, [role="button"], .cube-stage, .poster';
  const TEXT_FIELD = 'input, textarea, select';
  const LIGHT_BOX = '.info';                    // 어두운 섹션 안에 있지만 배경이 밝은 상자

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

(() => {
  const header = document.getElementById('header');
  const button = header.querySelector('.menu-toggle');
  const menu = document.getElementById('main-menu');
  const mobile = window.matchMedia('(max-width: 1024px)');

  function setMenuOpen(open) {
    header.classList.toggle('is-menu-open', open);
    button.setAttribute('aria-expanded', String(open));
    button.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
  }

  button.addEventListener('click', () => {
    setMenuOpen(button.getAttribute('aria-expanded') === 'false');
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && header.classList.contains('is-menu-open')) {
      setMenuOpen(false);
      button.focus();
    }
  });

  document.addEventListener('click', (event) => {
    if (!header.contains(event.target) || event.target.closest('#main-menu a')) {
      setMenuOpen(false);
    }
  });

  menu.addEventListener('focusout', (event) => {
    if (event.relatedTarget && !header.contains(event.relatedTarget)) {
      setMenuOpen(false);
    }
  });

  mobile.addEventListener('change', () => setMenuOpen(false));
})();