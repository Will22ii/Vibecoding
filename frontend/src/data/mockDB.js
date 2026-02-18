// ─── Internal Status (운영/어드민용) ───

export const ROUTE_STATUS = {
  RECRUITING: 'RECRUITING',
  CONFIRMED: 'CONFIRMED',
  SOLD_OUT: 'SOLD_OUT',
  CLOSED: 'CLOSED',
  INACTIVE: 'INACTIVE',
};

const STATUS_LABEL_MAP = {
  [ROUTE_STATUS.RECRUITING]: { text: '모집중', color: '#dd6b20' },
  [ROUTE_STATUS.CONFIRMED]: { text: '출발확정', color: '#38a169' },
  [ROUTE_STATUS.SOLD_OUT]: { text: '매진', color: '#e53e3e' },
  [ROUTE_STATUS.CLOSED]: { text: '마감', color: '#718096' },
  [ROUTE_STATUS.INACTIVE]: { text: '비활성', color: '#94a3b8' },
};

// ─── Public Status (고객 노출용) ───

export const PUBLIC_STATUS = {
  AVAILABLE: 'AVAILABLE',
  CONFIRMED: 'CONFIRMED',
  SOLD_OUT: 'SOLD_OUT',
};

const PUBLIC_LABEL_MAP = {
  [PUBLIC_STATUS.AVAILABLE]: { text: '예약 가능', color: '#1a73e8' },
  [PUBLIC_STATUS.CONFIRMED]: { text: '출발 확정', color: '#38a169' },
  [PUBLIC_STATUS.SOLD_OUT]: { text: '매진', color: '#a0aec0' },
};

export function computePublicStatus(route) {
  if (route.status === ROUTE_STATUS.SOLD_OUT || route.status === ROUTE_STATUS.CLOSED || route.status === ROUTE_STATUS.INACTIVE)
    return PUBLIC_STATUS.SOLD_OUT;
  if (route.status === ROUTE_STATUS.CONFIRMED)
    return PUBLIC_STATUS.CONFIRMED;
  return PUBLIC_STATUS.AVAILABLE;
}

export function getPublicStatusLabel(route) {
  const ps = computePublicStatus(route);
  return PUBLIC_LABEL_MAP[ps];
}

function computeStatus(route) {
  if (route.status === ROUTE_STATUS.CLOSED || route.status === ROUTE_STATUS.INACTIVE) return route.status;
  const remaining = route.seatCapacity - route.reserved;
  if (remaining <= 0) return ROUTE_STATUS.SOLD_OUT;
  if (route.reserved >= route.minCapacity) return ROUTE_STATUS.CONFIRMED;
  return ROUTE_STATUS.RECRUITING;
}

// ─── Validation ───

function validateQuantity(quantity) {
  if (typeof quantity !== 'number' || !Number.isInteger(quantity) || quantity <= 0)
    return '수량은 1 이상의 정수여야 합니다.';
  return null;
}

// ─── Seed Data (최초 실행 시 사용) ───

