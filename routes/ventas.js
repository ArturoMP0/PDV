const express = require('express');
const router = express.Router();
// Importas tus controladores (asegúrate de que ya incluya obtenerMesesFiltro)
const { registrarVenta, obtenerEstadisticasHoy, obtenerMesesFiltro } = require('../controllers/venta');

// Tus rutas de siempre...
router.post('/', registrarVenta);
router.get('/dashboard-hoy', obtenerEstadisticasHoy);

// ✨ AGREGA ESTA LÍNEA AQUÍ:
router.get('/meses', obtenerMesesFiltro); 

module.exports = router;