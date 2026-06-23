require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();

// Middlewares
app.use(cors());
app.use(express.json()); // Para poder recibir JSON en las peticiones
app.use(express.static('public'));

// Rutas
app.use('/api/productos', require('./routes/productos'));
app.use('/api/ventas', require('./routes/ventas')); // <-- AGREGA ESTA LÍNEA
app.use('/api/egresos', require('./routes/egresos')); // ✨ AGREGA ESTA LÍNEA AQUÍ

// Puerto de escucha
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Servidor POS corriendo en el puerto ${PORT}`);
});
