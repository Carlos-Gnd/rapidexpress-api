const express = require("express");

module.exports = (db) => {
    const router = express.Router();

    // Se usa para llenar la lista de rutas en el formulario de envíos
    router.get("/", async (req, res) => {
        try {
            res.json(await db.collection("rutas").find({}).toArray());
        } catch (error) {
            res.status(500).json({ error: "Error al consultar" });
        }
    });

    return router;
};
