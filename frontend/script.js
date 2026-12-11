// ==========================================
// 1. FIREBASE CONFIGURATION
// ==========================================

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAnalytics, isSupported } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-analytics.js";
import {
    getDatabase,
    ref,
    onValue
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
import {
    getFirestore,
    collection,
    addDoc,
    query,
    orderBy,
    limit,
    onSnapshot
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyBEfFlCnCdZyyUiUgwRK-y5gydTCLlRC-M",
    authDomain: "data-sensor-e17ed.firebaseapp.com",
    databaseURL: "https://data-sensor-e17ed-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "data-sensor-e17ed",
    storageBucket: "data-sensor-e17ed.firebasestorage.app",
    messagingSenderId: "922303269174",
    appId: "1:922303269174:web:702ee53c0b8f789ba38b97",
    measurementId: "G-VGL6TNSHE8"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);
const firestore = getFirestore(app);

isSupported()
    .then((supported) => {
        if (supported) getAnalytics(app);
    })
    .catch(() => {});

const HISTORY_COLLECTION = "riwayat_sensor";

// ==========================================
// 2. DOM ELEMENTS
// ==========================================

const phValue = document.getElementById("ph-value");
const tdsValue = document.getElementById("tds-value");
const moistureValue = document.getElementById("moisture-value");
const temperatureValue = document.getElementById("temperature-value");

const phStatus = document.getElementById("ph-status");
const tdsStatus = document.getElementById("tds-status");
const moistureStatus = document.getElementById("moisture-status");
const temperatureStatus = document.getElementById("temperature-status");

const lastUpdate = document.getElementById("last-update");
const connectionStatus = document.getElementById("connection-status");
const liveDot = document.querySelector(".live-dot");
const historyBody = document.getElementById("history-body");
const saveButton = document.getElementById("save-data-btn");
const saveFeedback = document.getElementById("save-feedback");

let latestReading = null;

// ==========================================
// 3. STATUS HELPERS
// ==========================================

function updateConnection(status) {
    if (connectionStatus) {
        connectionStatus.textContent = status;
    }

    if (liveDot) {
        liveDot.classList.remove("connected", "disconnected");
        liveDot.classList.add(status === "Connected" ? "connected" : "disconnected");
    }
}

function getPHStatus(ph) {
    if (ph < 0 || ph > 14) return "Nilai tidak valid";
    if (ph < 6.0) return "Terlalu Asam";
    if (ph <= 7.5) return "Ideal";
    return "Basa";
}

function getTDSStatus(tds) {
    if (tds < 0) return "Nilai tidak valid";
    if (tds === 0) return "Belum ada nutrisi terlarut";
    if (tds < 500) return "Nutrisi Rendah";
    if (tds <= 1200) return "Nutrisi Ideal";
    return "Nutrisi Tinggi";
}

function getMoistureStatus(moisture) {
    if (moisture < 0 || moisture > 100) return "Nilai tidak valid";
    if (moisture < 30) return "Tanah Kering";
    if (moisture <= 70) return "Lembap Ideal";
    return "Terlalu Basah";
}

function getTemperatureStatus(temp) {
    if (temp < 15) return "Terlalu Dingin";
    if (temp <= 30) return "Suhu Ideal";
    return "Suhu Tinggi";
}

function normalizeReading(data) {
    if (!data || typeof data !== "object") return null;

    const ph = Number(data.ph);
    const tds = Number(data.tds);
    const moisture = Number(data.kelembapan_tanah ?? data.soilMoisture ?? data.soil);
    const temperature = Number(data.suhu ?? data.temperature);

    if (![ph, tds, moisture, temperature].every(Number.isFinite)) {
        return null;
    }

    return {
        ph,
        tds,
        moisture,
        temperature,
        timestamp: data.createdAt || data.timestamp || Date.now()
    };
}

function formatTimestamp(ts) {
    const date = new Date(ts);
    if (Number.isNaN(date.getTime())) {
        return String(ts);
    }
    return date.toLocaleString("id-ID");
}

// ==========================================
// 4. UI RENDERERS
// ==========================================

function updateSensorUI(rawData) {
    const data = normalizeReading(rawData);
    if (!data) return;

    latestReading = data;

    if (phValue) phValue.textContent = data.ph.toFixed(2);
    if (tdsValue) tdsValue.textContent = data.tds.toFixed(0);
    if (moistureValue) moistureValue.textContent = data.moisture.toFixed(0);
    if (temperatureValue) temperatureValue.textContent = data.temperature.toFixed(1);

    if (phStatus) phStatus.textContent = getPHStatus(data.ph);
    if (tdsStatus) tdsStatus.textContent = getTDSStatus(data.tds);
    if (moistureStatus) moistureStatus.textContent = getMoistureStatus(data.moisture);
    if (temperatureStatus) temperatureStatus.textContent = getTemperatureStatus(data.temperature);

    if (lastUpdate) {
        lastUpdate.textContent = formatTimestamp(data.timestamp);
    }

    if (saveButton) {
        saveButton.disabled = false;
    }
}

function renderHistoryRows(rows) {
    if (!historyBody) return;

    if (!rows.length) {
        historyBody.innerHTML = `
            <tr>
                <td colspan="5" class="history-empty">
                    Belum ada data riwayat tersimpan. Klik "Simpan ke Riwayat" untuk menyimpan data.
                </td>
            </tr>
        `;
        return;
    }

    historyBody.innerHTML = rows
        .map(
            (row) => `
            <tr>
                <td>${formatTimestamp(row.timestamp)}</td>
                <td>${row.ph.toFixed(2)}</td>
                <td>${row.tds.toFixed(0)}</td>
                <td>${row.moisture.toFixed(0)}%</td>
                <td>${row.temperature.toFixed(1)}°C</td>
            </tr>
        `
        )
        .join("");
}

// ==========================================
// 5. REALTIME DATABASE (LIVE SENSOR)
// ==========================================

const connectedRef = ref(db, ".info/connected");
onValue(connectedRef, (snapshot) => {
    updateConnection(snapshot.val() === true ? "Connected" : "Disconnected");
});

const latestRef = ref(db, "buncis_monitoring/latest");
onValue(
    latestRef,
    (snapshot) => {
        const data = snapshot.val();
        if (data) {
            updateSensorUI(data);
        }
    },
    (error) => {
        console.error("[Firebase RTDB latest] Error:", error);
        updateConnection("Disconnected");
    }
);

// ==========================================
// 6. CLOUD FIRESTORE (RIWAYAT & TOMBOL SAVE)
// ==========================================

const historyQuery = query(
    collection(firestore, HISTORY_COLLECTION),
    orderBy("createdAt", "desc"),
    limit(20)
);

onSnapshot(
    historyQuery,
    (snapshot) => {
        const rows = [];
        snapshot.forEach((doc) => {
            const normalized = normalizeReading(doc.data());
            if (normalized) {
                rows.push(normalized);
            }
        });
        renderHistoryRows(rows);
    },
    (error) => {
        console.error("[Firestore history] Error:", error);
    }
);

function setSaveFeedback(message, isError = false) {
    if (!saveFeedback) return;
    saveFeedback.textContent = message;
    saveFeedback.classList.toggle("error", isError);
}

if (saveButton) {
    saveButton.addEventListener("click", async () => {
        if (!latestReading) {
            setSaveFeedback("Belum ada data sensor untuk disimpan.", true);
            return;
        }

        saveButton.disabled = true;
        saveButton.textContent = "Menyimpan...";
        setSaveFeedback("");

        try {
            const now = Date.now();
            await addDoc(collection(firestore, HISTORY_COLLECTION), {
                ph: latestReading.ph,
                tds: latestReading.tds,
                kelembapan_tanah: latestReading.moisture,
                suhu: latestReading.temperature,
                sensorTimestamp: latestReading.timestamp,
                createdAt: now
            });

            setSaveFeedback("Data berhasil disimpan ke Firestore!");
        } catch (error) {
            console.error("[Firestore save] Error:", error);
            setSaveFeedback("Gagal menyimpan ke Firestore. Cek Firestore Rules.", true);
        } finally {
            saveButton.disabled = false;
            saveButton.textContent = "Simpan ke Riwayat";
        }
    });
}
