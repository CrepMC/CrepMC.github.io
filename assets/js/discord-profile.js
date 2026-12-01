const statusLabels = {
  online: 'Online',
  idle: 'Idle',
  dnd: 'Do not disturb',
  offline: 'Offline',
};
const activityLabels = ['Playing', 'Streaming', 'Listening to', 'Watching', '', 'Competing in'];

export function profileFromPresence(data, expectedId) {
  const user = data?.discord_user;
  if (user?.id !== expectedId || typeof user.username !== 'string') {
    throw new Error('Unexpected Discord profile');
  }

  const cdn = 'https://cdn.discordapp.com';
  let avatar;
  if (/^(?:a_)?[a-f\d]{32}$/i.test(user.avatar ?? '')) {
    const extension = user.avatar.startsWith('a_') ? 'gif' : 'webp';
    avatar = cdn + '/avatars/' + user.id + '/' + user.avatar + '.' + extension + '?size=256';
  } else if (user.avatar === null) {
    const index = user.discriminator && user.discriminator !== '0'
      ? Number(user.discriminator) % 5
      : Number((BigInt(user.id) >> 22n) % 6n);
    avatar = cdn + '/embed/avatars/' + index + '.png';
  }

  const activities = new Set();
  if (data.spotify?.song) {
    const track = [data.spotify.song, data.spotify.artist].filter(Boolean).join(' by ');
    activities.add('Listening to ' + track);
  }
  for (const item of Array.isArray(data.activities) ? data.activities : []) {
    if (item?.type === 4 && typeof item.state === 'string' && item.state.trim()) {
      activities.add(item.state.trim());
    } else if (typeof item?.name === 'string' && activityLabels[item.type]) {
      if (data.spotify?.song && item.type === 2 && item.name === 'Spotify') continue;
      activities.add(activityLabels[item.type] + ' ' + item.name);
    }
  }

  const status = Object.hasOwn(statusLabels, data.discord_status) ? data.discord_status : 'unknown';
  return {
    name: user.global_name || user.display_name || user.username,
    username: user.username,
    avatar,
    status,
    statusLabel: statusLabels[status] ?? 'Status unavailable',
    activities: [...activities].slice(0, 5).map((activity) => activity.slice(0, 170)),
  };
}

const panel = typeof document === 'undefined' ? null : document.querySelector('[data-discord-endpoint]');
if (panel) {
  const avatar = panel.querySelector('.avatar');
  const name = panel.querySelector('#profile-name');
  const handle = panel.querySelector('.profile-handle');
  const status = panel.querySelector('.discord-status');
  const statusText = status.querySelector('span:last-child');
  const activities = panel.querySelector('.discord-activities');
  let pending = false;

  function setStatus(value, label) {
    status.dataset.presence = value;
    statusText.textContent = label;
  }

  function showActivities(items, fallback) {
    const rows = (items.length ? items : [fallback]).map((item) => {
      const row = document.createElement('li');
      row.textContent = item;
      return row;
    });
    activities.replaceChildren(...rows);
  }

  function hideBrokenAvatar() {
    avatar.hidden = true;
  }

  avatar.addEventListener('error', hideBrokenAvatar);
  avatar.addEventListener('load', () => { avatar.hidden = false; });
  if (avatar.complete && !avatar.naturalWidth) hideBrokenAvatar();

  async function refreshProfile() {
    if (pending || document.hidden) return;

    pending = true;
    const signal = AbortSignal.timeout(8000);
    try {
      const response = await fetch(panel.dataset.discordEndpoint, { signal, cache: 'no-store' });
      if (!response.ok) throw new Error('Discord presence unavailable');
      const payload = await response.json();
      const profile = profileFromPresence(payload.data, panel.dataset.discordId);

      name.textContent = profile.name;
      handle.textContent = '@' + profile.username;
      if (profile.avatar && avatar.src !== profile.avatar) avatar.src = profile.avatar;
      setStatus(profile.status, profile.statusLabel);
      showActivities(profile.activities, 'No public activity');
    } catch {
      setStatus('unknown', 'Status unavailable');
      showActivities([], 'Activity unavailable');
    } finally {
      pending = false;
    }
  }

  document.addEventListener('visibilitychange', refreshProfile);
  setInterval(refreshProfile, 30000);
  refreshProfile();
}
