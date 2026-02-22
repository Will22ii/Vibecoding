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
  const [result, setResult] = useState({ status: R.IDLE, message: '', booking: null, searchResults: null });

  const performCheckIn = async (booking) => {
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
    const res = await bookingHistoryService.checkIn(booking.id);
    if (!res.success) {
      setResult({ status: R.ERROR, message: res.message });
      return;
    }
    setResult({ status: R.SUCCESS, message: '체크인이 완료되었습니다.', booking: res.booking });
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    const trimmedId = bookingHistoryService.normalizeBookingId(bookingIdInput);
    if (!trimmedId) {
      setResult({ status: R.ERROR, message: '예약번호·이름·연락처를 입력해주세요.' });
      return;
    }

    let booking = await bookingHistoryService.getById(trimmedId);
    if (!booking) {
      const searchResults = await bookingHistoryService.searchBookings(trimmedId);
      if (searchResults.length === 0) {
        setResult({ status: R.ERROR, message: `"${trimmedId}"와 일치하는 예약을 찾을 수 없습니다.` });
        return;
      }
      if (searchResults.length === 1) {
        booking = searchResults[0];
      } else {
        setResult({
          status: R.IDLE,
          message: '',
          booking: null,
          searchResults,
        });
        return;
      }
    }

    await performCheckIn(booking);
  };

  const handleReset = () => {
    setBookingIdInput('');
    setResult({ status: R.IDLE, message: '', booking: null, searchResults: null });
  };

  const ui = UI[result.status];
  const showResult = result.status !== R.IDLE || (result.searchResults && result.searchResults.length > 0);

  return (
    <div style={{ padding: 20, maxWidth: 560, margin: '0 auto' }}>
      <h1 style={{ fontSize: 20, fontWeight: 700, marginBottom: 4 }}>탑승 체크인</h1>
      <p style={{ fontSize: 13, color: '#a0aec0', marginBottom: 24 }}>
        예약번호·예약자명·연락처로 검색 가능합니다. (대소문자 구분 없음)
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

      {showResult && result.searchResults && result.searchResults.length > 1 && (
        <div className="av-result av-result--search" style={{ marginBottom: 20 }}>
          <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>여러 건 발견 ({result.searchResults.length})</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {result.searchResults.map((b) => (
              <div key={b.id} style={{ background: '#fff', borderRadius: 12, padding: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                <div style={{ fontSize: 13 }}>
                  <span style={{ fontFamily: 'monospace', fontWeight: 600 }}>{b.id}</span>
                  <span style={{ color: '#64748b', marginLeft: 8 }}>{b.buyerName} · {b.productTitle}</span>
                </div>
                <button type="button" className="admin-btn admin-btn--primary admin-btn--sm" onClick={() => { setBookingIdInput(b.id); performCheckIn(b); }}>선택하여 체크인</button>
              </div>
            ))}
          </div>
        </div>
      )}

      {showResult && !result.searchResults && (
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
