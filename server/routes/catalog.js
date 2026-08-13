const express = require('express');
const { all, get } = require('../db');
const { CURRENT_USER_ID } = require('../config');

const router = express.Router();

// Catálogo con búsqueda, filtros y paginación.
router.get('/courses', async (req, res, next) => {
  try {
    const { q = '', category = '', level = '' } = req.query;
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(24, parseInt(req.query.limit, 10) || 6);
    const offset = (page - 1) * limit;

    const where = ["c.status = 'publicado'"];
    const params = [];
    if (q) {
      where.push('c.title LIKE ?');
      params.push(`${q}%`);
    }
    if (category) {
      where.push('c.category = ?');
      params.push(category);
    }
    if (level) {
      where.push('c.level = ?');
      params.push(level);
    }
    const whereSql = where.join(' AND ');

    const totalRow = await get(
      "SELECT COUNT(*) AS total FROM courses c WHERE c.status = 'publicado'"
    );
    const items = await all(
      `SELECT c.id, c.title, c.description, c.category, c.level, c.price, c.capacity, c.featured,
              u.name AS instructor,
              (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id AND e.status = 'activa') AS enrolled,
              (SELECT COUNT(*) FROM sessions s WHERE s.course_id = c.id) AS session_count,
              (SELECT MIN(s.starts_at) FROM sessions s WHERE s.course_id = c.id AND s.starts_at > datetime('now')) AS next_session_at
       FROM courses c
       JOIN users u ON u.id = c.instructor_id
       WHERE ${whereSql}
       ORDER BY c.featured DESC, c.title
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );
    res.json({ items, total: totalRow.total, page, limit });
  } catch (err) {
    next(err);
  }
});

// Cursos destacados para la franja superior del catálogo.
router.get('/courses/featured', async (req, res, next) => {
  try {
    const items = await all(
      `SELECT c.id, c.title, c.category, c.level, c.price, u.name AS instructor
       FROM courses c JOIN users u ON u.id = c.instructor_id
       WHERE c.status = 'publicado' AND c.featured = 1
       ORDER BY c.title`
    );
    res.json(items);
  } catch (err) {
    next(err);
  }
});

router.get('/courses/categories', async (req, res, next) => {
  try {
    const rows = await all(
      `SELECT DISTINCT category FROM courses WHERE status = 'publicado' ORDER BY category`
    );
    res.json(rows.map((r) => r.category));
  } catch (err) {
    next(err);
  }
});

// Detalle de un curso con sus sesiones.
router.get('/courses/:id', async (req, res, next) => {
  try {
    const course = await get(
      `SELECT c.*, u.name AS instructor,
              (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id AND e.status = 'activa') AS enrolled
       FROM courses c JOIN users u ON u.id = c.instructor_id
       WHERE c.id = ?`,
      [req.params.id]
    );
    if (!course) return res.status(404).json({ error: 'Curso no encontrado' });

    const sessions = await all(
      'SELECT id, idx, title, description, starts_at, ends_at FROM sessions WHERE course_id = ? ORDER BY idx',
      [course.id]
    );
    const enrollment = await get(
      "SELECT id FROM enrollments WHERE user_id = ? AND course_id = ? AND status = 'activa'",
      [CURRENT_USER_ID, course.id]
    );
    const cartItem = await get(
      'SELECT id FROM cart_items WHERE user_id = ? AND course_id = ?',
      [CURRENT_USER_ID, course.id]
    );
    res.json({
      ...course,
      sessions,
      is_enrolled: Boolean(enrollment),
      in_cart: Boolean(cartItem),
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
