import { useCallback, useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../api';
import { formatDate, formatTime } from '../format';

export default function Classroom() {
  const { courseId } = useParams();
  const [course, setCourse] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [replyTo, setReplyTo] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api(`/courses/${courseId}/classroom`)
      .then((data) => {
        setCourse(data);
        const firstPending = data.sessions.find((s) => !s.completed);
        setSelectedId((firstPending || data.sessions[0])?.id ?? null);
      })
      .catch((e) => setError(e.message));
  }, [courseId]);

  useEffect(() => {
    if (!selectedId) return;
    api(`/sessions/${selectedId}/comments`).then(setComments).catch(() => setComments([]));
  }, [selectedId]);

  const selected = course?.sessions.find((s) => s.id === selectedId);

  const markComplete = useCallback(async () => {
    if (!selected) return;
    await api(`/sessions/${selected.id}/complete`, { method: 'POST' });
    setCourse({
      ...course,
      sessions: course.sessions.map((s) =>
        s.id === selected.id ? { ...s, completed: 1 } : s
      ),
    });
  }, [course]);

  if (error) return <p className="error">{error} <Link to="/inscripciones">Volver a mis inscripciones</Link></p>;
  if (!course) return <p className="muted">Cargando…</p>;

  async function submitComment(e) {
    if (!newComment.trim()) return;
    const created = await api(`/sessions/${selectedId}/comments`, {
      method: 'POST',
      body: { body: newComment, parent_id: replyTo },
    });
    setComments([...comments, created]);
    setNewComment('');
    setReplyTo(null);
  }

  const topLevel = comments.filter((c) => !c.parent_id);
  const repliesFor = (id) => comments.filter((c) => c.parent_id === id);

  return (
    <section className="classroom-layout">
      <div>
        <p className="muted small">
          <Link to="/inscripciones">Mis inscripciones</Link> / {course.title}
        </p>
        {selected ? (
          <>
            <h1>{selected.title}</h1>
            <div className="video-placeholder">
              <span>▶</span>
              <p className="small">Grabación de la sesión · {formatDate(selected.starts_at)} {formatTime(selected.starts_at)}</p>
            </div>
            <div className="session-actions">
              {selected.completed ? (
                <span className="ok">Sesión completada ✓</span>
              ) : (
                <button className="btn" onClick={markComplete}>Marcar como completada</button>
              )}
            </div>
            <h3>Descripción de la sesión</h3>
            <p>{selected.description}</p>

            <h3>Discusión ({comments.length})</h3>
            <ul className="comment-list">
              {topLevel.map((c) => (
                <li key={c.id} className="comment">
                  <p className="small">
                    <strong>{c.author}</strong>
                    {c.author_role === 'instructor' && <span className="badge badge-soft">Instructora</span>}
                    <span className="muted"> · {formatDate(c.created_at)}</span>
                  </p>
                  <p>{c.body}</p>
                  <button className="link-btn small" onClick={() => setReplyTo(c.id)}>Responder</button>
                  <ul>
                    {repliesFor(c.id).map((r) => (
                      <li key={r.id} className="comment comment-reply">
                        <p className="small">
                          <strong>{r.author}</strong>
                          {r.author_role === 'instructor' && <span className="badge badge-soft">Instructora</span>}
                          <span className="muted"> · {formatDate(r.created_at)}</span>
                        </p>
                        <p>{r.body}</p>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
            <form onSubmit={submitComment} className="comment-form">
              {replyTo && (
                <p className="muted small">
                  Respondiendo al comentario #{replyTo}{' '}
                  <button type="button" className="link-btn" onClick={() => setReplyTo(null)}>cancelar</button>
                </p>
              )}
              <textarea
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Escribe un comentario o pregunta…"
                rows={3}
              />
              <button className="btn" type="submit">Publicar</button>
            </form>
          </>
        ) : (
          <p className="muted">Este curso todavía no tiene sesiones.</p>
        )}
      </div>

      <aside className="card">
        <h3>Temario del curso</h3>
        <p className="muted small">{course.instructor}</p>
        <ul className="syllabus">
          {course.sessions.map((s) => (
            <li key={s.id}>
              <button
                className={`syllabus-item ${s.id === selectedId ? 'syllabus-active' : ''}`}
                onClick={() => setSelectedId(s.id)}
              >
                <span className={`syllabus-check ${s.completed ? 'done' : ''}`}>
                  {s.completed ? '✓' : s.idx}
                </span>
                <span>
                  {s.title}
                  <span className="muted small block">{formatDate(s.starts_at)}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </aside>
    </section>
  );
}
