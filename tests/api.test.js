// Suite de humo del API: confirma que el servidor levanta y las rutas
// principales responden con la forma esperada. Corre contra datos recién
// sembrados (ver npm test) y no depende de valores calculados que puedan
// variar entre corridas.
const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('../server/app');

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

test('GET /api/courses devuelve el listado del catálogo', async () => {
  const res = await fetch(`${baseUrl}/api/courses`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.ok(Array.isArray(body.items));
  assert.ok(body.items.length > 0);
  assert.ok('id' in body.items[0]);
  assert.ok('title' in body.items[0]);
  assert.ok('price' in body.items[0]);
});

test('GET /api/courses/:id devuelve el detalle con sus sesiones', async () => {
  const res = await fetch(`${baseUrl}/api/courses/1`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.id, 1);
  assert.ok(Array.isArray(body.sessions));
  assert.ok(body.sessions.length > 0);
});

test('GET /api/courses/:id con un id inexistente responde 404', async () => {
  const res = await fetch(`${baseUrl}/api/courses/999999`);
  assert.equal(res.status, 404);
});

test('agregar un curso al carrito lo deja disponible en GET /api/cart', async () => {
  const courseId = 2;
  const addRes = await fetch(`${baseUrl}/api/cart`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ course_id: courseId }),
  });
  assert.equal(addRes.status, 201);
  const { id: itemId } = await addRes.json();

  const cartRes = await fetch(`${baseUrl}/api/cart`);
  const items = await cartRes.json();
  assert.ok(items.some((item) => item.course_id === courseId));

  // Limpieza para no afectar otras corridas de la suite.
  await fetch(`${baseUrl}/api/cart/${itemId}`, { method: 'DELETE' });
});

test('GET /api/admin/stats devuelve las métricas como números', async () => {
  const res = await fetch(`${baseUrl}/api/admin/stats`);
  assert.equal(res.status, 200);
  const body = await res.json();
  for (const key of ['courses', 'instructors', 'enrollments', 'capacity', 'revenue']) {
    assert.equal(typeof body[key], 'number', `${key} debería ser un número`);
  }
});
