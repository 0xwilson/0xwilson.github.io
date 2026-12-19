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

  // Home: category filter + featured post + client-side pagination
  var filter = document.getElementById('cat-filter');
  if (filter) {
    var PER_PAGE = 3;
    var chips = Array.prototype.slice.call(filter.querySelectorAll('.chip'));
    var catLinks = Array.prototype.slice.call(document.querySelectorAll('a[data-cat-link]'));
    var entries = Array.prototype.slice.call(document.querySelectorAll('.posts .post-entry'));
    var hero = document.getElementById('featured');
    var heroEntry = entries.filter(function (el) { return el.getAttribute('data-featured') === 'true'; })[0] || null;
    var pag = document.getElementById('pagination');
    var prevBtn = document.getElementById('page-prev');
    var nextBtn = document.getElementById('page-next');
    var status = document.getElementById('page-status');
    var emptyMsg = document.querySelector('.filter-empty');
    var state = { cat: '', page: 1 };

    var apply = function (cat, page, updateUrl) {
      cat = (cat || '').toLowerCase();
      page = Math.max(1, parseInt(page, 10) || 1);

      var list = entries.filter(function (el) {
        return !cat || (el.getAttribute('data-cat') || '').toLowerCase() === cat;
      });
      // On "all" the latest post is already shown as the hero, so the list skips it.
      var paged = (cat === '' && heroEntry) ? list.filter(function (el) { return el !== heroEntry; }) : list;

      var totalPages = Math.max(1, Math.ceil(paged.length / PER_PAGE));
      if (page > totalPages) page = totalPages;
      var showHero = !!hero && cat === '' && page === 1;

      entries.forEach(function (el) { el.hidden = true; });
      paged.slice((page - 1) * PER_PAGE, page * PER_PAGE).forEach(function (el) { el.hidden = false; });
      if (hero) hero.hidden = !showHero;

      chips.forEach(function (c) {
        var active = (c.getAttribute('data-cat') || '').toLowerCase() === cat;
        c.classList.toggle('is-active', active);
        if (active) c.setAttribute('aria-current', 'true');
        else c.removeAttribute('aria-current');
      });

      if (pag) {
        if (totalPages > 1) {
          pag.hidden = false;
          if (status) status.textContent = 'Page ' + page + ' / ' + totalPages;
          if (prevBtn) prevBtn.disabled = page <= 1;
          if (nextBtn) nextBtn.disabled = page >= totalPages;
        } else {
          pag.hidden = true;
        }
      }

      if (emptyMsg) emptyMsg.hidden = !(paged.length === 0 && !showHero);

      state.cat = cat;
      state.page = page;

      if (updateUrl && window.history && history.replaceState) {
        var url = new URL(window.location.href);
        if (cat) url.searchParams.set('cat', cat);
        else url.searchParams.delete('cat');
        if (page > 1) url.searchParams.set('page', String(page));
        else url.searchParams.delete('page');
        history.replaceState(null, '', url.toString());
      }
    };

    chips.forEach(function (c) {
      c.addEventListener('click', function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        apply(c.getAttribute('data-cat'), 1, true);
      });
    });

    catLinks.forEach(function (a) {
      a.addEventListener('click', function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        apply(a.getAttribute('data-cat-link'), 1, true);
      });
    });

    if (prevBtn) prevBtn.addEventListener('click', function () { apply(state.cat, state.page - 1, true); });
    if (nextBtn) nextBtn.addEventListener('click', function () { apply(state.cat, state.page + 1, true); });

    var params = new URLSearchParams(window.location.search);
    apply(params.get('cat') || '', params.get('page') || 1, false);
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
