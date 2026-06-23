const db = require('../config/db');

// ==========================================
// 🛒 REGISTRAR VENTA (CON TRANSACCIÓN)
// ==========================================
const registrarVenta = async (req, res) => {
    const { id_usuario, tipo_pago, pago_con, productos } = req.body;

    if (!productos || productos.length === 0) {
        return res.status(400).json({ msg: 'No hay productos en la venta.' });
    }

    const connection = await db.getConnection();
    await connection.beginTransaction();

    try {
        let totalVenta = 0;

        for (const prod of productos) {
            totalVenta += prod.cantidad * prod.precio_venta;
        }

        const [resultVenta] = await connection.query(
            'INSERT INTO ventas (id_usuario, total, tipo_pago, pago_con) VALUES (?, ?, ?, ?)',
            [id_usuario || null, totalVenta, tipo_pago, pago_con || 0]
        );

        const id_venta = resultVenta.insertId;

        for (const prod of productos) {
            await connection.query(
                'INSERT INTO detalle_ventas (id_venta, id_producto, cantidad, precio_unitario) VALUES (?, ?, ?, ?)',
                [id_venta, prod.id_producto, prod.cantidad, prod.precio_venta]
            );

            await connection.query(
                'UPDATE productos SET stock = stock - ? WHERE id_producto = ?',
                [prod.cantidad, prod.id_producto]
            );
        }

        await connection.commit();
        res.status(201).json({ msg: 'Venta registrada con éxito', id_venta, total: totalVenta });

    } catch (error) {
        await connection.rollback();
        console.error(error);
        res.status(500).json({ msg: 'Error al procesar la venta en el servidor.' });
    } finally {
        connection.release();
    }
};

// ==========================================
// 📊 ESTADÍSTICAS Y CORTE (HOY / MENSUAL)
// ==========================================
const obtenerEstadisticasHoy = async (req, res) => {
    const { anio, mes } = req.query;

    try {
        let condicionFechaVentas = 'DATE(fecha_venta) = CURRENT_DATE()';
        let condicionFechaEgresos = 'DATE(fecha_gasto) = CURRENT_DATE()';
        let condicionFechaTop = 'DATE(v.fecha_venta) = CURRENT_DATE()';

        if (anio && mes && mes !== 'hoy') {
            condicionFechaVentas = 'YEAR(fecha_venta) = ? AND MONTH(fecha_venta) = ?';
            condicionFechaEgresos = 'YEAR(fecha_gasto) = ? AND MONTH(fecha_gasto) = ?';
            condicionFechaTop = 'YEAR(v.fecha_venta) = ? AND MONTH(v.fecha_venta) = ?';
        }

        const parametros = anio && mes && mes !== 'hoy' ? [parseInt(anio), parseInt(mes)] : [];

        // 1. Total vendido e ingresos del periodo seleccionado
        const [resResumen] = await db.query(`
            SELECT COALESCE(SUM(total), 0) AS ingresos_totales, COUNT(id_venta) AS total_ventas
            FROM ventas 
            WHERE ${condicionFechaVentas}
        `, parametros);

        // 2. Total de egresos/gastos del periodo seleccionado
        const [resEgresosTotal] = await db.query(`
            SELECT COALESCE(SUM(monto), 0) AS egresos_totales 
            FROM egresos 
            WHERE ${condicionFechaEgresos}
        `, parametros);

        // 3. Historial de egresos detallado del periodo
        const [resEgresosLista] = await db.query(`
            SELECT concepto, monto 
            FROM egresos 
            WHERE ${condicionFechaEgresos}
            ORDER BY id_egreso DESC LIMIT 20
        `, parametros);

        // 4. Top 5 productos más vendidos del periodo
        const [resTopProductos] = await db.query(`
            SELECT 
                p.nombre,
                SUM(dv.cantidad) AS unidades_vendidas
            FROM detalle_ventas dv
            JOIN ventas v ON dv.id_venta = v.id_venta
            JOIN productos p ON dv.id_producto = p.id_producto
            WHERE ${condicionFechaTop}
            GROUP BY p.id_producto
            ORDER BY unidades_vendidas DESC
            LIMIT 5
        `, parametros);

        // Combinamos todo para enviarlo al frente
        return res.json({
            resumen: {
                ingresos_totales: resResumen[0].ingresos_totales,
                total_ventas: resResumen[0].total_ventas,
                egresos_totales: resEgresosTotal[0].egresos_totales
            },
            egresos: resEgresosLista,
            topProductos: resTopProductos
        });

    } catch (error) {
        console.error("Error al obtener estadísticas compuestas:", error);
        return res.status(500).json({ msg: 'Error al consultar métricas avanzadas.' });
    }
};

// ==========================================
// 🔄 OBTENER LOS MESES QUE TIENEN HISTORIAL (PUESTA EN SU LUGAR)
// ==========================================
const obtenerMesesFiltro = async (req, res) => {
    try {
        const [resultado] = await db.query(`
            SELECT DISTINCT YEAR(fecha_venta) AS anio, MONTH(fecha_venta) AS mes FROM ventas
            UNION
            SELECT DISTINCT YEAR(fecha_gasto) AS anio, MONTH(fecha_gasto) AS mes FROM egresos
            ORDER BY anio DESC, mes DESC
        `);

        return res.json(resultado);
    } catch (error) {
        console.error("Error al obtener meses dinámicos:", error);
        return res.status(500).json({ msg: 'Error al generar la lista de periodos.' });
    }
};

// ==========================================
// 📦 EXPORTACIÓN COMPLETA
// ==========================================
module.exports = {
    registrarVenta,
    obtenerEstadisticasHoy,
    obtenerMesesFiltro
};