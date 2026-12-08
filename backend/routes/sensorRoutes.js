const express = require("express");
const { db } = require("../config/firebase");

const router = express.Router();

let latestSensor = null;

/**
 * Validate and normalize incoming sensor payload.
 */
function parseSensorPayload(body) {
  const ph = Number(body?.ph);
  const tds = Number(body?.tds);

  if (!Number.isFinite(ph) || !Number.isFinite(tds)) {
    return null;
  }

  return {
    ph,
    tds,
    timestamp: body?.timestamp || new Date().toISOString(),
  };
}

/**
 * Save sensor reading to Firestore when Firebase is configured.
 */
async function saveReading(reading) {
  if (!db) return;

  await db.collection("sensors").add({
    ...reading,
    createdAt: Date.now(),
  });
}

// GET /api/latest - Ambil data sensor terbaru (dipakai frontend saat load awal)
router.get("/latest", async (req, res) => {
  try {
    if (latestSensor) {
      return res.json(latestSensor);
    }

    if (db) {
      const snapshot = await db
        .collection("sensors")
        .orderBy("createdAt", "desc")
        .limit(1)
        .get();

      if (!snapshot.empty) {
        const doc = snapshot.docs[0].data();
        latestSensor = {
          ph: doc.ph,
          tds: doc.tds,
          timestamp: doc.timestamp,
        };
        return res.json(latestSensor);
      }
    }

    return res.json({});
  } catch (error) {
    console.error("[GET /api/latest] Error:", error.message);
    return res.status(500).json({ error: "Gagal mengambil data terbaru" });
  }
});

// GET /api/history - Ambil riwayat pembacaan sensor terbaru
router.get("/history", async (req, res) => {
  try {
    if (!db) {
      return res.json(latestSensor ? [latestSensor] : []);
    }

    const limit = Math.min(Number(req.query.limit) || 50, 200);
    const snapshot = await db
      .collection("sensors")
      .orderBy("createdAt", "desc")
      .limit(limit)
      .get();

    const history = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));

    return res.json(history);
  } catch (error) {
    console.error("[GET /api/history] Error:", error.message);
    return res.status(500).json({ error: "Gagal mengambil riwayat sensor" });
  }
});

// POST /api/sensor - Terima data dari ESP32, simpan ke Firebase, & broadcast via Socket.IO
router.post("/sensor", async (req, res) => {
  const reading = parseSensorPayload(req.body);
  if (!reading) {
    return res.status(400).json({
      error: "Payload tidak valid. Kirim { ph: number, tds: number }.",
    });
  }

  try {
    latestSensor = reading;
    await saveReading(reading);

    const io = req.app.get("io");
    if (io) {
      io.emit("sensor:update", reading);
    }

    return res.status(201).json({
      message: "Data sensor berhasil diterima",
      data: reading,
    });
  } catch (error) {
    console.error("[POST /api/sensor] Error:", error.message);
    return res.status(500).json({ error: "Gagal menyimpan data sensor" });
  }
});

module.exports = router;
