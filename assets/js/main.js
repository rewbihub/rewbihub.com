(function () {
  'use strict';

  /* drawer */

  var navToggle      = document.getElementById('navToggle');
  var navDrawer      = document.getElementById('navDrawer');
  var navDrawerClose = document.getElementById('navDrawerClose');
  var navScrim       = document.getElementById('navScrim');

  if (navToggle && navDrawer) {
    function openDrawer() {
      navDrawer.removeAttribute('hidden');
      if (navScrim) navScrim.removeAttribute('hidden');
      void navDrawer.offsetWidth;
      navDrawer.classList.add('open');
      if (navScrim) navScrim.classList.add('open');
      navToggle.setAttribute('aria-expanded', 'true');
      document.documentElement.classList.add('body-no-scroll');
      if (navDrawerClose) navDrawerClose.focus();
    }

    function closeDrawer() {
      navDrawer.classList.remove('open');
      if (navScrim) navScrim.classList.remove('open');
      navToggle.setAttribute('aria-expanded', 'false');
      document.documentElement.classList.remove('body-no-scroll');
      setTimeout(function () {
        if (!navDrawer.classList.contains('open')) {
          navDrawer.setAttribute('hidden', '');
          if (navScrim) navScrim.setAttribute('hidden', '');
        }
      }, 400);
      navToggle.focus();
    }

    navToggle.addEventListener('click', openDrawer);
    if (navDrawerClose) navDrawerClose.addEventListener('click', closeDrawer);
    if (navScrim) navScrim.addEventListener('click', closeDrawer);

    var drawerLinks = navDrawer.querySelectorAll('a');
    for (var i = 0; i < drawerLinks.length; i++) {
      drawerLinks[i].addEventListener('click', closeDrawer);
    }

    document.addEventListener('keydown', function (e) {
      if (!navDrawer.classList.contains('open')) return;
      if (e.key === 'Escape') {
        closeDrawer();
        return;
      }
      if (e.key !== 'Tab') return;
      var focusable = navDrawer.querySelectorAll('a[href], button:not([disabled])');
      if (!focusable.length) return;
      var first = focusable[0];
      var last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    });
  }

  /* page tools */

  function announce(msg) {
    var region = document.getElementById('brandToast');
    if (!region) return;
    region.textContent = '';
    setTimeout(function () { region.textContent = msg; }, 50);
  }

  function fetchPageText(url) {
    return fetch(url, { credentials: 'same-origin' }).then(function (resp) {
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      return resp.text();
    });
  }

  function legacyCopy(text) {
    return new Promise(function (resolve, reject) {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'absolute';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      ok ? resolve() : reject(new Error('execCommand failed'));
    });
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(function () {
        return legacyCopy(text);
      });
    }
    return legacyCopy(text);
  }

  Array.prototype.forEach.call(document.querySelectorAll('[data-copy-page]'), function (btn) {
    var label = btn.querySelector('.page-tool-label') || btn;
    var original = label.textContent;
    var resetTimer;
    btn.addEventListener('click', function () {
      var url = btn.getAttribute('data-copy-page');
      if (!url) return;
      fetchPageText(url).then(copyText).then(function () {
        label.textContent = 'Copied \u2713';
        announce('Brand guidelines copied.');
        btn.classList.add('is-copied');
        clearTimeout(resetTimer);
        resetTimer = setTimeout(function () {
          label.textContent = original;
          btn.classList.remove('is-copied');
        }, 1800);
      }).catch(function (err) {
        console.error('Copy-for-LLM failed:', err);
        label.textContent = 'Copy failed';
        announce('Copy failed. Try View as Markdown instead.');
        clearTimeout(resetTimer);
        resetTimer = setTimeout(function () { label.textContent = original; }, 1800);
      });
    });
  });

  Array.prototype.forEach.call(document.querySelectorAll('[data-view-page]'), function (btn) {
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      var url = btn.getAttribute('data-view-page');
      if (!url) return;
      // Open a tab synchronously (avoids popup blocking), then point it at a
      // text/plain blob so the Markdown previews instead of downloading.
      var win = window.open('', '_blank');
      fetchPageText(url).then(function (text) {
        var blobUrl = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
        if (win) win.location = blobUrl; else window.location = blobUrl;
      }).catch(function (err) {
        console.error('View-as-Markdown failed:', err);
        if (win) win.location = url;
      });
    });
  });

  (function () {
    var links = Array.prototype.slice.call(document.querySelectorAll(".brand-toc-link"));
    if (!links.length || !("IntersectionObserver" in window)) { return; }
    var byId = {};
    links.forEach(function (l) { byId[l.getAttribute("href").slice(1)] = l; });
    function setActive(id) {
      links.forEach(function (l) { l.classList.remove("is-active"); l.removeAttribute("aria-current"); });
      var link = byId[id];
      if (link) { link.classList.add("is-active"); link.setAttribute("aria-current", "location"); }
    }
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { setActive(entry.target.id); }
      });
    }, { rootMargin: "-35% 0px -55% 0px" });
    Object.keys(byId).forEach(function (id) {
      var section = document.getElementById(id);
      if (section) { observer.observe(section); }
    });
  })();

  /* swatch copy */

  var brandToast = document.getElementById('brandToast');
  if (brandToast) {
    var toastTimer;
    var showToast = function (msg) {
      brandToast.textContent = msg;
      brandToast.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(function () { brandToast.classList.remove('show'); }, 1500);
    };
    var swatches = document.querySelectorAll('.brand-swatch');
    Array.prototype.forEach.call(swatches, function (el) {
      el.addEventListener('click', function () {
        var val = el.getAttribute('data-copy');
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(val).then(
            function () { showToast(val + ' copied'); },
            function () { showToast(val); }
          );
        } else {
          showToast(val);
        }
      });
    });
  }

  /* scroll top */

  var scrollTop = document.getElementById('scrollTop');
  if (scrollTop) {
    var threshold = 600;
    var ticking = false;
    var shown = null;
    function syncScrollTop() {
      var show = window.scrollY > threshold;
      // Only touch the DOM on an actual state change. Writing every frame
      // invalidates layout and forces a reflow on the next scrollY read.
      if (show !== shown) {
        shown = show;
        if (show) {
          scrollTop.removeAttribute('hidden');
        } else {
          scrollTop.setAttribute('hidden', '');
        }
      }
      ticking = false;
    }
    window.addEventListener('scroll', function () {
      if (!ticking) {
        window.requestAnimationFrame(syncScrollTop);
        ticking = true;
      }
    }, { passive: true });
    syncScrollTop();
  }

  /* form */

  var form = document.getElementById('applyForm');
  if (!form) return;

  var statusEl    = document.getElementById('formStatus');
  var statusMsgEl = document.getElementById('formStatusMsg');
  var submitBtn   = document.getElementById('formSubmit');
  var loadedAtEl  = document.getElementById('f-loaded-at');
  var WEBHOOK_URL = '/api/public/contact';
  var TIMEOUT_MS  = 30000;

  var REASONS = ['apply', 'question', 'events'];
  var phoneEl = document.getElementById('f-phone');
  var goalsEl = document.getElementById('f-goals');
  var smsEl = document.getElementById('f-sms-consent');

  function setRequired(el, on) {
    if (!el) return;
    if (on) {
      el.setAttribute('required', '');
      el.setAttribute('aria-required', 'true');
    } else {
      el.removeAttribute('required');
      el.setAttribute('aria-required', 'false');
      if (el.getAttribute('aria-invalid') === 'true') clearFieldError(el);
    }
  }

  function applyReason(reason) {
    if (REASONS.indexOf(reason) === -1) reason = 'apply';
    form.setAttribute('data-reason', reason);
    setRequired(phoneEl, reason === 'apply');
    setRequired(goalsEl, reason !== 'events');
    if (goalsEl) {
      if (reason === 'events') goalsEl.removeAttribute('minlength');
      else goalsEl.setAttribute('minlength', '10');
    }
    setRequired(smsEl, reason === 'events');
  }

  function currentReason() {
    var checked = form.querySelector('input[name="reason"]:checked');
    return checked ? checked.value : 'apply';
  }

  Array.prototype.forEach.call(form.querySelectorAll('input[name="reason"]'), function (r) {
    r.addEventListener('change', function () { applyReason(currentReason()); });
  });

  var intent = null;
  try { intent = new URLSearchParams(window.location.search).get('intent'); } catch (e) { intent = null; }
  if (intent && REASONS.indexOf(intent) !== -1) {
    var pick = document.getElementById('f-reason-' + intent);
    if (pick) pick.checked = true;
  }
  applyReason(currentReason());

  var formLoadedAt = Date.now();
  if (loadedAtEl) loadedAtEl.value = String(formLoadedAt);

  function successMessage(r) {
    if (r === 'apply') return 'Thanks. We\u2019ve got your application and will reply within one business day.';
    if (r === 'events') return 'Thanks. We\u2019ll email you when the next event is announced.';
    return 'Thanks. We\u2019ll reply within one business day.';
  }

  function setStatus(msg, kind) {
    if (!statusEl || !statusMsgEl) return;
    statusMsgEl.textContent = msg || '';
    statusEl.classList.remove('MuiAlert-standardError', 'MuiAlert-standardSuccess');
    if (kind === 'error') statusEl.classList.add('MuiAlert-standardError');
    if (kind === 'success') statusEl.classList.add('MuiAlert-standardSuccess');
  }

  function setLoading(on) {
    if (!submitBtn) return;
    submitBtn.disabled = !!on;
    submitBtn.classList.toggle('Mui-loading', !!on);
    submitBtn.setAttribute('aria-busy', on ? 'true' : 'false');
  }

  function errorTextFor(input) {
    return input && input.id ? document.getElementById(input.id + '-error') : null;
  }

  function clearFieldError(input) {
    input.setAttribute('aria-invalid', 'false');
    var field = input.closest('.MuiFormControl-root, .MuiFormControlLabel-root');
    if (field) field.classList.remove('Mui-error');
    var msg = errorTextFor(input);
    if (msg) {
      var span = msg.querySelector('span');
      if (span) span.textContent = '';
      msg.setAttribute('hidden', '');
    }
  }

  form.addEventListener('input', function (e) {
    var el = e.target;
    if (el && el.getAttribute && el.getAttribute('aria-invalid') === 'true') clearFieldError(el);
  });
  form.addEventListener('change', function (e) {
    var el = e.target;
    if (el && el.getAttribute && el.getAttribute('aria-invalid') === 'true') clearFieldError(el);
  });

  function clearErrors() {
    var bad = form.querySelectorAll('.Mui-error');
    for (var i = 0; i < bad.length; i++) {
      bad[i].classList.remove('Mui-error');
    }
    var invalid = form.querySelectorAll('[aria-invalid="true"]');
    for (var j = 0; j < invalid.length; j++) {
      clearFieldError(invalid[j]);
    }
  }

  function markError(input) {
    if (!input) return;
    var field = input.closest('.MuiFormControl-root, .MuiFormControlLabel-root');
    if (field) field.classList.add('Mui-error');
    input.setAttribute('aria-invalid', 'true');
    var msg = errorTextFor(input);
    var text = input.getAttribute('data-error');
    if (msg && text) {
      var span = msg.querySelector('span');
      if (span) span.textContent = text;
      msg.removeAttribute('hidden');
    }
  }

  function validate() {
    clearErrors();
    var ok = true;
    var inputs = form.querySelectorAll('input[required], textarea[required]');
    for (var i = 0; i < inputs.length; i++) {
      var el = inputs[i];
      var v = (el.value || '').trim();
      var min = parseInt(el.getAttribute('minlength') || '0', 10);
      if (!v || (min && v.length < min) || !el.checkValidity()) {
        markError(el);
        ok = false;
      }
    }
    var emailEl = form.querySelector('[name="email"]');
    if (emailEl && emailEl.value && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(emailEl.value)) {
      markError(emailEl);
      ok = false;
    }
    return ok;
  }

  function buildPayload() {
    var fd = new FormData(form);
    return {
      submitted_at: new Date().toISOString(),
      source: 'rewbihub.com / contact',
      loadedAt: Date.now() - formLoadedAt,
      firstName: (fd.get('firstName') || '').toString().trim(),
      lastName:  (fd.get('lastName')  || '').toString().trim(),
      email:     (fd.get('email')     || '').toString().trim().toLowerCase(),
      phone:     (fd.get('phone')     || '').toString().trim(),
      goals:     (fd.get('goals')     || '').toString().trim(),
      message:   (fd.get('message')   || '').toString().trim() || null,
      smsConsent: fd.get('smsConsent') === 'yes',
      reason: currentReason(),
      termsConsent: fd.get('termsConsent') === 'yes',
      termsVersion: parseInt(form.getAttribute('data-terms-version') || '0', 10) || null,
      privacyVersion: parseInt(form.getAttribute('data-privacy-version') || '0', 10) || null,
      hp: (fd.get('hp_x7f') || '').toString()
    };
  }

  function postWebhook(payload) {
    return new Promise(function (resolve, reject) {
      var ctrl = ('AbortController' in window) ? new AbortController() : null;
      var t = setTimeout(function () {
        if (ctrl) ctrl.abort();
        reject(new Error('Request timed out.'));
      }, TIMEOUT_MS);

      fetch(WEBHOOK_URL, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(payload),
        signal: ctrl ? ctrl.signal : undefined
      }).then(function (res) {
        clearTimeout(t);
        if (!res.ok) return reject(new Error('Server error ' + res.status));
        resolve(res);
      }).catch(function (err) {
        clearTimeout(t);
        if (err && err.name === 'AbortError') return;
        reject(err);
      });
    });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    setStatus('');

    if (!validate()) {
      var badCount = form.querySelectorAll('[aria-invalid="true"]').length;
      setStatus(badCount === 1 ? 'One field needs fixing. Details are under the field.' : badCount + ' fields need fixing. Details are under each field.', 'error');
      var firstBad = form.querySelector('[aria-invalid="true"]');
      if (firstBad && firstBad.focus) firstBad.focus();
      return;
    }

    var payload = buildPayload();

    if (payload.hp) {
      form.reset();
      applyReason(currentReason());
      setStatus(successMessage(payload.reason), 'success');
      return;
    }
    delete payload.hp;

    setLoading(true);
    setStatus('Sending\u2026');

    postWebhook(payload)
      .then(function () {
        form.reset();
        applyReason(currentReason());
        setStatus(successMessage(payload.reason), 'success');
      })
      .catch(function (err) {
        console.error('Contact form failed:', err);
        setStatus('We couldn\u2019t send your message. Your answers are still here, so please try again, or email info@rewbihub.com.', 'error');
      })
      .then(function () { setLoading(false); });
  });
})();
