
const http = require("node:http");
const { findAvailablePort } = require("./free-port.js");


const DESIRED_PORT = parseInt(process.env.PORT, 10) || 3000;

function requestHandler(req, res) {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);

  res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
  res.end("Hola mundo\n");
}


const server = http.createServer(requestHandler);

server.on("error", (err) => {
  console.error("[server] Fatal error:", err.message);
  process.exit(1);
});


let isShuttingDown = false;

function shutdown(signal) {
  if (isShuttingDown) return;
  isShuttingDown = true;

  console.log(`\n[server] Received ${signal}. Shutting down gracefully…`);

  const hardStop = setTimeout(() => {
    console.error("[server] Could not close connections in time. Forcing exit.");
    process.exit(1);
  }, 5_000).unref();

  server.close((err) => {
    clearTimeout(hardStop);
    if (err) {
      console.error("[server] Error during shutdown:", err.message);
      process.exit(1);
    }
    console.log("[server] All connections closed. Goodbye.");
    process.exit(0);
  });
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT",  () => shutdown("SIGINT"));

process.on("unhandledRejection", (reason) => {
  console.error("[process] Unhandled rejection:", reason);
  shutdown("unhandledRejection");
});



(async () => {
  try {
    const port = await findAvailablePort(DESIRED_PORT);

    if (port !== DESIRED_PORT) {
      console.warn(`[server] Port ${DESIRED_PORT} was in use. Using port ${port} instead.`);
    }

    server.listen(port, () => {
      console.log(`[server] Running at http://localhost:${port}`);
    });
  } catch (err) {
    console.error("[server] Failed to start:", err.message);
    process.exit(1);
  }
})();
