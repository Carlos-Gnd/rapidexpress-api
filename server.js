require("dotenv").config();
const express = require("express");
const { MongoClient } = require("mongodb");

const app = express();
const client = new MongoClient(process.env.MONGODB_URI);
const PORT = process.env.PORT || 9034;

app.use(express.json());
app.use(express.static("public"));

async function iniciarServidor() {
    try {
        await client.connect();
        const db = client.db(process.env.DB_NAME);
        console.log("Conectado a MongoDB Atlas");

        app.use("/api/clientes", require("./routes/clientes")(db));
        app.use("/api/repartidores", require("./routes/repartidores")(db));
        app.use("/api/envios", require("./routes/envios")(db));
        app.use("/api/rutas", require("./routes/rutas")(db));
        app.use("/api/busquedas", require("./routes/busquedas")(db));

        app.listen(PORT, "0.0.0.0", () => {
            console.log("Servidor ejecutándose en puerto " + PORT);
        });
    } catch (error) {
        console.error("Error de conexión:", error);
        process.exit(1);
    }
}

iniciarServidor();
