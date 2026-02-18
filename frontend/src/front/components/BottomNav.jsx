import { Link, useLocation, useSearchParams } from 'react-router-dom';

const ITEMS = [
  {
    to: '/',
    label: 'Home',
    match: (pathname) => pathname === '/',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
        <polyline points="9 22 9 12 15 12 15 22" />
      </svg>
    ),
  },
  {
    to: '/mypage?tab=booking',
    label: 'Bookings',
    match: (pathname, searchParams) => pathname === '/mypage' && searchParams.get('tab') !== 'wishlist',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
        <line x1="16" y1="2" x2="16" y2="6" />
        <line x1="8" y1="2" x2="8" y2="6" />
        <line x1="3" y1="10" x2="21" y2="10" />
      </svg>
    ),
  },
  {
    to: '/mypage?tab=wishlist',
    label: 'Favorites',
    match: (pathname, searchParams) => pathname === '/mypage' && searchParams.get('tab') === 'wishlist',
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
      </svg>
    ),
  },
  {
    to: '/mypage',
    label: 'My Page',
    match: (pathname, searchParams) =>
      (pathname === '/mypage' && !searchParams.get('tab')) || pathname.startsWith('/mypage/'),
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
        <circle cx="12" cy="7" r="4" />
      </svg>
    ),
  },
];

export default function BottomNav() {
  const { pathname } = useLocation();
  const [searchParams] = useSearchParams();

  return (
    <nav className="bottom-nav" aria-label="Bottom navigation">
      <div className="bottom-nav__inner">
        {ITEMS.map(({ to, label, match, icon }) => {
          const isActive = match(pathname, searchParams);
          return (
            <Link
              key={to}
              to={to}
              className={`bottom-nav__item ${isActive ? 'bottom-nav__item--active' : ''}`}
              aria-current={isActive ? 'page' : undefined}
            >
              <span className="bottom-nav__icon">{icon}</span>
              <span className="bottom-nav__label">{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
