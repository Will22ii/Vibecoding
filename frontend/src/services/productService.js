/**
 * Product Service
 *
 * UI 컴포넌트와 데이터 소스(mockDB) 사이의 추상화 레이어.
 */

import {
  getProducts,
  getActiveProducts,
  getProductById,
  addProduct,
  setProductActive,
} from '../data/mockDB';

export function getAll() {
  return getProducts();
}

export function getActive() {
  return getActiveProducts();
}

export function getById(id) {
  return getProductById(id);
}

export function create(productData) {
  return addProduct(productData);
}

export function activate(productId) {
  return setProductActive(productId, true);
}

export function deactivate(productId) {
  return setProductActive(productId, false);
}

export function getLastDate(product) {
  if (!product?.dates?.length) return null;
  return product.dates[product.dates.length - 1];
}

export function getFirstDate(product) {
  if (!product?.dates?.length) return null;
  return product.dates[0];
}

export function isExpired(product) {
  const last = getLastDate(product);
  if (!last) return false;
  return new Date(last + 'T23:59:59') < new Date();
}

export function isExposed(product) {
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

export function getExposed() {
  return getActive().filter(isExposed);
}

export function getDateDisplay(product) {
  if (!product?.dates?.length) return '-';
  if (product.dates.length === 1) return product.dates[0];
  return `${product.dates[0]} ~ ${product.dates[product.dates.length - 1]}`;
}
