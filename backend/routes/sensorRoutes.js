const express = require("express");
const { db, DEFAULT_DATABASE_URL } = require("../config/firebase");

const router = express.Router();

const DATABASE_URL = process.env.FIREBASE_DATABASE_URL || DEFAULT_DATABASE_URL;
const LATEST_PATH = "buncis_monitoring/latest";
const HISTORY_PATH = "buncis_monitoring/history";

// Normalisasi data dari ESP32 maupun frontend
function parseSensorPayload(body) {
  const ph = Number(body?.ph);
  const tds = Number(body?.tds);
  const kelembapan_tanah = Number(
    body?.kelembapan_tanah ?? body?.soilMoisture ?? body?.soil
  );
  const suhu = Number(body?.suhu ?? body?.temperature);

  if (![ph, tds, kelembapan_tanah, suhu].every(Number.isFinite)) {
    return null;
  }

  const payload = {
    ph,
    tds,
    kelembapan_tanah,
    suhu,
    timestamp: body?.timestamp || Date.now(),
  };

  if (Number.isFinite(Number(body?.ec))) {
    payload.ec = Number(body.ec);
  }
  if (Number.isFinite(Number(body?.kelembapan_udara))) {
    payload.kelembapan_udara = Number(body.kelembapan_udara);
  }

  return payload;
}

// GET /api/latest
router.get("/latest", async (req, res) => {
  try {
    if (db) {
      const snapshot = await db.ref(LATEST_PATH).once("value");
      return res.json(snapshot.val() || {});
    }

    const response = await fetch(`${DATABASE_URL}/${LATEST_PATH}.json`);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const data = await response.json();
    return res.json(data || {});
  } catch (error) {
    console.error("[GET latest]", error.message);
    return res.status(500).json({ error: "Gagal mengambil data terbaru" });
  }
});

// GET /api/history?limit=50
router.get("/history", async (req, res) => {
  try {
    const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 200);

    if (db) {
      const snapshot = await db
        .ref(HISTORY_PATH)
        .orderByKey()
        .limitToLast(limit)
        .once("value");

      const history = [];
      snapshot.forEach((child) => {
        history.push({ id: child.key, ...child.val() });
      });

      return res.json(history.reverse());
    }

    const response = await fetch(
      `${DATABASE_URL}/${HISTORY_PATH}.json?orderBy="$key"&limitToLast=${limit}`
    );
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const data = (await response.json()) || {};
    const history = Object.entries(data)
      .map(([id, value]) => ({ id, ...value }))
      .reverse();

    return res.json(history);
  } catch (error) {
    console.error("[GET history]", error.message);
    return res.status(500).json({ error: "Gagal mengambil riwayat sensor" });
  }
});

// POST /api/sensor
router.post("/sensor", async (req, res) => {
  const reading = parseSensorPayload(req.body);

  if (!reading) {
    return res.status(400).json({
      error: "Data sensor tidak lengkap atau tidak valid",
    });
  }

  try {
    if (!db) {
      return res.status(503).json({
        error:
          "Firebase Admin belum aktif. Lengkapi backend/serviceAccountKey.json terlebih dahulu.",
      });
    }

    await db.ref(LATEST_PATH).set(reading);
    await db.ref(HISTORY_PATH).push(reading);

    const io = req.app.get("io");
    if (io) {
      io.emit("sensor:update", reading);
    }

    console.log("[Sensor] Data berhasil disimpan:", reading);

    return res.status(201).json({
      message: "Data sensor berhasil diterima",
      data: reading,
    });
  } catch (error) {
    console.error("[POST sensor]", error.message);
    return res.status(500).json({ error: "Gagal menyimpan data ke Firebase" });
  }
});

module.exports = router;
