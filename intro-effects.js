// 歡迎頁視覺流程；不處理預約資料或後端連線。
(() => {
  const intro = document.querySelector('.intro');
  if (!intro) return;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const art = intro.querySelector('.foot-art');
  // 五個左右交替腳印 → 圓圈進度 → Logo；時間由 CSS 統一控制。
  if (art) {
    art.removeAttribute('aria-hidden');
    art.classList.add('walking-story');
    art.replaceChildren();
    const trail = document.createElement('div');
    trail.className = 'walking-trail'; trail.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 5; i++) {
      const step = document.createElement('div');
      step.className = 'walking-step';
      step.style.setProperty('--step', i);
      step.style.left = `${12 + i * 16}%`;
      step.style.top = `${70 - i * 10 + (i % 2 ? -7 : 7)}%`;
      step.innerHTML = `<svg viewBox="0 0 40 70" focusable="false"><g fill="currentColor" transform="${i % 2 ? 'translate(40 0) scale(-1 1)' : ''}"><path d="M15 23C4 23 3 37 9 46C14 53 8 58 13 64C18 69 27 65 26 58C24 49 32 42 30 33C29 26 24 21 15 23Z"/><ellipse cx="27" cy="12" rx="7" ry="10"/><ellipse cx="14" cy="10" rx="4" ry="6"/><ellipse cx="6" cy="15" rx="3" ry="5"/><ellipse cx="2" cy="23" rx="2" ry="3"/></g></svg>`;
      trail.append(step);
    }
    const logo = document.createElement('img');
    logo.className = 'walking-logo'; logo.src = 'drfoot-logo.png';
    logo.alt = 'Dr.Foot 達特富'; logo.width = 704; logo.height = 199;
    const caption = document.createElement('span');
    caption.className = 'walking-caption'; caption.textContent = '每一步，都有我們陪伴';
    const reveal = document.createElement('div');
    reveal.className = 'logo-reveal'; reveal.append(logo);
    const progress = document.createElement('div');
    progress.className = 'journey-progress'; progress.setAttribute('aria-hidden', 'true');
    progress.innerHTML = '<svg viewBox="0 0 100 100"><circle class="progress-track" cx="50" cy="50" r="42"/><circle class="progress-fill" cx="50" cy="50" r="42" pathLength="100"/></svg>';
    const stage = document.createElement('div');
    stage.className = 'journey-stage'; stage.append(trail, progress, reveal);
    art.append(stage, caption);
  }

  const booking = document.querySelector('.booking');
  const start = document.createElement('button');
  start.type = 'button'; start.className = 'primary welcome-start';
  start.textContent = '開始預約';
  intro.append(start);
  booking.inert = true;
  const header = document.querySelector('header');
  const introControls = [...intro.children].filter(element => element !== art);
  // 開場將動畫置中，Logo 出現後移回版面並恢復其他介面互動。
  function positionOpening() {
    if (!document.body.classList.contains('intro-only') || !art) return;
    const stage = art.querySelector('.journey-stage');
    // Layout dimensions are measured without the visual translation.
    stage.style.transform = 'none';
    const rect = stage.getBoundingClientRect();
    document.body.style.setProperty('--opening-x', `${innerWidth / 2 - rect.left - rect.width / 2}px`);
    document.body.style.setProperty('--opening-y', `${innerHeight / 2 - rect.top - rect.height / 2}px`);
    stage.style.removeProperty('transform');
  }
  let openingDone = false;
  function finishOpening() {
    if (openingDone) return;
    openingDone = true;
    document.body.classList.remove('intro-only');
    document.body.classList.add('intro-revealed');
    if (header) header.inert = false;
    introControls.forEach(element => element.inert = false);
    window.removeEventListener('resize', positionOpening);
  }
  if (motion.matches || !art) finishOpening();
  else {
    if (header) header.inert = true;
    introControls.forEach(element => element.inert = true);
    positionOpening();
    window.addEventListener('resize', positionOpening);
    art.querySelector('.logo-reveal').addEventListener('animationend', event => {
      if (event.animationName === 'logo-arrive') finishOpening();
    });
    setTimeout(finishOpening, 5600);
    motion.addEventListener('change', event => { if (event.matches) finishOpening(); });
  }
  let entering = false;
  // 單次啟動：火花元素會自動清除，轉場後將焦點移到表單標題。
  start.addEventListener('click', async event => {
    if (entering) return;
    entering = true;
    start.disabled = true;
    if (!motion.matches) {
      const rect = start.getBoundingClientRect();
      const x = event.detail ? event.clientX : rect.left + rect.width / 2;
      const y = event.detail ? event.clientY : rect.top + rect.height / 2;
      for (let i = 0; i < 24; i++) {
        const spark = document.createElement('i');
        spark.className = 'welcome-spark'; spark.setAttribute('aria-hidden', 'true');
        spark.style.left = `${x}px`; spark.style.top = `${y}px`;
        const angle = Math.PI * 2 * i / 24;
        const distance = 65 + Math.random() * 85;
        spark.style.setProperty('--sx', `${Math.cos(angle) * distance}px`);
        spark.style.setProperty('--sy', `${Math.sin(angle) * distance}px`);
        spark.style.setProperty('--angle', `${angle}rad`);
        document.body.append(spark);
        setTimeout(() => spark.remove(), 700);
      }
      const ring = document.createElement('i');
      ring.className = 'welcome-impact'; ring.setAttribute('aria-hidden', 'true');
      ring.style.left = `${x}px`; ring.style.top = `${y}px`;
      document.body.append(ring); setTimeout(() => ring.remove(), 700);
      await new Promise(resolve => setTimeout(resolve, 160));
      document.body.classList.add('welcome-leaving');
      await new Promise(resolve => setTimeout(resolve, 420));
    }
    intro.hidden = true;
    document.body.classList.remove('welcome-mode', 'welcome-leaving');
    document.body.classList.add('booking-mode');
    booking.inert = false;
    document.querySelector('#screen-1 h3')?.focus({ preventScroll: true });
  });
})();
