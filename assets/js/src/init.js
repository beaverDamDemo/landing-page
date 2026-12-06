(function () {
  'use strict';

  const reduceMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)',
  ).matches;
  const container = document.getElementById('container');
  const main = document.querySelector('main');
  const menu = document.querySelector('.menu');
  const sections = gsap.utils.toArray('main section');
  const $navLinks = $('nav a:not(.external-link)');

  let currentStep = 0;
  let previousStep = null; // set while a slide is in progress
  const timelines = {};

  $('.loadbar').animate({ width: '100%' }, 500);

  /* ---------- Skills data ---------- */

  $.getJSON('assets/json/data.json')
    .done((json) => {
      const $skillsWrapper = $('#section-2-skills .wrapper');

      json.skills.forEach((category) => {
        $skillsWrapper.append(
          $('<h2>').addClass('skill-category').text(category.type),
        );

        category.technologies.forEach((tech) => {
          const $dynamic = $('<div>')
            .addClass('skill__bar__dynamic')
            .attr('data-targetwidth', `${100 * (1 - tech.value)}%`);

          $skillsWrapper.append(
            $('<div>')
              .addClass('skill-wrapper')
              .append(
                $('<div>').addClass('skill skill__label').text(tech.label),
                $('<div>')
                  .addClass('skill skill__bar')
                  .append(
                    $('<div>')
                      .addClass('skill__bar__background')
                      .append(
                        $('<div>').addClass('skill__bar__fixed').append($dynamic),
                      ),
                  ),
              ),
          );
        });
      });

      // Data may arrive after the user already navigated to the skills tab.
      resetSection('section-2-skills');
      if (sections[currentStep].id === 'section-2-skills' && previousStep === null) {
        playSection('section-2-skills');
      }
    })
    .fail((jqxhr, textStatus, error) => {
      console.error('Failed to load skills JSON:', error);
    })
    .always(() => {
      $('.preloader-wrapper').removeClass('active');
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
      xPercent: -20 * step,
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

  $navLinks.on('click', function (e) {
    e.preventDefault();
    $navLinks.removeClass('active');
    $(this).addClass('active');
    centerTabInMenu(this);
    goTo(parseInt(this.id.split('-')[2], 10));
  });

  /* ---------- Initial state ---------- */

  setInertSections();
  updateHeight();
  playSection('section-1-hi');
})();
