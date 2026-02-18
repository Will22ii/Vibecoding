import { cancelReservation } from '../data/mockDB';

const STORAGE_KEY = 'shuttlebus_bookings';

export const BOOKING_STATUS = {
  PENDING: 'PENDING',
  CONFIRMED: 'CONFIRMED',
  CANCELLED: 'CANCELLED',
  FAILED: 'FAILED',
};

export function normalizeBookingId(id) {
  return String(id || '').trim().toUpperCase();
}

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const bookings = JSON.parse(raw);
    let migrated = false;
    bookings.forEach((b) => {
      if (!b.status) { b.status = BOOKING_STATUS.CONFIRMED; migrated = true; }
    });
    if (migrated) save(bookings);
    return bookings;
  } catch {
    return [];
  }
}

function save(bookings) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
  } catch { /* silent */ }
}

function generateBookingId() {
  const ts = Date.now().toString(36).toUpperCase();
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `SB-${ts}-${rand}`;
}

export function getAll() {
  return load().sort((a, b) => b.createdAt - a.createdAt);
}

export function getByProductId(productId) {
  const pid = Number(productId);
  return load()
    .filter((b) => Number(b.productId) === pid)
    .sort((a, b) => b.createdAt - a.createdAt);
}

export function getById(bookingId) {
  const key = normalizeBookingId(bookingId);
  if (!key) return null;
  return load().find((b) => normalizeBookingId(b.id) === key) || null;
}

export function searchBookings(query) {
  const q = String(query || '').trim();
  if (!q) return [];
  const key = q.toUpperCase();
  const phoneDigits = q.replace(/\D/g, '');
  return load().filter((b) => {
    if (normalizeBookingId(b.id) === key || (b.id && normalizeBookingId(b.id).includes(key))) return true;
    if (b.buyerName && b.buyerName.toUpperCase().includes(key)) return true;
    if (b.buyerPhone && (b.buyerPhone.replace(/\D/g, '').includes(phoneDigits) || b.buyerPhone.includes(q))) return true;
    return false;
  }).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

export function add(data) {
  const bookings = load();
  const id = generateBookingId();
  const booking = {
    id,
    productId: data.productId,
    productTitle: data.productTitle,
    productDate: data.productDate,
    productVenue: data.productVenue,
    tripType: data.tripType,
    routeId: data.routeId,
    routeName: data.routeName,
    quantity: data.quantity,
    unitPrice: data.unitPrice,
    totalPrice: data.totalPrice,
    buyerName: data.buyerName || '',
    buyerPhone: data.buyerPhone || '',
    buyerEmail: data.buyerEmail || '',
    departureTime: data.departureTime || '',
    arrivalTime: data.arrivalTime || '',
    returnDepartureTime: data.returnDepartureTime || '',
    returnArrivalTime: data.returnArrivalTime || '',
    departureAddress: data.departureAddress || '',
    status: BOOKING_STATUS.CONFIRMED,
    checkedIn: false,
    checkedInAt: null,
    createdAt: Date.now(),
  };
  bookings.push(booking);
  save(bookings);
  return booking;
}

export function checkIn(bookingId) {
  const bookings = load();
  const key = normalizeBookingId(bookingId);
  const booking = key ? bookings.find((b) => normalizeBookingId(b.id) === key) : null;
  if (!booking) return { success: false, message: '예약을 찾을 수 없습니다.' };
  if (booking.status === BOOKING_STATUS.CANCELLED)
    return { success: false, message: '취소된 예약입니다.' };
  if (booking.checkedIn)
    return { success: false, message: '이미 체크인된 예약입니다.', alreadyCheckedIn: true };

  booking.checkedIn = true;
  booking.checkedInAt = Date.now();
  save(bookings);

  return { success: true, booking: { ...booking } };
}

export function cancelBooking(bookingId) {
  const bookings = load();
  const key = normalizeBookingId(bookingId);
  const booking = key ? bookings.find((b) => normalizeBookingId(b.id) === key) : null;
  if (!booking) return { success: false, message: '예약을 찾을 수 없습니다.' };
  if (booking.status === BOOKING_STATUS.CANCELLED)
    return { success: false, message: '이미 취소된 예약입니다.' };
  if (booking.checkedIn)
    return { success: false, message: '체크인 완료된 예약은 취소할 수 없습니다.' };

  const dbResult = cancelReservation(booking.productId, booking.routeId, booking.quantity);
  if (!dbResult.success) return dbResult;

  booking.status = BOOKING_STATUS.CANCELLED;
  booking.cancelledAt = Date.now();
  save(bookings);

  return {
    success: true,
    booking: { ...booking },
    routeRemaining: dbResult.remaining,
    routeStatus: dbResult.status,
  };
}
