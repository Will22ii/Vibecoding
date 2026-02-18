import { Routes, Route, Link, useLocation, Navigate } from 'react-router-dom';
import * as authService from './services/authService';

import Login from './front/pages/Login';
import Home from './front/pages/Home';
import Detail from './front/pages/Detail';
import BuyerInfo from './front/pages/BuyerInfo';
import CheckoutConfirm from './front/pages/CheckoutConfirm';
import MyPage from './front/pages/MyPage';
import BookingDetail from './front/pages/BookingDetail';

import Dashboard from './admin/pages/Dashboard';
import ProductList from './admin/pages/ProductList';
import ProductDetail from './admin/pages/ProductDetail';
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
      <div className="page" style={{ textAlign: 'center', paddingTop: 60 }}>
        <p style={{ marginBottom: 12, color: '#666' }}>관리자만 접근할 수 있습니다.</p>
        <Link to="/" style={{ color: '#1a73e8', fontWeight: 600 }}>홈으로 돌아가기</Link>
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
    <nav className="admin-nav">
      <Link to="/admin" className="admin-nav__logo">셔틀 Admin</Link>
      <div className="admin-nav__links">
        {links.map(({ to, label, match }) => (
          <Link key={to} to={to} className={`admin-nav__link ${match(pathname) ? 'admin-nav__link--active' : ''}`}>
            {label}
          </Link>
        ))}
      </div>
      <div className="admin-nav__right">
        <Link to="/" className="admin-nav__ext">사용자 페이지 →</Link>
        <button onClick={handleLogout} className="admin-nav__logout">로그아웃</button>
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
    <nav style={{
      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      padding: '0 20px', height: 52, background: '#fff', borderBottom: '1px solid #eee',
      position: 'sticky', top: 0, zIndex: 100,
    }}>
      <Link to="/" style={{ fontWeight: 700, fontSize: 16, color: '#333' }}>셔틀버스</Link>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        {role && (
          <span style={{
            padding: '3px 10px', borderRadius: 10,
            background: role === authService.ROLES.ADMIN ? '#ebf4ff' : '#f0fff4',
            color: role === authService.ROLES.ADMIN ? '#2b6cb0' : '#276749',
            fontSize: 11, fontWeight: 600,
          }}>
            {role === authService.ROLES.ADMIN ? '관리자' : '고객'}
          </span>
        )}
        <Link to="/mypage" style={{ color: '#333', fontSize: 13, fontWeight: 500 }}>마이페이지</Link>
        {role === authService.ROLES.ADMIN && (
          <Link to="/admin" style={{ color: '#999', fontSize: 13 }}>관리자</Link>
        )}
        <button onClick={handleLogout} style={{
          padding: '5px 12px', borderRadius: 6, border: '1px solid #e2e8f0',
          background: '#fff', color: '#a0aec0', fontSize: 12, cursor: 'pointer',
        }}>
          로그아웃
        </button>
      </div>
    </nav>
  );
}

export default function App() {
  const location = useLocation();
  const isLoginPage = location.pathname === '/login';
  const isAdmin = location.pathname.startsWith('/admin');

  return (
    <div>
      {!isLoginPage && (isAdmin ? <AdminNav /> : <FrontNav />)}

      <Routes>
        <Route path="/login" element={<Login />} />

        <Route path="/" element={<RequireAuth><Home /></RequireAuth>} />
        <Route path="/product/:id" element={<RequireAuth><Detail /></RequireAuth>} />
        <Route path="/product/:id/buyer-info" element={<RequireAuth><BuyerInfo /></RequireAuth>} />
        <Route path="/product/:id/confirm" element={<RequireAuth><CheckoutConfirm /></RequireAuth>} />
        <Route path="/mypage" element={<RequireAuth><MyPage /></RequireAuth>} />
        <Route path="/mypage/booking/:bookingId" element={<RequireAuth><BookingDetail /></RequireAuth>} />

        <Route path="/admin" element={<RequireAdmin><Dashboard /></RequireAdmin>} />
        <Route path="/admin/products" element={<RequireAdmin><ProductList /></RequireAdmin>} />
        <Route path="/admin/products/:id" element={<RequireAdmin><ProductDetail /></RequireAdmin>} />
        <Route path="/admin/checkin" element={<RequireAdmin><CheckinVerify /></RequireAdmin>} />

        {/* legacy redirect */}
        <Route path="/admin/product/create" element={<Navigate to="/admin/products" replace />} />

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </div>
  );
}
