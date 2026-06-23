const express = require('express');
const router = express.Router();
const { registrarEgreso } = require('../controllers/egreso');

// Ruta para guardar un gasto desde el modal del cel
router.post('/', registrarEgreso);

module.exports = router;