(function () {
  'use strict';

  // Without GSAP nothing here can run. Bail out and leave the page static:
  // the preloader's CSS fallback still hides the overlay, and the intro text
  // stays visible because the .js class below is never set.
  if (typeof gsap === 'undefined') {
    console.error('GSAP failed to load; animations and navigation disabled.');
    return;
  }

  // Lets CSS hide elements that the intro animations fade in.
  document.documentElement.classList.add('js');

  const reduceMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)',
  ).matches;
  const container = document.getElementById('container');
  const main = document.querySelector('main');
  const menu = document.querySelector('.menu');
  const sections = gsap.utils.toArray('main section');
  const navLinks = Array.from(
    document.querySelectorAll('nav a[data-section]'),
  );
  const sectionPercent = 100 / sections.length;

  main.style.setProperty('--section-count', sections.length);

  let currentStep = 0;
  let previousStep = null; // set while a slide is in progress
  const timelines = {};

  /* ---------- Preloader ---------- */

  // The load bar always runs its full animation, even when the data is
  // already there, so the preloader is shown on every visit.
  const PRELOADER_SECONDS = 1.2;
  const loadbarDone = new Promise((resolve) => {
    gsap.to('.loadbar', {
      width: '100%',
      duration: PRELOADER_SECONDS,
      ease: 'sine.inOut',
      onComplete: resolve,
    });
  });

  /* ---------- Data (skills + showroom) ---------- */

  // Creates an element with a class and optional children / text.
  function el(tag, className, ...children) {
    const node = document.createElement(tag);
    node.className = className;
    node.append(...children);
    return node;
  }

  const TECH_LABELS = {
    html5: 'HTML5',
    css3: 'CSS3',
    es6: 'JavaScript (ES6)',
    snapsvg: 'Snap.svg',
    svg: 'SVG',
    vue: 'Vue.js',
    aiven: 'Aiven',
    'asp-net': 'ASP.NET Core',
    angular: 'Angular',
    'spring-boot': 'Spring Boot',
    fastapi: 'FastAPI',
    jinja2: 'Jinja2',
    docker: 'Docker',
    'vibe-coding': 'Vibe coding',
    android: 'Android',
    react: 'React',
    wip: 'Work in progress',
  };

  function renderProjects(projects) {
    const wrapper = document.querySelector('#section-4-showroom .wrapper');

    projects.forEach((project) => {
      const logos = project.tech.map((tech) => {
        const label = TECH_LABELS[tech];
        if (!label) console.warn(`No label/logo for tech "${tech}"`);
        const logo = el('div', `logo logo-${tech}`);
        logo.setAttribute('role', 'img');
        logo.setAttribute('aria-label', label || tech);
        logo.title = label || tech;
        return logo;
      });

      const img = el('img', '');
      img.src = project.image;
      img.alt = project.alt || '';
      img.loading = 'lazy';

      const card = el(
        'a',
        '',
        el(
          'div',
          'card-content',
          el('h3', '', project.title),
          el('p', '', project.year),
          el('div', 'logo-group', ...logos),
          img,
        ),
      );
      card.href = project.url;
      wrapper.append(card);
    });
  }

  function renderSkills(skills) {
    const wrapper = document.querySelector('#section-2-skills .wrapper');

    let labelId = 0;

    skills.forEach((category) => {
      wrapper.append(el('h2', 'skill-category', category.type));

      category.technologies.forEach((tech) => {
        const percent = Math.round(tech.value * 100);
        const dynamic = el('div', 'skill__bar__dynamic');
        dynamic.dataset.targetwidth = `${100 - percent}%`;

        const label = el('div', 'skill skill__label', tech.label);
        label.id = `skill-label-${labelId++}`;

        // Exposed to screen readers as a meter, e.g. "Angular, 90%".
        const bar = el(
          'div',
          'skill skill__bar',
          el(
            'div',
            'skill__bar__background',
            el('div', 'skill__bar__fixed', dynamic),
          ),
        );
        bar.setAttribute('role', 'meter');
        bar.setAttribute('aria-labelledby', label.id);
        bar.setAttribute('aria-valuemin', '0');
        bar.setAttribute('aria-valuemax', '100');
        bar.setAttribute('aria-valuenow', String(percent));
        bar.setAttribute('aria-valuetext', `${percent}%`);

        wrapper.append(el('div', 'skill-wrapper', label, bar));
      });
    });

    resetSection('section-2-skills');
  }

  const dataLoaded = fetch('assets/json/data.json')
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    })
    .then((json) => {
      renderSkills(json.skills);
      renderProjects(json.projects);
    })
    .catch((error) => {
      console.error('Failed to load data JSON:', error);
      const message = "Couldn't load this section. Please refresh the page.";
      ['#section-2-skills .wrapper', '#section-4-showroom .wrapper'].forEach(
        (selector) => {
          document
            .querySelector(selector)
            .append(el('p', 'load-error', message));
        },
      );
    });

  // Hide the preloader once both the data and the load bar are done, then
  // start the intro animation of whichever section is open.
  Promise.all([dataLoaded, loadbarDone]).then(() => {
    document.querySelector('.preloader-wrapper').classList.remove('active');
    if (previousStep === null) playSection(sections[currentStep].id);
  });

  /* ---------- Per-section intro animations ---------- */

  const sectionAnimations = {
    'section-1-hi': {
      reset() {
        gsap.set('#section-1-hi h1, #section-1-hi h2, #section-1-hi p', {
          opacity: 0,
          y: 80,
        });
      },
      play() {
        return gsap
          .timeline({ delay: 0.15 })
          .to('#section-1-hi h1', {
            opacity: 1,
            y: 0,
            duration: 1.2,
            ease: 'power3.out',
          })
          .to(
            '#section-1-hi h2',
            { opacity: 1, y: 0, duration: 1.2, ease: 'power3.out' },
            '-=0.9',
          )
          .to(
            '#section-1-hi p',
            {
              opacity: 1,
              y: 0,
              duration: 1.2,
              stagger: 0.25,
              ease: 'power3.out',
            },
            '-=0.9',
          );
      },
    },

    'section-2-skills': {
      reset() {
        gsap.set('#section-2-skills .skill__bar__dynamic', { width: '100%' });
        gsap.set('#section-2-skills .skill__label', { opacity: 0, x: -30 });
      },
      play() {
        const bars = gsap.utils.toArray('#section-2-skills .skill__bar__dynamic');
        const labels = gsap.utils.toArray('#section-2-skills .skill__label');
        const tl = gsap.timeline();

        labels.forEach((label, i) => {
          tl.add(
            gsap
              .timeline()
              .to(label, { opacity: 1, x: 0, duration: 0.25, ease: 'power2.out' })
              .to(
                bars[i],
                {
                  width: bars[i].dataset.targetwidth || '0%',
                  duration: 0.6,
                  ease: 'power2.out',
                },
                '-=0.1',
              ),
            i * 0.07,
          );
        });
        return tl;
      },
    },

    'section-3-uni-subjects': {
      reset() {
        gsap.set('#section-3-uni-subjects .subject-list li', {
          opacity: 0,
          y: 16,
        });
      },
      play() {
        return gsap.to('#section-3-uni-subjects .subject-list li', {
          opacity: 1,
          y: 0,
          duration: 0.4,
          ease: 'power2.out',
          stagger: 0.04,
        });
      },
    },

    'section-animated-cv': {
      reset() {},
      play() {
        document
          .querySelector('#section-animated-cv iframe')
          .contentWindow.postMessage(
            { type: 'restart' },
            'https://beaverdamdemo.github.io',
          );
        return null;
      },
    },
  };

  function resetSection(id) {
    if (timelines[id]) {
      timelines[id].kill();
      timelines[id] = null;
    }
    const anim = sectionAnimations[id];
    if (anim) anim.reset();
  }

  function playSection(id) {
    resetSection(id);
    const anim = sectionAnimations[id];
    if (!anim) return;
    timelines[id] = anim.play();
    if (reduceMotion && timelines[id]) timelines[id].progress(1);
  }

  /* ---------- Container height follows the visible section ---------- */

  function updateHeight() {
    let height = sections[currentStep].offsetHeight;
    // While sliding, keep room for whichever of the two sections is taller.
    if (previousStep !== null) {
      height = Math.max(height, sections[previousStep].offsetHeight);
    }
    container.style.height = `${height}px`;
  }

  new ResizeObserver(updateHeight).observe(main);
  sections.forEach((s) => new ResizeObserver(updateHeight).observe(s));

  /* ---------- Scale the fixed-width CV iframe to fit ---------- */

  const cvFrame = document.querySelector('#section-animated-cv .cv-frame');
  const cvIframe = cvFrame.querySelector('iframe');
  const CV_WIDTH = 960;
  const CV_HEIGHT = 1468;

  function fitCv() {
    const scale = Math.min(1, cvFrame.clientWidth / CV_WIDTH);
    cvIframe.style.transform = scale < 1 ? `scale(${scale})` : '';
    cvFrame.style.height = `${Math.ceil(CV_HEIGHT * scale)}px`;
  }

  new ResizeObserver(fitCv).observe(cvFrame);

  /* ---------- Navigation ---------- */

  function setInertSections() {
    // Off-screen sections must not be focusable, otherwise tabbing into them
    // scrolls the overflow:hidden container sideways and breaks the layout.
    sections.forEach((section, i) => {
      section.inert = i !== currentStep;
    });
  }

  function centerTabInMenu(link) {
    if (menu.scrollWidth <= menu.clientWidth) return;
    menu.scrollTo({
      left: link.offsetLeft - (menu.clientWidth - link.offsetWidth) / 2,
      behavior: reduceMotion ? 'auto' : 'smooth',
    });
  }

  function goTo(step) {
    if (step === currentStep) return;

    const from = currentStep;
    const distance = Math.abs(step - from);
    const targetId = sections[step].id;

    previousStep = from;
    currentStep = step;
    setInertSections();
    resetSection(targetId);
    updateHeight();

    if (window.scrollY > 0) {
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    }

    gsap.to(main, {
      xPercent: -sectionPercent * step,
      duration: reduceMotion ? 0 : 0.45 + 0.2 * distance,
      ease: 'power2.inOut',
      overwrite: true,
      onComplete() {
        previousStep = null;
        sections.forEach((section, i) => {
          if (i !== currentStep) resetSection(section.id);
        });
        playSection(targetId);
        updateHeight();
      },
    });
  }

  /* ---------- URL hash <-> section ---------- */

  // The URL hash (#skills, #showroom, ...) is the source of truth: clicking a
  // nav link changes it, and so do the back/forward buttons and pasted links.
  function linkForHash(hash) {
    return navLinks.find((link) => link.hash === hash) || navLinks[0];
  }

  function stepForLink(link) {
    return sections.findIndex((s) => s.id === link.dataset.section);
  }

  function setActiveLink(activeLink) {
    navLinks.forEach((link) => {
      const isActive = link === activeLink;
      link.classList.toggle('active', isActive);
      if (isActive) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    centerTabInMenu(activeLink);
  }

  window.addEventListener('hashchange', () => {
    const link = linkForHash(location.hash);
    setActiveLink(link);
    goTo(stepForLink(link));
  });

  /* ---------- Initial state ---------- */

  const initialLink = linkForHash(location.hash);
  currentStep = stepForLink(initialLink);
  gsap.set(main, { xPercent: -sectionPercent * currentStep });
  setActiveLink(initialLink);
  setInertSections();
  updateHeight();
  resetSection(sections[currentStep].id); // played when the preloader hides
})();
