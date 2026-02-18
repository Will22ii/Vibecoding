/**
 * Route configuration: predefined 수도권 / 지방 templates for product creation.
 */

export const REGIONS = {
  CAPITAL: '수도권',
  REGIONAL: '지방',
};

/** Predefined route templates. id is stable for mapping. */
export const PREDEFINED_ROUTES = {
  [REGIONS.CAPITAL]: [
    { id: 'cap-seoul-station', name: '서울역', tripType: '행사장행', price: 5000, seatCapacity: 45, minCapacity: 15, departureAddress: '서울특별시 용산구 한강대로 405 서울역', region: REGIONS.CAPITAL },
    { id: 'cap-gangnam', name: '강남역', tripType: '행사장행', price: 4000, seatCapacity: 40, minCapacity: 10, departureAddress: '서울특별시 강남구 강남대로 396 강남역', region: REGIONS.CAPITAL },
    { id: 'cap-hongdae', name: '홍대입구역', tripType: '행사장행', price: 3500, seatCapacity: 35, minCapacity: 10, departureAddress: '서울특별시 마포구 양화로 188 홍대입구역', region: REGIONS.CAPITAL },
    { id: 'cap-hapjeong', name: '합정역', tripType: '행사장행', price: 4000, seatCapacity: 40, minCapacity: 12, departureAddress: '서울특별시 마포구 양화로 지하 55 합정역', region: REGIONS.CAPITAL },
    { id: 'cap-sinchon', name: '신촌역', tripType: '행사장행', price: 3500, seatCapacity: 35, minCapacity: 10, departureAddress: '서울특별시 서대문구 신촌로 지하 90 신촌역', region: REGIONS.CAPITAL },
    { id: 'cap-jamsil', name: '잠실역', tripType: '행사장행', price: 3000, seatCapacity: 40, minCapacity: 10, departureAddress: '서울특별시 송파구 올림픽로  지하 240 잠실역', region: REGIONS.CAPITAL },
  ],
  [REGIONS.REGIONAL]: [
    { id: 'reg-incheon', name: '인천광역시청', tripType: '행사장행', price: 12000, seatCapacity: 45, minCapacity: 15, departureAddress: '인천광역시 남동구 정각로 29', region: REGIONS.REGIONAL },
    { id: 'reg-suwon', name: '수원역', tripType: '행사장행', price: 10000, seatCapacity: 45, minCapacity: 15, departureAddress: '경기도 수원시 팔달구 덕영대로 924 수원역', region: REGIONS.REGIONAL },
    { id: 'reg-bundang', name: '분당정자역', tripType: '행사장행', price: 9000, seatCapacity: 40, minCapacity: 12, departureAddress: '경기도 성남시 분당구 정자일로 95', region: REGIONS.REGIONAL },
    { id: 'reg-yongin', name: '용인터미널', tripType: '행사장행', price: 11000, seatCapacity: 45, minCapacity: 15, departureAddress: '경기도 용인시 처인구 금령로 50', region: REGIONS.REGIONAL },
    { id: 'reg-anyang', name: '안양역', tripType: '행사장행', price: 7000, seatCapacity: 40, minCapacity: 10, departureAddress: '경기도 안양시 만안구 안양로 209', region: REGIONS.REGIONAL },
  ],
};

export function getAllPredefinedRoutes() {
  return [
    ...PREDEFINED_ROUTES[REGIONS.CAPITAL],
    ...PREDEFINED_ROUTES[REGIONS.REGIONAL],
  ];
}

export function getPredefinedRouteById(id) {
  const all = getAllPredefinedRoutes();
  return all.find((r) => r.id === id);
}
