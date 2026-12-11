export const PRESET_GPS_LOCATIONS = [
  { id: 'bengaluru', label: 'Bengaluru, Karnataka', lat: 12.9716, lng: 77.5946 },
  { id: 'mysuru', label: 'Mysuru, Karnataka', lat: 12.2958, lng: 76.6394 },
  { id: 'mumbai', label: 'Mumbai, Maharashtra', lat: 19.076, lng: 72.8777 },
  { id: 'pune', label: 'Pune, Maharashtra', lat: 18.5204, lng: 73.8567 },
  { id: 'hyderabad', label: 'Hyderabad, Telangana', lat: 17.385, lng: 78.4867 },
  { id: 'chennai', label: 'Chennai, Tamil Nadu', lat: 13.0827, lng: 80.2707 },
  { id: 'delhi', label: 'New Delhi, Delhi', lat: 28.6139, lng: 77.209 },
  { id: 'kochi', label: 'Kochi, Kerala', lat: 9.9312, lng: 76.2673 },
  { id: 'kolkata', label: 'Kolkata, West Bengal', lat: 22.5726, lng: 88.3639 },
  { id: 'jaipur', label: 'Jaipur, Rajasthan', lat: 26.9124, lng: 75.7873 },
  { id: 'ahmedabad', label: 'Ahmedabad, Gujarat', lat: 23.0225, lng: 72.5714 },
  { id: 'coimbatore', label: 'Coimbatore, Tamil Nadu', lat: 11.0168, lng: 76.9558 }
];

const CITY_FALLBACKS = [
  ...PRESET_GPS_LOCATIONS,
  { id: 'bangalore', label: 'Bangalore', lat: 12.9716, lng: 77.5946 },
  { id: 'mysore', label: 'Mysore', lat: 12.2958, lng: 76.6394 }
];

export function resolveListingCoords(listing) {
  const lat = Number(listing?.latitude);
  const lng = Number(listing?.longitude);
  if (Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0)) {
    return { lat, lng, inferred: false };
  }
  const text = String(listing?.location || '').toLowerCase();
  if (!text) return null;
  for (const city of CITY_FALLBACKS) {
    if (text.includes(city.id) || text.includes(city.label.split(',')[0].toLowerCase())) {
      return { lat: city.lat, lng: city.lng, inferred: true };
    }
  }
  return null;
}

export function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = deg => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function evaluateListingRecommendation(listing, buyerGps) {
  if (!buyerGps || !Number.isFinite(Number(buyerGps.lat)) || !Number.isFinite(Number(buyerGps.lng))) {
    return { distanceKm: null, score: 0, reasons: [] };
  }
  const coords = resolveListingCoords(listing);
  const distanceKm = coords
    ? Math.round(haversineKm(Number(buyerGps.lat), Number(buyerGps.lng), coords.lat, coords.lng) * 10) / 10
    : null;

  const grade = String(listing?.assessment?.grade || listing?.condition || '').toLowerCase();
  const gradeScore = grade === 'good' ? 25 : grade === 'fair' ? 15 : 5;
  const proximityScore = distanceKm !== null ? 65 * Math.exp(-distanceKm / 120) : 0;
  const localBonus = distanceKm !== null ? (distanceKm <= 25 ? 10 : distanceKm <= 100 ? 5 : 0) : 0;
  const score = Math.round(proximityScore + gradeScore + localBonus);

  const reasons = [];
  if (distanceKm !== null) {
    reasons.push(distanceKm <= 25 ? `Nearby (${distanceKm} km)` : `${distanceKm} km away`);
  }
  if (grade === 'good') reasons.push('Good AI grade');
  else if (grade === 'fair') reasons.push('Fair AI grade');
  if (distanceKm !== null && distanceKm <= 50) reasons.push('Lower transport cost');

  return { distanceKm, score, reasons };
}

