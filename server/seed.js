// Crea el esquema y carga datos de prueba en data/learning-platform.db
// Uso: npm run seed
const { run, db } = require('./db');

const DAY = 24 * 60 * 60 * 1000;

function iso(date) {
  return date.toISOString();
}

// Sesiones semanales: la primera arranca `startOffsetDays` días desde hoy (negativo = pasado).
function sessionDates(startOffsetDays, count) {
  const dates = [];
  const base = new Date();
  base.setHours(18, 0, 0, 0); // 6pm hora local
  for (let i = 0; i < count; i++) {
    dates.push(new Date(base.getTime() + (startOffsetDays + i * 7) * DAY));
  }
  return dates;
}

async function main() {
  await run('PRAGMA foreign_keys = ON');

  const tables = [
    'comments', 'session_progress', 'order_items', 'orders', 'cart_items',
    'enrollments', 'sessions', 'courses', 'coupons', 'settings', 'users',
  ];
  for (const t of tables) await run(`DROP TABLE IF EXISTS ${t}`);

  await run(`CREATE TABLE users (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    role TEXT NOT NULL DEFAULT 'student'
  )`);

  await run(`CREATE TABLE courses (
    id INTEGER PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    category TEXT NOT NULL,
    level TEXT NOT NULL,
    price INTEGER NOT NULL,
    capacity INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'publicado',
    featured INTEGER NOT NULL DEFAULT 0,
    instructor_id INTEGER NOT NULL REFERENCES users(id)
  )`);

  await run(`CREATE TABLE sessions (
    id INTEGER PRIMARY KEY,
    course_id INTEGER NOT NULL REFERENCES courses(id),
    idx INTEGER NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    starts_at TEXT NOT NULL,
    ends_at TEXT NOT NULL
  )`);

  await run(`CREATE TABLE enrollments (
    id INTEGER PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id),
    course_id INTEGER NOT NULL REFERENCES courses(id),
    status TEXT NOT NULL DEFAULT 'activa',
    enrolled_at TEXT NOT NULL
  )`);

  await run(`CREATE TABLE session_progress (
    id INTEGER PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id),
    session_id INTEGER NOT NULL REFERENCES sessions(id),
    completed_at TEXT NOT NULL
  )`);

  await run(`CREATE TABLE cart_items (
    id INTEGER PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id),
    course_id INTEGER NOT NULL REFERENCES courses(id),
    added_at TEXT NOT NULL
  )`);

  await run(`CREATE TABLE coupons (
    id INTEGER PRIMARY KEY,
    code TEXT NOT NULL UNIQUE,
    percent INTEGER NOT NULL,
    active INTEGER NOT NULL DEFAULT 1,
    expires_at TEXT NOT NULL
  )`);

  await run(`CREATE TABLE orders (
    id INTEGER PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id),
    subtotal INTEGER NOT NULL,
    discount INTEGER NOT NULL DEFAULT 0,
    tax INTEGER NOT NULL,
    total INTEGER NOT NULL,
    coupon_code TEXT,
    payment_method TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pagada',
    created_at TEXT NOT NULL
  )`);

  await run(`CREATE TABLE order_items (
    id INTEGER PRIMARY KEY,
    order_id INTEGER NOT NULL REFERENCES orders(id),
    course_id INTEGER NOT NULL REFERENCES courses(id),
    price INTEGER NOT NULL
  )`);

  await run(`CREATE TABLE comments (
    id INTEGER PRIMARY KEY,
    session_id INTEGER NOT NULL REFERENCES sessions(id),
    user_id INTEGER NOT NULL REFERENCES users(id),
    parent_id INTEGER REFERENCES comments(id),
    body TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`);

  await run(`CREATE TABLE settings (
    user_id INTEGER PRIMARY KEY REFERENCES users(id),
    timezone TEXT NOT NULL DEFAULT 'America/Bogota',
    language TEXT NOT NULL DEFAULT 'es',
    notif_session_reminders INTEGER NOT NULL DEFAULT 1,
    notif_quota INTEGER NOT NULL DEFAULT 1,
    notif_news INTEGER NOT NULL DEFAULT 0,
    notif_weekly INTEGER NOT NULL DEFAULT 1
  )`);

  // --- Usuarios ---
  const users = [
    [1, 'Dani Rojas', 'dani@lab10.ai', 'admin'],
    [2, 'Lucía Marín', 'lucia@lab10.ai', 'instructor'],
    [3, 'Andrés Vega', 'andres@lab10.ai', 'instructor'],
    [4, 'Sara Duarte', 'sara@lab10.ai', 'instructor'],
    [5, 'Camilo Prieto', 'camilo@lab10.ai', 'instructor'],
    [6, 'Marta Salas', 'marta@lab10.ai', 'instructor'],
    [7, 'Jorge Lema', 'jorge@lab10.ai', 'instructor'],
    [8, 'Paula Ortiz', 'paula@ejemplo.com', 'student'],
    [9, 'Iván Castro', 'ivan@ejemplo.com', 'student'],
    [10, 'Nora Pineda', 'nora@ejemplo.com', 'student'],
  ];
  for (const u of users) {
    await run('INSERT INTO users (id, name, email, role) VALUES (?, ?, ?, ?)', u);
  }

  // --- Cursos ---
  // [id, título, categoría, nivel, precio COP, cupos, estado, destacado, instructor, offset primera sesión (días)]
  const courses = [
    [1, 'Diseño de Sistemas de Producto', 'Diseño', 'Intermedio', 420000, 30, 'publicado', 1, 2, -28],
    [2, 'Investigación de Usuarios Aplicada', 'Diseño', 'Inicial', 360000, 25, 'publicado', 0, 3, -7],
    [3, 'Análisis de Producto y Métricas', 'Producto', 'Intermedio', 345000, 35, 'publicado', 0, 4, -14],
    [4, 'Arquitectura de Software en la Nube', 'Cloud', 'Avanzado', 500000, 20, 'publicado', 1, 5, 3],
    [5, 'Fundamentos de Programación en Python', 'Datos', 'Inicial', 310000, 40, 'publicado', 0, 6, -21],
    [6, 'Liderazgo de Equipos Técnicos', 'Liderazgo', 'Intermedio', 480000, 25, 'publicado', 0, 7, 5],
    [7, 'Fundamentos de Machine Learning', 'IA', 'Intermedio', 450000, 30, 'publicado', 0, 6, 10],
    [8, 'Ética y Gobernanza de Datos', 'Datos', 'Inicial', 290000, 30, 'en_revision', 0, 4, 30],
  ];
  const descriptions = {
    1: 'Aprende a construir y escalar un sistema de diseño de producto: tokens, componentes, documentación y gobernanza para equipos que crecen.',
    2: 'Metodologías prácticas de research: entrevistas, encuestas, tests de usabilidad y síntesis de hallazgos para decisiones de producto.',
    3: 'Define métricas accionables, construye dashboards y aprende a leer datos de producto para priorizar con evidencia.',
    4: 'Diseña arquitecturas resilientes en la nube: contenedores, colas, escalado automático y costos bajo control.',
    5: 'Desde cero: sintaxis, estructuras de datos, funciones y un proyecto final con datos reales.',
    6: 'Herramientas para liderar equipos técnicos: feedback, delegación, planeación y conversaciones difíciles.',
    7: 'Modelos supervisados y no supervisados, evaluación y puesta en producción de un primer modelo.',
    8: 'Marcos regulatorios, privacidad y uso responsable de datos en organizaciones latinoamericanas.',
  };
  const sessionTopics = [
    'Fundamentos y panorama general',
    'Herramientas de trabajo',
    'Tokens: color, tipografía y espaciado',
    'Componentes, estados y accesibilidad',
    'Documentación y gobernanza',
    'Métricas y adopción',
    'Casos reales y anti-patrones',
    'Proyecto final y revisión de pares',
  ];

  for (const c of courses) {
    const [id, title, category, level, price, capacity, status, featured, instructorId, offset] = c;
    await run(
      `INSERT INTO courses (id, title, description, category, level, price, capacity, status, featured, instructor_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, title, descriptions[id], category, level, price, capacity, status, featured, instructorId]
    );
    if (status !== 'publicado') continue;
    const dates = sessionDates(offset, 8);
    for (let i = 0; i < dates.length; i++) {
      const start = dates[i];
      const end = new Date(start.getTime() + 2 * 60 * 60 * 1000);
      await run(
        `INSERT INTO sessions (course_id, idx, title, description, starts_at, ends_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [id, i + 1, `Sesión ${i + 1} · ${sessionTopics[i]}`,
          `En esta sesión trabajamos "${sessionTopics[i]}" con ejercicios guiados y espacio de preguntas.`,
          iso(start), iso(end)]
      );
    }
  }

  // --- Inscripciones del usuario 1 y otros estudiantes ---
  const now = new Date();
  const enrollments = [
    [1, 1], [1, 3], [1, 5],
    [8, 1], [8, 3], [9, 1], [9, 5], [10, 1], [10, 6],
  ];
  for (const [userId, courseId] of enrollments) {
    await run(
      'INSERT INTO enrollments (user_id, course_id, enrolled_at) VALUES (?, ?, ?)',
      [userId, courseId, iso(new Date(now.getTime() - 30 * DAY))]
    );
  }

  // Progreso de los estudiantes: cada uno completó las primeras sesiones de sus cursos.
  const progress = [
    [1, 1, 3], // Dani, curso 1: 3 sesiones vistas
    [1, 3, 2], // Dani, curso 3: 2 sesiones vistas
    [1, 5, 4], // Dani, curso 5: 4 sesiones vistas
    [8, 1, 5], // Paula, curso 1
    [8, 3, 1], // Paula, curso 3
    [9, 1, 2], // Iván, curso 1
    [9, 5, 3], // Iván, curso 5
    [10, 1, 4], // Nora, curso 1
  ];
  for (const [userId, courseId, count] of progress) {
    const rows = await allRows(
      'SELECT id FROM sessions WHERE course_id = ? ORDER BY idx LIMIT ?',
      [courseId, count]
    );
    for (const row of rows) {
      await run(
        'INSERT INTO session_progress (user_id, session_id, completed_at) VALUES (?, ?, ?)',
        [userId, row.id, iso(new Date(now.getTime() - 10 * DAY))]
      );
    }
  }

  // --- Cupones ---
  await run('INSERT INTO coupons (code, percent, active, expires_at) VALUES (?, ?, ?, ?)',
    ['LAB10', 15, 1, iso(new Date(now.getTime() + 90 * DAY))]);
  await run('INSERT INTO coupons (code, percent, active, expires_at) VALUES (?, ?, ?, ?)',
    ['BIENVENIDA', 10, 1, iso(new Date(now.getTime() - 30 * DAY))]);
  await run('INSERT INTO coupons (code, percent, active, expires_at) VALUES (?, ?, ?, ?)',
    ['EQUIPO50', 50, 0, iso(new Date(now.getTime() + 90 * DAY))]);

  // --- Órdenes históricas (para las métricas de administración) ---
  const historicOrders = [
    [1, [1, 3], 'tarjeta', -30],
    [1, [5], 'pse', -25],
    [8, [1, 3], 'nequi', -20],
    [9, [1, 5], 'tarjeta', -18],
    [10, [1, 6], 'pse', -12],
  ];
  for (const [userId, courseIds, method, daysAgo] of historicOrders) {
    const prices = [];
    for (const cid of courseIds) {
      const c = await getRow('SELECT price FROM courses WHERE id = ?', [cid]);
      prices.push([cid, c.price]);
    }
    const subtotal = prices.reduce((s, [, p]) => s + p, 0);
    const tax = Math.round(subtotal * 0.19);
    const order = await run(
      `INSERT INTO orders (user_id, subtotal, discount, tax, total, payment_method, created_at)
       VALUES (?, ?, 0, ?, ?, ?, ?)`,
      [userId, subtotal, tax, subtotal + tax, method, iso(new Date(now.getTime() + daysAgo * DAY))]
    );
    for (const [cid, price] of prices) {
      await run('INSERT INTO order_items (order_id, course_id, price) VALUES (?, ?, ?)',
        [order.lastID, cid, price]);
    }
  }

  // --- Comentarios en la sesión 3 del curso 1 ---
  const session3 = await getRow(
    'SELECT id FROM sessions WHERE course_id = 1 AND idx = 3', []
  );
  const c1 = await run(
    'INSERT INTO comments (session_id, user_id, parent_id, body, created_at) VALUES (?, ?, NULL, ?, ?)',
    [session3.id, 8, '¿Recomiendan definir los tokens de espaciado en múltiplos de 4 o de 8? En nuestro equipo hay debate.',
      iso(new Date(now.getTime() - 6 * DAY))]
  );
  await run(
    'INSERT INTO comments (session_id, user_id, parent_id, body, created_at) VALUES (?, ?, ?, ?, ?)',
    [session3.id, 2, c1.lastID, 'Múltiplos de 4 dan más flexibilidad en componentes densos; 8 para layout general. Lo vemos en la sesión 5.',
      iso(new Date(now.getTime() - 5 * DAY))]
  );
  await run(
    'INSERT INTO comments (session_id, user_id, parent_id, body, created_at) VALUES (?, ?, ?, ?, ?)',
    [session3.id, 9, c1.lastID, 'Nosotros usamos base 4 y nos ha funcionado bien con los grids.',
      iso(new Date(now.getTime() - 4 * DAY))]
  );
  await run(
    'INSERT INTO comments (session_id, user_id, parent_id, body, created_at) VALUES (?, ?, NULL, ?, ?)',
    [session3.id, 10, '¿Van a compartir la plantilla de tokens que mostraron al final del video?',
      iso(new Date(now.getTime() - 2 * DAY))]
  );

  // --- Ajustes del usuario 1 ---
  await run('INSERT INTO settings (user_id) VALUES (1)');

  console.log('Base de datos creada y datos de prueba cargados.');
  db.close();
}

// pequeños helpers locales para no importar de más
function getRow(sql, params) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => (err ? reject(err) : resolve(row)));
  });
}
function allRows(sql, params) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => (err ? reject(err) : resolve(rows)));
  });
}

main().catch((err) => {
  console.error('Error al crear los datos de prueba:', err);
  process.exit(1);
});
