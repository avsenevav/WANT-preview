(function exposeWantState(globalScope) {
  const STORAGE_KEY = 'want-v4';
  const HOME_VIEWS = new Set(['day', 'city', 'night', 'mountain', 'sea']);

  const initialState = () => ({
    balance: 10000000,
    orders: [],
    premium: [],
    fast: [],
    cart: [],
    owned: [],
    seen: [],
    history: [],
    installed: {},
    carInstalled: {},
    carRims: {},
    vehiclePaint: {},
    vehicleExhaust: {},
    furniture: {},
    homeView: 'day',
    testCredits: [],
  });

  const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
  const ids = (value, validIds) => Array.isArray(value)
    ? [...new Set(value.filter(id => Number.isInteger(id) && (!validIds || validIds.has(id))))]
    : [];
  const record = value => isRecord(value) ? { ...value } : {};

  function normalizeOrder(value, validIds) {
    if (!isRecord(value) || !Number.isInteger(value.id)) return null;
    if (validIds && !validIds.has(value.id)) return null;
    if (!Number.isFinite(value.start) || !Number.isFinite(value.end)) return null;
    return {
      ...value,
      id: value.id,
      start: value.start,
      end: value.end,
      premium: value.premium === true,
    };
  }

  function normalizeState(value, validIds) {
    const base = initialState();
    if (!isRecord(value)) return base;

    const normalized = {
      ...value,
      ...base,
      balance: Number.isFinite(value.balance) ? value.balance : base.balance,
      orders: Array.isArray(value.orders)
        ? value.orders.map(order => normalizeOrder(order, validIds)).filter(Boolean)
        : [],
      premium: ids(value.premium, validIds),
      fast: ids(value.fast, validIds),
      cart: ids(value.cart, validIds),
      owned: ids(value.owned, validIds),
      seen: ids(value.seen, validIds),
      history: ids(value.history, validIds),
      installed: record(value.installed),
      carInstalled: record(value.carInstalled),
      carRims: record(value.carRims),
      vehiclePaint: record(value.vehiclePaint),
      vehicleExhaust: record(value.vehicleExhaust),
      furniture: record(value.furniture),
      homeView: HOME_VIEWS.has(value.homeView) ? value.homeView : base.homeView,
      testCredits: Array.isArray(value.testCredits)
        ? [...new Set(value.testCredits.filter(id => typeof id === 'string' && id.length > 0))]
        : [],
    };

    if (Number.isInteger(value.day)) normalized.day = value.day;
    else delete normalized.day;

    const cartIds = new Set(normalized.cart);
    normalized.fast = normalized.fast.filter(id => cartIds.has(id));
    const instantIds = new Set(normalized.fast);
    normalized.premium = normalized.premium.filter(id => cartIds.has(id) && !instantIds.has(id));

    return normalized;
  }

  function loadState(storage, validIds) {
    try {
      const saved = storage.getItem(STORAGE_KEY);
      return saved === null ? initialState() : normalizeState(JSON.parse(saved), validIds);
    } catch (error) {
      return initialState();
    }
  }

  function applyOneTimeCredit(value, creditId, amount) {
    const state = isRecord(value) ? value : initialState();
    const credits = Array.isArray(state.testCredits)
      ? [...new Set(state.testCredits.filter(id => typeof id === 'string' && id.length > 0))]
      : [];
    if (typeof creditId !== 'string' || !creditId || !Number.isFinite(amount) || amount <= 0 || credits.includes(creditId)) {
      return { state, applied: false };
    }
    return {
      state: {
        ...state,
        balance: (Number.isFinite(state.balance) ? state.balance : 0) + amount,
        testCredits: [...credits, creditId],
      },
      applied: true,
    };
  }

  const api = { STORAGE_KEY, initialState, normalizeState, loadState, applyOneTimeCredit };
  globalScope.WantState = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