const SEED_DATA = {
  products: [
    { id: 1, title: '2026 서울 뮤직 페스티벌', category: '페스티벌', dates: ['2026-05-15', '2026-05-16', '2026-05-17'], venue: '올림픽공원', thumbnail: '', detailImages: [], active: true, exposeStartAt: '2026-01-01', exposeEndAt: '2026-05-17' },
    { id: 2, title: 'BTS 월드투어 서울 콘서트', category: '콘서트', dates: ['2026-06-20', '2026-06-21'], venue: '잠실종합운동장', thumbnail: '', detailImages: [], active: true, exposeStartAt: '2026-01-01', exposeEndAt: '2026-06-21' },
    { id: 3, title: 'K리그 클래식 결승전', category: '스포츠', dates: ['2026-11-10'], venue: '서울월드컵경기장', thumbnail: '', detailImages: [], active: true, exposeStartAt: '2026-01-01', exposeEndAt: '2026-11-10' },
    { id: 4, title: '워터밤 서울 2026', category: '페스티벌', dates: ['2026-07-05', '2026-07-06'], venue: '잠실 종합운동장 보조경기장', thumbnail: '', detailImages: [], active: true, exposeStartAt: '2026-01-01', exposeEndAt: '2026-07-06' },
    { id: 5, title: 'IU 콘서트 - The Golden Hour', category: '콘서트', dates: ['2026-09-12', '2026-09-13'], venue: '고척스카이돔', thumbnail: '', detailImages: [], active: true, exposeStartAt: '2026-01-01', exposeEndAt: '2026-09-13' },
    { id: 6, title: 'KBO 한국시리즈 3차전', category: '스포츠', dates: ['2026-10-25'], venue: '잠실야구장', thumbnail: '', detailImages: [], active: true, exposeStartAt: '2026-01-01', exposeEndAt: '2026-10-25' },
  ],
  routes: {
    1: [
      { id: 'r1-1', tripType: '행사장행', name: '서울역 → 올림픽공원', price: 5000, seatCapacity: 45, minCapacity: 15, reserved: 12, status: 'RECRUITING', departureTime: '10:30', arrivalTime: '12:00', departureAddress: '서울특별시 용산구 한강대로 405 서울역' },
      { id: 'r1-2', tripType: '행사장행', name: '합정역 → 올림픽공원', price: 6000, seatCapacity: 45, minCapacity: 15, reserved: 30, status: 'CONFIRMED', departureTime: '11:00', arrivalTime: '12:15', departureAddress: '서울특별시 마포구 양화로 지하 55 합정역' },
      { id: 'r1-3', tripType: '귀가행', name: '올림픽공원 → 서울역', price: 5000, seatCapacity: 45, minCapacity: 15, reserved: 44, status: 'CONFIRMED', departureTime: '21:30', arrivalTime: '23:00', departureAddress: '서울특별시 송파구 올림픽로 424 올림픽공원' },
      { id: 'r1-4', tripType: '왕복', name: '서울역 ↔ 올림픽공원', price: 9000, seatCapacity: 45, minCapacity: 15, reserved: 8, status: 'RECRUITING', departureTime: '10:30', arrivalTime: '12:00', returnDepartureTime: '21:30', returnArrivalTime: '23:00', departureAddress: '서울특별시 용산구 한강대로 405 서울역' },
    ],
    2: [
      { id: 'r2-1', tripType: '행사장행', name: '강남역 → 잠실종합운동장', price: 4000, seatCapacity: 40, minCapacity: 10, reserved: 40, status: 'SOLD_OUT', departureTime: '16:00', arrivalTime: '17:00', departureAddress: '서울특별시 강남구 강남대로 396 강남역' },
      { id: 'r2-2', tripType: '행사장행', name: '서울역 → 잠실종합운동장', price: 5500, seatCapacity: 40, minCapacity: 10, reserved: 5, status: 'RECRUITING', departureTime: '15:30', arrivalTime: '17:00', departureAddress: '서울특별시 용산구 한강대로 405 서울역' },
      { id: 'r2-3', tripType: '귀가행', name: '잠실종합운동장 → 강남역', price: 4000, seatCapacity: 40, minCapacity: 10, reserved: 25, status: 'CONFIRMED', departureTime: '22:00', arrivalTime: '22:50', departureAddress: '서울특별시 송파구 올림픽로 25 잠실종합운동장' },
      { id: 'r2-4', tripType: '왕복', name: '강남역 ↔ 잠실종합운동장', price: 7000, seatCapacity: 40, minCapacity: 10, reserved: 3, status: 'RECRUITING', departureTime: '16:00', arrivalTime: '17:00', returnDepartureTime: '22:00', returnArrivalTime: '22:50', departureAddress: '서울특별시 강남구 강남대로 396 강남역' },
    ],
    3: [
      { id: 'r3-1', tripType: '행사장행', name: '홍대입구역 → 서울월드컵경기장', price: 3000, seatCapacity: 30, minCapacity: 10, reserved: 18, status: 'CONFIRMED', departureTime: '17:00', arrivalTime: '17:30', departureAddress: '서울특별시 마포구 양화로 188 홍대입구역' },
      { id: 'r3-2', tripType: '귀가행', name: '서울월드컵경기장 → 홍대입구역', price: 3000, seatCapacity: 30, minCapacity: 10, reserved: 7, status: 'RECRUITING', departureTime: '21:30', arrivalTime: '22:00', departureAddress: '서울특별시 마포구 성산동 515 서울월드컵경기장' },
      { id: 'r3-3', tripType: '왕복', name: '홍대입구역 ↔ 서울월드컵경기장', price: 5000, seatCapacity: 30, minCapacity: 10, reserved: 0, status: 'RECRUITING', departureTime: '17:00', arrivalTime: '17:30', returnDepartureTime: '21:30', returnArrivalTime: '22:00', departureAddress: '서울특별시 마포구 양화로 188 홍대입구역' },
    ],
  },
  nextProductId: 7,
};

// ─── localStorage Persistence ───

const STORAGE_KEY = 'shuttlebus_db';

function loadFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // corrupted data — fall through to seed
  }
  return null;
}

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(mockDB));
  } catch {
    // storage full or unavailable — silent fail
  }
}

const stored = loadFromStorage();
const mockDB = stored || structuredClone(SEED_DATA);
if (stored) {
  let migrated = false;
  mockDB.products.forEach((p) => {
    if (p.active === undefined) { p.active = true; migrated = true; }
    if (!p.exposeStartAt) { p.exposeStartAt = '2026-01-01'; migrated = true; }
    // date → dates migration
    if (p.date && !p.dates) {
      p.dates = [p.date];
      delete p.date;
      migrated = true;
    }
    if (!p.dates) { p.dates = []; migrated = true; }
    if (!p.exposeEndAt) {
      const lastDate = p.dates[p.dates.length - 1];
      p.exposeEndAt = lastDate || '2099-12-31';
      migrated = true;
    }
    // detailImages migration (detailImage string → detailImages array)
    if (p.detailImage !== undefined && !p.detailImages) {
      p.detailImages = p.detailImage ? [p.detailImage] : [];
      delete p.detailImage;
      migrated = true;
    }
    if (!p.detailImages) { p.detailImages = []; migrated = true; }
  });
  // Route migration: add time/address defaults
  Object.values(mockDB.routes).forEach((routeArr) => {
    routeArr.forEach((r) => {
      if (!r.departureTime) { r.departureTime = ''; migrated = true; }
      if (!r.arrivalTime) { r.arrivalTime = ''; migrated = true; }
      if (!r.departureAddress) { r.departureAddress = ''; migrated = true; }
      if (r.tripType === '왕복') {
        if (!r.returnDepartureTime) { r.returnDepartureTime = ''; migrated = true; }
        if (!r.returnArrivalTime) { r.returnArrivalTime = ''; migrated = true; }
      }
    });
  });
  if (migrated) persist();
} else {
  persist();
}

/**
 * Create product + routes in one step. Product is the single operational unit.
 * input: { meta: { name, category, venue, exposeStartAt, exposeEndAt, thumbnail, detailImages, description }, schedule: [{ date, totalRounds, roundTimes }], routeConfigs: [{ templateId, name, tripType, price, seatCapacity, minCapacity, departureAddress, perRoundTimes }] }
 * Routes stored as routes[productId]. Booking logic unchanged (productId + routeId).
 */
