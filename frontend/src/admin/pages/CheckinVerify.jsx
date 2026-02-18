import { useState } from 'react';
import * as bookingHistoryService from '../../services/bookingHistoryService';

const R = {
  IDLE: 'IDLE',
  SUCCESS: 'SUCCESS',
  ALREADY: 'ALREADY',
  ERROR: 'ERROR',
};

const UI = {
  [R.SUCCESS]: { icon: '✓', title: '체크인 성공', cls: 'av-result--success' },
  [R.ALREADY]: { icon: '!', title: '이미 체크인됨', cls: 'av-result--warn' },
  [R.ERROR]:   { icon: '✕', title: '검증 실패', cls: 'av-result--error' },
};

export default function CheckinVerify() {
  const [bookingIdInput, setBookingIdInput] = useState('');
  const [result, setResult] = useState({ status: R.IDLE, message: '', booking: null });

  const handleVerify = (e) => {
    e.preventDefault();
    const trimmedId = bookingIdInput.trim();

    if (!trimmedId) {
      setResult({ status: R.ERROR, message: '예약번호를 입력해주세요.' });
      return;
    }

    const booking = bookingHistoryService.getById(trimmedId);
    if (!booking) {
      setResult({ status: R.ERROR, message: `예약번호 "${trimmedId}"를 찾을 수 없습니다.` });
      return;
    }

    if (booking.status === bookingHistoryService.BOOKING_STATUS.CANCELLED) {
      setResult({ status: R.ERROR, message: '취소된 예약입니다. 체크인할 수 없습니다.' });
      return;
    }

    if (booking.checkedIn) {
      setResult({
        status: R.ALREADY,
        message: `이미 ${new Date(booking.checkedInAt).toLocaleString('ko-KR')}에 체크인되었습니다.`,
        booking,
      });
      return;
    }

    const res = bookingHistoryService.checkIn(trimmedId);
    if (!res.success) {
      setResult({ status: R.ERROR, message: res.message });
      return;
    }

    setResult({ status: R.SUCCESS, message: '체크인이 완료되었습니다.', booking: res.booking });
  };

  const handleReset = () => {
    setBookingIdInput('');
    setResult({ status: R.IDLE, message: '', booking: null });
  };

  const ui = UI[result.status];
  const showResult = result.status !== R.IDLE;

  return (
    <div style={{ padding: 20, maxWidth: 560, margin: '0 auto' }}>
      <h1 style={{ fontSize: 20, fontWeight: 700, marginBottom: 4 }}>탑승 체크인</h1>
      <p style={{ fontSize: 13, color: '#a0aec0', marginBottom: 24 }}>
        고객의 QR코드를 스캔하거나 예약번호를 입력하여 탑승을 확인합니다.
      </p>

      <form onSubmit={handleVerify}>
        <div className="admin-card" style={{ marginBottom: 20 }}>
          <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#2d3748', marginBottom: 6 }}>
            예약번호
          </label>
          <input
            type="text"
            value={bookingIdInput}
            onChange={(e) => setBookingIdInput(e.target.value)}
            placeholder="SB-XXXXXX-XXXX"
            className="av-code-input"
          />
        </div>

        <div style={{ display: 'flex', gap: 10, marginBottom: 24 }}>
          <button
            type="submit"
            className="admin-btn admin-btn--primary"
            style={{ flex: 1, padding: '14px 0', fontSize: 16 }}
          >
            체크인
          </button>
          <button
            type="button"
            className="admin-btn admin-btn--secondary"
            style={{ padding: '14px 20px', fontSize: 16 }}
            onClick={handleReset}
          >
            초기화
          </button>
        </div>
      </form>

      {showResult && (
        <div className={`av-result ${ui.cls}`}>
          <div className="av-result__icon">{ui.icon}</div>
          <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>{ui.title}</div>
          <div style={{ fontSize: 14, color: '#4a5568', marginBottom: 16, lineHeight: 1.5 }}>
            {result.message}
          </div>
          {result.booking && (
            <div style={{
              background: '#fff', borderRadius: 12, padding: 16, textAlign: 'left',
              fontSize: 13, display: 'grid', gridTemplateColumns: '80px 1fr', gap: '8px 12px',
            }}>
              <span style={{ color: '#a0aec0' }}>예약자</span>
              <span style={{ fontWeight: 600 }}>{result.booking.buyerName}</span>
              <span style={{ color: '#a0aec0' }}>상품</span>
              <span style={{ fontWeight: 600 }}>{result.booking.productTitle}</span>
              <span style={{ color: '#a0aec0' }}>노선</span>
              <span style={{ fontWeight: 600 }}>{result.booking.routeName}</span>
              <span style={{ color: '#a0aec0' }}>수량</span>
              <span style={{ fontWeight: 600 }}>{result.booking.quantity}매</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
