import { POSTS } from './blog-posts.js';

(() => {
  'use strict';

  /* ==================== PHẦN TỬ VÀ TRẠNG THÁI ==================== */

  const $ = selector => document.querySelector(selector);

  const list = $('#posts');
  const reader = $('#reader');
  const article = $('#article');
  const search = $('#search');
  const count = $('#count');
  const empty = $('#empty');

  const SAVED_KEY = 'crepmc-blog-bookmarks-v1';
  const THEME_KEY = 'crepmc-blog-theme-v1';

  let filter = 'all';
  let current = null;
  let toastTimer;

  /* ==================== LƯU TRỮ ==================== */

  function readStorage(key) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  function writeStorage(key, value) {
    try {
      localStorage.setItem(key, value);
      return true;
    } catch {
      return false;
    }
  }

  function initialSaved() {
    try {
      const value = JSON.parse(readStorage(SAVED_KEY) || '[]');

      return new Set(
        Array.isArray(value)
          ? value.filter(slug =>
              POSTS.some(post => post.slug === slug)
            )
          : []
      );
    } catch {
      return new Set();
    }
  }

  const saved = initialSaved();

  /* ==================== HÀM HỖ TRỢ ==================== */

  const escapeHTML = value =>
    String(value).replace(/[&<>"']/g, character => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[character]));

  const normalise = value =>
    value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .toLowerCase();

  function minutes(post) {
    const node = document.createElement('div');
    node.innerHTML = post.body;

    const words = node.textContent
      .trim()
      .split(/\s+/)
      .length;

    return Math.max(1, Math.ceil(words / 220));
  }

  function toast(message) {
    clearTimeout(toastTimer);

    const node = $('#toast');

    // Đặt thông báo vào dialog khi đang đọc để nó luôn hiện được.
    (reader.open ? reader : document.body).append(node);

    node.textContent = message;
    node.classList.add('show');

    toastTimer = setTimeout(() => {
      node.classList.remove('show');
    }, 3200);
  }

  /* ==================== MINH HỌA BẰNG CSS ==================== */

  function cover(post) {
    if (post.cover === 'game') {
      return `
        <div class="pixel-face">
          ${'<span></span>'.repeat(25)}
        </div>

        <span class="cover-label">
          G A M E B O T / A WORK IN PROGRESS
        </span>
      `;
    }

    if (post.cover === 'code') {
      return `
        <div class="code-window">
          <div class="window-dots">● ● ●</div>

          <code>
            <b>const</b> idea = {<br />
            &nbsp; build: <b>"something useful"</b>,<br />
            &nbsp; status: <b>"learning"</b><br />
            };
          </code>
        </div>
      `;
    }

    return `
      <div class="paper">
        <small>NOTE TO SELF / 001</small>
        <p>Chưa rõ.<br />Cứ ghi lại đã.</p>
      </div>
    `;
  }

  /* ==================== DANH SÁCH BÀI ==================== */

  function render() {
    const query = normalise(search.value.trim());

    const matches = POSTS.filter(post => {
      const matchesFilter =
        filter === 'all' ||
        (
          filter === 'saved'
            ? saved.has(post.slug)
            : post.category === filter
        );

      const searchable = normalise(
        `${post.title} ${post.excerpt} ${post.label} ` +
        post.body.replace(/<[^>]*>/g, ' ')
      );

      return matchesFilter && searchable.includes(query);
    });

    count.textContent =
      `${String(matches.length).padStart(2, '0')} / ` +
      `${String(POSTS.length).padStart(2, '0')} BÀI VIẾT`;

    empty.hidden = matches.length > 0;

    $('#empty-text').textContent =
      filter === 'saved' && !saved.size
        ? 'Nhấn “Lưu bài” ở một bài viết để tìm lại tại đây, trên trình duyệt này.'
        : 'Thử đổi từ khóa hoặc chủ đề nhé.';

    list.innerHTML = matches.map(post => {
      const isSaved = saved.has(post.slug);

      return `
        <article class="post">
          <div
            class="cover cover-${post.cover}"
            aria-hidden="true"
          >
            ${cover(post)}
          </div>

          <div class="post-body">
            <div class="post-meta">
              <span>${escapeHTML(post.label)}</span>
              <span>${minutes(post)} PHÚT ĐỌC · BẢN NHÁP</span>
            </div>

            <h3>
              <a href="#bai/${post.slug}">
                ${escapeHTML(post.title)}
              </a>
            </h3>

            <p class="excerpt">
              ${escapeHTML(post.excerpt)}
            </p>

            <div class="post-bottom">
              <a class="read-link" href="#bai/${post.slug}">
                Mở trang viết
                <span aria-hidden="true">↗</span>
              </a>

              <button
                class="save"
                type="button"
                data-save="${post.slug}"
                aria-pressed="${isSaved}"
                aria-label="${isSaved ? 'Bỏ lưu' : 'Lưu'}: ${escapeHTML(post.title)}"
              >
                ${isSaved ? '✓ Đã lưu' : '+ Lưu bài'}
              </button>
            </div>
          </div>
        </article>
      `;
    }).join('');
  }

  /* ==================== LƯU BÀI ==================== */

  function syncSaved() {
    document.querySelectorAll('[data-save]').forEach(button => {
      const isSaved = saved.has(button.dataset.save);
      const post = POSTS.find(
        item => item.slug === button.dataset.save
      );

      button.setAttribute('aria-pressed', String(isSaved));

      button.setAttribute(
        'aria-label',
        `${isSaved ? 'Bỏ lưu' : 'Lưu'}: ${post.title}`
      );

      button.textContent = isSaved
        ? '✓ Đã lưu'
        : '+ Lưu bài';
    });

    if (current) {
      const isSaved = saved.has(current.slug);

      $('#save-reader').textContent = isSaved
        ? '✓ Đã lưu · Bỏ lưu'
        : '+ Lưu bài';

      $('#save-reader').setAttribute(
        'aria-pressed',
        String(isSaved)
      );
    }
  }

  function toggleSave(slug) {
    if (!POSTS.some(post => post.slug === slug)) return;

    saved.has(slug)
      ? saved.delete(slug)
      : saved.add(slug);

    const persisted = writeStorage(
      SAVED_KEY,
      JSON.stringify([...saved])
    );

    if (filter === 'saved') {
      render();

      if (!reader.open) {
        const nextFocus =
          list.querySelector('[data-save]') ||
          $('[data-filter="saved"]');

        nextFocus.focus();
      }
    }

    syncSaved();

    if (!persisted) {
      toast(
        'Chỉ lưu trong phiên này vì trình duyệt đang chặn lưu trữ.'
      );
    } else {
      toast(
        saved.has(slug)
          ? 'Đã lưu trên trình duyệt này.'
          : 'Đã bỏ lưu bài viết.'
      );
    }
  }

  /* ==================== ĐỌC BÀI ==================== */

  function updateProgress() {
    const max = reader.scrollHeight - reader.clientHeight;

    const progress = max > 0
      ? Math.min(1, reader.scrollTop / max)
      : 1;

    $('#reading-progress').style.transform =
      `scaleX(${progress})`;
  }

  function openPost(post) {
    current = post;

    article.innerHTML = `
      <div class="post-meta">
        <span>${escapeHTML(post.label)}</span>
        <span>${minutes(post)} PHÚT ĐỌC</span>
      </div>

      <h1 class="article-title" id="article-title">
        ${escapeHTML(post.title)}
      </h1>

      <p class="article-summary">
        ${escapeHTML(post.excerpt)}
      </p>

      <div class="article-author">
        Góc viết của Phạm Đức Nhân / CrepMC<br />
        Bản nháp gợi ý · Chưa phải bài do Nhân tự viết
      </div>

      <div class="article-content">
        ${post.body}
      </div>

      <p class="article-end">
        Bạn vừa đọc hết một trang.
        Cảm ơn đã ghé góc nhỏ này.
      </p>
    `;

    $('#toc').replaceChildren();

    article.querySelectorAll('h2').forEach((heading, index) => {
      heading.id = `section-${index}`;

      const link = document.createElement('a');

      link.href = `#section-${index}`;
      link.textContent = heading.textContent;

      link.addEventListener('click', event => {
        event.preventDefault();

        const reduceMotion = matchMedia(
          '(prefers-reduced-motion: reduce)'
        ).matches;

        heading.scrollIntoView({
          behavior: reduceMotion ? 'instant' : 'smooth',
          block: 'start'
        });
      });

      $('#toc').append(link);
    });

    if (!reader.open) {
      reader.showModal();
    }

    document.body.classList.add('reading');

    reader.scrollTop = 0;

    syncSaved();
    updateProgress();
  }

  function route() {
    if (location.hash.startsWith('#bai/')) {
      const post = POSTS.find(
        item => `#bai/${item.slug}` === location.hash
      );

      if (post) {
        openPost(post);
        return;
      }

      toast('Liên kết bài viết này chưa có nội dung.');
    }

    if (reader.open) {
      reader.close();
    }
  }

  function closeReader() {
    reader.close();

    if (location.hash.startsWith('#bai/')) {
      history.replaceState(
        null,
        '',
        `${location.pathname}${location.search}#bai-viet`
      );
    }

    document.body.classList.remove('reading');
    current = null;
  }

  /* ==================== GIAO DIỆN SÁNG / TỐI ==================== */

  function setTheme(theme) {
    document.documentElement.dataset.theme = theme;

    $('#theme').setAttribute(
      'aria-label',
      theme === 'dark'
        ? 'Bật giao diện sáng'
        : 'Bật giao diện tối'
    );

    document.querySelector(
      'meta[name="theme-color"]'
    ).content = theme === 'dark'
      ? '#141718'
      : '#f1eee5';
  }

  setTheme(
    readStorage(THEME_KEY) === 'light'
      ? 'light'
      : 'dark'
  );

  $('#theme').addEventListener('click', () => {
    const next =
      document.documentElement.dataset.theme === 'dark'
        ? 'light'
        : 'dark';

    setTheme(next);
    writeStorage(THEME_KEY, next);
  });

  /* ==================== SỰ KIỆN ==================== */

  $('.filters').addEventListener('click', event => {
    const button = event.target.closest('[data-filter]');

    if (!button) return;

    filter = button.dataset.filter;

    document.querySelectorAll('[data-filter]').forEach(item => {
      item.classList.toggle('selected', item === button);

      item.setAttribute(
        'aria-pressed',
        String(item === button)
      );
    });

    render();
  });

  search.addEventListener('input', render);

  $('#reset').addEventListener('click', () => {
    search.value = '';
    $('[data-filter="all"]').click();
    search.focus();
  });

  list.addEventListener('click', event => {
    const button = event.target.closest('[data-save]');

    if (button) {
      toggleSave(button.dataset.save);
    }
  });

  $('#save-reader').addEventListener('click', () => {
    if (current) {
      toggleSave(current.slug);
    }
  });

  $('#close-reader').addEventListener(
    'click',
    closeReader
  );

  reader.addEventListener('cancel', event => {
    event.preventDefault();
    closeReader();
  });

  reader.addEventListener('close', () => {
    document.body.classList.remove('reading');
    current = null;
  });

  reader.addEventListener(
    'scroll',
    updateProgress,
    { passive: true }
  );

  window.addEventListener('resize', updateProgress);
  window.addEventListener('hashchange', route);

  $('#back-top').addEventListener('click', event => {
    event.preventDefault();

    const reduceMotion = matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    window.scrollTo({
      top: 0,
      behavior: reduceMotion ? 'instant' : 'smooth'
    });
  });

  $('#share').addEventListener('click', async () => {
    const url = location.href;

    try {
      await navigator.clipboard.writeText(url);
      toast('Đã sao chép liên kết bài viết.');
    } catch {
      window.prompt('Sao chép liên kết bài viết:', url);
    }
  });

  /* ==================== KHỞI TẠO ==================== */

  render();
  route();
})();
