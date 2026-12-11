const express = require('express');
const { all, get, run } = require('../db');
const { CURRENT_USER_ID } = require('../config');

const router = express.Router();

// Inscripciones del usuario con conteos de progreso.
router.get('/enrollments', async (req, res, next) => {
  try {
    const rows = await all(
      `SELECT e.id, e.course_id, e.status, e.enrolled_at,
              c.title, c.category, c.level, u.name AS instructor,
              (SELECT COUNT(*) FROM sessions s WHERE s.course_id = c.id) AS total_sessions,
              (SELECT COUNT(*) FROM session_progress sp
                 JOIN sessions s ON s.id = sp.session_id
               WHERE s.course_id = c.id) AS completed_sessions,
              (SELECT MIN(s.starts_at) FROM sessions s
               WHERE s.course_id = c.id AND s.starts_at > datetime('now')) AS next_session_at
       FROM enrollments e
       JOIN courses c ON c.id = e.course_id
       JOIN users u ON u.id = c.instructor_id
       WHERE e.user_id = ?
       ORDER BY e.enrolled_at DESC`,
      [CURRENT_USER_ID]
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// Todas las sesiones de los cursos activos del usuario (la vista de agenda filtra por semana).
router.get('/agenda', async (req, res, next) => {
  try {
    const rows = await all(
      `SELECT s.id, s.course_id, s.idx, s.title, s.starts_at, s.ends_at, c.title AS course_title
       FROM sessions s
       JOIN courses c ON c.id = s.course_id
       JOIN enrollments e ON e.course_id = s.course_id
       WHERE e.user_id = ? AND e.status = 'activa'
       ORDER BY s.starts_at`,
      [CURRENT_USER_ID]
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// Contenido del aula: sesiones del curso con su estado de completitud.
router.get('/courses/:id/classroom', async (req, res, next) => {
  try {
    const course = await get(
      `SELECT c.id, c.title, c.description, u.name AS instructor
       FROM courses c JOIN users u ON u.id = c.instructor_id WHERE c.id = ?`,
      [req.params.id]
    );
    if (!course) return res.status(404).json({ error: 'Curso no encontrado' });

    const enrollment = await get(
      "SELECT id FROM enrollments WHERE user_id = ? AND course_id = ? AND status = 'activa'",
      [CURRENT_USER_ID, course.id]
    );
    if (!enrollment) return res.status(403).json({ error: 'No estás inscrito en este curso' });

    const sessions = await all(
      `SELECT s.id, s.idx, s.title, s.description, s.starts_at, s.ends_at,
              CASE WHEN sp.id IS NULL THEN 0 ELSE 1 END AS completed
       FROM sessions s
       LEFT JOIN session_progress sp ON sp.session_id = s.id AND sp.user_id = ?
       WHERE s.course_id = ?
       ORDER BY s.idx`,
      [CURRENT_USER_ID, course.id]
    );
    res.json({ ...course, sessions });
  } catch (err) {
    next(err);
  }
});

// Marca una sesión como completada (idempotente).
router.post('/sessions/:id/complete', async (req, res, next) => {
  try {
    const session = await get('SELECT id FROM sessions WHERE id = ?', [req.params.id]);
    if (!session) return res.status(404).json({ error: 'Sesión no encontrada' });

    const existing = await get(
      'SELECT id FROM session_progress WHERE user_id = ? AND session_id = ?',
      [CURRENT_USER_ID, session.id]
    );
    if (!existing) {
      await run(
        'INSERT INTO session_progress (user_id, session_id, completed_at) VALUES (?, ?, ?)',
        [CURRENT_USER_ID, session.id, new Date().toISOString()]
      );
    }
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.get('/sessions/:id/comments', async (req, res, next) => {
  try {
    const rows = await all(
      `SELECT cm.id, cm.parent_id, cm.body, cm.created_at, u.name AS author, u.role AS author_role
       FROM comments cm JOIN users u ON u.id = cm.user_id
       WHERE cm.session_id = ?
       ORDER BY cm.created_at`,
      [req.params.id]
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

router.post('/sessions/:id/comments', async (req, res, next) => {
  try {
    const body = String(req.body.body || '').trim();
    if (!body) return res.status(400).json({ error: 'El comentario no puede estar vacío' });
    const parentId = req.body.parent_id ? parseInt(req.body.parent_id, 10) : null;

    const result = await run(
      'INSERT INTO comments (session_id, user_id, parent_id, body, created_at) VALUES (?, ?, ?, ?, ?)',
      [req.params.id, CURRENT_USER_ID, parentId, body, new Date().toISOString()]
    );
    const created = await get(
      `SELECT cm.id, cm.parent_id, cm.body, cm.created_at, u.name AS author, u.role AS author_role
       FROM comments cm JOIN users u ON u.id = cm.user_id WHERE cm.id = ?`,
      [result.lastID]
    );
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
