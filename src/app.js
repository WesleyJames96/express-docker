const express = require("express");

function createApp() {
  const app = express();
  app.use(express.json());

  // In-memory store (keeps this small)
  let nextId = 1;
  const items = new Map(); // id -> {id, name, createdAt}

  // Health endpoints (good for k8s probes)
  app.get("/healthz", (_req, res) => res.status(200).send("ok"));
  app.get("/readyz", (_req, res) => res.status(200).send("ready"));

  // List
  app.get("/items", (_req, res) => {
    res.status(200).json([...items.values()]);
  });

  // Get one
  app.get("/items/:id", (req, res) => {
    const id = Number(req.params.id);
    const found = items.get(id);
    if (!found) return res.status(404).json({ message: "Item not found" });
    res.status(200).json(found);
  });

  // Create
  app.post("/items", (req, res) => {
    const name = req.body?.name;
    if (typeof name !== "string" || name.trim().length < 2) {
      return res.status(400).json({ message: "name must be a string (min 2 chars)" });
    }

    const item = { id: nextId++, name: name.trim(), createdAt: new Date().toISOString() };
    items.set(item.id, item);
    res.status(201).json(item);
  });

  // Update
  app.patch("/items/:id", (req, res) => {
    const id = Number(req.params.id);
    const existing = items.get(id);
    if (!existing) return res.status(404).json({ message: "Item not found" });

    const name = req.body?.name;
    if (name !== undefined) {
      if (typeof name !== "string" || name.trim().length < 2) {
        return res.status(400).json({ message: "name must be a string (min 2 chars)" });
      }
      existing.name = name.trim();
    }

    items.set(id, existing);
    res.status(200).json(existing);
  });

  // Delete
  app.delete("/items/:id", (req, res) => {
    const id = Number(req.params.id);
    if (!items.has(id)) return res.status(404).json({ message: "Item not found" });
    items.delete(id);
    res.status(204).send();
  });

  // Basic error handler
  app.use((err, _req, res, _next) => {
    console.error("Unhandled error:", err);
    res.status(500).json({ message: "Internal server error" });
  });

  return app;
}

module.exports = { createApp };
