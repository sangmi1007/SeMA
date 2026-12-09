/* =========================================================
   소개 페이지 JS
   - 전체를 하나의 묶음으로 감싸서 다른 JS와 이름이 겹쳐도 충돌하지 않아요
   - 섹션별로 따로 실행해서, 한 곳에 오류가 나도 나머지는 계속 동작해요
   ========================================================= */
(() => {
  'use strict';

  const clamp = (v, min, max) => Math.min(Math.max(v, min), max);
  const ease = (t) => t * t * (3 - 2 * t);     // 부드럽게 시작하고 끝나는 곡선


  /* ---------- 1. 헤더 글자색 전환 ---------- */
  const header = document.getElementById('header');

  function updateHeaderTheme() {
    if (!header) return;

    const themeSections = document.querySelectorAll('[data-header]');
    const y = header.getBoundingClientRect().top + header.offsetHeight / 2;
    let theme = 'black';

    themeSections.forEach((sec) => {
      const r = sec.getBoundingClientRect();
      if (r.top <= y && r.bottom > y) theme = sec.dataset.header;
    });

    header.classList.toggle('is-white', theme === 'white');
    header.classList.toggle('is-black', theme === 'black');
  }

  function initHeader() {
    if (!header) {
      console.warn('[about] id="header" 요소를 찾지 못했어요. about.html의 <header>를 확인해 주세요.');
      return;
    }
    window.addEventListener('scroll', updateHeaderTheme, { passive: true });
    window.addEventListener('resize', updateHeaderTheme);
    updateHeaderTheme();
  }


  /* ---------- 2. 인트로 : 문구 4개 → 사진이 화면 가득 넓어짐 ---------- */
  function initIntro() {
    const intro = document.getElementById('intro');
    if (!intro) {
      console.warn('[about] id="intro" 섹션을 찾지 못했어요. about.html을 확인해 주세요.');
      return;
    }

    const bg = intro.querySelector('.intro__bg');
    const dim = intro.querySelector('.intro__dim');
    const textBox = intro.querySelector('.intro__texts');
    const texts = [...intro.querySelectorAll('.intro__text')];

    if (!bg || !dim || !textBox || !texts.length) {
      console.warn('[about] 인트로에 필요한 요소를 찾지 못했어요:', {
        '.intro__bg': !!bg,
        '.intro__dim': !!dim,
        '.intro__texts': !!textBox,
        '.intro__text 개수': texts.length
      });
      return;
    }

    const TEXT_STEPS = texts.length;      // 문구 단계 수 (4)
    const EXPAND_STEPS = 1.5;             // 사진이 넓어지는 구간 길이 (문구 한 단계의 1.5배)
    const STEP = 0.8;                     // 한 단계당 스크롤 거리 = 화면 높이의 80%
    const FADE = 0.2;                     // 한 단계 중 나타나고 사라지는 비율
    const GAP = 0.15;                     // 앞 문구가 사라진 뒤 다음 문구가 뜨기 전 빈 구간 비율
    const SHIFT = 24;                     // 나타나고 사라질 때 움직이는 거리(px)
    const BAND_TOP = 192;                 // 처음 좁은 띠의 위쪽 위치(px)  : 시안 기준
    const BAND_HEIGHT = 663;              // 처음 좁은 띠의 높이(px)       : 시안 기준

    const steps = TEXT_STEPS + EXPAND_STEPS;
    let ticking = false;

    /* 트랙 높이 = 화면 높이 + 스크롤 거리 */
    function layout() {
      intro.style.height = window.innerHeight * (1 + STEP * steps) + 'px';
    }

    function update() {
      const vh = window.innerHeight;
      const total = Math.max(intro.offsetHeight - vh, 1);
      const scrolled = -intro.getBoundingClientRect().top;
      const pos = clamp(scrolled / total, 0, 1) * steps;           // 0 ~ steps

      /* (1) 문구 : 나타남 → 머뭄 → 사라짐 → (빈 구간) → 다음 문구 */
      texts.forEach((el, i) => {
        const local = pos - i;                                           // 0~1 = 이 문구의 차례
        const fadeIn = i === 0 ? 1 : clamp((local - GAP) / FADE, 0, 1);  // 첫 문구는 처음부터 보임
        const fadeOut = clamp((1 - local) / FADE, 0, 1);                 // 차례가 끝나갈 때 사라짐
        const y = (1 - fadeIn) * SHIFT - (1 - fadeOut) * SHIFT;          // 아래에서 올라와 위로 사라짐
        el.style.opacity = Math.min(fadeIn, fadeOut);
        el.style.transform = `translate(-50%, calc(-50% + ${y}px))`;
      });

      /* (2) 좁은 띠 → 전체 화면 */
      const e = ease(clamp((pos - TEXT_STEPS) / EXPAND_STEPS, 0, 1));   // 0 = 좁은 띠, 1 = 전체 화면
      const bottom0 = Math.max(vh - BAND_TOP - BAND_HEIGHT, 0);
      textBox.style.top = BAND_TOP + 'px';
      textBox.style.bottom = bottom0 + 'px';
      bg.style.clipPath = `inset(${BAND_TOP * (1 - e)}px 0 ${bottom0 * (1 - e)}px 0)`;
      dim.style.opacity = 1 - e;                                   // 어두운 막이 걷힘

      /* (3) 헤더 글자색 : 흰 배경 위에서는 검정, 사진이 헤더 뒤까지 올라오면 흰색 */
      intro.dataset.header = e > 0.55 ? 'white' : 'black';
      updateHeaderTheme();
    }

    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        update();
        ticking = false;
      });
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', () => { layout(); update(); });
    layout();
    update();
  }


  /* ---------- 3. 비전과 전략 : 스크롤하면 설명이 올라옴 ---------- */
  function initVision() {
    const cards = [...document.querySelectorAll('.vision__card')];
    if (!cards.length) return;

    // 오래된 브라우저에서는 처음부터 보여 줘요
    if (!('IntersectionObserver' in window)) {
      cards.forEach((card) => card.classList.add('is-in'));
      return;
    }

    // 카드가 화면 아래쪽 30% 구간을 벗어나 위로 올라오면 is-in 추가 (되돌아가면 제거)
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        entry.target.classList.toggle('is-in', entry.isIntersecting);
      });
    }, { rootMargin: '0px 0px -30% 0px', threshold: 0 });

    cards.forEach((card) => io.observe(card));
  }


  /* ---------- 실행 : 하나가 실패해도 나머지는 계속 ---------- */
  [initHeader, initIntro, initVision].forEach((init) => {
    try {
      init();
    } catch (err) {
      console.error('[about] ' + init.name + ' 오류:', err);
    }
  });
})();

