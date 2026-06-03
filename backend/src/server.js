import express from "express";
import http from "http";
import cors from "cors";
import mqtt from "mqtt";
import { Server } from "socket.io";
import net from "net";
import aedes from "aedes";

const app = express();
const httpServer = http.createServer(app);

const PORT = 4000;
const MQTT_PORT = 1883;
const MQTT_BROKER_URL = "mqtt://localhost:1883";

const MQTT_SENSOR_TOPIC = "esp32/sensor";
const MQTT_CONTROL_TOPIC = "esp32/control";

app.use(cors());
app.use(express.json());

const io = new Server(httpServer, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
});

// ==========================
// MQTT BROKER LOKAL
// ==========================
const broker = aedes();
const mqttServer = net.createServer(broker.handle);

mqttServer.listen(MQTT_PORT, () => {
  console.log(`MQTT broker lokal berjalan di mqtt://localhost:${MQTT_PORT}`);
});

broker.on("client", (client) => {
  console.log("MQTT client terhubung:", client.id);
});

broker.on("clientDisconnect", (client) => {
  console.log("MQTT client terputus:", client.id);
});

// ==========================
// MQTT CLIENT BACKEND
// ==========================
let latestSensorData = {
  deviceId: "esp32-001",
  temperature: 0,
  humidity: 0,
  light: 0,
  relay: false,
  timestamp: new Date().toISOString(),
};

const mqttClient = mqtt.connect(MQTT_BROKER_URL);

mqttClient.on("connect", () => {
  console.log("Backend terhubung ke MQTT broker");

  mqttClient.subscribe(MQTT_SENSOR_TOPIC, (error) => {
    if (error) {
      console.log("Gagal subscribe topic sensor:", error.message);
      return;
    }

    console.log("Subscribe topic:", MQTT_SENSOR_TOPIC);
  });
});

mqttClient.on("message", (topic, message) => {
  if (topic !== MQTT_SENSOR_TOPIC) return;

  try {
    const data = JSON.parse(message.toString());

    latestSensorData = {
      ...data,
      relay: Boolean(data.relay),
      timestamp: data.timestamp || new Date().toISOString(),
    };

    console.log("Data sensor masuk:", latestSensorData);

    io.emit("sensor-data", latestSensorData);
  } catch (error) {
    console.log("Data MQTT tidak valid:", message.toString());
  }
});

mqttClient.on("error", (error) => {
  console.log("MQTT client error:", error.message);
});

// ==========================
// SOCKET.IO
// ==========================
io.on("connection", (socket) => {
  console.log("Frontend terhubung:", socket.id);

  socket.emit("sensor-data", latestSensorData);

  socket.on("disconnect", () => {
    console.log("Frontend terputus:", socket.id);
  });
});

// ==========================
// REST API
// ==========================
app.get("/", (req, res) => {
  res.json({
    message: "Backend IoT Dashboard aktif",
    backendUrl: `http://localhost:${PORT}`,
    mqttBroker: MQTT_BROKER_URL,
    sensorTopic: MQTT_SENSOR_TOPIC,
    controlTopic: MQTT_CONTROL_TOPIC,
    latestSensorData,
  });
});

app.get("/api/sensor", (req, res) => {
  res.json(latestSensorData);
});

app.post("/api/control", (req, res) => {
  const { relay } = req.body;

  const command = {
    relay: Boolean(relay),
    mode: "manual",
    note: "Command dari React dashboard",
    timestamp: new Date().toISOString(),
  };

  mqttClient.publish(MQTT_CONTROL_TOPIC, JSON.stringify(command), (error) => {
    if (error) {
      return res.status(500).json({
        success: false,
        message: "Gagal publish command",
      });
    }

    console.log("Command dikirim ke MQTT:", command);

    latestSensorData = {
      ...latestSensorData,
      relay: Boolean(relay),
      timestamp: new Date().toISOString(),
    };

    io.emit("sensor-data", latestSensorData);

    res.json({
      success: true,
      message: "Command berhasil dikirim",
      topic: MQTT_CONTROL_TOPIC,
      command,
    });
  });
});

httpServer.listen(PORT, () => {
  console.log(`Backend berjalan di http://localhost:${PORT}`);
});
