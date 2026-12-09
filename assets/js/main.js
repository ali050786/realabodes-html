/* ==========================================================================
   Real Abodes – site script (no build step, no libraries)
   Every feature checks that its elements exist, so this one file is
   loaded on every page.
   ========================================================================== */
(function () {
  'use strict';

  /* ---- Site settings ---- */
  // Web3Forms access key: form messages are emailed to the address you signed up with at web3forms.com.
  var WEB3FORMS_KEY = ''; // Add access key here from Web3form 
  // WhatsApp number used as a backup by the forms: country code + number, digits only.
  var WHATSAPP_NUMBER = '919175622021';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var clamp = function (v, min, max) { return Math.min(max, Math.max(min, v)); };
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var isDesktop = function () { return window.matchMedia('(min-width: 768px)').matches; };

  // Map a value from one range to another (like framer-motion's useTransform).
  function interpolate(value, input, output) {
    if (value <= input[0]) return output[0];
    for (var i = 1; i < input.length; i++) {
      if (value <= input[i]) {
        var t = (value - input[i - 1]) / (input[i] - input[i - 1] || 1);
        return output[i - 1] + (output[i] - output[i - 1]) * t;
      }
    }
    return output[output.length - 1];
  }

  /* ---------- Preloader (shown once per browser session) ---------- */
  var preloader = $('.preloader');
  if (preloader) {
    var seen = false;
    try { seen = sessionStorage.getItem('ra-preloaded') === '1'; } catch (e) { }
    if (seen || reduceMotion) {
      preloader.remove();
    } else {
      var fill = $('.preloader__fill', preloader);
      var pct = $('.preloader__pct', preloader);
      var progress = 0;
      var timer = setInterval(function () {
        progress += 1;
        fill.style.width = progress + '%';
        pct.textContent = progress + '%';
        if (progress >= 100) {
          clearInterval(timer);
          setTimeout(function () {
            preloader.classList.add('is-done');
            setTimeout(function () { preloader.remove(); }, 800);
            try { sessionStorage.setItem('ra-preloaded', '1'); } catch (e) { }
          }, 400);
        }
      }, 15);
    }
  }

  /* ---------- Header: solid on scroll + mobile menu ---------- */
  var header = $('.site-header');
  if (header) {
    var alwaysSolid = header.hasAttribute('data-solid');
    var updateHeader = function () {
      var threshold = window.innerWidth < 768 ? 20 : 50;
      var solid = alwaysSolid || window.scrollY > threshold || header.classList.contains('menu-open');
      header.classList.toggle('is-solid', solid);
    };
    window.addEventListener('scroll', updateHeader, { passive: true });
    updateHeader();

    var toggle = $('.menu-toggle', header);
    if (toggle) {
      toggle.addEventListener('click', function () {
        var open = header.classList.toggle('menu-open');
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        updateHeader();
      });
      $$('.mobile-menu a', header).forEach(function (a) {
        a.addEventListener('click', function () { header.classList.remove('menu-open'); updateHeader(); });
      });
    }
  }

  /* ---------- Footer year ---------- */
  $$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ---------- Projects page: count the cards ---------- */
  $$('[data-project-count]').forEach(function (el) {
    var n = $$('.project-grid > .project-card').length;
    if (n) el.textContent = n;
  });

  /* ---------- Reveal on scroll ---------- */
  var revealEls = $$('[data-reveal]');
  if (revealEls.length) {
    if ('IntersectionObserver' in window && !reduceMotion) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      }, { rootMargin: '0px 0px -50px 0px' });
      revealEls.forEach(function (el) { io.observe(el); });
    } else {
      revealEls.forEach(function (el) { el.classList.add('is-visible'); });
    }
  }

  /* ---------- Forms: email via Web3Forms, WhatsApp as backup ----------
     There is no server, so forms are sent to Web3Forms (free), which emails
     every message to the address the access key was created with.
     Get a key at https://web3forms.com and paste it into WEB3FORMS_KEY.
     While the key is empty, or if sending fails, the form opens WhatsApp
     with the message filled in instead. */
  var formFields = function (form) {
    var out = [];
    $$('input, textarea, select', form).forEach(function (field) {
      if (!field.name || field.name === 'botcheck' || !field.value.trim()) return;
      out.push({ name: field.name, label: field.getAttribute('data-label') || field.name, value: field.value.trim() });
    });
    return out;
  };
  var openWhatsApp = function (subject, fields) {
    var lines = [subject].concat(fields.map(function (f) { return f.label + ': ' + f.value; }));
    window.open('https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(lines.join('\n')), '_blank', 'noopener');
  };
  $$('form[data-form]').forEach(function (form) {
    var status = $('.form__status', form);
    var button = $('button[type="submit"]', form);
    var say = function (text, ok) {
      if (!status) return;
      status.textContent = text;
      status.className = 'form__status' + (ok === true ? ' is-ok' : ok === false ? ' is-error' : '');
    };
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var botcheck = form.querySelector('[name="botcheck"]');
      if (botcheck && botcheck.checked) return;
      var subject = form.getAttribute('data-form') || 'New enquiry from realabodes.in';
      var fields = formFields(form);

      if (!WEB3FORMS_KEY) {
        openWhatsApp(subject, fields);
        form.reset();
        return;
      }

      var payload = { access_key: WEB3FORMS_KEY, subject: subject, from_name: 'Real Abodes website', page: location.href };
      fields.forEach(function (f) { payload[f.label] = f.value; });
      var emailField = fields.filter(function (f) { return f.name === 'email'; })[0];
      if (emailField) payload.replyto = emailField.value;

      button.disabled = true;
      var buttonHtml = button.innerHTML;
      button.textContent = 'Sending...';
      say('');
      fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload)
      })
        .then(function (res) { return res.json(); })
        .then(function (data) {
          if (!data.success) throw new Error(data.message || 'Failed');
          form.reset();
          say('Thank you! We have received your message and will get back to you soon.', true);
        })
        .catch(function () {
          say('Sorry, the message could not be sent. Opening WhatsApp so you can send it there instead.', false);
          openWhatsApp(subject, fields);
        })
        .then(function () {
          button.disabled = false;
          button.innerHTML = buttonHtml;
        });
    });
  });

  /* ======================================================================
     HOME PAGE scroll effects
     ====================================================================== */
  function sectionProgress(el) {
    // 0 when the section's top reaches the top of the screen, 1 when its bottom reaches the bottom.
    var rect = el.getBoundingClientRect();
    var distance = rect.height - window.innerHeight;
    return distance > 0 ? clamp(-rect.top / distance, 0, 1) : 0;
  }
  function viewProgress(el) {
    // 0 when the element enters at the bottom, 1 when it leaves at the top.
    var rect = el.getBoundingClientRect();
    return clamp((window.innerHeight - rect.top) / (window.innerHeight + rect.height), 0, 1);
  }

  var scrollEffects = [];

  // Property types: expanding frame, sliding images, switching text.
  var types = $('.types');
  if (types) {
    var frame = $('.types__frame', types);
    var bgs = $$('.types__bg', types);
    var texts = $$('.type-text', types);
    var ranges = [null, [0.25, 0.4], [0.58, 0.73]];
    scrollEffects.push(function () {
      if (!isDesktop()) return;
      var p = sectionProgress(types);
      var t = interpolate(p, [0, 0.15], [1, 0]);
      frame.style.clipPath = 'inset(' + (10 * t) + '% ' + (10 * t) + '% ' + (10 * t) + '% ' + (10 * t) + '% round ' + (100 * t) + 'px)';
      var parallax = interpolate(p, [0, 1], [-10, 10]);
      bgs.forEach(function (bg, i) {
        var img = bg.querySelector('img');
        if (i === 0) {
          img.style.transform = 'translateY(' + parallax + '%) scale(1.2)';
          return;
        }
        var r = ranges[i] || [0.9, 1];
        bg.style.transform = 'translateY(' + interpolate(p, r, [100, 0]) + '%)';
        img.style.transform = 'translateY(' + parallax + '%) scale(' + (1.2 * interpolate(p, r, [1.1, 1])) + ')';
      });
      var active = p < 0.075 ? -1 : p < 0.35 ? 0 : p < 0.68 ? 1 : 2;
      texts.forEach(function (el, i) { el.classList.toggle('is-active', i === active); });
    });
  }

  // Featured projects: cards slide in and stack.
  var featured = $('.featured');
  if (featured) {
    var cards = $$('.featured__deck .stack-card', featured);
    var plans = [
      { x: [0, 0.25], o: [0, 0.1], r: [[0.25, 0.5, 0.75], [0, -5, -10]] },
      { x: [0.25, 0.5], o: [0.25, 0.35], r: [[0.5, 0.75], [0, -5]] },
      { x: [0.5, 0.75], o: [0.5, 0.6], r: [[0, 1], [0, 0]] }
    ];
    scrollEffects.push(function () {
      if (!isDesktop()) {
        cards.forEach(function (c) { c.style.transform = ''; c.style.opacity = ''; });
        return;
      }
      var p = sectionProgress(featured);
      cards.forEach(function (card, i) {
        var plan = plans[i] || plans[plans.length - 1];
        var x = interpolate(p, plan.x, [150, 0]);
        var rot = interpolate(p, plan.r[0], plan.r[1]);
        card.style.transform = 'translateX(' + x + '%) rotate(' + rot + 'deg)';
        card.style.opacity = interpolate(p, plan.o, [0, 1]);
      });
    });
  }

  // Buying journey: timeline fill + parallax numbers.
  var journey = $('.journey');
  if (journey) {
    var fillLine = $('.journey__fill', journey);
    var steps = $$('.step', journey);
    scrollEffects.push(function () {
      fillLine.style.transform = 'scaleY(' + viewProgress(journey) + ')';
      if (!isDesktop()) return;
      steps.forEach(function (step) {
        var sp = viewProgress(step);
        step.querySelector('.step__card').style.transform = 'translateY(' + interpolate(sp, [0, 1], [100, -20]) + 'px)';
        step.querySelector('.step__number span').style.transform = 'translateY(' + interpolate(sp, [0, 1], [50, -50]) + 'px)';
      });
    });
  }

  if (scrollEffects.length && !reduceMotion) {
    var ticking = false;
    var runEffects = function () {
      ticking = false;
      scrollEffects.forEach(function (fn) { fn(); });
    };
    var onScroll = function () {
      if (!ticking) { ticking = true; requestAnimationFrame(runEffects); }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    runEffects();
  } else if (scrollEffects.length) {
    // Reduced motion: show the finished state.
    $$('.type-text').forEach(function (el, i) { el.classList.toggle('is-active', i === 0); });
    var fr = $('.types__frame'); if (fr) fr.style.clipPath = 'none';
    $$('.featured__deck .stack-card').forEach(function (c, i) { c.style.opacity = 1; c.style.transform = 'rotate(' + (i === 0 ? -10 : i === 1 ? -5 : 0) + 'deg)'; });
  }

  /* ======================================================================
     PROJECT PAGE widgets
     ====================================================================== */

  // Gallery: click a thumbnail to show it large.
  $$('[data-gallery]').forEach(function (gallery) {
    var mainImg = $('.gallery__main img', gallery);
    var caption = $('.gallery__caption', gallery);
    var thumbs = $$('.gallery__thumb', gallery);
    thumbs.forEach(function (thumb) {
      thumb.addEventListener('click', function () {
        var img = thumb.querySelector('img');
        mainImg.src = thumb.getAttribute('data-full') || img.src;
        mainImg.alt = img.alt;
        caption.textContent = thumb.getAttribute('data-caption') || '';
        thumbs.forEach(function (t) { t.classList.toggle('is-active', t === thumb); });
      });
    });
  });

  // Tabs (amenities): buttons with data-tab="id" show the panel with that id.
  $$('[data-tabs]').forEach(function (tabs) {
    var buttons = $$('[data-tab]', tabs);
    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        buttons.forEach(function (b) {
          var on = b === btn;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-selected', on ? 'true' : 'false');
          var panel = document.getElementById(b.getAttribute('data-tab'));
          if (panel) panel.hidden = !on;
        });
      });
    });
  });

  // Floor plans: clicking a plan card or pill fills the detail box from its data-* attributes.
  $$('[data-floorplans]').forEach(function (root) {
    var detail = $('.plan-detail', root);
    var triggers = $$('[data-plan]', root);
    var show = function (index) {
      var src = $$('.plan-card', root)[index];
      if (!src) return;
      ['name', 'type', 'size', 'beds', 'baths', 'price'].forEach(function (key) {
        var el = $('[data-field="' + key + '"]', detail);
        if (!el) return;
        var value = src.getAttribute('data-' + key) || '';
        el.textContent = value;
        var wrap = el.closest('[data-optional]');
        if (wrap) wrap.hidden = !value || value === '0';
      });
      var img = $('[data-field="image"]', detail);
      if (img) {
        var image = src.getAttribute('data-image');
        img.hidden = !image;
        if (image) img.src = image;
      }
      triggers.forEach(function (t) { t.classList.toggle('is-active', t.getAttribute('data-plan') === String(index)); });
    };
    triggers.forEach(function (t) {
      t.addEventListener('click', function () { show(Number(t.getAttribute('data-plan'))); });
    });
    show(0);
  });

  // Favourite (only remembered in this browser).
  $$('[data-like]').forEach(function (btn) {
    var key = 'ra-like-' + location.pathname;
    var set = function (on) {
      btn.classList.toggle('is-liked', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    };
    try { set(localStorage.getItem(key) === '1'); } catch (e) { }
    btn.addEventListener('click', function () {
      var on = !btn.classList.contains('is-liked');
      set(on);
      try { localStorage.setItem(key, on ? '1' : '0'); } catch (e) { }
    });
  });

  // Share: native share sheet, or copy the link.
  $$('[data-share]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var data = { title: document.title, url: location.href };
      if (navigator.share) { navigator.share(data).catch(function () { }); return; }
      if (navigator.clipboard) {
        navigator.clipboard.writeText(location.href).then(function () {
          btn.setAttribute('title', 'Link copied');
        });
      }
    });
  });

  // Video modal: a button with data-video="https://www.youtube.com/embed/…".
  var modal = $('.modal');
  if (modal) {
    var frameEl = $('iframe', modal);
    var close = function () { modal.hidden = true; frameEl.src = 'about:blank'; };
    $$('[data-video]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        frameEl.src = btn.getAttribute('data-video');
        modal.hidden = false;
      });
    });
    modal.addEventListener('click', function (e) { if (e.target === modal) close(); });
    $('.modal__close', modal).addEventListener('click', close);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !modal.hidden) close(); });
  }
})();
