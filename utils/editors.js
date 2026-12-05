const TTL_MS = 45000;

const records = new Map();

function keyOf(resource, id) {
  return `${resource}:${id}`;
}

function activeEditors(key) {
  const editors = records.get(key);
  if (!editors) {
    return null;
  }
  const now = Date.now();
  for (const [userId, expiresAt] of editors) {
    if (expiresAt <= now) {
      editors.delete(userId);
    }
  }
  if (editors.size === 0) {
    records.delete(key);
    return null;
  }
  return editors;
}

function touch(resource, id, userId) {
  const key = keyOf(resource, id);
  const editors = activeEditors(key) ?? new Map();
  editors.set(userId, Date.now() + TTL_MS);
  records.set(key, editors);
}

function release(resource, id, userId) {
  const editors = activeEditors(keyOf(resource, id));
  if (editors) {
    editors.delete(userId);
  }
}

function others(resource, id, userId) {
  const editors = activeEditors(keyOf(resource, id));
  if (!editors) {
    return [];
  }
  return [...editors.keys()].filter((editor) => editor !== userId).sort((a, b) => a - b);
}

function clear(resource, id) {
  records.delete(keyOf(resource, id));
}

module.exports = { touch, release, others, clear };
