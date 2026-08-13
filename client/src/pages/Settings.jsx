import { useEffect, useState } from 'react';
import { api } from '../api';

const TIMEZONES = [
  'America/Bogota',
  'America/Mexico_City',
  'America/Lima',
  'America/Argentina/Buenos_Aires',
  'America/Santiago',
];

const NOTIFICATIONS = [
  ['notif_session_reminders', 'Recordatorios de sesión', 'Un correo 24 horas antes de cada sesión en vivo.'],
  ['notif_quota', 'Alertas de cupos', 'Aviso cuando un curso que sigues está por llenarse.'],
  ['notif_news', 'Novedades del catálogo', 'Cursos nuevos y fechas de apertura.'],
  ['notif_weekly', 'Resumen semanal', 'Tu progreso y próximas sesiones, cada lunes.'],
];

export default function Settings() {
  const [settings, setSettings] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api('/settings').then(setSettings).catch((e) => setError(e.message));
  }, []);

  if (error) return <p className="error">{error}</p>;
  if (!settings) return <p className="muted">Cargando…</p>;

  function setField(key, value) {
    setMessage('');
    setSettings({ ...settings, [key]: value });
  }

  async function save() {
    setError('');
    try {
      const updated = await api('/settings', {
        method: 'PUT',
        body: {
          timezone: settings.timezone,
          language: settings.language,
          notif_session_reminders: Boolean(settings.notif_session_reminders),
          notif_quota: Boolean(settings.notif_quota),
          notif_news: Boolean(settings.notif_quota),
          notif_weekly: Boolean(settings.notif_weekly),
        },
      });
      setSettings({ ...settings, ...updated });
      setMessage('Cambios guardados.');
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <section className="settings-page">
      <h1>Ajustes</h1>
      <p className="muted">Preferencias de tu cuenta y notificaciones.</p>

      <div className="card">
        <h3>Cuenta</h3>
        <p><strong>{settings.name}</strong> · <span className="muted">{settings.email}</span></p>
        <div className="settings-grid">
          <label>
            Zona horaria
            <select value={settings.timezone} onChange={(e) => setField('timezone', e.target.value)}>
              {TIMEZONES.map((tz) => <option key={tz} value={tz}>{tz}</option>)}
            </select>
          </label>
          <label>
            Idioma
            <select value={settings.language} onChange={(e) => setField('language', e.target.value)}>
              <option value="es">Español</option>
              <option value="en">English</option>
            </select>
          </label>
        </div>
      </div>

      <div className="card">
        <h3>Notificaciones</h3>
        {NOTIFICATIONS.map(([key, label, hint]) => (
          <label key={key} className="toggle-row">
            <span>
              <strong>{label}</strong>
              <span className="muted small block">{hint}</span>
            </span>
            <input
              type="checkbox"
              checked={Boolean(settings[key])}
              onChange={(e) => setField(key, e.target.checked)}
            />
          </label>
        ))}
      </div>

      {message && <p className="ok">{message}</p>}
      <button className="btn" onClick={save}>Guardar cambios</button>
    </section>
  );
}
