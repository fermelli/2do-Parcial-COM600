import dotenv from "dotenv";
import amqp from "amqplib";

dotenv.config();

const RABBITMQ_URL = process.env.RABBITMQ_URL || "amqp://localhost";
const QUEUE = process.env.QUEUE_NAME || "inscripciones_queue";

async function startConsumer() {
  const conn = await amqp.connect(RABBITMQ_URL);
  const channel = await conn.createChannel();
  await channel.assertQueue(QUEUE, { durable: true });
  channel.prefetch(1);
  console.log(`[Consumidor] Esperando mensajes en la cola "${QUEUE}"...`);

  channel.consume(
    QUEUE,
    async (msg) => {
      if (msg === null) return;
      try {
        const content = JSON.parse(msg.content.toString());

        console.log("[Consumidor] Mensaje recibido:", content);

        switch (content.type) {
          case "NEW_STUDENT":
            console.log(
              `[Consumidor] Bienvenido al nuevo estudiante ${content.estudiante.ci}`,
            );
            channel.ack(msg);
            break;
          case "WAITLIST":
            console.log(
              `[Consumidor] Se encuentra en la lista de espera ${content.estudiante.ci} ha sido agregado a la lista de espera.`,
            );
            channel.ack(msg);
            break;
          default:
            console.warn("[Consumidor] Tipo desconocido. Descartando.");

            channel.ack(msg);
        }
      } catch (err) {
        console.error("[Consumidor] Error:", err.message);
        channel.nack(msg, false, false);
      }
    },
    { noAck: false },
  );
}

startConsumer().catch((err) => {
  console.error("[Consumidor] Error al iniciar:", err.message);
  process.exit(1);
});
