import { app } from "./app";

app.listen(3001);

console.log(`🦊 Elysia is running at ${app.server?.hostname}:${app.server?.port}`);

["SIGTERM", "SIGINT"].forEach((signal) => process.once(signal, () => app.stop()));
