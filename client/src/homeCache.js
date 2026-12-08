const initialDirty = () => ({ items: true, budgets: true });

let store = {
  userId: null,
  items: null,
  budgets: null,
  dirty: initialDirty(),
};

export function clearHomeCache() {
  store = {
    userId: null,
    items: null,
    budgets: null,
    dirty: initialDirty(),
  };
}

export function ensureHomeCacheUser(userId) {
  if (store.userId !== userId) {
    clearHomeCache();
    store.userId = userId;
  }
}

export function getHomeSnapshot(userId) {
  ensureHomeCacheUser(userId);
  const ready = store.items !== null && store.budgets !== null;
  if (!ready) return null;
  return {
    data: {
      items: store.items,
      budgets: store.budgets,
    },
    dirty: { ...store.dirty },
  };
}

export function patchHomeCache(userId, patch) {
  ensureHomeCacheUser(userId);
  if ("items" in patch) {
    store.items = patch.items;
    store.dirty.items = false;
  }
  if ("budgets" in patch) {
    store.budgets = patch.budgets;
    store.dirty.budgets = false;
  }
}

export function invalidateHomeScope(scope) {
  if (scope === "transactions") {
    store.dirty.items = true;
    store.dirty.budgets = true;
    return;
  }
  if (scope === "budgets") {
    store.dirty.budgets = true;
    return;
  }
  if (scope === "all") {
    store.dirty = initialDirty();
  }
}

export function scopeFromUrl(url = "") {
  if (url.startsWith("/transactions")) return "transactions";
  if (url.startsWith("/budgets") || url.startsWith("/teams")) return "budgets";
  return "";
}
