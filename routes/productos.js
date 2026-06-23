const express = require('express');
const router = express.Router();
const { buscarProducto, crearProducto, editarProducto, eliminarProducto } = require('../controllers/producto');

router.get('/buscar', buscarProducto);
router.post('/', crearProducto);         // POST /api/productos
router.put('/:id', editarProducto);      // PUT /api/productos/12
router.delete('/:id', eliminarProducto);   // DELETE /api/productos/12

module.exports = router;