// Guided tour memory on this device: whether the welcome card was answered,
// and which chapters were finished. Per signed-in user. Never sent anywhere.

const PREFIX = 'FINROUTE_TOUR_';

function key(userKey) {
  return `${PREFIX}${encodeURIComponent(String(userKey || 'guest').trim().toLowerCase())}`;
}

function read(userKey) {
  try {
    const raw = JSON.parse(localStorage.getItem(key(userKey)) || '{}');
    return {
      welcomed: Boolean(raw.welcomed),
      done: Array.isArray(raw.done) ? raw.done.filter(x => typeof x === 'string') : [],
    };
  } catch {
    return { welcomed: false, done: [] };
  }
}

function write(userKey, value) {
  try {
    localStorage.setItem(key(userKey), JSON.stringify(value));
  } catch {
    // Storage full or blocked: the tour still works, it just won't remember.
  }
}

export function getTourProgress(userKey) {
  return read(userKey);
}

export function markTourWelcomed(userKey) {
  const p = read(userKey);
  write(userKey, { ...p, welcomed: true });
}

export function markChaptersDone(userKey, chapterIds) {
  const p = read(userKey);
  const done = Array.from(new Set([...p.done, ...chapterIds]));
  write(userKey, { ...p, welcomed: true, done });
}
