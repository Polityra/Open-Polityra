async function startServer(): Promise<void> {
  const [
    { createApp },
    { getEnv },
    { closePool },
    { startAisCollector, isAisConfigured },
  ] = await Promise.all([
    import("./app.js"),
    import("./config/env.js"),
    import("./config/database.js"),
    import("./modules/maritime/ais-collector.js"),
  ]);

  if (isAisConfigured()) {
    startAisCollector();
    console.log("AIS vessel collector started (aisstream.io).");
  } else {
    console.log("AISSTREAM_API_KEY not set; live maritime tracking disabled.");
  }

  const app = createApp();
  const cfg = getEnv();
  const server = app.listen(cfg.PORT, () => {
    console.log(`Polityra Atlas API listening on port ${cfg.PORT}`);
  });

  function gracefulShutdown(signal: string) {
    console.log(`\n${signal} received. Shutting down...`);
    server.close(async () => {
      await closePool();
      console.log("Database connection pool closed.");
      process.exit(0);
    });

    setTimeout(() => {
      console.error("Could not close connections in time. Forcing exit.");
      process.exit(1);
    }, 10_000).unref();
  }

  process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
  process.on("SIGINT", () => gracefulShutdown("SIGINT"));
}

void startServer().catch((err: unknown) => {
  console.error("Failed to start API server:", err);
  process.exit(1);
});

process.on("unhandledRejection", (err) => {
  console.error("Unhandled promise rejection:", err);
});

process.on("uncaughtException", (err) => {
  console.error("Uncaught exception:", err);
  process.exit(1);
});