/* =========================================================
   소개 페이지 JS
   - 전체를 하나의 묶음으로 감싸서 다른 JS와 이름이 겹쳐도 충돌하지 않아요
   - 섹션별로 따로 실행해서, 한 곳에 오류가 나도 나머지는 계속 동작해요
   ========================================================= */
(() => {
  'use strict';

  const clamp = (v, min, max) => Math.min(Math.max(v, min), max);
  const ease = (t) => t * t * (3 - 2 * t);     // 부드럽게 시작하고 끝나는 곡선


  /* ---------- 1. 헤더 글자색 전환 ---------- */
  const header = document.getElementById('header');

  function updateHeaderTheme() {
    if (!header) return;

    const themeSections = document.querySelectorAll('[data-header]');
    const y = header.getBoundingClientRect().top + header.offsetHeight / 2;
    let theme = 'black';

    themeSections.forEach((sec) => {
      const r = sec.getBoundingClientRect();
      if (r.top <= y && r.bottom > y) theme = sec.dataset.header;
    });

    header.classList.toggle('is-white', theme === 'white');
    header.classList.toggle('is-black', theme === 'black');
  }

  function initHeader() {
    if (!header) {
      console.warn('[about] id="header" 요소를 찾지 못했어요. about.html의 <header>를 확인해 주세요.');
      return;
    }
    window.addEventListener('scroll', updateHeaderTheme, { passive: true });
    window.addEventListener('resize', updateHeaderTheme);
    updateHeaderTheme();
  }


  /* ---------- 2. 인트로 : 문구 4개 → 사진이 화면 가득 넓어짐 ---------- */
  function initIntro() {
    const intro = document.getElementById('intro');
    if (!intro) {
      console.warn('[about] id="intro" 섹션을 찾지 못했어요. about.html을 확인해 주세요.');
      return;
    }

    const bg = intro.querySelector('.intro__bg');
    const dim = intro.querySelector('.intro__dim');
    const textBox = intro.querySelector('.intro__texts');
    const texts = [...intro.querySelectorAll('.intro__text')];

    if (!bg || !dim || !textBox || !texts.length) {
      console.warn('[about] 인트로에 필요한 요소를 찾지 못했어요:', {
        '.intro__bg': !!bg,
        '.intro__dim': !!dim,
        '.intro__texts': !!textBox,
        '.intro__text 개수': texts.length
      });
      return;
    }

    const TEXT_STEPS = texts.length;      // 문구 단계 수 (4)
    const EXPAND_STEPS = 1.5;             // 사진이 넓어지는 구간 길이 (문구 한 단계의 1.5배)
    const STEP = 0.8;                     // 한 단계당 스크롤 거리 = 화면 높이의 80%
    const FADE = 0.2;                     // 한 단계 중 나타나고 사라지는 비율
    const GAP = 0.15;                     // 앞 문구가 사라진 뒤 다음 문구가 뜨기 전 빈 구간 비율
    const SHIFT = 24;                     // 나타나고 사라질 때 움직이는 거리(px)
    const BAND_TOP = 192;                 // 처음 좁은 띠의 위쪽 위치(px)  : 시안 기준
    const BAND_HEIGHT = 663;              // 처음 좁은 띠의 높이(px)       : 시안 기준

    const steps = TEXT_STEPS + EXPAND_STEPS;
    let ticking = false;

    /* 트랙 높이 = 화면 높이 + 스크롤 거리 */
    function layout() {
      intro.style.height = window.innerHeight * (1 + STEP * steps) + 'px';
    }

    function update() {
      const vh = window.innerHeight;
      const total = Math.max(intro.offsetHeight - vh, 1);
      const scrolled = -intro.getBoundingClientRect().top;
      const pos = clamp(scrolled / total, 0, 1) * steps;           // 0 ~ steps

      /* (1) 문구 : 나타남 → 머뭄 → 사라짐 → (빈 구간) → 다음 문구 */
      texts.forEach((el, i) => {
        const local = pos - i;                                           // 0~1 = 이 문구의 차례
        const fadeIn = i === 0 ? 1 : clamp((local - GAP) / FADE, 0, 1);  // 첫 문구는 처음부터 보임
        const fadeOut = clamp((1 - local) / FADE, 0, 1);                 // 차례가 끝나갈 때 사라짐
        const y = (1 - fadeIn) * SHIFT - (1 - fadeOut) * SHIFT;          // 아래에서 올라와 위로 사라짐
        el.style.opacity = Math.min(fadeIn, fadeOut);
        el.style.transform = `translate(-50%, calc(-50% + ${y}px))`;
      });

      /* (2) 좁은 띠 → 전체 화면 */
      const e = ease(clamp((pos - TEXT_STEPS) / EXPAND_STEPS, 0, 1));   // 0 = 좁은 띠, 1 = 전체 화면
      const bottom0 = Math.max(vh - BAND_TOP - BAND_HEIGHT, 0);
      textBox.style.top = BAND_TOP + 'px';
      textBox.style.bottom = bottom0 + 'px';
      bg.style.clipPath = `inset(${BAND_TOP * (1 - e)}px 0 ${bottom0 * (1 - e)}px 0)`;
      dim.style.opacity = 1 - e;                                   // 어두운 막이 걷힘

      /* (3) 헤더 글자색 : 흰 배경 위에서는 검정, 사진이 헤더 뒤까지 올라오면 흰색 */
      intro.dataset.header = e > 0.55 ? 'white' : 'black';
      updateHeaderTheme();
    }

    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        update();
        ticking = false;
      });
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', () => { layout(); update(); });
    layout();
    update();
  }


  /* ---------- 3. 비전과 전략 : 스크롤하면 설명이 올라옴 ---------- */
  function initVision() {
    const cards = [...document.querySelectorAll('.vision__card')];
    if (!cards.length) return;

    // 오래된 브라우저에서는 처음부터 보여 줘요
    if (!('IntersectionObserver' in window)) {
      cards.forEach((card) => card.classList.add('is-in'));
      return;
    }

    // 카드가 화면 아래쪽 30% 구간을 벗어나 위로 올라오면 is-in 추가 (되돌아가면 제거)
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        entry.target.classList.toggle('is-in', entry.isIntersecting);
      });
    }, { rootMargin: '0px 0px -30% 0px', threshold: 0 });

    cards.forEach((card) => io.observe(card));
  }


  /* ---------- 4. 연혁 : 스크롤할 때마다 항목이 하나씩 넘어감 ---------- */
  function initHistory() {
    const section = document.getElementById('history');
    if (!section) return;

    const stage = document.getElementById('historyStage');
    const yearEl = document.getElementById('historyYear');
    const marker = section.querySelector('.history__marker');

    if (!stage || !yearEl || !marker) {
      console.warn('[about] 연혁에 필요한 요소를 찾지 못했어요:', {
        '#historyStage': !!stage,
        '#historyYear': !!yearEl,
        '.history__marker': !!marker
      });
      return;
    }

    /* 연혁 데이터 : 아래 형식 그대로 35개를 채워 주세요 */
    const DATA = [
      {
        year: 2026,
        date: '2026.03.12',
        title: '서울시립 서서울미술관 개관',
        desc: '서울시립미술관은 2026년 3월 12일, 신규 분관으로 서울시립 서서울미술관을 개관했습니다. 서울시립 서서울미술관은 서울시 최초의 공공 뉴미디어 특화 미술관으로, 예술과 삶을 잇는 사회적 발전소를 상상하는 미술관입니다. 서서울미술관은 과거 도심 공업 지대의 기억과 정보기술(IT), 패션 등 미래 산업이 공존하는 서울 서남권의 지역적 특성에 맞춰 뉴미디어, 융복합 예술, 청소년 미술 교육에 특화한 프로그램을 선보입니다. 지역 인구를 중심으로 다학제적인 지역 네트워크를 구축하고, 미래 가치와 새로운 경험을 생산하는 R&D 허브로서 미디어 연구에 기반한 새로운 예술 표현을 탐구하는 작가의 창작 활동을 지원하고자 합니다.',
        img: 'images/history-1.jpg'
      },
      // { year: 2025, date: '2025.00.00', title: '제목', desc: '설명', img: 'images/history-2.jpg' },
      // ... 35번째까지
      {
        year: 2025,
        date: '2025.07.14',
        title: '미술관 명칭 변경',
        desc: '백남준기념관의 명칭을 백남준을 기억하는 집으로 변경하였습니다.',
        img: 'images/history-2.jpg'
      },
      {
        year: 2025,
        date: '2025.05.29',
        title: '서울시립 사진미술관 개관',
        desc: '서울시립미술관은 2025년 5월 29일, 신규 분관으로 서울시립 사진미술관을 개관했습니다. 서울시립 사진미술관은 우리나라 공립미술관 중 최초로 설립된 사진 매체 특화 미술관입니다. 도봉구 창동에 위치한 서울시립 사진미술관은 사진문화 전반을 아우르는 창의적이고 실험적인 전시와 프로그램을 연중 실행하고, 한 세기를 뛰어넘는 한국 사진사의 체계화와 미래지향적인 사진예술의 가능성을 탐구하는 연구를 지속적으로 추진할 계획입니다. 또한, 모두에게 열린 미술관으로서, 다양한 관심사를 포용하는 문화예술 플랫폼 역할을 수행하며 우리나라를 대표하는 사진전문 미술관으로 자리매김 하고자 합니다.',
        img: 'images/history-3.jpg'
      },
      {
        year: 2025,
        date: '2025.01.13',
        title: 'SeMA 벙커 운영 종료',
        desc: 'SeMA 벙커는 2025년 1월 13일 자로 운영을 종료하였습니다.',
        img: 'images/history-4.jpg'
      },
      {
        year: 2023,
        date: '2023.12.31',
        title: 'SeMA 창고 운영 종료',
        desc: 'SeMA 창고는 서울혁신파크 관리운영 종료에 따라 2023년 12월 31일 자로 운영을 종료하였습니다.',
        img: 'images/history-5.jpg'
      },
      {
        year: 2023,
        date: '2023.04.04',
        title: '서울시립 미술아카이브 개관',
        desc: `서울시립미술관은 2023년 4월 4일, 현대미술의 중요 자료를 수집, 보존, 연구하여 이를 전시·교육하는 아카이브 전문 분관으로 서울시립 미술아카이브를 개관했습니다. 종로구 평창동에 자리잡은 미술아카이브는 주요 기능에 따라 모음동, 배움동, 나눔동 세 개 동으로 이루어져 있습니다. 모음동은 미술아카이브의 보존과 연구, 전시를 위한 공간이고, 배움동은 미술아카이브를 매개로 함께 배우고 놀이하는 공간입니다. 나눔동은 카페와 다목적홀로 조성되었습니다. 미술아카이브는 한국 현대미술사와 미술 현장을 주목하며 '기록과 예술이 함께하는 미술관'으로 자리매김할 수 있도록 노력하겠습니다.`,
        img: 'images/history-6.jpg'
      },
      {
        year: 2023,
        date: '2023.03.30',
        title: '최은주 제7대 관장 취임',
        desc: '최은주 관장이 2023년 3월 30일 제7대 서울시립미술관장에 공식 취임했습니다. 최은주 관장은 서울대학교 서양화과를 졸업하고 서울대학교에서 미술이론 석사, 미술교육 박사 학위를 취득했습니다. 국립현대미술관 학예연구실장, 국립현대미술관 덕수궁미술관장, 경기도미술관 관장, 대구미술관 관장 등을 역임하였습니다.',
        img: 'images/history-7.jpg'
      },
      {
        year: 2021,
        date: '2021.07.22',
        title: '권진규 컬렉션 141점 기증',
        desc: '한국 근현대 조각의 선구자 고(故) 권진규 작가의 작품 141점이 (사)권진규기념사업회 및 유족으로부터 기증되었습니다. 권진규 컬렉션은 <자소상>, <도모>, <기사>와 같은 주요 조각 작품을 비롯하여 회화, 드로잉 작품집 등으로 구성되어 있습니다. 작가의 작품이 흩어지지 않고 미술관에 소장되어 시민이 언제나 향유할 수 있고 장기적으로 연구, 관리될 수 있는 출발점을 마련한 것으로서 큰 의미를 지닙니다.',
        img: 'images/history-8.jpg'
      },
      {
        year: 2019,
        date: '2019.03.20',
        title: '백지숙 제6대 관장 취임',
        desc: '백지숙 관장이 2019년 3월 20일 제6대 서울시립미술관장에 공식 취임했습니다. 백지숙 관장은 연세대학교 사회학과를 졸업하고 서울대학교에서 미학 석사 과정을 수료했습니다. 마로니에미술관(현 아르코미술관) 관장, 아뜰리에 에르메스 예술감독, 제4회 안양공공예술프로젝트 <퍼블릭 스토리> 예술감독, 2016 서울미디어시티비엔날레 예술감독 등을 역임하였습니다.',
        img: 'images/history-9.jpg'
      },
      {
        year: 2017,
        date: '2017.10.19',
        title: 'SeMA 벙커 개관',
        desc: `서울시립미술관은 2017년 10월 19일 근현대 군사 문화의 상징 시설이자 서울미래유산인 여의도 지하 벙커를 리모델링하여 SeMA 벙커로 개관했습니다. 전시장 약 495㎡, 역사갤러리 약 65㎡ 외에도 기타 운영에 필요한 제반 시설들을 갖추었습니다. SeMA 벙커는 장소의 역사성과 미학적 특성을 반영한 전문적이고 혁신적인 전시와 프로그램을 기획하고 지원하며, 여의도에 특화된 복합문화예술공간으로 지속가능한 공유공간의 모델을 구축해가고 있습니다. 더불어 SeMA 창고, 난지미술창작스튜디오와 함께 서울시립미술관의 ‘삼각’ 지원의 한 축으로서 전시의 동력인 ‘제작’ 기능을 견인하는 공간으로도 변모해가고자 합니다.
<img src="images/history-2-detail.jpg" alt="전시 전경"><p>2017년부터 2021년까지 SeMA 벙커의 아이덴티티로 사용된 MI(디자인: 다운라이트)는 서울시립미술관의 네트워크 특성과 규모에 따라 통합적으로 개발한 신규 MI 정책에 따라 2022년부터 현재 모습으로 변경되었습니다.</p>`,
        img: 'images/history-10.jpg'
      },
      {
        year: 2017,
        date: '2017.03.10',
        title: '백남준기념관 개관',
        desc: `서울시립미술관은 2017년 3월 10일 세계적 현대예술가 백남준의 삶과 예술을 소개하는 백남준기념관을 개관했습니다. 개관전으로 백남준의 예술세계가 그의 유년 시절과 맺고 있는 관계를 탐구하는 융복합 전시 《내일, 세상은 아름다울 것이다》를 개최하여 상설 운영 중입니다. 백남준기념관은 소규모 기획전과 강연, 워크숍 등 다채로운 활동으로 현재 진행형의 기념관 모델을 제시하는 한편, 적극적인 주민 참여 활동을 토대로 지역의 문화적 활력을 회복함으로써 지속 가능한 도시재생에 기여하고자 합니다.
<img src="images/history-3-detail.jpg" alt="전시 전경"><p>2017년부터 2021년까지 백남준기념관의 아이덴티티로 사용된 MI(디자인: 반 스튜디오)는 서울시립미술관의 네트워크 특성과 규모에 따라 통합적으로 개발한 신규 MI 정책에 따라 2022년부터 현재 모습으로 변경되었습니다.</p>`,
        img: 'images/history-11.jpg'
      },
      {
        year: 2017,
        date: '2017.02.09',
        title: '최효준 제5대 관장 취임',
        desc: '최효준 관장이 2017년 2월 9일 제5대 서울시립미술관장에 공식 취임했습니다. 최효준 관장은 서울대학교에서 경제학을 전공한 뒤, 미시간주립대학교에서 경영학 석사(MBA)를 취득했으며, 이후 서울대학교에서 미술사 석사, 원광대학교에서 순수 미술학 박사를 취득했습니다. 경기문화재단 경기도미술관장, 국립현대미술관 덕수궁미술관장, 전북도립미술관장, 서울시립미술관 전시과장 등을 역임하였습니다.',
        img: 'images/history-12.jpg'
      },
      {
        year: 2016,
        date: '2016.11.01',
        title: '서울시립 경희궁미술관 철거',
        desc: '서울시립 경희궁미술관은 경희궁지 복원 사업에 따라 2016년 10월 31일 자로 사용을 종료하고 철거되었습니다.',
        img: 'images/history-13.jpg'
      },
      {
        year: 2016,
        date: '2016.08.16',
        title: 'SeMA 창고 운영',
        desc: '서울혁신파크 내 (舊)질병관리본부 5동 시약 창고를 리모델링하여, 한국 미술계의 신진 인력 양성을 위한 실험적인 프로그램을 선보이는 전시 공간으로 활용하고 있습니다.',
        img: 'images/history-14.jpg'
      },
      {
        year: 2013,
        date: '2013.09.24',
        title: '북서울미술관 개관',
        desc: '북서울미술관은 관객과 호흡하는 미술관을 지향합니다. 상대적으로 문화 시설이 부족한 서울 동북부 지역에 건립된 북서울미술관은 관람객에게 의미 있는 미술관 경험의 기회를 제공하는 문화의 샘 역할을 하고자 합니다. 관객 모두가 보고, 느끼고, 체험하고, 즐길 수 있는 커뮤니티 중심의 미술관이 되도록 노력하고 있습니다.',
        img: 'images/history-15.jpg'
      },
      {
        year: 2012,
        date: '2012.01.12',
        title: '김홍희 제4대 관장 취임',
        desc: '김홍희 관장이 2012년 1월 12일 제4대 서울시립미술관장에 공식 취임했습니다. 김홍희 관장은 캐나다 콩코디아대학에서 석사, 홍익대학교에서 미술사 박사 학위를 취득했습니다. 경기도미술관장, 대안공간 쌈지스페이스 관장, 2006 광주비엔날레 총감독을 역임하였습니다. 2000년부터 홍익대학교에서 강의하며 국내외 학술대회 및 콘퍼런스에 논문을 발표하고 한국 현대미술 발전과 국제화에 일조하였습니다.',
        img: 'images/history-16.jpg'
      },
      {
        year: 2011,
        date: '2011.09.25',
        title: '미술관 명칭 변경',
        desc: '경희궁 분관과 남서울 분관의 명칭을 각각 경희궁미술관, 남서울미술관으로 변경하였습니다.',
        img: 'images/history-17.jpg'
      },
      {
        year: 2009,
        date: '2009.09.01',
        title: '책임운영기관으로 지정',
        desc: '서울시립미술관은 행정 및 재정상의 자율성을 부여받아 그 성과에 대하여 책임을 지도록 하는 성과 중심의 책임운영기관으로 지정되었습니다. <br>· 관련근거: 서울특별시 책임운영기관의 지정 및 운영에 관한 조례 (2008.11.13., 조례 제4711호) <br>· 책임운영기관 사업계획 승인(2009.2.13, 2010.3.3)',
        img: 'images/history-18.jpg'
      },
      {
        year: 2008,
        date: '2008.06.19',
        title: '난지미술창작스튜디오 스튜디오 B 및 난지 전시실 개관',
        desc: '2006년 6월 상암동 난지도 유휴시설(침출수 처리장)을 리모델링하여 예술가들의 창작 공간을 지원해온 난지미술창작스튜디오가 2008년 6월 19일, 인근 유휴시설의 추가 리모델링 공사를 통해 기존의 17개 스튜디오 외에 11개의 신설 스튜디오와 다용도 전시실, 야외 작업장 등을 두루 갖춘 문화예술공간으로 새롭게 태어났습니다.',
        img: 'images/history-19.jpg'
      },
      {
        year: 2007,
        date: '2007.06.13',
        title: `'이달의 건축환경문화' 선정패 전달`,
        desc: '대통령자문 건설기술·건축문화 선진화위원회(위원장 김진애) 답사단은 2007년 6월 13일 서울시립미술관을 방문하여 ‘이달의 건축환경문화’ 선정패를 전달했습니다. ‘이달의 건축환경문화’는 위 위원회가 매달 한 작품씩 의미 있는 건축물을 선정하는 것으로, 서울시립미술관은 근대문화유산의 보존과 활용의 모범적 사례로서 2007년 2월 선정되었습니다.',
        img: 'images/history-20.jpg'
      },
      {
        year: 2007,
        date: '2007.01.12',
        title: '유희영 제3대 관장 취임',
        desc: '유희영 관장이 2007년 1월 12일 제3대 서울시립미술관장에 공식 취임했습니다. 유희영 관장은 서울대학교 미술대학 회화과를 졸업하고 20대 초반에 국전에 데뷔해 30대 초반의 나이인 1974년 국전 대통령상을 수상했으며, 국전 심사위원 및 초대 작가를 지냈습니다. 이화여자대학교 미술학부 교수와 조형예술대학장을 역임했으며, 현재 이화여자대학교 명예교수이며 대한민국예술원 미술분과회장을 맡고 있습니다.',
        img: 'images/history-21.jpg'
      },
      {
        year: 2006,
        date: '2006.10.19',
        title: '원로 화가 권영우 화백 작품 70점 기증',
        desc: `'종이작가'라는 별칭을 얻으며 한국화의 새로운 가능성을 제시한 추상화가로 한국미술사의 한 맥락을 차지하고 있는 원로 작가 권영우 화백으로부터 작품 70점을 기증받았습니다. 서울시립미술관은 천경자, 박노수에 이어, 권영우 화백의 작품을 기증받음으로써 국내 저명 작가들의 작품을 다수 소장해 관람객에게 다양한 작품을 선보일 수 있게 되었으며, 국내 미술계의 창작 활성화에도 크게 기여할 것으로 기대합니다.`,
        img: 'images/history-22.jpg'
      },
      {
        year: 2006,
        date: '2006.04.06',
        title: '난지미술창작스튜디오 개관',
        desc: '난지미술창작스튜디오는 상암동 하늘공원과 노을공원 사이의 침출수 처리장에서 쓰이지 않는 관리동을 작가들의 창작스튜디오 겸 전시장으로 리모델링한 것입니다. 지상 2층, 연면적 1,152㎡ 규모의 스튜디오에는 17개의 개인 창작 스튜디오와 전시실, 편의시설 등이 갖추어 개관했습니다.',
        img: 'images/history-23.jpg'
      },
      {
        year: 2006,
        date: '2006.03.02',
        title: `서울시립미술관 아치형 현관 '등록문화재'로 등록`,
        desc: `서울 중구 서소문동 37번지, 현재의 서울시립미술관 건물은 1928년 경성재판소 건물로 지어졌다가 광복 후 대법원을 거쳐 2002년부터 미술관으로 사용되고 있습니다. 서울시는 이 건물의 아치형 현관이 대법원의 상징성을 잘 담고 있다고 평가해 2006년 3월 2일 문화재청에 '등록문화재'로 등록하였습니다.`,
        img: 'images/history-24.jpg'
      },
      {
        year: 2005,
        date: '2005.10.21',
        title: '원로 화가 박노수 화백 작품 52점 기증',
        desc: '한국 화단의 대표적인 원로 작가이자 평생을 독자적인 화업의 길을 걸어온 남정 박노수의 작품 52점이 서울시립미술관에 기증되었습니다. 한 평생을 고독하게 정진해온 자신의 작업을 보다 많은 시민들에게 환원한다는 작가 자신의 뜻에 따라 이루어진 기증에는 1960년대에서부터 2000년도 작업에 이르기까지 남정의 작업 세계를 유감없이 보여줄 수 있는 양질의 작품들이 대거 포함되어 그 의미가 깊습니다.',
        img: 'images/history-25.jpg'
      },
      {
        year: 2004,
        date: '2004.09.02',
        title: '남서울미술관 개관 -구(舊)벨기에 영사관 개보수',
        desc: '서울시립미술관의 경희궁 분관에 이은 또 하나의 분관이 관악구 남현동에 소재한 구(舊)벨기에 영사관 건물에 자리 잡았습니다. 젊은 세대들의 실험적 작품 및 새로운 모색을 위한 열린 공간으로 지역 미술 문화 활성화의 촉매제가 되고자 합니다.',
        img: 'images/history-26.jpg'
      },
      {
        year: 2003,
        date: '2003.08.01',
        title: '경희궁 분관 개관 - 서울 정도 600년 기념관 개보수',
        desc: '1994년 서울 정도 600년 탄생을 기념하기 위해 마련한 기념관을 전시 공간으로 새롭게 단장하여 서울시립미술관 경희궁 분관으로 개관하였습니다. 복합문화공간으로 두 개의 전시실과 그 밖의 편의시설을 갖추었으며 한국의 젊은 작가와 젊은 세대를 위한 실험과 창조의 장으로서 개방되었습니다.',
        img: 'images/history-27.jpg'
      },
      {
        year: 2003,
        date: '2003.01.01',
        title: '하종현 제2대 관장 취임',
        desc: '하종현 관장이 제2대 서울시립미술관장에 2003년 1월 1일 공식 취임했습니다. 한국미술협회 이사장, 홍익대학교 미술대학장 등을 지냈으며 <접합> 등 기하학적 추상작품을 주로 그려왔던 하종현 관장은 개방형 직위로 최초 공개 모집에 의해 관장으로 선임되었습니다.',
        img: 'images/history-28.jpg'
      },
      {
        year: 2002,
        date: '2002.05.17',
        title: '서울시립미술관 이전 개관',
        desc: '옛 대법원 자리로 서울시립미술관을 이전하였습니다. 옛 건물의 전면부 일부만 남기고 총 규모 13,433.8㎡으로 새로 탄생한 미술관은 지하 2층, 지상 3층으로 신축하여 정동 지역 문화의 거리 형성에 중심 역할을 담당하게 되었습니다.',
        img: 'images/history-29.jpg'
      },
      {
        year: 2001,
        date: '2001.06.27',
        title: '신축 서울시립미술관 상량식',
        desc: '증·개축 공사가 진행 중인 신축 시립미술관 상량식이 서울시장과 문화예술계 인사들이 참석한 가운데 열렸습니다. 전체 규모 13,433.8㎡의 지하 1층, 지상 3층 규모로 지어지는 신축 미술관 공사는 1998년 12월에 시작되었습니다.',
        img: 'images/history-30.jpg'
      },
      {
        year: 2001,
        date: '2001.05.24',
        title: '가나아트 민중미술 컬렉션 200여 점 기증',
        desc: '민중미술 컬렉션이 가나아트로부터 무상으로 기증되었습니다. 20여 명이 공동 제작한 공동 작품인 <1980년 대판 그림이야기>가 포함된 200여 점의 이 컬렉션에는 민중미술 작가들의 수작과 대표작이 포함되어 있습니다. 1980년대의 리얼리즘과 시대성을 반영한 살아있는 미술로서 그 가치가 새롭게 조명되고 있습니다.',
        img: 'images/history-31.jpg'
      },
      {
        year: 1999,
        date: '1999.06.01',
        title: '유준상 초대 서울시립미술관장 취임',
        desc: '1988년 8월 9일에 개관한 이래 관장 없이 전시 체제만 유지해 오던 미술관에 유준상 관장이 1999년 6월 1일 초대 미술관장으로 공식 취임했습니다. 미술행정가 겸 평론가, 예술의전당 전시예술감독으로 활동해 오던 유준상 관장은 관장인선자문위원회의 추천에 의해 선임되었습니다.',
        img: 'images/history-32.jpg'
      },
      {
        year: 1998,
        date: '1998.09.08',
        title: '원로 화가 천경자 화백 작품 93점 기증',
        desc: '천경자 화백이 소장하고 있던 자신의 대표적 작품 93점과 화구를 미술관에 기증했습니다. 이에 대한 감사의 뜻으로 고건 서울시장은 감사패를 증정하였습니다.',
        img: 'images/history-33.jpg'
      },
      {
        year: 1995,
        date: '1995.08.01',
        title: '서울 정도 600년 기념관 개관',
        desc: '1994년 서울 탄생 600년을 기념하는 전시 《서울, 새로운 탄생》을 위해 가설했던 임시 전시장인 서울 정도 600년 기념관을 새롭게 단장하여 서울시립미술관 전시 공간으로 개관하였습니다.',
        img: 'images/history-34.jpg'
      },
      {
        year: 1988,
        date: '1988.08.01',
        title: '서울시립미술관 개관',
        desc: '서울시립미술관이 990㎡에 달하는 6개의 전시실과 야외조각공원을 갖추고 경희궁 공원 부지에 개관하였습니다. 미술관 터는 오래도록 중등교육의 산실로서 중후한 역사를 지니고 있습니다. 원래 조선왕조의 경희궁 자리였으나 일제 강점기에는 경성중학교가 일본인들의 교육을 위해 존립했으며, 광복 이후 1946년부터 1980년까지 서울고등학교가 자리 잡았다가, 이후 다시 서울시립미술관이 개관하였습니다.',
        img: 'images/history-35.jpg'
      },
    ];

    /* 테스트용 : 35개가 안 채워졌으면 임시 항목으로 채워요. 실제 데이터를 다 넣으면 이 부분은 지워도 돼요 */
    const TOTAL = 35;
    while (DATA.length < TOTAL) {
      const n = DATA.length + 1;
      DATA.push({
        year: 2026,
        date: '0000.00.00',
        title: '연혁 제목 ' + n,
        desc: '연혁 설명 ' + n + '번을 입력해 주세요.',
        img: 'images/history-' + n + '.jpg'
      });
    }

    const STEP = 0.4;                      // 항목 하나당 스크롤 거리 = 화면 높이의 40%

    /* 항목 만들기 */
    stage.innerHTML = DATA.map((d) => `
      <article class="history__item">
        <div class="history__text">
          <h3 class="history__title">${d.title}</h3>
          <p class="history__date">${d.date}</p>
        </div>
        <div class="history__desc">${d.desc}</div>
        <div class="history__img"><img src="${d.img}" alt="${d.title}"></div>
      </article>`).join('');

    const items = [...stage.querySelectorAll('.history__item')];
    const n = items.length;
    const mobileHistory = window.matchMedia('(max-width: 1024px)');
    const historyButtons = [...section.querySelectorAll('[data-history-step]')];
    let mobileIndex = 0;

    historyButtons.forEach((button) => {
      button.addEventListener('click', () => {
        const step = Number(button.dataset.historyStep);
        mobileIndex = clamp(mobileIndex + step, 0, n - 1);
        update();
      });
    });

    let current = -1;
    let shownYear = null;
    let yearTimer = null;
    let ticking = false;

    /* 트랙 높이 = 화면 높이 + 항목 수 x 항목당 스크롤 거리 */
    function layout() {
      section.style.height = window.innerHeight * (1 + STEP * n) + 'px';
    }

    /* 연도는 바뀔 때만 살짝 사라졌다가 바뀜 */
    if (mobileHistory.matches) {
      clearTimeout(yearTimer);
      shownYear = year;
      yearEl.textContent = year;
      yearEl.classList.remove('is-hide');
      return;
    }
    function setYear(year) {
      if (year === shownYear) return;
      const isFirst = shownYear === null;
      shownYear = year;
      clearTimeout(yearTimer);

      if (isFirst) {
        yearEl.textContent = year;
        return;
      }
      yearEl.classList.add('is-hide');
      yearTimer = setTimeout(() => {
        yearEl.textContent = year;
        yearEl.classList.remove('is-hide');
      }, 250);
    }

    function update() {
      const total = Math.max(section.offsetHeight - window.innerHeight, 1);
      const scrolled = -section.getBoundingClientRect().top;
      const progress = clamp(scrolled / total, 0, 0.9999);
      const idx = mobileHistory.matches ? mobileIndex : Math.floor(progress * n);

      if (mobileHistory.matches) {
        historyButtons.forEach((button) => {
          const step = Number(button.dataset.historyStep);
          button.disabled = idx + step < 0 || idx + step >= n;
        });
      }                        // 0 ~ n-1

      if (idx === current) return;                                 // 항목이 바뀔 때만 처리
      current = idx;

      items.forEach((el, i) => {
        el.classList.toggle('is-active', i === idx);               // 현재 항목
        el.classList.toggle('is-past', i < idx);                   // 지나간 항목
      });
      marker.style.top = (n > 1 ? (idx / (n - 1)) * 100 : 0) + '%'; // 세로선의 점이 한 칸씩 내려감
      setYear(DATA[idx].year);
    }

    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        update();
        ticking = false;
      });
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', () => { layout(); update(); });
    layout();
    update();
  }


  /* ---------- 실행 : 하나가 실패해도 나머지는 계속 ---------- */
  [initHeader, initIntro, initVision, initHistory].forEach((init) => {
    try {
      init();
    } catch (err) {
      console.error('[about] ' + init.name + ' 오류:', err);
    }
  });
})();

