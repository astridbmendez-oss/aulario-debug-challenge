const express = require('express');
const { all, get, run } = require('../db');

const router = express.Router();

router.get('/admin/stats', async (req, res, next) => {
  try {
    const courses = await get('SELECT COUNT(*) AS n FROM courses');
    const instructors = await get("SELECT COUNT(*) AS n FROM users WHERE role = 'instructor'");
    const enrollments = await get("SELECT COUNT(*) AS n FROM enrollments WHERE status = 'activa'");
    const capacity = await get("SELECT SUM(capacity) AS n FROM courses WHERE status = 'publicado'");
    const revenue = await get(
      `SELECT COALESCE(SUM(o.total), 0) AS n
       FROM orders o JOIN order_items oi ON oi.order_id = o.id
       WHERE o.status = 'pagada'`
    );
    res.json({
      courses: courses.n,
      instructors: instructors.n,
      enrollments: enrollments.n,
      capacity: capacity.n || 0,
      revenue: revenue.n,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/admin/courses', async (req, res, next) => {
  try {
    const rows = await all(
      `SELECT c.id, c.title, c.category, c.level, c.price, c.capacity, c.status,
              u.name AS instructor,
              (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id AND e.status = 'activa') AS enrolled
       FROM courses c JOIN users u ON u.id = c.instructor_id
       ORDER BY c.title`
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

router.put('/admin/courses/:id', async (req, res, next) => {
  try {
    const course = await get('SELECT * FROM courses WHERE id = ?', [req.params.id]);
    if (!course) return res.status(404).json({ error: 'Curso no encontrado' });

    const title = req.body.title ?? course.title;
    const price = req.body.price ?? course.price;
    const capacity = req.body.capacity ?? course.capacity;
    const status = req.body.status ?? course.status;
    const level = req.body.level ?? course.level;
    const category = req.body.category ?? course.category;

    if (!Number.isInteger(price) || price < 0) {
      return res.status(400).json({ error: 'El precio debe ser un entero en pesos, mayor o igual a 0' });
    }
    if (!Number.isInteger(capacity) || capacity < 1) {
      return res.status(400).json({ error: 'Los cupos deben ser un entero mayor a 0' });
    }
    if (!['publicado', 'en_revision', 'borrador'].includes(status)) {
      return res.status(400).json({ error: 'Estado no válido' });
    }

    await run(
      `UPDATE courses SET title = ?, price = ?, capacity = ?, status = ?, level = ?, category = ?
       WHERE id = ?`,
      [title, price, capacity, status, level, category, course.id]
    );
    const updated = await get(
      `SELECT c.id, c.title, c.category, c.level, c.price, c.capacity, c.status,
              u.name AS instructor,
              (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id AND e.status = 'activa') AS enrolled
       FROM courses c JOIN users u ON u.id = c.instructor_id WHERE c.id = ?`,
      [course.id]
    );
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
