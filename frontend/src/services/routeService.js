/**
 * Route Service
 *
 * 노선 CRUD + 상태 관련 유틸리티.
 * FastAPI 전환 시 데이터 접근 함수만 fetch()로 교체.
 * 순수 계산 헬퍼(getRemaining, isBookable 등)는 클라이언트에 유지.
 */

import {
  getRoutesByProductId,
  getRoutesByProductIdAndType,
  addRoute as dbAddRoute,
  updateRoute as dbUpdateRoute,
  deleteRoute as dbDeleteRoute,
  closeRoute as dbCloseRoute,
  reopenRoute as dbReopenRoute,
  setRouteInactive as dbSetRouteInactive,
  getRemaining as dbGetRemaining,
  getRouteStatus as dbGetRouteStatus,
  getRouteStatusLabel as dbGetRouteStatusLabel,
  isBookable as dbIsBookable,
  ROUTE_STATUS,
  PUBLIC_STATUS,
  computePublicStatus as dbComputePublicStatus,
  getPublicStatusLabel as dbGetPublicStatusLabel,
} from '../data/mockDB';
import * as bookingHistoryService from './bookingHistoryService';

export { ROUTE_STATUS, PUBLIC_STATUS };

// ─── Data Access (FastAPI 전환 대상) ───

export function getByProductId(productId) {
  return getRoutesByProductId(productId);
}

export function getByProductIdAndType(productId, tripType) {
  return getRoutesByProductIdAndType(productId, tripType);
}

export function create(productId, routeData) {
  return dbAddRoute(productId, routeData);
}

export function update(productId, routeId, data) {
  return dbUpdateRoute(productId, routeId, data);
}

export function remove(productId, routeId) {
  const bookings = bookingHistoryService.getByProductId(productId);
  const hasConfirmed = bookings.some(
    (b) => b.routeId === routeId && b.status === bookingHistoryService.BOOKING_STATUS.CONFIRMED
  );
  if (hasConfirmed) {
    return { success: false, message: '예약이 있는 노선은 삭제할 수 없습니다. 비활성(마감) 처리해 주세요.' };
  }
  const done = dbDeleteRoute(productId, routeId);
  return done ? { success: true } : { success: false, message: '노선을 찾을 수 없습니다.' };
}

export function setInactive(productId, routeId) {
  return dbSetRouteInactive(productId, routeId);
}

export function close(productId, routeId) {
  return dbCloseRoute(productId, routeId);
}

export function reopen(productId, routeId) {
  return dbReopenRoute(productId, routeId);
}

// ─── Client-side Helpers (클라이언트 유지) ───

export function getRemaining(route) {
  return dbGetRemaining(route);
}

export function getStatus(route) {
  return dbGetRouteStatus(route);
}

export function getStatusLabel(route) {
  return dbGetRouteStatusLabel(route);
}

export function isBookable(route) {
  return dbIsBookable(route);
}

// ─── Internal Status → CSS (어드민용) ───

const STATUS_CSS_MAP = {
  [ROUTE_STATUS.RECRUITING]: 'badge--recruiting',
  [ROUTE_STATUS.CONFIRMED]: 'badge--confirmed',
  [ROUTE_STATUS.SOLD_OUT]: 'badge--sold-out',
  [ROUTE_STATUS.CLOSED]: 'badge--closed',
  [ROUTE_STATUS.INACTIVE]: 'badge--closed',
};

export function statusToCssClass(status) {
  return STATUS_CSS_MAP[status] || '';
}

// ─── Public Status (고객 노출용) ───

export function getPublicStatus(route) {
  return dbComputePublicStatus(route);
}

export function getPublicStatusLabel(route) {
  return dbGetPublicStatusLabel(route);
}

const PUBLIC_CSS_MAP = {
  [PUBLIC_STATUS.AVAILABLE]: 'badge--available',
  [PUBLIC_STATUS.CONFIRMED]: 'badge--confirmed',
  [PUBLIC_STATUS.SOLD_OUT]: 'badge--sold-out',
};

export function publicStatusToCssClass(route) {
  const ps = dbComputePublicStatus(route);
  return PUBLIC_CSS_MAP[ps] || '';
}

export function publicStatusValueToCssClass(ps) {
  return PUBLIC_CSS_MAP[ps] || '';
}

const PUBLIC_LABEL_TEXT = {
  [PUBLIC_STATUS.AVAILABLE]: '예약 가능',
  [PUBLIC_STATUS.CONFIRMED]: '출발 확정',
  [PUBLIC_STATUS.SOLD_OUT]: '매진',
};

export function publicStatusText(ps) {
  return PUBLIC_LABEL_TEXT[ps] || '';
}
