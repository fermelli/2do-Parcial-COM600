// require("dotenv").config();
// const express = require("express");
// const cors = require("cors");
import dotenv from "dotenv";
import express from "express";
import cors from "cors";

import grpc from "@grpc/grpc-js";
import protoLoader from "@grpc/proto-loader";
import path from "path";
import { fileURLToPath } from "url";

const PORT_GRPC = process.env.PORT_GRPC || 50051;

const PORT = process.env.PORT || 3001;
// const amqp = require("amqplib");
import amqp from "amqplib";

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROTO_PATH = path.join(__dirname, "proto", "estudiantes.proto");
const PROTO_DIR = path.join(__dirname, "proto");

const packageDefinition = protoLoader.loadSync(PROTO_PATH, {
  keepCase: true,
  includeDirs: [PROTO_DIR],
});
const proto = grpc.loadPackageDefinition(packageDefinition);

const client = new proto.estudiantes.EstudianteService(
  `localhost:${PORT_GRPC}`,
  grpc.credentials.createInsecure(),
);

const RABBITMQ_URL = process.env.RABBITMQ_URL || "amqp://localhost";
const QUEUE = process.env.QUEUE_NAME || "inscripciones_queue";

let channel;

async function initRabbit() {
  const conn = await amqp.connect(RABBITMQ_URL);
  channel = await conn.createChannel();
  await channel.assertQueue(QUEUE, { durable: true });
  console.log(`[Producer] Conectado a RabbitMQ | cola: "${QUEUE}"`);
  process.on("SIGINT", async () => {
    await channel.close();
    await conn.close();
    process.exit(0);
  });
}

async function startServer() {
  await initRabbit();

  const app = express();

  app.use(cors());
  app.use(express.json());

  app.post("/inscribir", async (req, res) => {
    try {
      const { ci_estudiante, nombre_curso } = req.body;

      if (!ci_estudiante || !nombre_curso) {
        return res.status(400).json({
          error:
            "Faltan campos obligatorios: ci_estudiante y nombre_curso son requeridos",
        });
      }

      client.ObtenerEstudiante({ ci: ci_estudiante }, async (err, response) => {
        if (err) {
          console.error("Error al obtener estudiante:", err);

          return res.status(500).json({ error: "Error al obtener estudiante" });
        }

        const estudiante = response.estudiante;

        if (!estudiante) {
          return res.status(404).json({ error: "Estudiante no encontrado" });
        }

        const type = nombre_curso.toLowerCase().includes("lleno")
          ? "WAITLIST"
          : "NEW_STUDENT";
        const payload = {
          type,
          estudiante,
        };

        channel.sendToQueue(QUEUE, Buffer.from(JSON.stringify(payload)), {
          persistent: true,
        });

        console.log("[Productor] Mensaje publicado:", payload);

        return res.status(201).json({ ok: true });
      });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.listen(PORT, () => {
    console.log(`Servidor de Inscripciones corriendo en el puerto ${PORT}`);
  });
}

startServer();
