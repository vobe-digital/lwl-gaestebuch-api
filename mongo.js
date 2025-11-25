// mongo.js
const { MongoClient } = require("mongodb");

// Wir nutzen entweder MONGO_URL (z.B. Railway-Mongo) oder MONGODB_URI (Atlas)
const uri = process.env.MONGO_URL || process.env.MONGODB_URI;

if (!uri) {
  throw new Error("Keine Mongo-URI gefunden. Setze MONGO_URL oder MONGODB_URI als Environment Variable.");
}

let client;
let clientPromise;

function getClient() {
  if (!clientPromise) {
    client = new MongoClient(uri);
    clientPromise = client.connect();
  }
  return clientPromise;
}

module.exports = getClient;