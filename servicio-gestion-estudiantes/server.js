import dotenv from "dotenv";
import grpc from "@grpc/grpc-js";
import protoLoader from "@grpc/proto-loader";
import path from "path";
import { fileURLToPath } from "url";

const estudiantes = [
  {
    ci: "12345678",
    nombre: "Juan Pérez",
    edad: 20,
    carrera: "Ingeniería de Sistemas",
  },
  {
    ci: "87654321",
    nombre: "María Gómez",
    edad: 22,
    carrera: "Administración de Empresas",
  },
  {
    ci: "11223344",
    nombre: "Carlos Rodríguez",
    edad: 21,
    carrera: "Derecho",
  },
];

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROTO_PATH = path.join(__dirname, "proto", "estudiantes.proto");
const PROTO_DIR = path.join(__dirname, "proto");

const packageDefinition = protoLoader.loadSync(PROTO_PATH, {
  keepCase: true,
  includeDirs: [PROTO_DIR],
});
const proto = grpc.loadPackageDefinition(packageDefinition);

const serviceImpl = {
  ObtenerEstudiante: (call, callback) => {
    const { ci } = call.request;
    const estudiante = estudiantes.find((e) => e.ci === ci);

    if (!estudiante) {
      return callback({
        code: grpc.status.NOT_FOUND,
        message: "Estudiante no encontrado",
      });
    }

    callback(null, { estudiante });
  },
};

const server = new grpc.Server();
server.addService(proto.estudiantes.EstudianteService.service, serviceImpl);

const PORT_GRPC = process.env.PORT_GRPC || 50051;
server.bindAsync(
  `0.0.0.0:${PORT_GRPC}`,
  grpc.ServerCredentials.createInsecure(),
  (err, bindPort) => {
    if (err) {
      console.error(err);
      return;
    }
    console.log(`Servidor gRPC escuchando en ${bindPort}`);
  },
);
