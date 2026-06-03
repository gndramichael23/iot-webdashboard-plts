import mqtt from "mqtt";
import fs from "fs";
import csv from "csv-parser";

const MQTT_BROKER_URL = "mqtt://localhost:1883";
const MQTT_SENSOR_TOPIC = "esp32/sensor";
const MQTT_CONTROL_TOPIC = "esp32/control";

let dataset = [];
let index = 0;
let relay = false;

console.log("Simulator dataset PLTS mulai...");
console.log("Membaca dataset: data/solar_iot_dataset.csv");

fs.createReadStream("data/solar_iot_dataset.csv")
  .pipe(csv())
  .on("data", (row) => {
    dataset.push({
      deviceId: `plant-${row.PLANT_ID}`,
      plantId: row.PLANT_ID,
      dcPower: Number(row.dc_power),
      acPower: Number(row.ac_power),
      dailyYield: Number(row.daily_yield),
      totalYield: Number(row.total_yield),
      ambientTemperature: Number(row.ambient_temperature),
      moduleTemperature: Number(row.module_temperature),
      irradiation: Number(row.irradiation),
      inverterCount: Number(row.inverter_count),
      originalTimestamp: row.timestamp,
      relay,
      timestamp: new Date().toISOString(),
    });
  })
  .on("end", () => {
    console.log(`Dataset berhasil dibaca: ${dataset.length} baris`);
    startSimulator();
  });

function startSimulator() {
  const client = mqtt.connect(MQTT_BROKER_URL);

  client.on("connect", () => {
    console.log("Simulator terhubung ke MQTT broker");
    console.log("Publish data ke topic:", MQTT_SENSOR_TOPIC);
    console.log("Subscribe control dari:", MQTT_CONTROL_TOPIC);

    client.subscribe(MQTT_CONTROL_TOPIC);

    setInterval(() => {
      if (dataset.length === 0) return;

      const data = {
        ...dataset[index],
        relay,
        timestamp: new Date().toISOString(),
      };

      client.publish(MQTT_SENSOR_TOPIC, JSON.stringify(data));
      console.log("Data PLTS dikirim:", data);

      index++;

      if (index >= dataset.length) {
        index = 0;
      }
    }, 2000);
  });

  client.on("message", (topic, message) => {
    if (topic !== MQTT_CONTROL_TOPIC) return;

    try {
      const command = JSON.parse(message.toString());
      relay = Boolean(command.relay);
      console.log("Command diterima dari dashboard:", command);
    } catch (error) {
      console.log("Command tidak valid:", message.toString());
    }
  });

  client.on("error", (error) => {
    console.log("MQTT error:", error.message);
  });
}
