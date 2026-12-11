// Hipótesis bug 18: en GET /api/courses/:id/classroom, `sp.user_id = ?` está en
// el WHERE de un LEFT JOIN session_progress, así que se descartan las sesiones
// sin progreso del usuario actual (el LEFT JOIN actúa como INNER JOIN).
// Estos tests afirman el comportamiento correcto: fallan si la hipótesis es cierta.
const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('../server/app');
const { all } = require('../server/db');

let server;
let baseUrl;

test.before(() => {
  server = app.listen(0);
  const { port } = server.address();
  baseUrl = `http://localhost:${port}`;
});

test.after(() => {
  server.close();
});

// Fuente independiente: SQL directo sobre las tablas, sin JOIN con progreso.
async function idsSesionesDelCurso(courseId) {
  const rows = await all('SELECT id FROM sessions WHERE course_id = ? ORDER BY idx', [courseId]);
  return rows.map((r) => r.id);
}

async function idsCompletadasPor(userId, courseId) {
  const rows = await all(
    `SELECT sp.session_id AS id FROM session_progress sp
     JOIN sessions s ON s.id = sp.session_id
     WHERE sp.user_id = ? AND s.course_id = ?`,
    [userId, courseId]
  );
  return rows.map((r) => r.id);
}

test('el aula del curso 1 incluye las sesiones que solo completaron otros usuarios, marcadas como no completadas', async () => {
  const courseId = 1;
  const todas = await idsSesionesDelCurso(courseId);
  const deU1 = await idsCompletadasPor(1, courseId);
  const deOtros = (await all(
    `SELECT DISTINCT sp.session_id AS id FROM session_progress sp
     JOIN sessions s ON s.id = sp.session_id
     WHERE sp.user_id <> 1 AND s.course_id = ?`,
    [courseId]
  )).map((r) => r.id);
  const soloDeOtros = deOtros.filter((id) => !deU1.includes(id));
  const sinNadie = todas.filter((id) => !deU1.includes(id) && !deOtros.includes(id));

  const res = await fetch(`${baseUrl}/api/courses/${courseId}/classroom`);
  assert.equal(res.status, 200);
  const body = await res.json();
  const devueltas = body.sessions.map((s) => s.id);
  console.log(`[curso 1] total=${todas.length} completadas_u1=${JSON.stringify(deU1)} solo_de_otros=${JSON.stringify(soloDeOtros)} sin_progreso_de_nadie=${JSON.stringify(sinNadie)} devueltas=${JSON.stringify(devueltas)}`);

  assert.deepEqual(devueltas, todas, `el aula debería listar las ${todas.length} sesiones; listó ${JSON.stringify(devueltas)} (completadas por u1: ${JSON.stringify(deU1)})`);
  for (const s of body.sessions) {
    assert.equal(s.completed, deU1.includes(s.id) ? 1 : 0, `completed incorrecto en la sesión ${s.id}`);
  }
});

test('tras comprar el curso 4 (sin progreso del usuario), el aula lista sus 8 sesiones', async () => {
  const courseId = 4;
  const add = await fetch(`${baseUrl}/api/cart`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ course_id: courseId }),
  });
  assert.equal(add.status, 201);
  const checkout = await fetch(`${baseUrl}/api/checkout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ payment_method: 'tarjeta' }),
  });
  assert.ok(checkout.ok, `checkout falló: ${checkout.status}`);

  const todas = await idsSesionesDelCurso(courseId);
  const deU1 = await idsCompletadasPor(1, courseId);
  assert.equal(deU1.length, 0, 'precondición: sin progreso del usuario 1 en el curso 4');

  const res = await fetch(`${baseUrl}/api/courses/${courseId}/classroom`);
  assert.equal(res.status, 200);
  const body = await res.json();
  console.log(`[curso 4 comprado] total=${todas.length} devueltas=${body.sessions.length}`);
  assert.equal(body.sessions.length, todas.length, `el aula debería listar ${todas.length} sesiones; listó ${body.sessions.length}`);
});