/* 조직구성 아코디언 */
(() => {
  'use strict';

  const ONLY_ONE = false;   // true 로 바꾸면 하나를 열 때 나머지는 닫혀요

  const items = [...document.querySelectorAll('.org__item')];

  function setOpen(item, open) {
    item.classList.toggle('is-open', open);
    item.querySelector('.org__toggle').setAttribute('aria-expanded', open);
  }

  items.forEach((item) => {
    item.querySelector('.org__toggle').addEventListener('click', () => {
      const open = !item.classList.contains('is-open');
      if (ONLY_ONE && open) items.forEach((other) => setOpen(other, false));
      setOpen(item, open);
    });
  });
})();

/* 관련 전시와 프로그램 : 자동으로 흘러가기 */
(() => {
  'use strict';

  const SPEED = 60;   // 이동 속도 (px/초) : 클수록 빨라요

  const list = document.querySelector('.exh__list');
  if (!list) return;

  const originals = [...list.children];

  // 복제본은 스크린리더에서 읽지 않고, 탭 키로도 안 잡히게
  const copyOf = (el) => {
    const copy = el.cloneNode(true);
    copy.setAttribute('aria-hidden', 'true');
    copy.querySelectorAll('a').forEach((a) => { a.tabIndex = -1; });
    return copy;
  };

  function start() {
    // 1) 한 세트가 화면보다 좁으면 화면을 채울 때까지 반복
    const reps = Math.ceil(window.innerWidth / list.scrollWidth);
    for (let i = 1; i < reps; i++) originals.forEach((el) => list.append(copyOf(el)));

    // 2) 그 묶음을 한 번 더 이어 붙이기 (끊김 없는 반복용)
    [...list.children].forEach((el) => list.append(copyOf(el)));

    // 3) 한 바퀴 거리 ÷ 속도 = 한 바퀴 도는 시간
    list.style.setProperty('--exh-dur', (list.scrollWidth / 2 / SPEED) + 's');
    list.classList.add('is-flowing');
  }

  // 사진이 다 불러와져야 포스터 폭이 정해지니까, 그 뒤에 시작
  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start);
})();

