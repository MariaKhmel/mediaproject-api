import { readFileSync } from "node:fs";
import cookieParser from "cookie-parser";
import express from "express";
import { pinoHttp } from "pino-http";
import swaggerUi from "swagger-ui-express";
import { parse as parseYaml } from "yaml";
import { authRouter } from "./auth/auth.router.ts";
import { logger } from "./logger.ts";
import { mediaRouter } from "./media/media.router.ts";
import { errorHandler } from "./middleware/error-handler.ts";
import { notFound } from "./middleware/not-found.ts";

const openapiDoc = parseYaml(
  readFileSync(new URL("../docs/openapi.yaml", import.meta.url), "utf-8"),
) as swaggerUi.JsonObject;

export const app = express();

app.use(
  pinoHttp({
    logger,
    customLogLevel: (_req, res, err) =>
      err !== undefined || res.statusCode >= 500 ? "error" : "info",
    serializers: {
      req: (req: { method: string; url: string }) => ({
        method: req.method,
        url: req.url,
      }),
      res: (res: { statusCode: number }) => ({ statusCode: res.statusCode }),
    },
  }),
);
app.use(express.json());
app.use(cookieParser());

app.use("/docs", swaggerUi.serve, swaggerUi.setup(openapiDoc));
app.use("/auth", authRouter);
app.use("/media", mediaRouter);

app.use(notFound);
app.use(errorHandler);