export function createProductWithRoutes(input) {
  const { meta = {}, schedule = [], routeConfigs = [] } = input;
  if (!schedule?.length || !routeConfigs?.length) return null;

  const dates = schedule.map((s) => s.date).filter(Boolean);
  if (dates.length === 0) return null;

  const firstSchedule = schedule[0];
  const totalRounds = Math.min(3, Math.max(1, firstSchedule?.totalRounds || 1));
  const defaultRoundTimes = firstSchedule?.roundTimes || [];
  const venue = meta.venue || '';

  const newProduct = {
    id: mockDB.nextProductId++,
    title: meta.name || meta.title || '무제',
    category: meta.category || '콘서트',
    venue,
    dates,
    thumbnail: meta.thumbnail || meta.images?.thumbnail || '',
    detailImages: Array.isArray(meta.detailImages) ? meta.detailImages : (meta.images?.detailImages || []),
    description: meta.description || '',
    active: true,
    exposeStartAt: meta.exposeStartAt || dates[0] || new Date().toISOString().slice(0, 10),
    exposeEndAt: meta.exposeEndAt || dates[dates.length - 1] || '2099-12-31',
  };
  mockDB.products.push(newProduct);
  mockDB.routes[newProduct.id] = [];

  const routeIdGen = () => `r${newProduct.id}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

  routeConfigs.forEach((cfg) => {
    const perRound = cfg.perRoundTimes || [];
    for (let roundIndex = 0; roundIndex < totalRounds; roundIndex++) {
      const defaultTimes = defaultRoundTimes[roundIndex] || {};
      const override = perRound[roundIndex] || {};
      const departureTime = override.departureTime ?? defaultTimes.departureTime ?? '';
      const arrivalTime = override.arrivalTime ?? defaultTimes.arrivalTime ?? '';
      const returnDepartureTime = override.returnDepartureTime ?? defaultTimes.returnDepartureTime ?? (cfg.returnTimeOverride || '').split(/[~-]/)[0]?.trim() ?? '';
      const returnArrivalTime = override.returnArrivalTime ?? defaultTimes.returnArrivalTime ?? (cfg.returnTimeOverride || '').split(/[~-]/)[1]?.trim() ?? '';

      const roundSuffix = totalRounds > 1 ? ` (${roundIndex + 1}회)` : '';
      const routeName = venue ? `${cfg.name} → ${venue}${roundSuffix}` : `${cfg.name}${roundSuffix}`;

      const newRoute = {
        id: routeIdGen(),
        tripType: cfg.tripType || '행사장행',
        name: routeName,
        price: cfg.price ?? 5000,
        seatCapacity: cfg.seatCapacity ?? 45,
        minCapacity: cfg.minCapacity ?? 15,
        reserved: 0,
        status: ROUTE_STATUS.RECRUITING,
        departureTime,
        arrivalTime,
        departureAddress: cfg.departureAddress || '',
        returnDepartureTime: cfg.tripType === '왕복' ? returnDepartureTime : '',
        returnArrivalTime: cfg.tripType === '왕복' ? returnArrivalTime : '',
      };
      mockDB.routes[newProduct.id].push(newRoute);
    }
  });

  persist();
  return newProduct;
}

// ─── Product CRUD ───

export function getProducts() {
  return mockDB.products;
}

export function getProductById(id) {
  return mockDB.products.find((p) => p.id === Number(id));
}

export function addProduct(product) {
  const newProduct = {
    ...product,
    id: mockDB.nextProductId++,
    active: true,
    dates: product.dates || [],
    thumbnail: product.thumbnail || '',
    detailImages: product.detailImages || [],
    exposeStartAt: product.exposeStartAt || new Date().toISOString().slice(0, 10),
    exposeEndAt: product.exposeEndAt || (product.dates?.length ? product.dates[product.dates.length - 1] : '2099-12-31'),
  };
  mockDB.products.push(newProduct);
  mockDB.routes[newProduct.id] = [];
  persist();
  return newProduct;
}

export function getActiveProducts() {
  return mockDB.products.filter((p) => p.active !== false);
}

export function setProductActive(productId, active) {
  const product = mockDB.products.find((p) => p.id === Number(productId));
  if (!product) return null;
  product.active = active;
  persist();
  return product;
}

// ─── Route Read ───

export function getRoutesByProductId(productId) {
  return mockDB.routes[Number(productId)] || [];
}

export function getRoutesByProductIdAndType(productId, tripType) {
  const routes = mockDB.routes[Number(productId)] || [];
  if (!tripType) return routes;
  return routes.filter((r) => r.tripType === tripType);
}

// ─── Route CRUD ───

export function addRoute(productId, route) {
  const pid = Number(productId);
  if (!mockDB.routes[pid]) mockDB.routes[pid] = [];
  const newRoute = {
    ...route,
    id: `r${pid}-${Date.now()}`,
    seatCapacity: route.seatCapacity ?? 45,
    minCapacity: route.minCapacity ?? 10,
    reserved: 0,
    status: ROUTE_STATUS.RECRUITING,
    departureTime: route.departureTime || '',
    arrivalTime: route.arrivalTime || '',
    departureAddress: route.departureAddress || '',
    returnDepartureTime: route.returnDepartureTime || '',
    returnArrivalTime: route.returnArrivalTime || '',
  };
  mockDB.routes[pid].push(newRoute);
  persist();
  return newRoute;
}

export function updateRoute(productId, routeId, updated) {
  const pid = Number(productId);
  const routes = mockDB.routes[pid];
  if (!routes) return null;
  const idx = routes.findIndex((r) => r.id === routeId);
  if (idx === -1) return null;
  const current = routes[idx];
  const newSeatCapacity = updated.seatCapacity !== undefined ? Number(updated.seatCapacity) : current.seatCapacity;
  if (current.reserved > newSeatCapacity)
    return null;
  routes[idx] = { ...current, ...updated };
  routes[idx].status = computeStatus(routes[idx]);
  persist();
  return routes[idx];
}

export function deleteRoute(productId, routeId) {
  const pid = Number(productId);
  const routes = mockDB.routes[pid];
  if (!routes) return false;
  const idx = routes.findIndex((r) => r.id === routeId);
  if (idx === -1) return false;
  routes.splice(idx, 1);
  persist();
  return true;
}

// ─── Status Helpers ───

export function getRemaining(route) {
  return route.seatCapacity - route.reserved;
}

export function getRouteStatus(route) {
  return route.status;
}

export function getRouteStatusLabel(route) {
  return STATUS_LABEL_MAP[route.status] || STATUS_LABEL_MAP[ROUTE_STATUS.RECRUITING];
}

export function isBookable(route) {
  return route.status === ROUTE_STATUS.RECRUITING || route.status === ROUTE_STATUS.CONFIRMED;
}

// ─── Reservation ───

function isProductExposed(product) {
  if (!product || product.active === false) return false;
  const now = new Date();
  if (product.exposeStartAt) {
    const start = new Date(product.exposeStartAt + 'T00:00:00');
    if (now < start) return false;
  }
  if (product.exposeEndAt) {
    const end = new Date(product.exposeEndAt + 'T23:59:59');
    if (now > end) return false;
  }
  return true;
}

export function reserveSeats(productId, routeId, quantity) {
  const qtyError = validateQuantity(quantity);
  if (qtyError) return { success: false, message: qtyError };

  const pid = Number(productId);
  const product = mockDB.products.find((p) => p.id === pid);
  if (!product) return { success: false, message: '상품을 찾을 수 없습니다.' };
  if (product.active === false) return { success: false, message: '현재 판매 중이 아닌 상품입니다.' };

  if (!product.dates || product.dates.length === 0)
    return { success: false, message: '일정이 없는 상품은 예약할 수 없습니다.' };

  if (!isProductExposed(product))
    return { success: false, message: '현재 노출 기간이 아닙니다. 노출 기간을 확인해 주세요.' };

  const lastDate = product.dates[product.dates.length - 1];
  if (lastDate && new Date(lastDate + 'T23:59:59') < new Date())
    return { success: false, message: '행사가 종료된 상품입니다.' };

  const routes = mockDB.routes[pid];
  if (!routes) return { success: false, message: '노선을 찾을 수 없습니다.' };
  const route = routes.find((r) => r.id === routeId);
  if (!route) return { success: false, message: '노선을 찾을 수 없습니다.' };

  if (route.reserved > route.seatCapacity)
    return { success: false, message: '노선 데이터 오류(예약 수 초과)입니다. 관리자에게 문의하세요.' };

  if (!isBookable(route))
    return { success: false, message: '현재 예약할 수 없는 노선입니다.' };

  const remaining = route.seatCapacity - route.reserved;
  if (quantity > remaining)
    return { success: false, message: `잔여 좌석이 부족합니다. (남은 좌석: ${remaining})` };

  route.reserved += quantity;
  route.status = computeStatus(route);
  persist();
  return {
    success: true,
    route: { ...route },
    remaining: route.seatCapacity - route.reserved,
    status: route.status,
  };
}

export function cancelReservation(productId, routeId, quantity) {
  const qtyError = validateQuantity(quantity);
  if (qtyError) return { success: false, message: qtyError };

  const pid = Number(productId);
  const routes = mockDB.routes[pid];
  if (!routes) return { success: false, message: '노선을 찾을 수 없습니다.' };
  const route = routes.find((r) => r.id === routeId);
  if (!route) return { success: false, message: '노선을 찾을 수 없습니다.' };

  if (route.status === ROUTE_STATUS.CLOSED)
    return { success: false, message: '마감된 노선은 취소할 수 없습니다.' };

  if (quantity > route.reserved)
    return { success: false, message: '취소 수량이 예약 수량을 초과합니다.' };

  if (route.reserved > route.seatCapacity)
    return { success: false, message: '노선 데이터 오류입니다. 관리자에게 문의하세요.' };

  route.reserved -= quantity;
  route.status = computeStatus(route);
  persist();
  return {
    success: true,
    route: { ...route },
    remaining: route.seatCapacity - route.reserved,
    status: route.status,
  };
}

// ─── Admin Status Control ───

export function closeRoute(productId, routeId) {
  const pid = Number(productId);
  const routes = mockDB.routes[pid];
  if (!routes) return null;
  const route = routes.find((r) => r.id === routeId);
  if (!route) return null;
  route.status = ROUTE_STATUS.CLOSED;
  persist();
  return route;
}

export function reopenRoute(productId, routeId) {
  const pid = Number(productId);
  const routes = mockDB.routes[pid];
  if (!routes) return null;
  const route = routes.find((r) => r.id === routeId);
  if (!route) return null;
  route.status = computeStatus({ ...route, status: null });
  persist();
  return route;
}

export function setRouteInactive(productId, routeId) {
  const pid = Number(productId);
  const routes = mockDB.routes[pid];
  if (!routes) return null;
  const route = routes.find((r) => r.id === routeId);
  if (!route) return null;
  route.status = ROUTE_STATUS.INACTIVE;
  persist();
  return route;
}

export function resetToSeed() {
  const fresh = structuredClone(SEED_DATA);
  mockDB.products = fresh.products;
  mockDB.routes = fresh.routes;
  mockDB.nextProductId = fresh.nextProductId;
  persist();
}

export default mockDB;
