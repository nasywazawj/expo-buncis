
const API_BASE = "http://localhost:3000";

// Elemen HTML
const phValue = document.getElementById("ph-value");
const tdsValue = document.getElementById("tds-value");

const phStatus = document.getElementById("ph-status");
const tdsStatus = document.getElementById("tds-status");

const lastUpdate = document.getElementById("last-update");
const connectionStatus = document.getElementById("connection-status");

const liveDot = document.querySelector(".live-dot");


// Menampilkan status koneksi
function updateConnection(status) {
    connectionStatus.textContent = status;

    liveDot.classList.remove("connected", "disconnected");

    if (status === "Connected") {
        liveDot.classList.add("connected");
    } else {
        liveDot.classList.add("disconnected");
    }
}


// Menentukan keterangan pH
function getPHStatus(ph) {
    if (ph < 0 || ph > 14) return "Nilai tidak valid";
    if (ph < 7) return "Asam";
    if (ph === 7) return "Netral";
    return "Basa";
}


// Menentukan keterangan TDS
function getTDSStatus(tds) {
    if (tds < 0) return "Nilai tidak valid";
    if (tds === 0) return "Tidak ada zat terlarut terukur";
    return "Terdapat zat terlarut";
}


// Memperbarui tampilan data sensor
function updateSensor(data) {
    if (typeof data.ph !== "number" ||
        typeof data.tds !== "number") {
        return;
    }

    phValue.textContent = data.ph.toFixed(2);
    tdsValue.textContent = data.tds.toFixed(0);

    phStatus.textContent = getPHStatus(data.ph);
    tdsStatus.textContent = getTDSStatus(data.tds);

    const time = data.timestamp
        ? new Date(data.timestamp)
        : new Date();

    lastUpdate.textContent = time.toLocaleString("id-ID");
}


// Mengambil data terakhir dari backend
async function getLatestData() {
    try {
        const response = await fetch(`${API_BASE}/api/latest`);

        if (!response.ok) {
            throw new Error("Gagal mengambil data");
        }

        const result = await response.json();

        if (result && result.ph !== undefined) {
            updateSensor(result);
        }

        updateConnection("Connected");

    } catch (error) {
        console.error(error);
        updateConnection("Disconnected");
    }
}


// Koneksi realtime menggunakan Socket.IO
const socket = io(API_BASE);

socket.on("connect", () => {
    console.log("Terhubung ke backend");
    updateConnection("Connected");

    getLatestData();
});

socket.on("disconnect", () => {
    console.log("Koneksi terputus");
    updateConnection("Disconnected");
});


// Menerima data terbaru dari ESP32
socket.on("sensor:update", (data) => {
    console.log("Data sensor terbaru:", data);
    updateSensor(data);
});


// Mengambil data awal ketika website dibuka
getLatestData();
