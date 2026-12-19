(function () {
  var root = document.documentElement;

  // Theme toggle
  var themeBtn = document.getElementById('theme-toggle');
  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      root.dataset.theme = next;
      try { localStorage.setItem('theme', next); } catch (e) {}
    });
  }

  // Mobile menu
  var nav = document.getElementById('site-nav');
  var menuBtn = document.getElementById('menu-toggle');
  if (nav && menuBtn) {
    var setMenu = function (open) {
      nav.classList.toggle('is-open', open);
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    menuBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      setMenu(!nav.classList.contains('is-open'));
    });
    document.addEventListener('click', function (e) {
      if (nav.classList.contains('is-open') && !nav.contains(e.target)) setMenu(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') setMenu(false);
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 720) setMenu(false);
    });
  }

  // Home category filter
  var filter = document.getElementById('cat-filter');
  if (filter) {
    var chips = Array.prototype.slice.call(filter.querySelectorAll('.chip'));
    var entries = Array.prototype.slice.call(document.querySelectorAll('.posts .post-entry'));
    var emptyMsg = document.querySelector('.filter-empty');

    var apply = function (cat, updateUrl) {
      cat = (cat || '').toLowerCase();
      var visible = 0;
      entries.forEach(function (el) {
        var show = !cat || (el.getAttribute('data-cat') || '').toLowerCase() === cat;
        el.hidden = !show;
        if (show) visible++;
      });
      chips.forEach(function (c) {
        var active = (c.getAttribute('data-cat') || '').toLowerCase() === cat;
        c.classList.toggle('is-active', active);
        if (active) c.setAttribute('aria-current', 'true');
        else c.removeAttribute('aria-current');
      });
      if (emptyMsg) emptyMsg.hidden = visible !== 0;
      if (updateUrl && window.history && history.replaceState) {
        var url = new URL(window.location.href);
        if (cat) url.searchParams.set('cat', cat);
        else url.searchParams.delete('cat');
        history.replaceState(null, '', url.toString());
      }
    };

    chips.forEach(function (c) {
      c.addEventListener('click', function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        apply(c.getAttribute('data-cat'), true);
      });
    });

    var initial = new URLSearchParams(window.location.search).get('cat');
    if (initial) apply(initial, false);
  }

  // Reading progress bar (single post)
  var bar = document.getElementById('reading-progress');
  if (bar) {
    var update = function () {
      var doc = document.documentElement;
      var max = doc.scrollHeight - window.innerHeight;
      var pct = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      bar.style.transform = 'scaleX(' + pct + ')';
    };
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  }
})();
