const ROLE_KEY = 'shuttlebus_role';

export const ROLES = {
  ADMIN: 'admin',
  CUSTOMER: 'customer',
};

export function getRole() {
  return localStorage.getItem(ROLE_KEY) || null;
}

export function setRole(role) {
  localStorage.setItem(ROLE_KEY, role);
}

export function logout() {
  localStorage.removeItem(ROLE_KEY);
}

export function isLoggedIn() {
  return !!getRole();
}

export function isAdmin() {
  return getRole() === ROLES.ADMIN;
}

export function isCustomer() {
  return getRole() === ROLES.CUSTOMER;
}
