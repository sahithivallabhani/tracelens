import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import { pool } from "./db/pool";
import { alertsRouter } from "./routes/alerts";
import { ingestRouter } from "./routes/ingest";
import { metricsRouter } from "./routes/metrics";
import { tracesRouter } from "./routes/traces";

dotenv.config();

const app = express();
const port = Number(process.env.PORT || 4000);

app.use(cors());
app.use(express.json({ limit: "2mb" }));

app.use(
    (
        err: unknown,
        _req: express.Request,
        res: express.Response,
        next: express.NextFunction
    ) => {
        if (
            err instanceof SyntaxError &&
            ("body" in err || (err as { type?: string }).type === "entity.parse.failed")
        ) {
            res.status(400).json({
                error: "Invalid JSON payload",
                details: err.message,
            });
            return;
        }
        next(err);
    }
);

app.get("/health", async (_req, res) => {
    try {
        await pool.query("SELECT 1");
        res.json({ status: "ok", service: "tracelens-backend" });
    } catch (err) {
        res.status(500).json({ status: "error", message: String(err) });
    }
});

app.use("/v1/traces", ingestRouter);
app.use("/v1/traces", tracesRouter);
app.use("/v1/metrics", metricsRouter);
app.use("/v1/alerts", alertsRouter);

const server = app.listen(port, () => {
    console.log(`TraceLens backend listening on http://localhost:${port}`);
});

async function shutdown(signal: string) {
    console.log(`Received ${signal}, shutting down cleanly...`);
    server.close(async () => {
        await pool.end();
        process.exit(0);
    });
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