/* 미술관 관련 규정 : 탭 + 페이지 번호 */
(() => {
  'use strict';

  const PER_PAGE = 5;   // 한 페이지에 보여줄 줄 수

  const section = document.querySelector('.reg');
  if (!section) return;

  const tabs = [...section.querySelectorAll('.reg__tab')];
  const rows = [...section.querySelectorAll('.reg__row')];
  const pager = section.querySelector('.reg__pager');
  const empty = section.querySelector('.reg__empty');

  let tab = tabs.find((t) => t.classList.contains('is-active')).dataset.tab;
  let page = 1;

  function render() {
    const list = rows.filter((row) => row.dataset.tab === tab);
    const pages = Math.max(1, Math.ceil(list.length / PER_PAGE));
    page = Math.min(page, pages);

    rows.forEach((row) => { row.hidden = true; });
    list.slice((page - 1) * PER_PAGE, page * PER_PAGE).forEach((row) => { row.hidden = false; });
    empty.hidden = list.length > 0;

    // 페이지 번호 (한 페이지뿐이면 숨김)
    pager.replaceChildren();
    pager.hidden = pages <= 1;
    for (let n = 1; n <= pages; n++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'reg__page';
      btn.textContent = n;
      if (n === page) btn.setAttribute('aria-current', 'page');
      btn.addEventListener('click', () => { page = n; render(); });
      pager.append(btn);
    }
  }

  tabs.forEach((btn) => {
    btn.addEventListener('click', () => {
      tab = btn.dataset.tab;
      page = 1;
      tabs.forEach((t) => {
        const on = t === btn;
        t.classList.toggle('is-active', on);
        t.setAttribute('aria-pressed', on);
      });
      render();
    });
  });

  render();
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
  const mobile = window.matchMedia('(max-width: 1024px)');
  const header = document.getElementById('header');
  const toggle = header.querySelector('.about-menu-toggle');
  const carousel = document.querySelector('.exh__scroll');
  const featured = carousel.querySelectorAll('.exh__item')[1];

  function setMenuOpen(open) {
    header.classList.toggle('is-menu-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
  }

  toggle.addEventListener('click', () => {
    setMenuOpen(toggle.getAttribute('aria-expanded') === 'false');
  });

  document.addEventListener('click', (event) => {
    if (!header.contains(event.target) || event.target.closest('#about-menu a')) {
      setMenuOpen(false);
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && header.classList.contains('is-menu-open')) {
      setMenuOpen(false);
      toggle.focus();
    }
  });

  function positionCarousel() {
    if (!mobile.matches || !featured) {
      carousel.scrollLeft = 0;
      return;
    }

    const viewport = carousel.getBoundingClientRect();
    const card = featured.getBoundingClientRect();

    carousel.scrollLeft +=
      card.left + card.width / 2 - viewport.left - viewport.width / 2;
  }

  mobile.addEventListener('change', () => {
    setMenuOpen(false);
    positionCarousel();
  });

  requestAnimationFrame(positionCarousel);
})();

/* 모바일 인트로 문구 자동 전환 */
(() => {
  const intro = document.getElementById('intro');
  const textBox = intro?.querySelector('.intro__texts');
  if (!textBox) return;

  const texts = [...textBox.querySelectorAll('.intro__text')];
  if (texts.length < 2) return;

  const mobile = window.matchMedia('(max-width: 1024px)');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const interval = 3000;
  let current = 0;
  let finished = false;
  let timer;

  function showText(index) {
    texts[current].classList.remove('is-current');
    current = index;
    texts[current].classList.add('is-current');
  }

  function syncRotation() {
    clearInterval(timer);

    const rotate = mobile.matches && !reducedMotion.matches;
    textBox.classList.toggle('is-rotating', rotate || finished);

    if (finished) return;

    if (!rotate) {
      texts[current].classList.remove('is-current');
      current = 0;
      return;
    }

    showText(current);
    if (!document.hidden) {
      timer = setInterval(() => {
        if (current < texts.length - 1) {
          showText(current + 1);
          return;
        }

        clearInterval(timer);
        finished = true;
        texts[current].classList.remove('is-current');
        intro.classList.add('is-intro-finished');
      }, interval);
    }
  }

  mobile.addEventListener('change', syncRotation);
  reducedMotion.addEventListener('change', syncRotation);
  document.addEventListener('visibilitychange', syncRotation);
  syncRotation();
})();
