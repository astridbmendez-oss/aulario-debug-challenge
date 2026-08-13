const express = require('express');
const { get, run } = require('../db');
const { CURRENT_USER_ID } = require('../config');

const router = express.Router();

router.get('/settings', async (req, res, next) => {
  try {
    let settings = await get('SELECT * FROM settings WHERE user_id = ?', [CURRENT_USER_ID]);
    if (!settings) {
      await run('INSERT INTO settings (user_id) VALUES (?)', [CURRENT_USER_ID]);
      settings = await get('SELECT * FROM settings WHERE user_id = ?', [CURRENT_USER_ID]);
    }
    const user = await get('SELECT name, email, role FROM users WHERE id = ?', [CURRENT_USER_ID]);
    res.json({ ...settings, ...user });
  } catch (err) {
    next(err);
  }
});

router.put('/settings', async (req, res, next) => {
  try {
    const current = await get('SELECT * FROM settings WHERE user_id = ?', [CURRENT_USER_ID]);
    if (!current) return res.status(404).json({ error: 'Ajustes no encontrados' });

    const timezone = req.body.timezone ?? current.timezone;
    const language = req.body.language ?? current.language;
    const flags = {};
    for (const key of ['notif_session_reminders', 'notif_quota', 'notif_news', 'notif_weekly']) {
      const value = req.body[key] || current[key];
      flags[key] = value ? 1 : 0;
    }

    await run(
      `UPDATE settings SET timezone = ?, language = ?,
         notif_session_reminders = ?, notif_quota = ?, notif_news = ?, notif_weekly = ?
       WHERE user_id = ?`,
      [timezone, language, flags.notif_session_reminders, flags.notif_quota,
        flags.notif_news, flags.notif_weekly, CURRENT_USER_ID]
    );
    const updated = await get('SELECT * FROM settings WHERE user_id = ?', [CURRENT_USER_ID]);
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
