require("dotenv").config();
const app = require("./app");
const { loadMappings } = require("./masker/config/mapping");

for (const key of ["MASKER_BASE_URL", "STREAM_SERVER_BASE_URL"]) {
  if (!process.env[key]) {
    console.error(`Missing ${key} in .env`);
    process.exit(1);
  }
}
try { loadMappings(); } catch (e) {
  console.error("Invalid sourceMapping.json:", e.message);
  process.exit(1);
}

const port = Number(process.env.PORT || 7200);
app.listen(port, () => {
  console.log(`Stream Backend Server (with built-in URL Masker) running at http://localhost:${port}`);
});
