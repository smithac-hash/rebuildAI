import { useState } from 'react';
import { PRESET_GPS_LOCATIONS } from '../utils/locationGps.js';

export default function BuyerGpsBar({
  buyerGps,
  onSelectGps,
  maxRadiusKm,
  onChangeRadius,
  sortByGps,
  onToggleSortByGps,
  onLoadDemoListings,
  loadingDemo
}) {
  const [locating, setLocating] = useState(false);
  const [gpsError, setGpsError] = useState('');
  const [showCustom, setShowCustom] = useState(false);
  const [customLat, setCustomLat] = useState(buyerGps?.lat != null ? String(buyerGps.lat) : '');
  const [customLng, setCustomLng] = useState(buyerGps?.lng != null ? String(buyerGps.lng) : '');
  const [customLabel, setCustomLabel] = useState(buyerGps?.label || '');

  const handleBrowserGps = () => {
    setGpsError('');
    if (!navigator.geolocation) {
      setGpsError('Browser GPS is not supported here. Choose a preset location or enter coordinates.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Math.round(pos.coords.latitude * 10000) / 10000;
        const lng = Math.round(pos.coords.longitude * 10000) / 10000;
        setCustomLat(String(lat));
        setCustomLng(String(lng));
        setCustomLabel('My Live GPS');
        onSelectGps({ lat, lng, label: `Live GPS (${lat}, ${lng})` });
        setLocating(false);
      },
      (err) => {
        setGpsError(err?.message || 'Unable to access live GPS. Choose a city preset below.');
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handlePresetChange = (e) => {
    setGpsError('');
    const id = e.target.value;
    if (!id) {
      onSelectGps(null);
      return;
    }
    const city = PRESET_GPS_LOCATIONS.find(c => c.id === id);
    if (city) {
      setCustomLat(String(city.lat));
      setCustomLng(String(city.lng));
      setCustomLabel(city.label);
      onSelectGps({ lat: city.lat, lng: city.lng, label: city.label, presetId: city.id });
    }
  };

  const applyCustomCoords = (e) => {
    e.preventDefault();
    setGpsError('');
    const lat = Number(customLat);
    const lng = Number(customLng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      setGpsError('Enter valid latitude (-90 to 90) and longitude (-180 to 180).');
      return;
    }
    onSelectGps({
      lat,
      lng,
      label: customLabel.trim() || `Custom GPS (${lat.toFixed(3)}, ${lng.toFixed(3)})`
    });
    setShowCustom(false);
  };

  const activePreset = buyerGps
    ? PRESET_GPS_LOCATIONS.find(c =>
        c.id === buyerGps.presetId ||
        (Math.abs(c.lat - Number(buyerGps.lat)) < 0.001 && Math.abs(c.lng - Number(buyerGps.lng)) < 0.001)
      )?.id || ''
    : '';

  return (
    <section className="panel gps-panel" aria-label="Buyer GPS location and recommendations">
      <div className="gps-panel-head">
        <div>
          <span className="eyebrow">GPS LOCATION FOR RECOMMENDATIONS</span>
          <h3>{buyerGps ? `Active GPS: ${buyerGps.label || `${buyerGps.lat}, ${buyerGps.lng}`}` : 'Select your GPS location for smarter nearby material matches'}</h3>
          <p>
            {buyerGps
              ? `Coordinates: ${Number(buyerGps.lat).toFixed(4)}, ${Number(buyerGps.lng).toFixed(4)} — listings are ranked by proximity & AI condition grade.`
              : 'Use browser GPS or pick a city to get proximity-ranked recommendations and lower transport distance.'}
          </p>
        </div>
        <div className="gps-actions-row">
          <button type="button" className="btn-primary compact" onClick={handleBrowserGps} disabled={locating}>
            {locating ? 'Detecting GPS…' : 'Use my live GPS'}
          </button>
          <button type="button" className="btn-light compact" onClick={() => setShowCustom(s => !s)}>
            {showCustom ? 'Hide coords' : 'Enter coordinates'}
          </button>
          {buyerGps && (
            <button type="button" className="btn-light compact" onClick={() => { setGpsError(''); onSelectGps(null); }}>
              Clear GPS
            </button>
          )}
          <button type="button" className="btn-light compact" onClick={onLoadDemoListings} disabled={loadingDemo}>
            {loadingDemo ? 'Loading…' : 'Load sample listings'}
          </button>
        </div>
      </div>

      <div className="gps-controls-row">
        <label>
          Quick GPS location
          <select value={activePreset} onChange={handlePresetChange}>
            <option value="">-- Choose a city GPS --</option>
            {PRESET_GPS_LOCATIONS.map(city => (
              <option key={city.id} value={city.id}>{city.label}</option>
            ))}
          </select>
        </label>

        <label>
          Distance radius
          <select value={String(maxRadiusKm)} onChange={e => onChangeRadius(Number(e.target.value))} disabled={!buyerGps}>
            <option value="0">All distances</option>
            <option value="15">Within 15 km</option>
            <option value="50">Within 50 km</option>
            <option value="150">Within 150 km</option>
            <option value="500">Within 500 km</option>
          </select>
        </label>

        <label className="gps-toggle">
          <input
            type="checkbox"
            checked={sortByGps}
            onChange={e => onToggleSortByGps(e.target.checked)}
            disabled={!buyerGps}
          />
          <span>Prioritize GPS recommendations</span>
        </label>
      </div>

      {showCustom && (
        <form className="gps-custom-form" onSubmit={applyCustomCoords}>
          <input
            placeholder="Label (optional, e.g. Site A)"
            value={customLabel}
            onChange={e => setCustomLabel(e.target.value)}
          />
          <input
            type="number"
            step="any"
            required
            placeholder="Latitude (e.g. 12.9716)"
            value={customLat}
            onChange={e => setCustomLat(e.target.value)}
          />
          <input
            type="number"
            step="any"
            required
            placeholder="Longitude (e.g. 77.5946)"
            value={customLng}
            onChange={e => setCustomLng(e.target.value)}
          />
          <button type="submit" className="btn-primary compact">Set GPS</button>
        </form>
      )}

      {gpsError && <p className="auth-error" style={{ margin: '10px 0 0', fontSize: 12 }}>{gpsError}</p>}
    </section>
  );
}
