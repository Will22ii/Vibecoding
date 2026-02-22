import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import * as authService from '../../services/authService';

const sectionTitle = { fontSize: 13, fontWeight: 700, color: '#64748b', marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.05em' };
const rowStyle = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 0', borderBottom: '1px solid #f1f5f9', gap: 12 };

function SettingsRow({ label, to, onClick, value }) {
  const content = (
    <div style={rowStyle}>
      <span style={{ fontSize: 15, color: '#1e293b' }}>{label}</span>
      {value != null && <span style={{ fontSize: 14, color: '#64748b' }}>{value}</span>}
      {!onClick && to && <span style={{ color: '#94a3b8' }}>›</span>}
    </div>
  );
  if (onClick) return <button type="button" onClick={onClick} style={{ width: '100%', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer', font: 'inherit' }}>{content}</button>;
  if (to) return <Link to={to} style={{ display: 'block', textDecoration: 'none', color: 'inherit' }}>{content}</Link>;
  return <div>{content}</div>;
}

export default function Profile() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const sub = pathname.replace(/^\/profile\/?/, '') || '';

  const handleLogout = async () => {
    await authService.logout();
    window.location.href = '/login';
  };

  if (sub === 'security') {
    return (
      <div className="page">
        <h1 className="page__title">보안</h1>
        <div className="profile-section">
          <div style={sectionTitle}>계정 보안</div>
          <SettingsRow label="비밀번호 변경" to="/profile" value="준비 중" />
          <SettingsRow label="계정 삭제" onClick={() => alert('계정 삭제는 고객센터로 문의해 주세요.')} value="준비 중" />
        </div>
        <Link to="/profile" className="admin-btn" style={{ display: 'inline-block', marginTop: 24 }}>프로필로 돌아가기</Link>
      </div>
    );
  }

  if (sub === 'preferences') {
    return (
      <div className="page">
        <h1 className="page__title">환경설정</h1>
        <div className="profile-section">
          <div style={sectionTitle}>선호 설정</div>
          <SettingsRow label="다크 모드" onClick={() => alert('준비 중입니다.')} value="끔" />
          <SettingsRow label="알림" onClick={() => alert('준비 중입니다.')} value="켜짐" />
        </div>
        <Link to="/profile" className="admin-btn" style={{ display: 'inline-block', marginTop: 24 }}>프로필로 돌아가기</Link>
      </div>
    );
  }

  if (sub === 'payments') {
    return (
      <div className="page">
        <h1 className="page__title">결제 수단</h1>
        <div className="profile-section">
          <div style={sectionTitle}>저장된 카드</div>
          <div style={{ ...rowStyle, color: '#94a3b8', fontSize: 14 }}>등록된 카드가 없습니다.</div>
          <button type="button" className="admin-btn admin-btn--secondary" style={{ marginTop: 12 }} onClick={() => alert('준비 중입니다.')}>카드 추가</button>
        </div>
        <Link to="/profile" className="admin-btn" style={{ display: 'inline-block', marginTop: 24 }}>프로필로 돌아가기</Link>
      </div>
    );
  }

  return (
    <div className="page">
      <h1 className="page__title">프로필</h1>
      <p className="page__desc">{user?.email || '설정과 지원'}</p>

      <div className="profile-section" style={{ marginTop: 24 }}>
        <div style={sectionTitle}>계정</div>
        <SettingsRow label="이메일" value={user?.email || '-'} />
        <SettingsRow label="비밀번호 변경" to="/profile/security" />
        <SettingsRow label="계정 삭제" to="/profile/security" />
      </div>

      <div className="profile-section" style={{ marginTop: 32 }}>
        <div style={sectionTitle}>환경설정</div>
        <SettingsRow label="다크 모드" to="/profile/preferences" value="끔" />
        <SettingsRow label="알림" to="/profile/preferences" value="켜짐" />
      </div>

      <div className="profile-section" style={{ marginTop: 32 }}>
        <div style={sectionTitle}>결제</div>
        <SettingsRow label="저장된 카드" to="/profile/payments" value="0개" />
        <SettingsRow label="카드 추가" to="/profile/payments" />
      </div>

      <div className="profile-section" style={{ marginTop: 32 }}>
        <div style={sectionTitle}>지원</div>
        <SettingsRow label="자주 묻는 질문" onClick={() => alert('준비 중입니다.')} />
        <SettingsRow label="문의하기" onClick={() => alert('준비 중입니다.')} />
        <SettingsRow label="이용약관" onClick={() => alert('준비 중입니다.')} />
        <SettingsRow label="개인정보처리방침" onClick={() => alert('준비 중입니다.')} />
      </div>

      <div style={{ marginTop: 40, paddingTop: 24, borderTop: '1px solid #e2e8f0' }}>
        <button type="button" onClick={handleLogout} className="admin-btn" style={{ background: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca', width: '100%' }}>
          로그아웃
        </button>
      </div>
    </div>
  );
}
