import { useEffect, useState } from "react";
import { io } from "socket.io-client";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
} from "recharts";

const socket = io("http://localhost:4000");

export default function App() {
  const [connected, setConnected] = useState(false);

  const [sensor, setSensor] = useState({
    plantId: "-",
    dcPower: 0,
    acPower: 0,
    dailyYield: 0,
    totalYield: 0,
    ambientTemperature: 0,
    moduleTemperature: 0,
    irradiation: 0,
    inverterCount: 0,
    relay: false,
  });

  const [history, setHistory] = useState([]);

  useEffect(() => {
    socket.on("connect", () => setConnected(true));
    socket.on("disconnect", () => setConnected(false));

    socket.on("sensor-data", (data) => {
      setSensor(data);

      setHistory((oldData) => {
        const newData = [
          ...oldData,
          {
            time: new Date().toLocaleTimeString(),
            acPower: Number(data.acPower || 0),
            dcPower: Number(data.dcPower || 0),
            irradiation: Number(data.irradiation || 0),
            ambientTemperature: Number(data.ambientTemperature || 0),
            moduleTemperature: Number(data.moduleTemperature || 0),
          },
        ];

        return newData.slice(-15);
      });
    });

    return () => {
      socket.off("connect");
      socket.off("disconnect");
      socket.off("sensor-data");
    };
  }, []);

  async function controlRelay(status) {
    await fetch("http://localhost:4000/api/control", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ relay: status }),
    });
  }

  return (
    <div className="page">
      <div className="container">
        <header className="header">
          <h1>Dashboard Monitoring PLTS</h1>
          <p>
            Sistem Monitoring Pembangkit Listrik Tenaga Surya menggunakan Dataset dan Web Dashboard
          </p>
        </header>

        <section className="status-card">
          <span>Status Backend: </span>
          <strong className={connected ? "green" : "red"}>
            {connected ? "Terhubung" : "Tidak Terhubung"}
          </strong>
        </section>

        <section className="cards">
          <Card title="Plant ID" value={sensor.plantId} />
          <Card title="AC Power" value={`${Number(sensor.acPower || 0).toFixed(2)} kW`} />
          <Card title="DC Power" value={`${Number(sensor.dcPower || 0).toFixed(2)} kW`} />
          <Card title="Irradiation" value={`${Number(sensor.irradiation || 0).toFixed(4)}`} />
          <Card title="Ambient Temp" value={`${Number(sensor.ambientTemperature || 0).toFixed(2)} �C`} />
          <Card title="Module Temp" value={`${Number(sensor.moduleTemperature || 0).toFixed(2)} �C`} />
          <Card title="Daily Yield" value={`${Number(sensor.dailyYield || 0).toFixed(2)}`} />
          <Card title="Inverter Count" value={sensor.inverterCount || 0} />
          <Card title="Relay" value={sensor.relay ? "ON" : "OFF"} />
        </section>

        <section className="panel">
          <h2>Grafik Power Real-Time</h2>
          <div className="chart">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={history}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="time" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="acPower" strokeWidth={2} />
                <Line type="monotone" dataKey="dcPower" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="panel">
          <h2>Grafik Cuaca & Panel</h2>
          <div className="chart">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={history}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="time" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="ambientTemperature" strokeWidth={2} />
                <Line type="monotone" dataKey="moduleTemperature" strokeWidth={2} />
                <Line type="monotone" dataKey="irradiation" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="panel">
          <h2>Kontrol Sistem</h2>

          <div className="buttons">
            <button className="btn-on" onClick={() => controlRelay(true)}>
              Relay ON
            </button>

            <button className="btn-off" onClick={() => controlRelay(false)}>
              Relay OFF
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}

function Card({ title, value }) {
  return (
    <div className="card">
      <p>{title}</p>
      <h2>{value}</h2>
    </div>
  );
}
