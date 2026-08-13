const path = require('path');
const fs = require('fs');
const express = require('express');
const { PORT } = require('./config');

const app = express();
app.use(express.json());

app.use('/api', require('./routes/catalog'));
app.use('/api', require('./routes/cart'));
app.use('/api', require('./routes/learning'));
app.use('/api', require('./routes/admin'));
app.use('/api', require('./routes/settings'));

// Si el cliente está compilado, servirlo desde el mismo puerto.
const clientDist = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get(/^(?!\/api).*/, (req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Error interno del servidor' });
});

app.listen(PORT, () => {
  console.log(`Servidor escuchando en http://localhost:${PORT}`);
});
