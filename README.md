# Aulario · Plataforma de aprendizaje

Plataforma educativa con catálogo de cursos, carrito y checkout, inscripciones con progreso, agenda semanal, aula virtual con discusión, administración y ajustes.

## Stack

- **Backend**: Express (Node.js LTS) + SQLite3. La base vive en `data/learning-platform.db`.
- **Frontend**: React 18 + Vite.

## Puesta en marcha

```bash
# 1. Instalar dependencias
npm install
cd client && npm install && cd ..

# 2. Crear la base de datos con datos de prueba
npm run seed

# 3. Levantar el backend (puerto 4310)
npm run dev
```

Para desarrollo del frontend con recarga en vivo (puerto 5173, con proxy a `/api`):

```bash
cd client && npm run dev
```

O bien compilar el cliente y servirlo desde Express en un solo puerto:

```bash
cd client && npm run build && cd ..
npm run dev
# → http://localhost:4310
```

## Datos de prueba

- Usuario activo: **Dani Rojas** (`dani@lab10.ai`, rol admin). No hay autenticación: el backend siempre opera con este usuario.
- 8 cursos (7 publicados), cada uno con 8 sesiones semanales; el usuario está inscrito en 3 cursos con progreso parcial.
- Cupones: `LAB10` (15%, vigente), `BIENVENIDA` (10%, vencido), `EQUIPO50` (50%, inactivo).
- Órdenes históricas para las métricas del panel de administración.

Volver a ejecutar `npm run seed` restablece la base de datos a este estado.

## Estructura

```
server/          Express: config, acceso a SQLite y rutas por dominio
  routes/        catalog, cart, learning (inscripciones/agenda/aula), admin, settings
client/src/      React: páginas por vista, contexto de carrito, estilos
docs/mockups/    Mockup de referencia (.pen)
data/            Base SQLite (generada por el seed, no versionada)
```
