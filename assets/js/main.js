(() => {
  'use strict';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const header = document.querySelector('[data-header]');
  const menuButton = document.querySelector('.menu-toggle');
  const navigation = document.querySelector('[data-navigation]');
  const yearEl = document.querySelector('[data-current-year]');

  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  const updateHeader = () => {
    header?.classList.toggle('is-scrolled', window.scrollY > 8);
  };
  updateHeader();
  window.addEventListener('scroll', updateHeader, { passive: true });

  const closeMenu = ({ returnFocus = false } = {}) => {
    if (!menuButton || !navigation) return;
    const wasOpen = menuButton.getAttribute('aria-expanded') === 'true';
    menuButton.setAttribute('aria-expanded', 'false');
    navigation.classList.remove('is-open');
    if (returnFocus && wasOpen) menuButton.focus();
  };

  if (menuButton && navigation) {
    menuButton.addEventListener('click', () => {
      const isOpen = menuButton.getAttribute('aria-expanded') === 'true';
      menuButton.setAttribute('aria-expanded', String(!isOpen));
      navigation.classList.toggle('is-open', !isOpen);
    });

    navigation.addEventListener('click', event => {
      if (event.target.closest('a, button')) closeMenu();
    });

    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') closeMenu({ returnFocus: true });
    });

    window.matchMedia('(min-width: 48rem)').addEventListener('change', event => {
      if (event.matches) closeMenu();
    });
  }

  // Smooth scrolling
  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', event => {
      const selector = link.getAttribute('href');
      if (!selector || selector === '#') return;
      const target = document.querySelector(selector);
      if (!target) return;
      event.preventDefault();
      closeMenu();
      target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      history.pushState(null, '', selector);
    });
  });

  // Active nav highlight
  const navLinks = [...document.querySelectorAll('.primary-nav a[href^="#"]')];
  const sections = [...document.querySelectorAll('main > section[id]')];
  if ('IntersectionObserver' in window && navLinks.length && sections.length) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        navLinks.forEach(link => link.removeAttribute('aria-current'));
        document.querySelector(`.primary-nav a[href="#${entry.target.id}"]`)?.setAttribute('aria-current', 'true');
      });
    }, { rootMargin: '-25% 0px -65% 0px' });

    sections.forEach(section => observer.observe(section));
  }

  // Audio player chapter seek & episode loader
  const audio = document.querySelector('#podcast-audio');
  const playerTitle = document.querySelector('#player-episode-title');
  const playerMeta = document.querySelector('#player-episode-meta');
  const playerStatus = document.querySelector('#player-status');

  document.querySelectorAll('[data-seek]').forEach(button => {
    button.addEventListener('click', () => {
      const seconds = Number(button.dataset.seek || 0);
      const label = button.textContent?.trim() || 'Chapter';
      if (audio) {
        try {
          const maxTime = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : seconds;
          audio.currentTime = Math.min(seconds, maxTime);
        } catch (_) {
          // Ignore seek errors before metadata load
        }
      }
      if (playerStatus) {
        playerStatus.textContent = `Selected chapter: ${label}.`;
      }
    });
  });

  document.querySelectorAll('[data-load-episode]').forEach(button => {
    button.addEventListener('click', () => {
      const title = button.dataset.episodeTitle || 'Episode';
      const meta = button.dataset.episodeMeta || '';
      if (playerTitle) playerTitle.textContent = title;
      if (playerMeta && meta) playerMeta.textContent = meta;
      if (playerStatus) {
        playerStatus.textContent = `Loaded into player: ${title}.`;
      }
      document.querySelector('#latest')?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    });
  });

  // Episode search & filter
  const searchInput = document.querySelector('#episode-search');
  const filterButtons = [...document.querySelectorAll('[data-episode-filter]')];
  const episodes = [...document.querySelectorAll('.episode-row')];
  const filterStatus = document.querySelector('#episode-filter-status');
  const emptyState = document.querySelector('#episodes-empty');

  if (episodes.length && (searchInput || filterButtons.length)) {
    let activeFilter = 'all';
    let announceTimer = null;

    const applyFilters = () => {
      const query = (searchInput?.value || '').trim().toLowerCase();
      let visibleCount = 0;

      episodes.forEach(row => {
        const tags = (row.dataset.tags || '').toLowerCase().split(/\s+/);
        const text = (row.textContent || '').toLowerCase();
        const matchesTag = activeFilter === 'all' || tags.includes(activeFilter);
        const matchesQuery = !query || text.includes(query);
        const visible = matchesTag && matchesQuery;
        row.hidden = !visible;
        if (visible) visibleCount += 1;
      });

      if (emptyState) emptyState.hidden = visibleCount > 0;
      if (filterStatus) {
        window.clearTimeout(announceTimer);
        announceTimer = window.setTimeout(() => {
          filterStatus.textContent = `Showing ${visibleCount} of ${episodes.length} episodes.`;
        }, 120);
      }
    };

    searchInput?.addEventListener('input', applyFilters);

    filterButtons.forEach(button => {
      button.addEventListener('click', () => {
        activeFilter = button.dataset.episodeFilter || 'all';
        filterButtons.forEach(btn => btn.setAttribute('aria-pressed', String(btn === button)));
        applyFilters();
      });
    });
  }

  // Copy RSS feed URL
  const copyRssBtn = document.querySelector('[data-copy-rss]');
  const rssStatus = document.querySelector('#rss-status');
  if (copyRssBtn && rssStatus) {
    copyRssBtn.addEventListener('click', () => {
      const rssUrl = new URL('rss.xml', window.location.href).href;
      if (!navigator.clipboard) {
        rssStatus.textContent = `RSS URL: ${rssUrl}`;
        return;
      }
      navigator.clipboard.writeText(rssUrl).then(() => {
        rssStatus.textContent = `RSS feed URL copied: ${rssUrl}`;
      }).catch(() => {
        rssStatus.textContent = `Copy manually: ${rssUrl}`;
      });
    });
  }
})();
