(function exposeWantScenes(globalScope) {
  const HOME_VIEWS = ['day', 'city', 'mountain', 'sea', 'night'];

  const ROOM_SCHEMAS = {
    living: {
      label: 'Зал',
      composition: 'background-foreground',
      views: HOME_VIEWS,
      slots: [
        { key: 'armchair', label: 'Кресло', productIds: [1] },
        { key: 'coffee-table', label: 'Журнальный столик', productIds: [5] },
        { key: 'chandelier', label: 'Люстра', productIds: [4] },
        { key: 'table-lamp', label: 'Настольный светильник', productIds: [0] },
        { key: 'decor', label: 'Декор', productIds: [9] },
      ],
    },
    bed: {
      label: 'Спальня',
      composition: 'background-foreground',
      views: HOME_VIEWS,
      slots: [
        { key: 'bed', label: 'Кровать', productIds: [47] },
        { key: 'floor-lamp', label: 'Торшер', productIds: [48] },
        { key: 'decor', label: 'Декор', productIds: [51] },
        { key: 'rug', label: 'Ковёр', productIds: [49] },
        { key: 'armchair', label: 'Кресло', productIds: [50] },
      ],
    },
    bath: {
      label: 'Санузел',
      composition: 'static',
      views: ['static'],
      slots: [
        { key: 'toilet', label: 'Унитаз', productIds: [42] },
        { key: 'sink', label: 'Раковина', productIds: [43] },
        { key: 'mirror', label: 'Зеркало', productIds: [44] },
        { key: 'decor', label: 'Декор', productIds: [45] },
        { key: 'shower', label: 'Душевая кабина', productIds: [46] },
      ],
    },
    wardrobe: {
      label: 'Гардеробная',
      composition: 'static',
      views: ['static'],
      slots: [
        { key: 'shirt', label: 'Рубашка', productIds: [30] },
        { key: 'jacket', label: 'Куртка', productIds: [31] },
        { key: 'shoes', label: 'Обувь', productIds: [32] },
        { key: 'pants', label: 'Штаны', productIds: [52] },
        { key: 't-shirt', label: 'Футболка', productIds: [53] },
      ],
    },
  };

  const VEHICLE_SCHEMAS = {
    2: { slug: 'speed-triple', type: 'moto' },
    3: { slug: 'panigale-v4-s', type: 'moto' },
    6: { slug: 'rocket-3-storm-gt', type: 'moto' },
    7: { slug: 'trident-660', type: 'moto' },
    20: { slug: 'bmw-x5', type: 'car' },
    21: { slug: 'mercedes-g500', type: 'car' },
    22: { slug: 'porsche-911-carrera', type: 'car' },
  };

  const AKRAPOVIC_PRODUCT_ID = 10;
  const CAR_RIM_PRODUCT_IDS = [33, 54, 55];

  const VEHICLE_VIEWS = [
    { key: 'front-left', label: 'Спереди · влево' },
    { key: 'rear-right', label: 'Сзади · вправо' },
  ];

  const hasOwnedProduct = (slot, owned) => slot.productIds.some(id => owned.has(id));

  function roomState(roomKey, ownedIds) {
    const schema = ROOM_SCHEMAS[roomKey];
    if (!schema) throw new Error(`Unknown room: ${roomKey}`);
    const owned = ownedIds instanceof Set ? ownedIds : new Set(Array.isArray(ownedIds) ? ownedIds : []);
    const bits = schema.slots.map(slot => hasOwnedProduct(slot, owned));
    const filled = bits.filter(Boolean).length;
    return {
      room: roomKey,
      mask: bits.map(Boolean).map(Number).join(''),
      filled,
      total: schema.slots.length,
      percent: Math.round(filled / schema.slots.length * 100),
      slots: schema.slots.map((slot, index) => ({ ...slot, filled: bits[index] })),
    };
  }

  function roomSceneAssets(roomKey, homeView, ownedIds) {
    const schema = ROOM_SCHEMAS[roomKey];
    if (!schema) throw new Error(`Unknown room: ${roomKey}`);
    const view = schema.views.includes(homeView) ? homeView : schema.views[0];
    const state = roomState(roomKey, ownedIds);
    if (schema.composition === 'background-foreground') {
      const defaultSky = view === HOME_VIEWS[0];
      const backgroundView = view === 'city' ? 'day' : view;
      return {
        room: roomKey,
        view,
        mask: state.mask,
        composition: schema.composition,
        background: defaultSky ? null : `./assets/home/${roomKey}-empty-${backgroundView}.webp`,
        backgroundType: defaultSky ? 'sky' : 'image',
        foreground: `./assets/home/scenes/${roomKey}/foreground/${state.mask}.webp`,
        image: null,
      };
    }
    return {
      room: roomKey,
      view,
      mask: state.mask,
      composition: schema.composition,
      background: null,
      foreground: null,
      image: `./assets/home/scenes/${roomKey}/static/${state.mask}.webp`,
    };
  }

  function roomScenePath(roomKey, homeView, ownedIds) {
    const assets = roomSceneAssets(roomKey, homeView, ownedIds);
    return assets.image || assets.foreground;
  }

  function carRimMode(vehicleId, carRims) {
    const schema = VEHICLE_SCHEMAS[vehicleId];
    if (!schema || schema.type !== 'car') return 'stock';
    const rims = carRims && typeof carRims === 'object' ? carRims : {};
    const rimId = Number(rims[vehicleId]);
    return CAR_RIM_PRODUCT_IDS.includes(rimId) ? `rim-${rimId}` : 'stock';
  }

  function vehicleScenePath(vehicleId, viewKey, vehicleExhaust, carRims) {
    const schema = VEHICLE_SCHEMAS[vehicleId];
    if (!schema) throw new Error(`Unknown vehicle: ${vehicleId}`);
    const view = VEHICLE_VIEWS.some(item => item.key === viewKey) ? viewKey : VEHICLE_VIEWS[0].key;
    let mode = 'stock';
    if (schema.type === 'moto' && view === 'rear-right' && Number(vehicleExhaust?.[vehicleId]) === AKRAPOVIC_PRODUCT_ID) {
      mode = 'akrapovic';
    }
    if (schema.type === 'car') mode = carRimMode(vehicleId, carRims);
    if (schema.slug === 'panigale-v4-s' && view === 'rear-right') {
      return `./assets/vehicles/${schema.slug}/scenes/${mode}/rear-right-v2.webp`;
    }
    return `./assets/vehicles/${schema.slug}/scenes/${mode}/${view}.webp`;
  }

  const api = {
    HOME_VIEWS,
    ROOM_SCHEMAS,
    VEHICLE_SCHEMAS,
    VEHICLE_VIEWS,
    AKRAPOVIC_PRODUCT_ID,
    CAR_RIM_PRODUCT_IDS,
    roomState,
    roomSceneAssets,
    roomScenePath,
    carRimMode,
    vehicleScenePath,
  };
  globalScope.WantScenes = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
