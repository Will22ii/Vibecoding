import { Routes, Route, Link, useLocation, Navigate } from 'react-router-dom';
import * as authService from './services/authService';

import Login from './front/pages/Login';
import Home from './front/pages/Home';
import Detail from './front/pages/Detail';
import BuyerInfo from './front/pages/BuyerInfo';
import CheckoutConfirm from './front/pages/CheckoutConfirm';
import MyPage from './front/pages/MyPage';
import BookingDetail from './front/pages/BookingDetail';
import BottomNav from './front/components/BottomNav';

import Dashboard from './admin/pages/Dashboard';
import ProductList from './admin/pages/ProductList';
import ProductDetail from './admin/pages/ProductDetail';
import ProductCreate from './admin/pages/ProductCreate';
import CheckinVerify from './admin/pages/CheckinVerify';

function RequireAuth({ children }) {
  const role = authService.getRole();
  if (!role) return <Navigate to="/login" replace />;
  return children;
}

function RequireAdmin({ children }) {
  const role = authService.getRole();
  if (!role) return <Navigate to="/login" replace />;
  if (role !== authService.ROLES.ADMIN) {
    return (
      <div className="adm-page adm-page--error">
        <p className="adm-page--error__text">관리자만 접근할 수 있습니다.</p>
        <Link to="/" className="adm-page--error__link">홈으로 돌아가기</Link>
      </div>
    );
  }
  return children;
}

function AdminNav() {
  const { pathname } = useLocation();
  const links = [
    { to: '/admin', label: '대시보드', match: (p) => p === '/admin' },
    { to: '/admin/products', label: '상품', match: (p) => p.startsWith('/admin/products') },
    { to: '/admin/checkin', label: '체크인', match: (p) => p.startsWith('/admin/checkin') },
  ];

  const handleLogout = () => {
    authService.logout();
    window.location.href = '/login';
  };

  return (
    <nav className="app-header app-header--admin">
      <Link to="/admin" className="app-header__title">Admin</Link>
      <div className="app-header__actions app-header__actions--admin">
        {links.map(({ to, label, match }) => (
          <Link key={to} to={to} className={`app-header__nav-pill ${match(pathname) ? 'app-header__nav-pill--active' : ''}`}>
            {label}
          </Link>
        ))}
        <Link to="/" className="app-header__icon-label app-header__icon-label--muted">사용자</Link>
        <button type="button" onClick={handleLogout} className="app-header__icon-btn">로그아웃</button>
      </div>
    </nav>
  );
}

function FrontNav() {
  const role = authService.getRole();

  const handleLogout = () => {
    authService.logout();
    window.location.href = '/login';
  };

  return (
    <nav className="app-header">
      <Link to="/" className="app-header__title">셔틀버스</Link>
      <div className="app-header__actions">
        {role && (
          <span className={`app-header__badge ${role === authService.ROLES.ADMIN ? 'app-header__badge--admin' : 'app-header__badge--user'}`}>
            {role === authService.ROLES.ADMIN ? '관리자' : '고객'}
          </span>
        )}
        <Link to="/mypage" className="app-header__icon-label">마이페이지</Link>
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

  if (isLoginPage) {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  return (
    <div className="app-viewport">
      <div className={`app-shell ${!isAdmin ? 'app-shell--with-bottom-nav' : ''}`}>
        <header className="app-header-wrap">
          {isAdmin ? <AdminNav /> : <FrontNav />}
        </header>
        <main className="app-main">
          <Routes>
            <Route path="/" element={<RequireAuth><Home /></RequireAuth>} />
            <Route path="/product/:id" element={<RequireAuth><Detail /></RequireAuth>} />
            <Route path="/product/:id/buyer-info" element={<RequireAuth><BuyerInfo /></RequireAuth>} />
            <Route path="/product/:id/confirm" element={<RequireAuth><CheckoutConfirm /></RequireAuth>} />
            <Route path="/mypage" element={<RequireAuth><MyPage /></RequireAuth>} />
            <Route path="/mypage/booking/:bookingId" element={<RequireAuth><BookingDetail /></RequireAuth>} />

            <Route path="/admin" element={<RequireAdmin><Dashboard /></RequireAdmin>} />
            <Route path="/admin/products" element={<RequireAdmin><ProductList /></RequireAdmin>} />
            <Route path="/admin/products/new" element={<RequireAdmin><ProductCreate /></RequireAdmin>} />
            <Route path="/admin/products/:id" element={<RequireAdmin><ProductDetail /></RequireAdmin>} />
            <Route path="/admin/checkin" element={<RequireAdmin><CheckinVerify /></RequireAdmin>} />

            <Route path="/admin/product/create" element={<Navigate to="/admin/products" replace />} />

            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </main>

        {!isAdmin && (
          <div className="bottom-nav-wrap">
            <BottomNav />
          </div>
        )}
      </div>
    </div>
  );
}
