import { loadEnvFile } from "node:process";
import { spawn } from "node:child_process";

// Node reads NODE_EXTRA_CA_CERTS during process startup, before --env-file.
// Load local settings in this launcher so the API inherits its CA configuration.
loadEnvFile(".env.local");
const child = spawn(process.execPath, process.argv.slice(2), {
  env: process.env,
  stdio: "inherit",
});
child.on("error", () => {
  console.error("Unable to start the API process.");
  process.exitCode = 1;
});
child.on("exit", (code) => { process.exitCode = code ?? 1; });
