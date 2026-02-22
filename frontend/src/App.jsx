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

import Dashboard from './admin/pages/Dashboard';
import ProductList from './admin/pages/ProductList';
import ProductDetail from './admin/pages/ProductDetail';
import ProductCreate from './admin/pages/ProductCreate';
import CheckinVerify from './admin/pages/CheckinVerify';
import BookingList from './admin/pages/BookingList';
import AdminRoutes from './admin/pages/Routes';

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
  { to: '/admin', label: '대시보드', short: 'D', match: (p) => p === '/admin' },
  { to: '/admin/products', label: '상품', short: 'P', match: (p) => p.startsWith('/admin/products') },
  { to: '/admin/routes', label: '노선', short: 'R', match: (p) => p.startsWith('/admin/routes') },
  { to: '/admin/bookings', label: '예약', short: 'B', match: (p) => p.startsWith('/admin/bookings') },
  { to: '/admin/checkin', label: '체크인', short: 'C', match: (p) => p.startsWith('/admin/checkin') },
];

function AdminSidebar({ collapsed }) {
  const { pathname } = useLocation();
  return (
    <aside className={`admin-sidebar ${collapsed ? 'admin-sidebar--collapsed' : ''}`}>
      <nav className="admin-sidebar__nav">
        {ADMIN_SIDEBAR_LINKS.map(({ to, label, short: shortLabel, match }) => (
          <Link
            key={to}
            to={to}
            className={`admin-sidebar__link ${match(pathname) ? 'admin-sidebar__link--active' : ''}`}
            title={collapsed ? label : undefined}
          >
            <span className="admin-sidebar__link-short">{shortLabel}</span>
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

  /* Customer app: mobile-first (420px container + bottom nav; nav hidden on checkout) */
  const isCheckoutConfirm = location.pathname.match(/^\/product\/[^/]+\/confirm$/);
  if (!isAdmin) {
    return (
      <ErrorBoundary>
        <div className={`customer-app ${isCheckoutConfirm ? 'customer-app--checkout' : ''}`}>
          <div className="app-viewport">
            <div className={`app-shell ${!isCheckoutConfirm ? 'app-shell--with-bottom-nav' : ''}`}>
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
              {!isCheckoutConfirm && (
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
              <Route path="/admin" element={<RequireAdmin><Dashboard /></RequireAdmin>} />
              <Route path="/admin/products" element={<RequireAdmin><ProductList /></RequireAdmin>} />
              <Route path="/admin/products/new" element={<RequireAdmin><ProductCreate /></RequireAdmin>} />
              <Route path="/admin/products/:id" element={<RequireAdmin><ProductDetail /></RequireAdmin>} />
              <Route path="/admin/routes" element={<RequireAdmin><AdminRoutes /></RequireAdmin>} />
              <Route path="/admin/bookings" element={<RequireAdmin><BookingList /></RequireAdmin>} />
              <Route path="/admin/checkin" element={<RequireAdmin><CheckinVerify /></RequireAdmin>} />
              <Route path="/admin/product/create" element={<Navigate to="/admin/products" replace />} />
              <Route path="*" element={<Navigate to="/admin" replace />} />
            </Routes>
          </main>
        </div>
      </div>
    </ErrorBoundary>
  );
}
