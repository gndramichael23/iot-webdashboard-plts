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
    <div className="dashboard-layout">
      <aside className="sidebar">
        <div className="logo-box">
          <div className="logi-icon">☀️</div>

          <div>
            <h3>IMDASPO</h3>
            <span>Industrial Monitoring Dashboard for Indian Solar Power Plants</span>
          </div>
        </div>

        <div className="menu">
          <button className="menu-item active">
            ⚡Energy Dashboard
          </button>

          <button className="menu-item">
            📈  Advanced Anaylsis
          </button>

          <button className="menu-item">
            ⚙️  Control Center
          </button>
        </div>

        <div className="quick-stats">
        <h4>QUICK STATS</h4>

        <div className="stat">
          <span>☀️ Solar</span>
          <strong>
            {Number(sensor.acPower || 0).toFixed(2)} kW
          </strong>
        </div>

        <div className="stat">
          <span>🌡 Temp</span>
          <strong>
            {Number(sensor.ambientTemperature || 0).toFixed(1)}°C
          </strong>
        </div>

        <div className="stat">
          <span>⚡ DC</span>
          <strong>
            {Number(sensor.dcPower || 0).toFixed(2)}
          </strong>
        </div>
      </div>
      </aside>

      <main className="main-content">
      <div className="container">
        <header className="header">
          <h1>Dashboard Monitoring PLTS</h1>
          <p>
            Sistem Monitoring Pembangkit Listrik Tenaga
            Surya menggunakan Dataset dan Web Dashboard
          </p>
        </header>

        <section className="status-card">
          <span>Status Backend : </span>

          <strong
            className={connected ? "green" : "red"}
          >
            {connected
              ? "Terhubung"
              : "Tidak Terhubung"}
          </strong>
        </section>

        <section className="cards">
          <Card
            title="Plant ID"
            value={sensor.plantId}
          />

          <Card
            title="AC Power"
            value={`${Number(
              sensor.acPower || 0
            ).toFixed(2)} kW`}
          />

          <Card
            title="DC Power"
            value={`${Number(
              sensor.dcPower || 0
            ).toFixed(2)} kW`}
          />

          <Card
            title="Irradiation"
            value={`${Number(
              sensor.irradiation || 0
            ).toFixed(4)}`}
          />

          <Card
            title="Ambient Temp"
            value={`${Number(
              sensor.ambientTemperature || 0
            ).toFixed(2)} °C`}
          />

          <Card
            title="Module Temp"
            value={`${Number(
              sensor.moduleTemperature || 0
            ).toFixed(2)} °C`}
          />

          <Card
            title="Daily Yield"
            value={`${Number(
              sensor.dailyYield || 0
            ).toFixed(2)}`}
          />

          <Card
            title="Inverter Count"
            value={sensor.inverterCount || 0}
          />
        </section>

        <div className="card-info-card">
            <h3>Keterangan Parameter</h3>
              <ul>
                <li><b>Plant ID</b> : ID pembangkit PLTS</li>
                <li><b>AC Power</b> : Daya keluaran inverter (AC)</li>
                <li><b>DC Power</b> : Daya langsung dari panel surya</li>
                <li><b>Irradiation</b> : Intensitas sinar matahari</li>
                <li><b>Ambient Temp</b> : Suhu lingkungan sekitar</li>
                <li><b>Module Temp</b> : Suhu permukaan panel</li>
                <li><b>Daily Yield</b> : Energi yang dihasilkan hari ini</li>
                <li><b>Inverter Count</b> : Jumlah inverter aktif</li>
              </ul>
          </div>

        <section className="panel">
          <h2>Grafik Power Real-Time</h2>
            <p className="chart-description">
                Grafik ini menampilkan perubahan nilai AC Power dan DC Power secara
                real-time dari sistem PLTS. AC Power menunjukkan daya keluaran inverter
                yang dapat digunakan oleh beban, sedangkan DC Power menunjukkan daya yang
                dihasilkan langsung oleh panel surya sebelum proses konversi.
            </p>
          <div className="chart">
            <ResponsiveContainer
              width="100%"
              height="100%"
            >
              <LineChart data={history}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="time" />
                <YAxis />
                <Tooltip />

                <Line
                  type="monotone"
                  dataKey="acPower"
                  strokeWidth={2}
                />

                <Line
                  type="monotone"
                  dataKey="dcPower"
                  strokeWidth={2}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="panel">
          <h2>Grafik Cuaca & Panel</h2>
            <p className="chart-description">
              Grafik ini menampilkan kondisi lingkungan yang mempengaruhi performa
              pembangkit listrik tenaga surya. Nilai Irradiation menunjukkan intensitas
              sinar matahari yang diterima panel, sedangkan Ambient Temperature dan
              Module Temperature menunjukkan suhu lingkungan dan suhu permukaan panel
              surya.
            </p>
          <div className="chart">
            <ResponsiveContainer
              width="100%"
              height="100%"
            >
              <LineChart data={history}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="time" />
                <YAxis />
                <Tooltip />

                <Line
                  type="monotone"
                  dataKey="ambientTemperature"
                  strokeWidth={2}
                />

                <Line
                  type="monotone"
                  dataKey="moduleTemperature"
                  strokeWidth={2}
                />

                <Line
                  type="monotone"
                  dataKey="irradiation"
                  strokeWidth={2}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

      
      </div>
    </main>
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


