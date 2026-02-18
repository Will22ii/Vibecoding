import { useNavigate } from 'react-router-dom';
import * as authService from '../../services/authService';

export default function Login() {
  const navigate = useNavigate();

  const handleLogin = (role) => {
    authService.setRole(role);
    if (role === authService.ROLES.ADMIN) {
      navigate('/admin');
    } else {
      navigate('/');
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      padding: 20,
    }}>
      <div style={{
        background: '#fff',
        borderRadius: 20,
        padding: '48px 36px',
        maxWidth: 380,
        width: '100%',
        boxShadow: '0 20px 60px rgba(0,0,0,0.15)',
        textAlign: 'center',
      }}>
        {/* Logo */}
        <div style={{ marginBottom: 8 }}>
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#667eea" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <rect x="1" y="3" width="15" height="13" rx="2" />
            <path d="M16 8h2a2 2 0 012 2v6a2 2 0 01-2 2h-1" />
            <path d="M16 14h1" />
            <circle cx="5.5" cy="18.5" r="2.5" />
            <circle cx="13.5" cy="18.5" r="2.5" />
          </svg>
        </div>
        <h1 style={{ fontSize: 22, fontWeight: 800, color: '#1a1a2e', marginBottom: 4 }}>
          셔틀버스
        </h1>
        <p style={{ fontSize: 14, color: '#a0aec0', marginBottom: 36 }}>
          행사 셔틀 예약 시스템
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <button
            onClick={() => handleLogin(authService.ROLES.CUSTOMER)}
            style={{
              width: '100%',
              padding: '16px 0',
              fontSize: 16,
              fontWeight: 700,
              border: 'none',
              borderRadius: 12,
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              color: '#fff',
              cursor: 'pointer',
              transition: 'transform 0.15s, box-shadow 0.15s',
            }}
            onMouseDown={(e) => { e.currentTarget.style.transform = 'scale(0.98)'; }}
            onMouseUp={(e) => { e.currentTarget.style.transform = 'scale(1)'; }}
            onMouseLeave={(e) => { e.currentTarget.style.transform = 'scale(1)'; }}
          >
            고객으로 시작하기
          </button>

          <button
            onClick={() => handleLogin(authService.ROLES.ADMIN)}
            style={{
              width: '100%',
              padding: '16px 0',
              fontSize: 16,
              fontWeight: 700,
              border: '1.5px solid #e2e8f0',
              borderRadius: 12,
              background: '#fff',
              color: '#4a5568',
              cursor: 'pointer',
              transition: 'transform 0.15s, background 0.15s',
            }}
            onMouseDown={(e) => { e.currentTarget.style.transform = 'scale(0.98)'; }}
            onMouseUp={(e) => { e.currentTarget.style.transform = 'scale(1)'; }}
            onMouseLeave={(e) => { e.currentTarget.style.transform = 'scale(1)'; }}
          >
            관리자로 시작하기
          </button>
        </div>

        <p style={{ fontSize: 11, color: '#cbd5e0', marginTop: 24 }}>
          서버 없이 localStorage 기반으로 동작합니다
        </p>
      </div>
    </div>
  );
}
