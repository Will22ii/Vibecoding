import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './index.css';
import App from './App.jsx';

if (import.meta.env.DEV) {
  import('./dev/bookingFlowValidation.js').then((m) => {
    window.__runBookingFlowValidation = m.runBookingFlowValidation;
    console.log('[DEV] Booking flow validation: run window.__runBookingFlowValidation() in console. See TESTING_BOOKING_FLOW.md.');
  });
  import('./dev/seedDemoData.js').then((m) => {
    window.__seedDemoData = m.seedDemoData;
    console.log('[DEV] Demo data: run await window.__seedDemoData() in console to seed 8 products + routes.');
  });
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
