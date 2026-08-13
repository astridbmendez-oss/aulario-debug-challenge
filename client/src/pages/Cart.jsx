import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { money } from '../format';
import { useCart } from '../CartContext.jsx';

const TAX_RATE = 0.19;
const PAYMENT_METHODS = [
  ['tarjeta', 'Tarjeta', 'Crédito o débito'],
  ['pse', 'PSE', 'Débito desde tu banco'],
  ['nequi', 'Nequi', 'Pago desde la app'],
];

export default function Cart() {
  const { items, remove, refresh } = useCart();
  const navigate = useNavigate();
  const [couponInput, setCouponInput] = useState('');
  const [coupon, setCoupon] = useState(null); // { code, percent }
  const [couponError, setCouponError] = useState('');
  const [method, setMethod] = useState('tarjeta');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const subtotal = items.reduce((sum, item) => sum + item.price, 0);
  const discount = coupon ? Math.round(subtotal * (coupon.percent / 100)) : 0;
  const tax = Math.round((subtotal - discount) * TAX_RATE);
  const total = subtotal - discount + tax;

  async function applyCoupon() {
    setCouponError('');
    try {
      const data = await api('/coupons/validate', { method: 'POST', body: { code: couponInput } });
      setCoupon(data);
    } catch (e) {
      setCoupon(null);
      setCouponError(e.message);
    }
  }

  async function checkout() {
    setSubmitting(true);
    setError('');
    try {
      await api('/checkout', {
        method: 'POST',
        body: { payment_method: method, coupon_code: coupon ? coupon.code : '' },
      });
      await refresh();
      navigate('/inscripciones');
    } catch (e) {
      setError(e.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (items.length === 0) {
    return (
      <section>
        <h1>Tu carrito</h1>
        <p className="muted">El carrito está vacío. <Link to="/catalogo">Explora el catálogo</Link>.</p>
      </section>
    );
  }

  return (
    <section className="detail-layout">
      <div>
        <h1>Tu carrito <span className="badge badge-soft">{items.length} cursos</span></h1>
        <ul className="cart-list">
          {items.map((item) => (
            <li key={item.id} className="card cart-row">
              <div>
                <strong>{item.title}</strong>
                <p className="muted small">{item.instructor} · {item.level}</p>
              </div>
              <div className="cart-row-right">
                <strong>{money(item.price)}</strong>
                <button className="btn btn-ghost small" onClick={() => remove(item.course_id)}>Quitar</button>
              </div>
            </li>
          ))}
        </ul>

        <div className="card">
          <h3>Cupón de descuento</h3>
          <div className="coupon-row">
            <input
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value)}
              placeholder="Código del cupón"
            />
            <button className="btn btn-ghost" onClick={applyCoupon}>Aplicar</button>
          </div>
          {coupon && <p className="ok small">Cupón {coupon.code}: −{coupon.percent}% aplicado.</p>}
          {couponError && <p className="error small">{couponError}</p>}
        </div>

        <div className="card">
          <h3>Método de pago</h3>
          <div className="payment-methods">
            {PAYMENT_METHODS.map(([value, label, hint]) => (
              <label key={value} className={`payment ${method === value ? 'payment-active' : ''}`}>
                <input
                  type="radio"
                  name="payment"
                  value={value}
                  checked={method === value}
                  onChange={() => setMethod(value)}
                />
                <strong>{label}</strong>
                <span className="muted small">{hint}</span>
              </label>
            ))}
          </div>
        </div>
      </div>

      <aside className="card buy-card">
        <h3>Resumen del pedido</h3>
        <dl className="summary">
          <div><dt>Subtotal</dt><dd>{money(subtotal)}</dd></div>
          <div><dt>Descuento</dt><dd>−{money(discount)}</dd></div>
          <div><dt>IVA (19%)</dt><dd>{money(tax)}</dd></div>
          <div className="summary-total"><dt>Total a pagar</dt><dd>{money(total)}</dd></div>
        </dl>
        <button className="btn btn-block" disabled={submitting} onClick={checkout}>
          {submitting ? 'Procesando…' : 'Confirmar inscripción'}
        </button>
        {error && <p className="error small">{error}</p>}
        <p className="muted small">
          Al confirmar aceptas los términos del servicio. Recibirás la factura en tu correo.
        </p>
      </aside>
    </section>
  );
}
