// Runs before any test module loads — wins over dotenv/config file reading.
// Uses port 5433 because a native Windows PostgreSQL occupies 5432.
process.env["DATABASE_URL"] =
  "postgresql://swapy:swapy_password@127.0.0.1:5433/swapy?schema=public";
process.env["NODE_ENV"] = "test";
process.env["JWT_SECRET"] = "test-secret-for-swapy-campus";
process.env["JWT_EXPIRES_IN"] = "1d";
process.env["APP_NAME"] = "Swapy Campus API";
process.env["CORS_ORIGINS"] = "http://localhost:5173";
