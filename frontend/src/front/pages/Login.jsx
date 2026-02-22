import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as authService from '../../services/authService';
import { supabase } from '../../supabaseClient';

const cardStyle = {
  background: '#fff',
  borderRadius: 20,
  padding: '48px 36px',
  maxWidth: 380,
  width: '100%',
  boxShadow: '0 20px 60px rgba(0,0,0,0.15)',
  textAlign: 'center',
};

const inputStyle = {
  width: '100%',
  padding: '12px 14px',
  fontSize: 15,
  border: '1px solid #e2e8f0',
  borderRadius: 12,
  boxSizing: 'border-box',
};

const btnPrimary = {
  width: '100%',
  padding: '16px 0',
  fontSize: 16,
  fontWeight: 700,
  border: 'none',
  borderRadius: 12,
  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
  color: '#fff',
  cursor: 'pointer',
};

const btnSecondary = {
  width: '100%',
  padding: '16px 0',
  fontSize: 16,
  fontWeight: 700,
  border: '1.5px solid #e2e8f0',
  borderRadius: 12,
  background: '#fff',
  color: '#4a5568',
  cursor: 'pointer',
};

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);

  const useSupabaseAuth = Boolean(supabase);

  const handleSupabaseLogin = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('이메일과 비밀번호를 입력하세요.');
      return;
    }
    if (isSignUp && password.length < 6) {
      setError('비밀번호는 6자 이상이어야 합니다.');
      return;
    }
    setLoading(true);
    const result = isSignUp
      ? await authService.signUp(email, password)
      : await authService.signIn(email, password);
    setLoading(false);
    if (!result.success) {
      setError(result.message || (isSignUp ? '회원가입에 실패했습니다.' : '로그인에 실패했습니다.'));
      return;
    }
    authService.setRole(result.role);
    if (result.role === authService.ROLES.ADMIN) navigate('/admin');
    else navigate('/');
  };

  const handleDevRoleLogin = (role) => {
    authService.setRole(role);
    if (role === authService.ROLES.ADMIN) navigate('/admin');
    else navigate('/');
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
      <div style={cardStyle}>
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

        {useSupabaseAuth ? (
          <>
            <form onSubmit={handleSupabaseLogin} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <input
                type="email"
                placeholder="이메일"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={inputStyle}
                autoComplete="email"
                disabled={loading}
              />
              <input
                type="password"
                placeholder={isSignUp ? '비밀번호 (6자 이상)' : '비밀번호'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={inputStyle}
                autoComplete={isSignUp ? 'new-password' : 'current-password'}
                disabled={loading}
              />
              {error && <p style={{ fontSize: 13, color: '#e53e3e', margin: 0 }}>{error}</p>}
              <button type="submit" style={btnPrimary} disabled={loading}>
                {loading ? (isSignUp ? '가입 중…' : '로그인 중…') : (isSignUp ? '회원가입' : '로그인')}
              </button>
            </form>
            <button
              type="button"
              onClick={() => { setIsSignUp((v) => !v); setError(''); }}
              style={{ ...btnSecondary, marginTop: 8, padding: '10px 0', fontSize: 14 }}
            >
              {isSignUp ? '이미 계정이 있으신가요? 로그인' : '계정이 없으신가요? 회원가입'}
            </button>
          </>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <p style={{ fontSize: 12, color: '#718096', marginBottom: 4 }}>Supabase 미설정 — 개발용 역할 선택</p>
            <button type="button" style={btnPrimary} onClick={() => handleDevRoleLogin(authService.ROLES.CUSTOMER)}>
              고객으로 시작하기
            </button>
            <button type="button" style={btnSecondary} onClick={() => handleDevRoleLogin(authService.ROLES.ADMIN)}>
              관리자로 시작하기
            </button>
          </div>
        )}

        <p style={{ fontSize: 11, color: '#cbd5e0', marginTop: 24 }}>
          {useSupabaseAuth ? 'Supabase 인증으로 보안 로그인' : '로컬 개발용 (보안 미적용)'}
        </p>
      </div>
    </div>
  );
}
