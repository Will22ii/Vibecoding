import { useState } from 'react';
import { useParams, useLocation, useNavigate, Link } from 'react-router-dom';
import * as productService from '../../services/productService';

const PHONE_RE = /^01[016789]\d{7,8}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate({ buyerName, buyerPhone, buyerEmail }) {
  if (!buyerName.trim()) return '이름을 입력해주세요.';
  const digits = buyerPhone.replace(/[^0-9]/g, '');
  if (!PHONE_RE.test(digits)) return '올바른 연락처를 입력해주세요. (예: 010-1234-5678)';
  if (buyerEmail.trim() && !EMAIL_RE.test(buyerEmail.trim()))
    return '올바른 이메일 형식을 입력해주세요.';
  return null;
}

function formatPhone(value) {
  const digits = value.replace(/[^0-9]/g, '').slice(0, 11);
  if (digits.length <= 3) return digits;
  if (digits.length <= 7) return `${digits.slice(0, 3)}-${digits.slice(3)}`;
  return `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7)}`;
}

function StepIndicator({ current }) {
  const steps = ['상품 선택', '예약 정보 입력', '결제'];
  return (
    <div className="step-bar">
      {steps.map((s, i) => (
        <div key={s} className={`step-bar__item ${i <= current ? 'step-bar__item--active' : ''} ${i === current ? 'step-bar__item--current' : ''}`}>
          <div className="step-bar__num">{i + 1}</div>
          <div className="step-bar__text">{s}</div>
        </div>
      ))}
    </div>
  );
}

export default function BuyerInfo() {
  const { id } = useParams();
  const { state } = useLocation();
  const navigate = useNavigate();

  const [form, setForm] = useState({ buyerName: '', buyerPhone: '', buyerEmail: '' });

  const product = productService.getById(id);

  if (!state || !state.product || !state.route) {
    return (
      <div className="page" style={{ textAlign: 'center', paddingTop: 60 }}>
        <p style={{ marginBottom: 12, color: '#666' }}>잘못된 접근입니다.</p>
        <Link to="/" style={{ color: '#1a73e8' }}>홈으로</Link>
      </div>
    );
  }

  if (!product || product.active === false || !productService.isExposed(product)) {
    return (
      <div className="page" style={{ textAlign: 'center', paddingTop: 60 }}>
        <p style={{ marginBottom: 12, color: '#666' }}>현재 판매 중이 아닌 상품입니다.</p>
        <Link to="/" style={{ color: '#1a73e8', fontWeight: 600 }}>홈으로 돌아가기</Link>
      </div>
    );
  }

  if (productService.isExpired(product)) {
    return (
      <div className="page" style={{ textAlign: 'center', paddingTop: 60 }}>
        <p style={{ marginBottom: 12, color: '#666' }}>행사가 종료되어 예약할 수 없습니다.</p>
        <Link to="/" style={{ color: '#1a73e8', fontWeight: 600 }}>홈으로 돌아가기</Link>
      </div>
    );
  }

  if (!product.dates || product.dates.length === 0) {
    return (
      <div className="page" style={{ textAlign: 'center', paddingTop: 60 }}>
        <p style={{ marginBottom: 12, color: '#666' }}>일정이 없는 상품은 예약할 수 없습니다.</p>
        <Link to="/" style={{ color: '#1a73e8', fontWeight: 600 }}>홈으로 돌아가기</Link>
      </div>
    );
  }

  const { tripType, selectedDate, route, quantity } = state;
  const totalPrice = route.price * quantity;

  const handleChange = (e) => {
    let { name, value } = e.target;
    if (name === 'buyerPhone') value = formatPhone(value);
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleNext = () => {
    const err = validate(form);
    if (err) { alert(err); return; }
    navigate(`/product/${id}/confirm`, {
      state: {
        ...state,
        buyer: {
          buyerName: form.buyerName.trim(),
          buyerPhone: form.buyerPhone.trim(),
          buyerEmail: form.buyerEmail.trim(),
        },
      },
    });
  };

  const filled = form.buyerName.trim() && form.buyerPhone.replace(/[^0-9]/g, '').length >= 10;
  const inputStyle = {
    width: '100%', padding: '12px 14px', fontSize: 14, border: '1px solid #e2e8f0',
    borderRadius: 10, boxSizing: 'border-box', background: '#fff',
  };

  return (
    <div style={{ maxWidth: 600, margin: '0 auto', background: '#f5f6f8', minHeight: '100vh', paddingBottom: 90 }}>
      <div style={{ padding: '20px 16px 0' }}>
        <StepIndicator current={1} />

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '20px 0 8px' }}>
          <button onClick={() => navigate(-1)} style={{ background: 'none', border: 'none', padding: 4, cursor: 'pointer', display: 'flex' }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#1a1a2e" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6" /></svg>
          </button>
          <h1 style={{ fontSize: 20, fontWeight: 700, color: '#1a1a2e', margin: 0 }}>예약 정보 입력</h1>
        </div>
        <p style={{ fontSize: 13, color: '#a0aec0', marginBottom: 24 }}>{product.title}</p>

        {/* 선택 요약 */}
        <div className="summary-card" style={{ marginBottom: 24 }}>
          <div className="summary-card__row">
            <span>이동 유형</span>
            <span style={{ fontWeight: 600, color: '#333' }}>{tripType}</span>
          </div>
          <div className="summary-card__row">
            <span>날짜</span>
            <span style={{ fontWeight: 600, color: '#333' }}>{selectedDate}</span>
          </div>
          <div className="summary-card__row">
            <span>노선</span>
            <span style={{ fontWeight: 600, color: '#333' }}>{route.name}</span>
          </div>
          {route.departureTime && (
            <div className="summary-card__row">
              <span>출발</span>
              <span style={{ fontWeight: 600, color: '#333' }}>{route.departureTime}</span>
            </div>
          )}
          <div className="summary-card__row summary-card__row--total">
            <span>{quantity}매</span>
            <span>{totalPrice.toLocaleString()}원</span>
          </div>
        </div>

        {/* 예약자 정보 */}
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 14, padding: 20, marginBottom: 24 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 20, color: '#1a1a2e' }}>예약자 정보</h2>

          <div style={{ marginBottom: 16 }}>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#2d3748', marginBottom: 6 }}>이름 <span style={{ color: '#e53e3e' }}>*</span></label>
            <input name="buyerName" value={form.buyerName} onChange={handleChange} placeholder="홍길동" autoComplete="name" style={inputStyle} />
          </div>

          <div style={{ marginBottom: 16 }}>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#2d3748', marginBottom: 6 }}>연락처 <span style={{ color: '#e53e3e' }}>*</span></label>
            <input name="buyerPhone" value={form.buyerPhone} onChange={handleChange} placeholder="010-1234-5678" type="tel" autoComplete="tel" style={inputStyle} />
            <div style={{ fontSize: 11, color: '#a0aec0', marginTop: 4 }}>탑승 당일 연락 가능한 번호를 입력해주세요.</div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#2d3748', marginBottom: 6 }}>이메일 <span style={{ color: '#a0aec0', fontWeight: 400 }}>(선택)</span></label>
            <input name="buyerEmail" value={form.buyerEmail} onChange={handleChange} placeholder="example@email.com" type="email" autoComplete="email" style={inputStyle} />
          </div>
        </div>
      </div>

      <div className="sticky-bottom">
        <button
          className="btn btn--primary"
          onClick={handleNext}
          disabled={!filled}
          style={filled ? { background: '#1a73e8' } : {}}
        >
          {filled ? '결제 단계로' : '예약자 정보를 입력해주세요'}
        </button>
      </div>
    </div>
  );
}
