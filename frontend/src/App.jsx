import { Component, useState, useCallback } from 'react';
import { Routes, Route, Link, useLocation, Navigate } from 'react-router-dom';
import * as authService from './services/authService';
import { useAuth } from './hooks/useAuth';

import Login from './front/pages/Login';
import Home from './front/pages/Home';
import Explore from './front/pages/Explore';
import Detail from './front/pages/Detail';
import BuyerInfo from './front/pages/BuyerInfo';
import CheckoutConfirm from './front/pages/CheckoutConfirm';
import Reservations from './front/pages/Reservations';
import BookingDetail from './front/pages/BookingDetail';
import Profile from './front/pages/Profile';
import BottomNav from './front/components/BottomNav';

import ProductList from './admin/pages/ProductList';
import ProductDetail from './admin/pages/ProductDetail';
import ProductCreate from './admin/pages/ProductCreate';
import BookingManagement from './admin/pages/BookingManagement';
import ProductBookingStatus from './admin/pages/ProductBookingStatus';
import RouteBookingList from './admin/pages/RouteBookingList';

class ErrorBoundary extends Component {
  state = { hasError: false, error: null };

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="adm-page adm-page--error" style={{ padding: 40, textAlign: 'center' }}>
          <p className="adm-page--error__text">일시적인 오류가 발생했습니다.</p>
          <p style={{ fontSize: 14, color: '#718096', marginTop: 8 }}>새로고침하거나 잠시 후 다시 시도해 주세요.</p>
          <button
            type="button"
            onClick={() => { this.setState({ hasError: false, error: null }); window.location.href = '/'; }}
            style={{ marginTop: 16, padding: '10px 20px', cursor: 'pointer', background: '#1a73e8', color: '#fff', border: 'none', borderRadius: 8 }}
          >
            홈으로
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function RequireAuth({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="adm-page" style={{ padding: 40, textAlign: 'center' }}><p>로딩 중...</p></div>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function RequireAdmin({ children }) {
  const { user, role, loading } = useAuth();
  if (loading) return <div className="adm-page" style={{ padding: 40, textAlign: 'center' }}><p>로딩 중...</p></div>;
  if (!user) return <Navigate to="/login" replace />;
  if (role !== authService.ROLES.ADMIN) {
    if (import.meta.env.DEV) {
      console.debug('[RequireAdmin] 접근 거부', { userId: user?.id, role, expected: authService.ROLES.ADMIN });
    }
    return (
      <div className="adm-page adm-page--error">
        <p className="adm-page--error__text">관리자만 접근할 수 있습니다.</p>
        <Link to="/" className="adm-page--error__link">홈으로 돌아가기</Link>
      </div>
    );
  }
  return children;
}

const ADMIN_SIDEBAR_STORAGE_KEY = 'admin_sidebar_collapsed';

function getStoredSidebarCollapsed() {
  try {
    return localStorage.getItem(ADMIN_SIDEBAR_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

function AdminHeader({ sidebarCollapsed, onToggleSidebar }) {
  const handleLogout = async () => {
    await authService.logout();
    window.location.href = '/login';
  };

  return (
    <header className="admin-header">
      <div className="admin-header__inner">
        <div className="admin-header__left">
          <button
            type="button"
            onClick={onToggleSidebar}
            className="admin-header__sidebar-toggle"
            aria-label={sidebarCollapsed ? '사이드바 펼치기' : '사이드바 접기'}
            title={sidebarCollapsed ? '사이드바 펼치기' : '사이드바 접기'}
          >
            {sidebarCollapsed ? (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l6-6-6-6"/><path d="M3 18V6"/></svg>
            ) : (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18l-6-6 6-6"/><path d="M21 18V6"/></svg>
            )}
          </button>
          <Link to="/admin" className="admin-header__title">Admin</Link>
        </div>
        <div className="admin-header__actions">
          <Link to="/" className="admin-header__link">사용자 앱</Link>
          <button type="button" onClick={handleLogout} className="admin-header__btn">로그아웃</button>
        </div>
      </div>
    </header>
  );
}

const ADMIN_SIDEBAR_LINKS = [
  { to: '/admin/products', label: '상품', match: (p) => p.startsWith('/admin/products'), icon: 'products' },
  { to: '/admin/bookings', label: '예약관리', match: (p) => p.startsWith('/admin/bookings'), icon: 'bookings' },
];

function AdminSidebarIcon({ name, className }) {
  const size = 22;
  const icons = {
    products: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" /><polyline points="3.27 6.96 12 12.01 20.73 6.96" /><line x1="12" y1="22.08" x2="12" y2="12" /></svg>,
    bookings: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg>,
  };
  return <span className={className} role="img" aria-hidden="true">{icons[name] ?? null}</span>;
}

function AdminSidebar({ collapsed }) {
  const { pathname } = useLocation();
  return (
    <aside className={`admin-sidebar ${collapsed ? 'admin-sidebar--collapsed' : ''}`}>
      <nav className="admin-sidebar__nav">
        {ADMIN_SIDEBAR_LINKS.map(({ to, label, match, icon }) => (
          <Link
            key={to}
            to={to}
            className={`admin-sidebar__link ${match(pathname) ? 'admin-sidebar__link--active' : ''}`}
            title={collapsed ? label : undefined}
          >
            <AdminSidebarIcon name={icon} className="admin-sidebar__link-icon" />
            <span className="admin-sidebar__link-label">{label}</span>
          </Link>
        ))}
      </nav>
    </aside>
  );
}

function FrontNav() {
  const { user, role } = useAuth();

  const handleLogout = async () => {
    await authService.logout();
    window.location.href = '/login';
  };

  return (
    <nav className="app-header">
      <Link to="/" className="app-header__title">셔틀버스</Link>
      <div className="app-header__actions">
        {user && role && (
          <span className={`app-header__badge ${role === authService.ROLES.ADMIN ? 'app-header__badge--admin' : 'app-header__badge--user'}`}>
            {role === authService.ROLES.ADMIN ? '관리자' : '고객'}
          </span>
        )}
        <Link to="/profile" className="app-header__icon-label">프로필</Link>
        {role === authService.ROLES.ADMIN && (
          <Link to="/admin" className="app-header__icon-label app-header__icon-label--muted">관리자</Link>
        )}
        <button type="button" onClick={handleLogout} className="app-header__icon-btn">로그아웃</button>
      </div>
    </nav>
  );
}

export default function App() {
  const location = useLocation();
  const isLoginPage = location.pathname === '/login';
  const isAdmin = location.pathname.startsWith('/admin');

  const [sidebarCollapsed, setSidebarCollapsedState] = useState(getStoredSidebarCollapsed);
  const onToggleSidebar = useCallback(() => {
    setSidebarCollapsedState((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(ADMIN_SIDEBAR_STORAGE_KEY, next ? 'true' : 'false');
      } catch { /* ignore */ }
      return next;
    });
  }, []);

  if (isLoginPage) {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  /* Customer app: mobile-first (420px container + bottom nav; nav hidden on product detail + checkout flow) */
  const isCheckoutFlow = location.pathname.match(/^\/product\/[^/]+(\/(buyer-info|confirm))?$/);
  if (!isAdmin) {
    return (
      <ErrorBoundary>
        <div className={`customer-app ${isCheckoutFlow ? 'customer-app--checkout' : ''}`}>
          <div className="app-viewport">
            <div className={`app-shell ${!isCheckoutFlow ? 'app-shell--with-bottom-nav' : ''}`}>
              <header className="app-header-wrap">
                <FrontNav />
              </header>
              <main className="app-main">
                <Routes>
                  <Route path="/" element={<RequireAuth><Home /></RequireAuth>} />
                  <Route path="/explore" element={<RequireAuth><Explore /></RequireAuth>} />
                  <Route path="/product/:id" element={<RequireAuth><Detail /></RequireAuth>} />
                  <Route path="/product/:id/buyer-info" element={<RequireAuth><BuyerInfo /></RequireAuth>} />
                  <Route path="/product/:id/confirm" element={<RequireAuth><CheckoutConfirm /></RequireAuth>} />
                  <Route path="/reservations" element={<Navigate to="/reservations/bookings" replace />} />
                  <Route path="/reservations/bookings" element={<RequireAuth><Reservations /></RequireAuth>} />
                  <Route path="/reservations/wishlist" element={<RequireAuth><Reservations /></RequireAuth>} />
                  <Route path="/reservations/booking/:bookingId" element={<RequireAuth><BookingDetail /></RequireAuth>} />
                  <Route path="/profile" element={<RequireAuth><Profile /></RequireAuth>} />
                  <Route path="/profile/security" element={<RequireAuth><Profile /></RequireAuth>} />
                  <Route path="/profile/preferences" element={<RequireAuth><Profile /></RequireAuth>} />
                  <Route path="/profile/payments" element={<RequireAuth><Profile /></RequireAuth>} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </main>
              {!isCheckoutFlow && (
                <div className="bottom-nav-wrap">
                  <BottomNav />
                </div>
              )}
            </div>
          </div>
        </div>
      </ErrorBoundary>
    );
  }

  /* Admin app: desktop layout (full width, collapsible sidebar, no bottom nav) */
  return (
    <ErrorBoundary>
      <div className="admin-app">
        <AdminHeader sidebarCollapsed={sidebarCollapsed} onToggleSidebar={onToggleSidebar} />
        <div className="admin-layout">
          <AdminSidebar collapsed={sidebarCollapsed} />
          <main className="admin-content">
            <Routes>
              <Route path="/admin" element={<Navigate to="/admin/products" replace />} />
              <Route path="/admin/products" element={<RequireAdmin><ProductList /></RequireAdmin>} />
              <Route path="/admin/products/new" element={<RequireAdmin><ProductCreate /></RequireAdmin>} />
              <Route path="/admin/products/:id" element={<RequireAdmin><ProductDetail /></RequireAdmin>} />
              <Route path="/admin/bookings" element={<RequireAdmin><BookingManagement /></RequireAdmin>} />
              <Route path="/admin/bookings/product/:productId" element={<RequireAdmin><ProductBookingStatus /></RequireAdmin>} />
              <Route path="/admin/bookings/product/:productId/route/:routeId" element={<RequireAdmin><RouteBookingList /></RequireAdmin>} />
              <Route path="/admin/product/create" element={<Navigate to="/admin/products" replace />} />
              <Route path="*" element={<Navigate to="/admin/products" replace />} />
            </Routes>
          </main>
        </div>
      </div>
    </ErrorBoundary>
  );
}
