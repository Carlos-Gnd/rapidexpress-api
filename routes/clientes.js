const express = require("express");
const { ObjectId } = require("mongodb");

module.exports = (db) => {
    const router = express.Router();
    const clientes = db.collection("clientes");

    // Revisa los datos que llegan del formulario
    function leerDatos(b) {
        const d = b.direccion;
        if (!b.codigo || !b.nombre_completo || !b.dui || !b.telefono || !b.correo ||
            !d || !d.departamento || !d.municipio || !d.colonia || !d.detalle) {
            return null;
        }
        return {
            codigo: b.codigo,
            nombre_completo: b.nombre_completo,
            dui: b.dui,
            telefono: b.telefono,
            correo: b.correo,
            direccion: {
                departamento: d.departamento,
                municipio: d.municipio,
                colonia: d.colonia,
                detalle: d.detalle
            }
        };
    }

    // Consultar todos
    router.get("/", async (req, res) => {
        try {
            res.json(await clientes.find({}).toArray());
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
            const cliente = await clientes.findOne({ _id: new ObjectId(req.params.id) });
            if (!cliente) return res.status(404).json({ error: "Cliente no encontrado" });
            res.json(cliente);
        } catch (error) {
            res.status(500).json({ error: "Error al consultar" });
        }
    });

    // Registrar
    router.post("/", async (req, res) => {
        try {
            const datos = leerDatos(req.body);
            if (!datos) return res.status(400).json({ error: "Datos inválidos" });

            datos.auditoria = [{ fecha: new Date(), usuario: "api", accion: "creacion" }];
            const resultado = await clientes.insertOne(datos);
            res.status(201).json(resultado);
        } catch (error) {
            if (error.code === 11000) {
                return res.status(409).json({ error: "Ya existe un cliente con ese código o DUI" });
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

            const resultado = await clientes.updateOne(
                { _id: new ObjectId(req.params.id) },
                {
                    $set: datos,
                    $push: { auditoria: { fecha: new Date(), usuario: "api", accion: "edicion" } }
                }
            );
            if (resultado.matchedCount === 0) {
                return res.status(404).json({ error: "Cliente no encontrado" });
            }
            res.json(resultado);
        } catch (error) {
            if (error.code === 11000) {
                return res.status(409).json({ error: "Ya existe un cliente con ese código o DUI" });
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
            const resultado = await clientes.deleteOne({ _id: new ObjectId(req.params.id) });
            if (resultado.deletedCount === 0) {
                return res.status(404).json({ error: "Cliente no encontrado" });
            }
            res.json(resultado);
        } catch (error) {
            res.status(500).json({ error: "Error al eliminar" });
        }
    });

    return router;
};
