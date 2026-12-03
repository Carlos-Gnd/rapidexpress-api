const express = require("express");

module.exports = (db) => {
    const router = express.Router();

    // Para que "san salvador" y "San Salvador" sean lo mismo
    const sinMayusculas = { locale: "es", strength: 1 };

    // 1. Envíos pendientes o en ruta por departamento y costo
    router.get("/envios", async (req, res) => {
        try {
            const { estado, departamento, costoMin, costoMax } = req.query;
            const filtro = { estado_actual: { $in: ["pendiente", "en ruta"] } };

            if (estado === "pendiente" || estado === "en ruta") filtro.estado_actual = estado;
            if (departamento) filtro["direccion_destino.departamento"] = departamento;
            if (costoMin || costoMax) {
                filtro.costo_envio = {};
                if (costoMin) filtro.costo_envio.$gte = Number(costoMin);
                if (costoMax) filtro.costo_envio.$lte = Number(costoMax);
            }

            const datos = await db.collection("envios").find(filtro).collation(sinMayusculas).sort({ fecha_envio: -1 }).toArray();
            res.json(datos);
        } catch (error) {
            res.status(500).json({ error: "Error en la búsqueda" });
        }
    });

    // 2. Repartidores disponibles por zona
    router.get("/repartidores-disponibles", async (req, res) => {
        try {
            const { departamento, municipio, activo } = req.query;
            const filtro = { activo: activo !== "false" };

            const zona = {};
            if (departamento) zona.departamento = departamento;
            if (municipio) zona.municipios = municipio;
            if (departamento || municipio) filtro.zonas_asignadas = { $elemMatch: zona };

            res.json(await db.collection("repartidores").find(filtro).collation(sinMayusculas).toArray());
        } catch (error) {
            res.status(500).json({ error: "Error en la búsqueda" });
        }
    });

    // 3. Pagos que requieren revisión por estado, monto y método
    router.get("/pagos-revision", async (req, res) => {
        try {
            const { estado, montoMin, montoMax, metodo } = req.query;
            const filtro = { estado_pago: { $in: ["pendiente", "fallido"] } };

            if (estado === "pendiente" || estado === "fallido") filtro.estado_pago = estado;
            if (metodo) filtro.metodo_pago = metodo;
            if (montoMin || montoMax) {
                filtro.monto = {};
                if (montoMin) filtro.monto.$gte = Number(montoMin);
                if (montoMax) filtro.monto.$lte = Number(montoMax);
            }

            res.json(await db.collection("pagos").find(filtro).collation(sinMayusculas).sort({ monto: -1 }).toArray());
        } catch (error) {
            res.status(500).json({ error: "Error en la búsqueda" });
        }
    });

    // 4. Clientes con más envíos y costos acumulados
    router.get("/clientes-top", async (req, res) => {
        try {
            const minEnvios = Number(req.query.minEnvios) || 1;
            const datos = await db.collection("envios").aggregate([
                { $group: {
                    _id: "$id_cliente",
                    total_envios: { $sum: 1 },
                    costo_acumulado: { $sum: "$costo_envio" }
                } },
                { $match: { total_envios: { $gte: minEnvios } } },
                { $lookup: { from: "clientes", localField: "_id", foreignField: "_id", as: "cliente" } },
                { $unwind: "$cliente" },
                { $project: {
                    _id: 0,
                    codigo: "$cliente.codigo",
                    nombre: "$cliente.nombre_completo",
                    total_envios: 1,
                    costo_acumulado: { $round: ["$costo_acumulado", 2] }
                } },
                { $sort: { total_envios: -1, costo_acumulado: -1 } }
            ]).toArray();
            res.json(datos);
        } catch (error) {
            res.status(500).json({ error: "Error en la búsqueda" });
        }
    });

    // 5. Repartidores con más entregas
    router.get("/repartidores-top", async (req, res) => {
        try {
            const minEntregas = Number(req.query.minEntregas) || 1;
            const datos = await db.collection("envios").aggregate([
                { $match: { estado_actual: "entregado" } },
                { $group: { _id: "$id_repartidor", entregas: { $sum: 1 } } },
                { $match: { entregas: { $gte: minEntregas } } },
                { $lookup: { from: "repartidores", localField: "_id", foreignField: "_id", as: "repartidor" } },
                { $unwind: "$repartidor" },
                { $project: {
                    _id: 0,
                    codigo: "$repartidor.codigo",
                    nombre: "$repartidor.nombre",
                    activo: "$repartidor.activo",
                    entregas: 1
                } },
                { $sort: { entregas: -1 } }
            ]).toArray();
            res.json(datos);
        } catch (error) {
            res.status(500).json({ error: "Error en la búsqueda" });
        }
    });

    return router;
};
