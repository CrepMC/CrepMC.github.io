const dialog = document.getElementById('intro-dialog');
const video = document.getElementById('intro-video');
const loader = document.getElementById('intro-loader');
const fade = document.getElementById('intro-fade');
const skip = document.getElementById('intro-skip');
const progress = document.getElementById('intro-progress');
const percent = document.getElementById('intro-percent');
const introKey = 'crepmc-intro-seen-v1';

function introSeen() {
  try {
    return sessionStorage.getItem(introKey) === 'yes';
  } catch {
    return false;
  }
}

function showProgress(value) {
  progress.value = value;
  percent.textContent = value + '%';
}

async function downloadVideo(signal) {
  const response = await fetch(video.dataset.src, { signal });
  if (!response.ok) throw new Error('Intro unavailable');

  const total = Number(response.headers.get('content-length'));
  const reader = response.body?.getReader();
  if (!reader) return response.blob();

  const chunks = [];
  let received = 0;
  if (total > 0) showProgress(0);
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      received += value.byteLength;
      if (total > 0) showProgress(Math.min(99, Math.floor(received / total * 100)));
    }
  } finally {
    reader.releaseLock();
  }
  return new Blob(chunks, { type: response.headers.get('content-type') || 'video/mp4' });
}

function waitForFirstFrame(signal) {
  if (video.readyState >= 2) return Promise.resolve();
  if (signal.aborted) return Promise.reject(signal.reason);

  return new Promise((resolve, reject) => {
    const abort = () => reject(signal.reason);
    video.addEventListener('loadeddata', () => {
      signal.removeEventListener('abort', abort);
      resolve();
    }, { once: true, signal });
    signal.addEventListener('abort', abort, { once: true });
  });
}

async function playIntro() {
  if (!dialog?.showModal || introSeen() || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const controller = new AbortController();
  const { signal } = controller;
  let objectUrl;
  let skipTimer;
  let loadTimer;
  let playbackTimer;

  function dismiss() {
    if (signal.aborted) return;

    controller.abort();
    clearTimeout(skipTimer);
    clearTimeout(loadTimer);
    clearTimeout(playbackTimer);
    if (dialog.open) dialog.close();
    video.pause();
    video.removeAttribute('src');
    video.load();
    if (objectUrl) URL.revokeObjectURL(objectUrl);

    try {
      sessionStorage.setItem(introKey, 'yes');
    } catch {
      // Storage is optional.
    }
  }

  try {
    skip.addEventListener('click', dismiss, { signal });
    dialog.addEventListener('cancel', (event) => {
      event.preventDefault();
      dismiss();
    }, { signal });
    video.addEventListener('error', dismiss, { signal });
    video.addEventListener('ended', () => {
      // Place the white cover before closing the dialog in the same frame.
      fade.addEventListener('animationend', () => { fade.hidden = true; }, { once: true });
      fade.hidden = false;
      dismiss();
    }, { once: true, signal });
    window.addEventListener('pagehide', dismiss, { signal });

    dialog.showModal();
    skipTimer = setTimeout(() => {
      skip.disabled = false;
      skip.classList.add('is-available');
    }, 5000);
    loadTimer = setTimeout(dismiss, 30000);

    const blob = await downloadVideo(signal);
    if (signal.aborted) return;
    showProgress(100);
    objectUrl = URL.createObjectURL(blob);
    video.preload = 'auto';
    video.src = objectUrl;
    await waitForFirstFrame(signal);
    if (signal.aborted) return;

    clearTimeout(loadTimer);
    const playbackLimit = Number.isFinite(video.duration) ? 3000 + video.duration * 1000 : 20000;
    playbackTimer = setTimeout(dismiss, Math.min(playbackLimit, 30000));
    video.hidden = false;
    await video.play();
    if (signal.aborted) return;

    clearTimeout(skipTimer);
    loader.hidden = true;
  } catch {
    dismiss();
  }
}

playIntro();
