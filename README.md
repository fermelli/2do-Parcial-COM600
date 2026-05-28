# COM600 - 2do Parcial

## 1. RabbitMQ

```bash
cd servicio-inscripcion-notificaciones
docker compose up -d
```

## 2. Servicio Gestión Estudiantes (gRPC)

```bash
cd servicio-gestion-estudiantes
npm install
npm start
```

## 3. Servicio Inscripción / Notificaciones

```bash
cd servicio-inscripcion-notificaciones
npm install

node src/consumidor.js

# en otra terminal
node src/index.js
```
