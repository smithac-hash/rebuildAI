import { useState } from 'react';

const DEFAULT_PRESETS = {
  upi: [
    { label: 'GPay UPI', value: 'rahul.sharma@okaxis' },
    { label: 'PhonePe UPI', value: 'ananya.k@ybl' }
  ],
  card: [
    { label: 'Visa Classic', number: '4111 •••• •••• 1111', expiry: '12/28', cvv: '123', holder: 'Rahul Sharma' },
    { label: 'RuPay Debit', number: '6070 •••• •••• 4021', expiry: '08/29', cvv: '456', holder: 'Ananya Kulkarni' }
  ],
  netbanking: [
    { label: 'State Bank of India', code: 'SBI' },
    { label: 'HDFC Bank', code: 'HDFC' },
    { label: 'ICICI Bank', code: 'ICICI' }
  ]
};

export default function BuyWithoutInspection({ listing, api, onPaid }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [modalOrder, setModalOrder] = useState(null);
  const [method, setMethod] = useState('upi');
  const [upiId, setUpiId] = useState(DEFAULT_PRESETS.upi[0].value);
  const [cardIndex, setCardIndex] = useState(0);
  const [bankCode, setBankCode] = useState(DEFAULT_PRESETS.netbanking[0].code);

  const startCheckout = async () => {
    if (busy) return;
    setBusy(true);
    setMessage('');
    try {
      const created = await api('/api/payments/create-order', {
        method: 'POST',
        body: JSON.stringify({ listingId: listing.id || listing._id })
      });
      const presets = created.presets || DEFAULT_PRESETS;
      setUpiId(presets.upi?.[0]?.value || DEFAULT_PRESETS.upi[0].value);
      setCardIndex(0);
      setBankCode(presets.netbanking?.[0]?.code || DEFAULT_PRESETS.netbanking[0].code);
      setMethod('upi');
      setModalOrder({ ...created, presets });
    } catch (error) {
      setMessage(error.message || 'Unable to start payment.');
    } finally {
      setBusy(false);
    }
  };

  const completePayment = async () => {
    if (!modalOrder || busy) return;
    setBusy(true);
    setMessage('');

    const presets = modalOrder.presets || DEFAULT_PRESETS;
    const selectedCard = (presets.card || DEFAULT_PRESETS.card)[cardIndex] || DEFAULT_PRESETS.card[0];
    const selectedBank = (presets.netbanking || DEFAULT_PRESETS.netbanking).find(b => b.code === bankCode) || DEFAULT_PRESETS.netbanking[0];

    const paymentMethod =
      method === 'upi' ? 'UPI' :
      method === 'card' ? 'Card' :
      'NetBanking';

    const accountLabel =
      method === 'upi' ? (upiId.trim() || 'rahul.sharma@okaxis') :
      method === 'card' ? selectedCard.number :
      selectedBank.label;

    try {
      const result = await api('/api/payments/verify', {
        method: 'POST',
        body: JSON.stringify({
          orderId: modalOrder.orderId,
          paymentMethod,
          accountLabel
        })
      });
      if (!result.success) throw new Error('Payment did not complete.');
      setModalOrder(null);
      setMessage(`Payment confirmed (${result.order?.paymentId || 'PAID'}).`);
      await onPaid?.(result.order);
    } catch (error) {
      setMessage(error.message || 'Payment failed.');
    } finally {
      setBusy(false);
    }
  };

  const presets = modalOrder?.presets || DEFAULT_PRESETS;
  const activeCard = (presets.card || DEFAULT_PRESETS.card)[cardIndex] || DEFAULT_PRESETS.card[0];

  return (
    <div className="buy-now-wrap">
      <button type="button" className="btn-primary compact" onClick={startCheckout} disabled={busy}>
        {busy && !modalOrder ? 'Opening checkout…' : 'Buy now · No inspection'}
      </button>
      {message && <small className="payment-message" role="status">{message}</small>}

      {modalOrder && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Secure Payment Checkout">
          <div className="modal demo-pay-modal">
            <div className="modal-head">
              <div>
                <div className="eyebrow">SECURE CHECKOUT</div>
                <h2>Complete Purchase</h2>
              </div>
              <button type="button" className="close-btn" onClick={() => !busy && setModalOrder(null)} aria-label="Close">×</button>
            </div>

            <div className="demo-pay-summary">
              <div>
                <b>{modalOrder.listingTitle}</b>
                <small>Seller: {modalOrder.sellerName || 'Registered Seller'} · {modalOrder.quantity}</small>
                <small>Order Ref: {modalOrder.orderId}</small>
              </div>
              <strong>₹{Number(modalOrder.amount).toLocaleString('en-IN')}</strong>
            </div>

            <div className="demo-pay-tabs" role="tablist">
              <button type="button" className={method === 'upi' ? 'active' : ''} onClick={() => setMethod('upi')}>UPI</button>
              <button type="button" className={method === 'card' ? 'active' : ''} onClick={() => setMethod('card')}>Card</button>
              <button type="button" className={method === 'netbanking' ? 'active' : ''} onClick={() => setMethod('netbanking')}>NetBanking</button>
            </div>

            {method === 'upi' && (
              <div className="demo-pay-fields">
                <label>
                  UPI ID
                  <input value={upiId} onChange={e => setUpiId(e.target.value)} placeholder="rahul.sharma@okaxis" />
                </label>
                <div className="demo-chip-row">
                  {(presets.upi || DEFAULT_PRESETS.upi).map(p => (
                    <button key={p.value} type="button" className="demo-chip" onClick={() => setUpiId(p.value)}>
                      {p.label}: {p.value}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {method === 'card' && (
              <div className="demo-pay-fields">
                <div className="demo-chip-row">
                  {(presets.card || DEFAULT_PRESETS.card).map((c, idx) => (
                    <button
                      key={c.number}
                      type="button"
                      className={`demo-chip ${cardIndex === idx ? 'selected' : ''}`}
                      onClick={() => setCardIndex(idx)}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
                <div className="demo-card-preview">
                  <div><small>CARD NUMBER</small><b>{activeCard.number}</b></div>
                  <div className="demo-card-row">
                    <div><small>HOLDER</small><b>{activeCard.holder}</b></div>
                    <div><small>EXPIRY</small><b>{activeCard.expiry}</b></div>
                    <div><small>CVV</small><b>{activeCard.cvv}</b></div>
                  </div>
                </div>
              </div>
            )}

            {method === 'netbanking' && (
              <div className="demo-pay-fields">
                <label>
                  Select Bank
                  <select value={bankCode} onChange={e => setBankCode(e.target.value)}>
                    {(presets.netbanking || DEFAULT_PRESETS.netbanking).map(b => (
                      <option key={b.code} value={b.code}>{b.label}</option>
                    ))}
                  </select>
                </label>
              </div>
            )}

            {message && <p className="auth-error" style={{ margin: '8px 0 0', fontSize: 12 }}>{message}</p>}

            <div className="modal-actions">
              <button type="button" className="btn-light" disabled={busy} onClick={() => setModalOrder(null)}>
                Cancel
              </button>
              <button type="button" className="btn-primary" disabled={busy} onClick={completePayment}>
                {busy ? 'Processing payment…' : `Pay ₹${Number(modalOrder.amount).toLocaleString('en-IN')}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
