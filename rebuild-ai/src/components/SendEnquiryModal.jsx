import { useState } from 'react';

export default function SendEnquiryModal({ listing, api, onClose, onSent }) {
  const today = new Date().toISOString().split('T')[0];
  const [visitDate, setVisitDate] = useState('');
  const [alternativeVisitDate, setAlternativeVisitDate] = useState('');
  const [enquiryNote, setEnquiryNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!listing) return null;

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!visitDate || !alternativeVisitDate) {
      setError('Please select both a visit date and an alternative visit date.');
      return;
    }
    if (visitDate === alternativeVisitDate) {
      setError('Alternative visit date must be different from your preferred visit date.');
      return;
    }
    setBusy(true);
    try {
      const order = await api('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          listingId: listing.id || listing._id,
          visitDate,
          alternativeVisitDate,
          enquiryNote
        })
      });
      await onSent?.(order);
    } catch (err) {
      setError(err.message || 'Unable to send enquiry.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Schedule visit and send enquiry">
      <form className="modal" onSubmit={submit}>
        <div className="modal-head">
          <div>
            <div className="eyebrow">SCHEDULE SITE VISIT</div>
            <h2>Send enquiry</h2>
          </div>
          <button type="button" className="close-btn" onClick={() => !busy && onClose?.()} aria-label="Close">×</button>
        </div>

        <div className="demo-pay-summary">
          <div>
            <b>{listing.name}</b>
            <small>{listing.location} · Seller: {listing.sellerName}</small>
          </div>
          <strong>₹{Number(listing.price).toLocaleString('en-IN')}</strong>
        </div>

        <label>
          Preferred visit date
          <input
            type="date"
            required
            min={today}
            value={visitDate}
            onChange={e => setVisitDate(e.target.value)}
          />
        </label>

        <label>
          Alternative visit date
          <input
            type="date"
            required
            min={today}
            value={alternativeVisitDate}
            onChange={e => setAlternativeVisitDate(e.target.value)}
          />
        </label>

        <label>
          Note for seller (optional)
          <input
            value={enquiryNote}
            onChange={e => setEnquiryNote(e.target.value)}
            placeholder="Preferred time window or material questions"
            maxLength={500}
          />
        </label>

        {error && <p className="auth-error" style={{ margin: '6px 0 0', fontSize: 12 }}>{error}</p>}

        <div className="modal-actions">
          <button type="button" className="btn-light" disabled={busy} onClick={() => onClose?.()}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={busy}>
            {busy ? 'Sending enquiry…' : 'Send enquiry'}
          </button>
        </div>
      </form>
    </div>
  );
}

