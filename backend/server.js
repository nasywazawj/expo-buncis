require("dotenv").config();

const http = require("http");
const express = require("express");
const cors = require("cors");
const { Server } = require("socket.io");
const sensorRoutes = require("./routes/sensorRoutes");

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
});

app.set("io", io);

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({ status: "ok", service: "expo-buncis-backend" });
});

app.use("/api", sensorRoutes);

io.on("connection", (socket) => {
  console.log(`[Socket.IO] Client terhubung: ${socket.id}`);

  socket.on("disconnect", () => {
    console.log(`[Socket.IO] Client terputus: ${socket.id}`);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server berjalan di http://localhost:${PORT}`);
});
