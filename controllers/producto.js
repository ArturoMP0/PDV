const db = require('../config/db');

// 1. Listar / Buscar productos (Ya lo tenías, se queda igual)
const buscarProducto = async (req, res) => {
    const { q } = req.query;
    try {
        let rows;
        if (!q || q.trim() === '') {
            [rows] = await db.query('SELECT * FROM productos ORDER BY nombre ASC LIMIT 50');
        } else {
            [rows] = await db.query(
                'SELECT * FROM productos WHERE codigo_barras = ? OR nombre LIKE ? LIMIT 10',
                [q, `%${q}%`]
            );
        }
        return res.json(rows);
    } catch (error) {
        console.error(error);
        return res.status(500).json([]);
    }
};

// 2. CREAR un nuevo producto
const crearProducto = async (req, res) => {
    const { codigo_barras, nombre, precio_compra, precio_venta, stock } = req.body;
    try {
        const [result] = await db.query(
            'INSERT INTO productos (codigo_barras, nombre, precio_compra, precio_venta, stock) VALUES (?, ?, ?, ?, ?)',
            [codigo_barras || null, nombre, precio_compra || 0, precio_venta || 0, stock || 0]
        );
        return res.status(201).json({ msg: 'Producto creado', id_producto: result.insertId });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ msg: 'Error al crear producto (puede que el código ya exista).' });
    }
};

// 3. EDITAR un producto existente
const editarProducto = async (req, res) => {
    const { id } = req.params;
    const { codigo_barras, nombre, precio_compra, precio_venta, stock } = req.body;
    try {
        await db.query(
            'UPDATE productos SET codigo_barras = ?, nombre = ?, precio_compra = ?, precio_venta = ?, stock = ? WHERE id_producto = ?',
            [codigo_barras || null, nombre, precio_compra, precio_venta, stock, id]
        );
        return res.json({ msg: 'Producto actualizado con éxito' });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ msg: 'Error al actualizar el producto.' });
    }
};

// 4. ELIMINAR un producto
const eliminarProducto = async (req, res) => {
    const { id } = req.params;
    try {
        await db.query('DELETE FROM productos WHERE id_producto = ?', [id]);
        return res.json({ msg: 'Producto eliminado correctamente' });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ msg: 'Error al eliminar el producto.' });
    }
};

module.exports = { buscarProducto, crearProducto, editarProducto, eliminarProducto };