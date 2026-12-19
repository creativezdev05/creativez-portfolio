/* Creativez Solutions portfolio: interactions
   - typing headline driven by the keyboard
   - 3D tilt on the keyboard (mouse only)
   - background scene changes per section / project
   - pinned work stage on large screens, stacked cards with reveal on small ones
   - sticky header: always on the hero, shown while scrolling, hidden when the page settles
   - pointer parallax on the background, magnetic buttons, heading spotlight, scroll reveal */
(function () {
  'use strict';

  var reduceMq = window.matchMedia('(prefers-reduced-motion: reduce)');
  var pinMq = window.matchMedia('(min-width: 1024px) and (min-height: 620px)');
  var fineMq = window.matchMedia('(hover: hover) and (pointer: fine)');
  var reduce = reduceMq.matches;

  var STEP = 340; // scroll distance per project on the pinned stage

  /* ---------- mobile menu ---------- */
  var head = document.querySelector('.site-head');
  var menuBtn = document.querySelector('.menu-btn');
  if (menuBtn) {
    menuBtn.addEventListener('click', function () {
      var open = head.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    document.querySelectorAll('.mnav a').forEach(function (a) {
      a.addEventListener('click', function () {
        head.classList.remove('open');
        menuBtn.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* ---------- sticky header ---------- */
  var hero = document.getElementById('top');
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.mnav a[href^="#"]'));
  var NAV_FOR = { domains: '#impact', work: '#work', fam: '#ai', contact: '#contact' };
  var HIDE_AFTER = 1300; // ms of no scrolling before the header slides away
  var headTimer = null;

  // "on the hero" while at least 30% of the viewport still shows it
  function onHero() { return hero && hero.getBoundingClientRect().bottom > window.innerHeight * 0.3; }
  function canHide() {
    return !onHero() && !head.classList.contains('open') && !head.matches(':hover') && !head.querySelector(':focus-visible');
  }
  function showHead() {
    head.classList.remove('hide');
    clearTimeout(headTimer);
    headTimer = setTimeout(function () { if (canHide()) head.classList.add('hide'); }, HIDE_AFTER);
  }
  function headOnScroll() {
    head.classList.toggle('solid', window.scrollY > 8);
    showHead();
  }
  head.addEventListener('mouseleave', showHead);
  head.addEventListener('focusin', function () { head.classList.remove('hide'); });
  head.addEventListener('focusout', showHead);

  function setNav(sc) {
    var href = NAV_FOR[sc] || '';
    navLinks.forEach(function (a) { a.classList.toggle('cur', a.getAttribute('href') === href && !a.classList.contains('nav-cta')); });
  }

  /* ---------- keyboard + typing headline ---------- */
  var keys = Array.prototype.slice.call(document.querySelectorAll('.key'));
  var typedEl = document.getElementById('typed');
  var capTitle = document.getElementById('capTitle');
  var capInfo = document.getElementById('capInfo');
  var kbz = document.getElementById('kbz');
  var kb = document.getElementById('kb');
  var current = 'w';
  var typer = null, demo = null, touched = false;
  var ORDER = ['w', 'g', 'm', 'a'];

  function keyById(id) { return keys.filter(function (k) { return k.dataset.id === id; })[0]; }

  function typeOut(id) {
    var k = keyById(id);
    if (!k) return;
    current = id;
    keys.forEach(function (x) { x.classList.toggle('on', x === k); });
    capTitle.textContent = k.dataset.title;
    capInfo.textContent = k.dataset.info;
    var word = k.dataset.word;
    clearInterval(typer);
    if (reduce) { typedEl.textContent = word; return; }
    var n = 0;
    typedEl.textContent = '';
    typer = setInterval(function () {
      n += 1;
      typedEl.textContent = word.slice(0, n);
      if (n >= word.length) clearInterval(typer);
    }, 55);
  }

  function press(id) {
    if (!touched) { touched = true; stopDemo(); }
    if (id !== current) typeOut(id);
  }

  function startDemo() {
    stopDemo();
    if (reduce || touched) return;
    var i = 0;
    demo = setInterval(function () { i = (i + 1) % ORDER.length; typeOut(ORDER[i]); }, 2600);
  }
  function stopDemo() { clearInterval(demo); demo = null; }

  keys.forEach(function (k) {
    k.addEventListener('click', function () { press(k.dataset.id); });
    k.addEventListener('focus', function () { press(k.dataset.id); });
    k.addEventListener('mouseenter', function () { if (fineMq.matches) press(k.dataset.id); });
  });
  if (kbz) {
    kbz.addEventListener('keydown', function (e) {
      var c = (e.key || '').toLowerCase();
      var k = keys.filter(function (x) { return x.dataset.hot && x.dataset.hot === c; })[0];
      if (k) { press(k.dataset.id); k.focus(); }
    });
  }

  /* tilt on mouse move, desktop only */
  var tiltFrame = null;
  function baseTilt() { return window.innerWidth >= 760 ? 28 : 18; }
  function setTilt(tx, ty) {
    if (!kb) return;
    kb.style.transform = 'perspective(1500px) rotateX(' + (baseTilt() - ty * 14).toFixed(1) + 'deg) rotateY(' +
      (tx * 16).toFixed(1) + 'deg) rotateZ(' + (tx * -2).toFixed(1) + 'deg)';
  }
  if (kbz) {
    kbz.addEventListener('mousemove', function (e) {
      if (reduce || !fineMq.matches) return;
      var r = kbz.getBoundingClientRect();
      var tx = (e.clientX - r.left) / r.width - 0.5;
      var ty = (e.clientY - r.top) / r.height - 0.5;
      cancelAnimationFrame(tiltFrame);
      tiltFrame = requestAnimationFrame(function () { setTilt(tx, ty); });
    });
    kbz.addEventListener('mouseleave', function () { if (kb) kb.style.transform = ''; });
  }

  /* ---------- work stage + background scenes ---------- */
  var wrap = document.getElementById('wrap');
  var slides = Array.prototype.slice.call(document.querySelectorAll('.slide'));
  var tlBtns = Array.prototype.slice.call(document.querySelectorAll('.tl-b'));
  var numEl = document.getElementById('num');
  var scenes = Array.prototype.slice.call(document.querySelectorAll('.scene'));
  var sections = Array.prototype.slice.call(document.querySelectorAll('[data-scene]'));
  var stageEl = wrap ? wrap.querySelector('.stage') : null;
  var active = 0, scene = 'hero';
  var n = slides.length;

  function sizeWrap() {
    if (!wrap) return;
    if (pinMq.matches) {
      wrap.style.setProperty('--wrap-h', (stageEl.offsetHeight + n * STEP) + 'px');
    } else {
      wrap.style.removeProperty('--wrap-h');
    }
  }

  function setActive(i) {
    if (i === active) return;
    active = i;
    if (pinMq.matches) {
      slides.forEach(function (s, k) {
        s.classList.toggle('on', k === i);
        s.classList.toggle('past', k < i);
      });
    }
    tlBtns.forEach(function (b, k) { b.classList.toggle('on', k === i); });
    if (numEl) numEl.textContent = String(i + 1).padStart(2, '0');
  }

  function setScene(id) {
    if (id === scene) return;
    scene = id;
    scenes.forEach(function (s) { s.classList.toggle('on', s.dataset.s === id); });
  }

  var ticking = false;
  function update() {
    ticking = false;
    var vh = window.innerHeight;
    var sc = 'hero';
    sections.forEach(function (el) {
      if (el.getBoundingClientRect().top < vh * 0.5) sc = el.dataset.scene;
    });
    var i = active;
    if (wrap) {
      if (pinMq.matches) {
        var r = wrap.getBoundingClientRect();
        var span = r.height - stageEl.offsetHeight;
        if (span > 0) {
          var p = Math.max(0, Math.min(0.9999, -r.top / span));
          i = Math.floor(p * n);
        }
      } else {
        // stacked cards: the card nearest the middle of the screen sets the colour
        var best = Infinity;
        slides.forEach(function (s, k) {
          var rr = s.getBoundingClientRect();
          var d = Math.abs(rr.top + rr.height / 2 - vh / 2);
          if (d < best) { best = d; i = k; }
        });
      }
    }
    setActive(i);
    setScene(sc === 'work' ? 'w' + i : sc);
    setNav(sc);
  }
  function onScroll() {
    if (!ticking) { ticking = true; requestAnimationFrame(function () { update(); headOnScroll(); }); }
  }

  // on the pinned stage a project is a scroll position, not an element, so jump to the middle of its range
  function goToProject(k) {
    if (pinMq.matches) {
      var r = wrap.getBoundingClientRect();
      var span = r.height - stageEl.offsetHeight;
      var top = window.scrollY + r.top + span * (k + 0.5) / n;
      window.scrollTo({ top: top, behavior: reduce ? 'auto' : 'smooth' });
    } else if (slides[k]) {
      slides[k].scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    }
  }
  tlBtns.forEach(function (b) {
    b.addEventListener('click', function () { goToProject(parseInt(b.dataset.i, 10)); });
  });
  document.querySelectorAll('.imp-link').forEach(function (a) {
    a.addEventListener('click', function (e) { e.preventDefault(); goToProject(parseInt(a.dataset.i, 10)); });
  });

  /* stacked mode: play each card's entrance once it scrolls into view */
  var io = null;
  function setupMode() {
    sizeWrap();
    if (io) { io.disconnect(); io = null; }
    if (pinMq.matches) {
      slides.forEach(function (s, k) {
        s.classList.toggle('on', k === active);
        s.classList.toggle('past', k < active);
      });
    } else {
      slides.forEach(function (s) { s.classList.remove('past'); s.classList.remove('on'); });
      if ('IntersectionObserver' in window) {
        io = new IntersectionObserver(function (entries) {
          entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('on'); io.unobserve(en.target); } });
        }, { threshold: 0.25 });
        slides.forEach(function (s) { io.observe(s); });
      } else {
        slides.forEach(function (s) { s.classList.add('on'); });
      }
    }
    update();
  }

  /* ---------- background follows the mouse (smoothed, transform only) ---------- */
  var scenesEl = document.querySelector('.scenes');
  var mx = 0, my = 0, tmx = 0, tmy = 0, parFrame = null;
  function parallax() {
    var dx = tmx - mx, dy = tmy - my;
    mx += dx * 0.07;
    my += dy * 0.07;
    scenesEl.style.setProperty('--mx', mx.toFixed(4));
    scenesEl.style.setProperty('--my', my.toFixed(4));
    // the gap between pointer and background gives a small wobble that settles when the mouse stops
    scenesEl.style.setProperty('--mv', Math.max(-1, Math.min(1, dx * 2.4)).toFixed(4));
    parFrame = (Math.abs(dx) > 0.0004 || Math.abs(dy) > 0.0004) ? requestAnimationFrame(parallax) : null;
  }
  window.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse') return;
    // bring the header back when the mouse goes to the top of the window
    if (e.clientY < head.offsetHeight && head.classList.contains('hide')) showHead();
    if (reduce || !scenesEl) return;
    tmx = e.clientX / window.innerWidth - 0.5;
    tmy = e.clientY / window.innerHeight - 0.5;
    if (!parFrame) parFrame = requestAnimationFrame(parallax);
  }, { passive: true });

  /* ---------- magnetic buttons ---------- */
  document.querySelectorAll('.cta, .visit, .nav-cta').forEach(function (b) {
    b.classList.add('mag');
    b.addEventListener('pointermove', function (e) {
      if (reduce || e.pointerType !== 'mouse') return;
      var r = b.getBoundingClientRect();
      b.style.setProperty('--bx', (((e.clientX - r.left) / r.width - 0.5) * 12).toFixed(1) + 'px');
      b.style.setProperty('--by', (((e.clientY - r.top) / r.height - 0.5) * 10).toFixed(1) + 'px');
    });
    b.addEventListener('pointerleave', function () { b.style.removeProperty('--bx'); b.style.removeProperty('--by'); });
  });

  /* ---------- heading spotlight (CSS only applies it on hover-capable screens) ---------- */
  document.querySelectorAll('.h2, .wt, .imp h3, .fam h3').forEach(function (h) {
    h.classList.add('spot');
    h.addEventListener('pointermove', function (e) {
      var r = h.getBoundingClientRect();
      h.style.setProperty('--hx', (e.clientX - r.left).toFixed(0) + 'px');
      h.style.setProperty('--hy', (e.clientY - r.top).toFixed(0) + 'px');
    });
  });

  /* ---------- scroll reveal for sections outside the work stage ---------- */
  if (!reduce && 'IntersectionObserver' in window) {
    var groups = ['.sec .kick', '.sec .h2', '.sec .intro', '.work-head .kick', '.work-head .h2', '.imp', '.mini', '.fam', '.cta-side', '.chips'];
    var rvEls = Array.prototype.slice.call(document.querySelectorAll(groups.join(',')));
    var rvIo = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target;
        el.classList.add('in');
        rvIo.unobserve(el);
        // hand the element back to its own hover transitions once it has arrived
        setTimeout(function () { el.classList.remove('rv', 'in'); el.style.removeProperty('--d'); }, 1300);
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    rvEls.forEach(function (el) {
      var sib = Array.prototype.indexOf.call(el.parentNode.children, el);
      if (el.matches('.imp, .mini, .fam')) el.style.setProperty('--d', (sib * 0.1) + 's');
      el.classList.add('rv');
      rvIo.observe(el);
    });
  }

  function listen(mq, fn) { if (mq.addEventListener) mq.addEventListener('change', fn); else if (mq.addListener) mq.addListener(fn); }
  listen(pinMq, setupMode);
  listen(reduceMq, function () {
    reduce = reduceMq.matches;
    if (reduce) {
      stopDemo(); clearInterval(typer); var k = keyById(current); if (k) typedEl.textContent = k.dataset.word; if (kb) kb.style.transform = '';
      document.querySelectorAll('.rv').forEach(function (el) { el.classList.remove('rv'); });
    }
    else startDemo();
  });

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () { sizeWrap(); onScroll(); });
  window.addEventListener('load', function () { sizeWrap(); update(); });

  setupMode();
  headOnScroll();
  startDemo();
})();
