const db = require('../config/db');

// 💸 REGISTRAR UN NUEVO GASTO EN LA BD
const registrarEgreso = async (req, res) => {
    const { concepto, monto } = req.body;

    if (!concepto || monto <= 0) {
        return res.status(400).json({ msg: 'Concepto o monto no válidos.' });
    }

    try {
        const [resultado] = await db.query(
            'INSERT INTO egresos (concepto, monto) VALUES (?, ?)',
            [concepto, monto]
        );

        return res.status(201).json({ 
            msg: 'Gasto registrado con éxito.', 
            id_egreso: resultado.insertId 
        });
    } catch (error) {
        console.error("Error al insertar egreso:", error);
        return res.status(500).json({ msg: 'Error interno al registrar el gasto.' });
    }
};

module.exports = {
    registrarEgreso
};