const express = require("express");
const { ObjectId } = require("mongodb");

module.exports = (db) => {
    const router = express.Router();
    const envios = db.collection("envios");

    // Revisa los datos y convierte ids, fecha y números
    function leerDatos(b) {
        const d = b.direccion_destino;
        const peso = Number(b.peso_kg);
        const costo = Number(b.costo_envio);
        const fecha = new Date(b.fecha_envio);

        if (!b.codigo_rastreo || !b.estado_actual || isNaN(fecha) ||
            !ObjectId.isValid(b.id_cliente) || !ObjectId.isValid(b.id_repartidor) ||
            !ObjectId.isValid(b.id_ruta) || !(peso >= 0) || !(costo >= 0) ||
            !d || !d.departamento || !d.municipio || !d.colonia || !d.detalle) {
            return null;
        }
        return {
            codigo_rastreo: b.codigo_rastreo,
            id_cliente: new ObjectId(b.id_cliente),
            id_repartidor: new ObjectId(b.id_repartidor),
            id_ruta: new ObjectId(b.id_ruta),
            fecha_envio: fecha,
            direccion_destino: {
                departamento: d.departamento,
                municipio: d.municipio,
                colonia: d.colonia,
                detalle: d.detalle
            },
            peso_kg: peso,
            costo_envio: costo,
            estado_actual: b.estado_actual
        };
    }

    // Consultar todos
    router.get("/", async (req, res) => {
        try {
            res.json(await envios.find({}).toArray());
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
            const envio = await envios.findOne({ _id: new ObjectId(req.params.id) });
            if (!envio) return res.status(404).json({ error: "Envío no encontrado" });
            res.json(envio);
        } catch (error) {
            res.status(500).json({ error: "Error al consultar" });
        }
    });

    // Registrar
    router.post("/", async (req, res) => {
        try {
            const datos = leerDatos(req.body);
            if (!datos) return res.status(400).json({ error: "Datos inválidos" });

            datos.historial_estados = [{
                estado: datos.estado_actual,
                fecha: new Date(),
                ubicacion: "Oficina central",
                comentario: "Envío registrado"
            }];
            const resultado = await envios.insertOne(datos);
            res.status(201).json(resultado);
        } catch (error) {
            if (error.code === 11000) {
                return res.status(409).json({ error: "Ya existe un envío con ese código de rastreo" });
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

            const filtro = { _id: new ObjectId(req.params.id) };
            const actual = await envios.findOne(filtro);
            if (!actual) return res.status(404).json({ error: "Envío no encontrado" });

            const cambios = { $set: datos };
            // Si cambió el estado se agrega al historial
            if (actual.estado_actual !== datos.estado_actual) {
                cambios.$push = {
                    historial_estados: {
                        estado: datos.estado_actual,
                        fecha: new Date(),
                        ubicacion: "Oficina central",
                        comentario: "Cambio de estado"
                    }
                };
            }
            const resultado = await envios.updateOne(filtro, cambios);
            res.json(resultado);
        } catch (error) {
            if (error.code === 11000) {
                return res.status(409).json({ error: "Ya existe un envío con ese código de rastreo" });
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
            const resultado = await envios.deleteOne({ _id: new ObjectId(req.params.id) });
            if (resultado.deletedCount === 0) {
                return res.status(404).json({ error: "Envío no encontrado" });
            }
            res.json(resultado);
        } catch (error) {
            res.status(500).json({ error: "Error al eliminar" });
        }
    });

    return router;
};
