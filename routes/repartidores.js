const express = require("express");
const { ObjectId } = require("mongodb");

module.exports = (db) => {
    const router = express.Router();
    const repartidores = db.collection("repartidores");

    // Revisa los datos que llegan del formulario
    function leerDatos(b) {
        if (!b.codigo || !b.nombre || !b.licencia || !b.telefono ||
            typeof b.activo !== "boolean" || !Array.isArray(b.zonas_asignadas)) {
            return null;
        }
        return {
            codigo: b.codigo,
            nombre: b.nombre,
            licencia: b.licencia,
            telefono: b.telefono,
            activo: b.activo,
            zonas_asignadas: b.zonas_asignadas
        };
    }

    // Consultar todos
    router.get("/", async (req, res) => {
        try {
            res.json(await repartidores.find({}).toArray());
        } catch (error) {
            res.status(500).json({ error: "Error al consultar" });
        }
    });

    // Consultar uno
    router.get("/:id", async (req, res) => {
        try {
            if (!ObjectId.isValid(req.params.id)) {
                return res.status(400).json({ error: "ID inválido" });
            }
            const repartidor = await repartidores.findOne({ _id: new ObjectId(req.params.id) });
            if (!repartidor) return res.status(404).json({ error: "Repartidor no encontrado" });
            res.json(repartidor);
        } catch (error) {
            res.status(500).json({ error: "Error al consultar" });
        }
    });

    // Registrar
    router.post("/", async (req, res) => {
        try {
            const datos = leerDatos(req.body);
            if (!datos) return res.status(400).json({ error: "Datos inválidos" });

            const resultado = await repartidores.insertOne(datos);
            res.status(201).json(resultado);
        } catch (error) {
            if (error.code === 11000) {
                return res.status(409).json({ error: "Ya existe un repartidor con ese código" });
            }
            if (error.code === 121) {
                return res.status(400).json({ error: "Los datos no cumplen la validación" });
            }
            res.status(500).json({ error: "Error al registrar" });
        }
    });

    // Actualizar
    router.put("/:id", async (req, res) => {
        try {
            if (!ObjectId.isValid(req.params.id)) {
                return res.status(400).json({ error: "ID inválido" });
            }
            const datos = leerDatos(req.body);
            if (!datos) return res.status(400).json({ error: "Datos inválidos" });

            const resultado = await repartidores.updateOne(
                { _id: new ObjectId(req.params.id) },
                { $set: datos }
            );
            if (resultado.matchedCount === 0) {
                return res.status(404).json({ error: "Repartidor no encontrado" });
            }
            res.json(resultado);
        } catch (error) {
            if (error.code === 11000) {
                return res.status(409).json({ error: "Ya existe un repartidor con ese código" });
            }
            if (error.code === 121) {
                return res.status(400).json({ error: "Los datos no cumplen la validación" });
            }
            res.status(500).json({ error: "Error al actualizar" });
        }
    });

    // Eliminar
    router.delete("/:id", async (req, res) => {
        try {
            if (!ObjectId.isValid(req.params.id)) {
                return res.status(400).json({ error: "ID inválido" });
            }
            const resultado = await repartidores.deleteOne({ _id: new ObjectId(req.params.id) });
            if (resultado.deletedCount === 0) {
                return res.status(404).json({ error: "Repartidor no encontrado" });
            }
            res.json(resultado);
        } catch (error) {
            res.status(500).json({ error: "Error al eliminar" });
        }
    });

    return router;
};
