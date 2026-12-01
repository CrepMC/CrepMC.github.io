(() => {
  const avatar = document.querySelector('.avatar');
  const showAvatarFallback = () => { avatar.hidden = true; };
  avatar?.addEventListener('error', showAvatarFallback, { once: true });
  if (avatar?.complete && !avatar.naturalWidth) showAvatarFallback();

  const dialog = document.getElementById('intro-dialog');
  const video = document.getElementById('intro-video');
  const loader = document.getElementById('intro-loader');
  const skip = document.getElementById('intro-skip');
  const introKey = 'crepmc-intro-seen-v1';

  function introSeen() {
    try {
      return sessionStorage.getItem(introKey) === 'yes';
    } catch {
      return false;
    }
  }

  function waitForFrame(signal) {
    if (video.readyState >= 2) return Promise.resolve();
    if (signal.aborted) return Promise.reject(signal.reason);

    return new Promise((resolve, reject) => {
      const onAbort = () => reject(signal.reason);
      video.addEventListener('loadeddata', () => {
        signal.removeEventListener('abort', onAbort);
        resolve();
      }, { once: true, signal });
      signal.addEventListener('abort', onAbort, { once: true });
    });
  }

  async function playIntro() {
    if (!dialog.showModal || introSeen() || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const controller = new AbortController();
    const { signal } = controller;
    let objectUrl;
    let loadTimer;
    let playbackTimer;

    function dismiss() {
      if (signal.aborted) return;

      controller.abort();
      clearTimeout(loadTimer);
      clearTimeout(playbackTimer);

      // Reveal the page before cleaning up the browser's media player.
      if (dialog.open) dialog.close();
      video.pause();
      video.removeAttribute('src');
      video.load();
      if (objectUrl) URL.revokeObjectURL(objectUrl);

      try {
        sessionStorage.setItem(introKey, 'yes');
      } catch {
        // The page remains usable when browser storage is blocked.
      }
    }

    try {
      skip.addEventListener('click', dismiss, { signal });
      dialog.addEventListener('cancel', (event) => {
        event.preventDefault();
        dismiss();
      }, { signal });
      video.addEventListener('error', dismiss, { signal });
      video.addEventListener('ended', dismiss, { signal });
      window.addEventListener('pagehide', dismiss, { signal });
      loadTimer = setTimeout(dismiss, 6000);

      dialog.showModal();
      const response = await fetch(video.dataset.src, { signal });
      if (!response.ok) throw new Error('Intro unavailable');

      const blob = await response.blob();
      if (signal.aborted) return;
      objectUrl = URL.createObjectURL(blob);
      video.preload = 'auto';
      video.src = objectUrl;
      await waitForFrame(signal);
      if (signal.aborted) return;

      clearTimeout(loadTimer);
      const playbackLimit = Number.isFinite(video.duration) ? 3000 + video.duration * 1000 : 20000;
      playbackTimer = setTimeout(dismiss, Math.min(playbackLimit, 30000));
      video.hidden = false;
      await video.play();
      if (!signal.aborted) loader.hidden = true;
    } catch {
      dismiss();
    }
  }

  playIntro();
})();
