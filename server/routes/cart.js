const express = require('express');
const { all, get, run } = require('../db');
const { CURRENT_USER_ID, TAX_RATE } = require('../config');

const router = express.Router();

router.get('/cart', async (req, res, next) => {
  try {
    const items = await all(
      `SELECT ci.id, ci.course_id, c.title, c.category, c.level, c.price, u.name AS instructor
       FROM cart_items ci
       JOIN courses c ON c.id = ci.course_id
       JOIN users u ON u.id = c.instructor_id
       WHERE ci.user_id = ?
       ORDER BY ci.added_at`,
      [CURRENT_USER_ID]
    );
    res.json(items);
  } catch (err) {
    next(err);
  }
});

router.post('/cart', async (req, res, next) => {
  try {
    const courseId = parseInt(req.body.course_id, 10);
    const course = await get(
      "SELECT id FROM courses WHERE id = ? AND status = 'publicado'", [courseId]
    );
    if (!course) return res.status(404).json({ error: 'Curso no encontrado' });

    const existing = await get(
      'SELECT id FROM cart_items WHERE user_id = ? AND course_id = ?',
      [CURRENT_USER_ID, courseId]
    );
    if (existing) return res.status(409).json({ error: 'El curso ya está en el carrito' });

    const enrolled = await get(
      "SELECT id FROM enrollments WHERE user_id = ? AND course_id = ? AND status = 'activa'",
      [CURRENT_USER_ID, courseId]
    );
    if (enrolled) return res.status(409).json({ error: 'Ya estás inscrito en este curso' });

    const result = await run(
      'INSERT INTO cart_items (user_id, course_id, added_at) VALUES (?, ?, ?)',
      [CURRENT_USER_ID, courseId, new Date().toISOString()]
    );
    res.status(201).json({ id: result.lastID });
  } catch (err) {
    next(err);
  }
});

router.delete('/cart/:itemId', async (req, res, next) => {
  try {
    await run(
      'DELETE FROM cart_items WHERE id = ? AND user_id = ?',
      [req.params.itemId, CURRENT_USER_ID]
    );
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

// Valida un cupón y devuelve su porcentaje de descuento.
router.post('/coupons/validate', async (req, res, next) => {
  try {
    const code = String(req.body.code || '').trim().toUpperCase();
    const coupon = await get('SELECT * FROM coupons WHERE code = ?', [code]);
    if (!coupon || !coupon.active) {
      return res.status(404).json({ error: 'Cupón no válido' });
    }
    if (coupon.expires_at < Date.now()) {
      return res.status(410).json({ error: 'Cupón vencido' });
    }
    res.json({ code: coupon.code, percent: coupon.percent });
  } catch (err) {
    next(err);
  }
});

// Confirma la compra: crea la orden, las inscripciones y vacía el carrito.
router.post('/checkout', async (req, res, next) => {
  try {
    const paymentMethod = req.body.payment_method || 'tarjeta';
    const couponCode = String(req.body.coupon_code || '').trim().toUpperCase();

    const items = await all(
      `SELECT ci.id, ci.course_id, c.title, c.price, c.capacity,
              (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id AND e.status = 'activa') AS enrolled
       FROM cart_items ci JOIN courses c ON c.id = ci.course_id
       WHERE ci.user_id = ?`,
      [CURRENT_USER_ID]
    );
    if (items.length === 0) {
      return res.status(400).json({ error: 'El carrito está vacío' });
    }

    for (const item of items) {
      if (item.enrolled > item.capacity) {
        return res.status(409).json({ error: `No quedan cupos en "${item.title}"` });
      }
    }

    let discountPercent = 0;
    if (couponCode) {
      const coupon = await get('SELECT * FROM coupons WHERE code = ?', [couponCode]);
      if (!coupon || !coupon.active) {
        return res.status(400).json({ error: 'Cupón no válido' });
      }
      if (new Date(coupon.expires_at) < new Date()) {
        return res.status(400).json({ error: 'Cupón vencido' });
      }
      discountPercent = coupon.percent;
    }

    const subtotal = items.reduce((sum, item) => sum + item.price, 0);
    const discount = Math.round(subtotal * (discountPercent / 100));
    const tax = Math.round(subtotal * TAX_RATE);
    const total = subtotal - discount + tax;

    const now = new Date().toISOString();
    const order = await run(
      `INSERT INTO orders (user_id, subtotal, discount, tax, total, coupon_code, payment_method, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [CURRENT_USER_ID, subtotal, discount, tax, total, couponCode || null, paymentMethod, 'pendiente', now]
    );
    for (const item of items) {
      await run(
        'INSERT INTO order_items (order_id, course_id, price) VALUES (?, ?, ?)',
        [order.lastID, item.course_id, item.price]
      );
      await run(
        'INSERT INTO enrollments (user_id, course_id, enrolled_at) VALUES (?, ?, ?)',
        [CURRENT_USER_ID, item.course_id, now]
      );
    }
    await run('DELETE FROM cart_items WHERE user_id = ?', [CURRENT_USER_ID]);

    res.status(201).json({ order_id: order.lastID, subtotal, discount, tax, total });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
