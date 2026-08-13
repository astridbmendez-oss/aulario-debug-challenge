import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { formatTime, formatDayMonth } from '../format';

const DAY_MS = 24 * 60 * 60 * 1000;
const DAY_NAMES = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

// Lunes de la semana que contiene `date`, a medianoche local.
function mondayOf(date) {
  const d = new Date(date);
  const shift = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - shift);
  d.setHours(0, 0, 0, 0);
  return d;
}

export default function Agenda() {
  const [sessions, setSessions] = useState([]);
  const [weekStart, setWeekStart] = useState(() => mondayOf(new Date()));
  const [error, setError] = useState('');

  useEffect(() => {
    api('/agenda').then(setSessions).catch((e) => setError(e.message));
  }, []);

  const days = Array.from({ length: 7 }, (_, i) => new Date(weekStart.getTime() + i * DAY_MS));
  const weekEnd = new Date(weekStart.getTime() + 6 * DAY_MS);
  const today = new Date();

  function sessionsFor(day) {
    return sessions.filter((s) => {
      const d = new Date(s.starts_at);
      return (
        d.getFullYear() === day.getFullYear() &&
        d.getMonth() === day.getMonth() &&
        d.getDate() === day.getDate()
      );
    });
  }

  function isToday(day) {
    return (
      day.getFullYear() === today.getFullYear() &&
      day.getMonth() === today.getMonth() &&
      day.getDate() === today.getDate()
    );
  }

  const courseIds = [...new Set(sessions.map((s) => s.course_id))];

  return (
    <section>
      <h1>Agenda</h1>
      <p className="muted">Las sesiones en vivo de tus cursos activos.</p>

      <div className="agenda-controls">
        <button
          className="btn btn-ghost"
          onClick={() => { weekStart.setDate(weekStart.getDate() - 7); setWeekStart(weekStart); }}
        >
          ← Semana anterior
        </button>
        <strong>{formatDayMonth(weekStart.toISOString())} – {formatDayMonth(weekEnd.toISOString())}</strong>
        <button
          className="btn btn-ghost"
          onClick={() => { weekStart.setDate(weekStart.getDate() + 7); setWeekStart(weekStart); }}
        >
          Semana siguiente →
        </button>
        <button className="btn btn-ghost" onClick={() => setWeekStart(mondayOf(new Date()))}>
          Hoy
        </button>
      </div>

      {error && <p className="error">{error}</p>}

      <div className="agenda-grid">
        {days.map((day, i) => (
          <div key={day.toISOString()} className={`agenda-day ${isToday(day) ? 'agenda-today' : ''}`}>
            <header>
              <span className="muted small">{DAY_NAMES[day.getDay()]}</span>
              <strong>{day.getDate()}</strong>
            </header>
            {sessionsFor(day).map((s) => (
              <Link
                key={s.id}
                to={`/aula/${s.course_id}`}
                className={`agenda-event event-c${courseIds.indexOf(s.course_id) % 5}`}
              >
                <span className="small">{formatTime(s.starts_at)}</span>
                <strong className="small">{s.course_title}</strong>
                <span className="small muted">{s.title}</span>
              </Link>
            ))}
          </div>
        ))}
      </div>

      <div className="agenda-legend small muted">
        {courseIds.map((id, i) => {
          const s = sessions.find((x) => x.course_id === id);
          return (
            <span key={id}>
              <i className={`legend-dot event-c${i % 5}`} /> {s.course_title}
            </span>
          );
        })}
      </div>
    </section>
  );
}
