import path from "path";
import { readFileSync } from "fs";
import express from "express";
import cors from "cors";
import { apiReference } from "@scalar/express-api-reference";
import { getStore } from "./store";
import ordersRouter from "./routes/orders";
import resultsRouter from "./routes/results";
import patientsRouter from "./routes/patients";
import referenceRouter from "./routes/reference";

const openApiPath = path.join(__dirname, "..", "openapi.json");
const openApiSpec = JSON.parse(readFileSync(openApiPath, "utf-8")) as Record<string, unknown>;

const app = express();

app.use(cors());
app.use(express.json());

app.get("/openapi.json", (_req, res) => {
  res.json(openApiSpec);
});

app.use(
  "/docs",
  apiReference({
    spec: { url: "/openapi.json" },
    theme: "default",
  })
);

app.get("/health", (_req, res) => {
  try {
    const store = getStore();
    res.status(200).json({
      status: "ok",
      service: "readyrx-lab-api",
      store: "firestore",
    });
  } catch (e) {
    res.status(503).json({
      status: "error",
      service: "readyrx-lab-api",
      store: "unavailable",
      error: String(e),
    });
  }
});

app.use("/orders", ordersRouter);
app.use("/results", resultsRouter);
app.use("/patients", patientsRouter);
app.use("/", referenceRouter);

export default app;
