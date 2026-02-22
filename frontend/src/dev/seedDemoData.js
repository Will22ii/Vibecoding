/**
 * Development-only demo data generator.
 * Inserts products via productService and routes via routeService.
 * Run only when import.meta.env.DEV is true (e.g. from console or a dev button).
 *
 * Usage (in browser console): import('./dev/seedDemoData.js').then(m => m.seedDemoData())
 * Or expose window.__seedDemoData in main.jsx when DEV.
 */

import * as productService from '../services/productService';
import * as routeService from '../services/routeService';
import { supabase } from '../supabaseClient';

const UNSPLASH = {
  concert: 'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=400&h=225&fit=crop',
  festival: 'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=400&h=225&fit=crop',
  sports: 'https://images.unsplash.com/photo-1529900748604-07564a03e7a6?w=400&h=225&fit=crop',
  default: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=400&h=225&fit=crop',
};

const DEMO_PRODUCTS = [
  { title: '2026 서울 뮤직 페스티벌', category: '페스티벌', venue: '올림픽공원', dates: ['2026-05-15', '2026-05-16', '2026-05-17'], thumb: UNSPLASH.festival, description: '서울 최대 음악 페스티벌' },
  { title: 'BTS 월드투어 서울 콘서트', category: '콘서트', venue: '잠실종합운동장', dates: ['2026-06-20', '2026-06-21'], thumb: UNSPLASH.concert, description: 'BTS 월드투어 서울 공연' },
  { title: 'K리그 클래식 결승전', category: '스포츠', venue: '서울월드컵경기장', dates: ['2026-11-10'], thumb: UNSPLASH.sports, description: 'K리그 결승 경기' },
  { title: '워터밤 서울 2026', category: '페스티벌', venue: '잠실 보조경기장', dates: ['2026-07-05', '2026-07-06'], thumb: UNSPLASH.festival, description: '워터밤 시즌' },
  { title: 'IU 콘서트 - The Golden Hour', category: '콘서트', venue: '고척스카이돔', dates: ['2026-09-12', '2026-09-13'], thumb: UNSPLASH.concert, description: 'IU 단독 콘서트' },
  { title: 'KBO 한국시리즈 3차전', category: '스포츠', venue: '잠실야구장', dates: ['2026-10-25'], thumb: UNSPLASH.sports, description: '한국시리즈' },
  { title: '서울 재즈 페스티벌 2026', category: '페스티벌', venue: '올림픽공원', dates: ['2026-06-01', '2026-06-02', '2026-06-03'], thumb: UNSPLASH.festival, description: '재즈 페스티벌' },
  { title: '세븐틴 월드투어 인 서울', category: '콘서트', venue: '고척스카이돔', dates: ['2026-08-15', '2026-08-16'], thumb: UNSPLASH.concert, description: '세븐틴 월드투어' },
];

function routeTemplates(venue) {
  return [
    { name: `서울역 → ${venue}`, tripType: '행사장행', price: 5000, seatCapacity: 45, minCapacity: 15, departureTime: '10:30', arrivalTime: '12:00', departureAddress: '서울역' },
    { name: `강남역 → ${venue}`, tripType: '행사장행', price: 4000, seatCapacity: 40, minCapacity: 10, departureTime: '11:00', arrivalTime: '12:15', departureAddress: '강남역' },
    { name: `합정역 ↔ ${venue}`, tripType: '왕복', price: 9000, seatCapacity: 45, minCapacity: 15, departureTime: '10:00', arrivalTime: '11:30', returnDepartureTime: '21:00', returnArrivalTime: '22:30', departureAddress: '합정역' },
  ];
}

/**
 * Seed demo products and routes. DEV only. Uses productService and routeService.
 * Optionally updates route reserved via Supabase for realistic demo (dev only).
 */
export async function seedDemoData() {
  if (!import.meta.env.DEV) {
    console.warn('[seedDemoData] Only available in development.');
    return { success: false, message: 'DEV only' };
  }
  if (!supabase) {
    console.warn('[seedDemoData] Supabase not configured.');
    return { success: false, message: 'Supabase required' };
  }

  const created = { products: 0, routes: 0 };
  const routeIds = [];

  try {
    for (const p of DEMO_PRODUCTS) {
      const product = await productService.create({
        title: p.title,
        category: p.category,
        venue: p.venue,
        dates: p.dates,
        thumbnail: p.thumb,
        detailImages: [],
        description: p.description || '',
      });
      if (!product) continue;
      created.products += 1;

      const templates = routeTemplates(p.venue);
      const count = 2 + Math.floor(Math.random() * 2);
      for (let i = 0; i < count && i < templates.length; i++) {
        const t = templates[i];
        const route = await routeService.create(product.id, {
          tripType: t.tripType,
          name: t.name,
          price: t.price,
          seatCapacity: t.seatCapacity,
          minCapacity: t.minCapacity,
          departureTime: t.departureTime,
          arrivalTime: t.arrivalTime,
          departureAddress: t.departureAddress || '',
          returnDepartureTime: t.returnDepartureTime || '',
          returnArrivalTime: t.returnArrivalTime || '',
        });
        if (route) {
          created.routes += 1;
          routeIds.push({ id: route.id, seatCapacity: t.seatCapacity });
        }
      }
    }

    // Optional: set random reserved for demo (dev only; bypasses booking RPC)
    for (const { id, seatCapacity } of routeIds) {
      const reserved = Math.floor(Math.random() * Math.max(0, seatCapacity));
      await supabase.from('routes').update({ reserved }).eq('id', id);
    }

    if (import.meta.env.DEV) console.log('[seedDemoData] Done', created);
    return { success: true, ...created };
  } catch (err) {
    if (import.meta.env.DEV) console.error('[seedDemoData] Error', err);
    return { success: false, message: err?.message || 'Seed failed' };
  }
}
