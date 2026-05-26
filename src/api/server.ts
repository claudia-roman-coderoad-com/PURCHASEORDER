import express from "express";
import routes from "./routes";

let server: any = null;

export function createApp() {
  const app = express();
  app.use(express.json());
  app.use("/", routes);
  return app;
}

export function start(port = 3000) {
  const app = createApp();
  server = app.listen(port);
  return server;
}

export async function stop() {
  if (server) {
    await new Promise((res) => server.close(res));
    server = null;
  }
}

if (require.main === module) {
  start(parseInt(process.env.PORT || "3000", 10));
  console.log("Server started on port", process.env.PORT || 3000);
}
