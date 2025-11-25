// index.js
const express = require("express");
const cors = require("cors");
const { ObjectId } = require("mongodb");
const getClient = require("./mongo");

const app = express();

// Body als JSON einlesen
app.use(express.json());

// CORS erlauben (wichtig wenn du mal WebGL machst)
app.use(cors());

// Optionaler simpler API-Key-Schutz
const API_KEY = process.env.API_KEY;

function checkApiKey(req, res, next) {
  if (!API_KEY) return next(); // kein Key gesetzt -> offen
  const key = req.headers["x-api-key"];
  if (key !== API_KEY) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  next();
}

// Alle /api-Routen mit API-Key schützen
app.use("/api", checkApiKey);

/**
 * 1) Ersatz für Data-API "find"
 *    Unity: POST /api/find  mit Body wie bisher:
 *    {
 *      "dataSource": "Cluster0",
 *      "database":   "Gaestebuch",
 *      "collection": "comments",
 *      "sort": {"timestamp": -1},
 *      "limit": 10,
 *      "filter": {...}   // optional
 *    }
 */
app.post("/api/find", async (req, res) => {
  try {
    const body = req.body;

    const client = await getClient();
    const dbName = body.database || "Gaestebuch";
    const collName = body.collection || "comments";

    const db = client.db(dbName);
    const collection = db.collection(collName);

    const filter = body.filter || {};
    const sort = body.sort || {};
    const limit = body.limit ? Number(body.limit) : 0;

    let cursor = collection.find(filter);

    if (Object.keys(sort).length > 0) {
      cursor = cursor.sort(sort);
    }
    if (limit > 0) {
      cursor = cursor.limit(limit);
    }

    const docs = await cursor.toArray();

    // Wir imitieren den Mongo Data API-Style: { documents: [...] }
    res.json({ documents: docs });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

/**
 * 2) Ersatz für Data-API "insertMany"
 *    Unity: POST /api/insertMany mit Body:
 *    {
 *      "dataSource": "Cluster0",
 *      "database":   "Gaestebuch",
 *      "collection": "comments",
 *      "documents": [ {comment, timestamp}, ... ]
 *    }
 */
app.post("/api/insertMany", async (req, res) => {
  try {
    const body = req.body;

    const client = await getClient();
    const dbName = body.database || "Gaestebuch";
    const collName = body.collection || "comments";

    const db = client.db(dbName);
    const collection = db.collection(collName);

    const docs = body.documents || [];
    const result = await collection.insertMany(docs);

    // insertedIds ist ein Objekt, wir bauen ein Array draus
    const insertedIds = Object.values(result.insertedIds).map((id) =>
      id.toString()
    );

    res.status(201).json({
      insertedCount: result.insertedCount,
      insertedIds: insertedIds,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

/**
 * 3) Ersatz für Data-API "insertOne"
 *    Unity: POST /api/insertOne mit Body:
 *    {
 *      "dataSource": "Cluster0",
 *      "database":   "Gaestebuch",
 *      "collection": "comments" ODER "failed",
 *      "document": { comment, timestamp, (optional reason) }
 *    }
 *    => Für abgelehnte Comments schickst du weiterhin collection: "failed".
 */
app.post("/api/insertOne", async (req, res) => {
  try {
    const body = req.body;

    const client = await getClient();
    const dbName = body.database || "Gaestebuch";
    const collName = body.collection || "comments";

    const db = client.db(dbName);
    const collection = db.collection(collName);

    const doc = body.document;
    const result = await collection.insertOne(doc);

    res.status(201).json({
      insertedId: result.insertedId.toString(),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// Railway gibt uns die PORT-Variable, sonst lokal 3000
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log("API läuft auf Port", PORT);
});