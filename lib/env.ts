import { z } from "zod/v4";

const envSchema = z.object({
  DATABASE_URL: z.string().min(1),
  AUTH_SECRET: z.string().min(1),
  APP_URL: z.string().url().default("http://localhost:3000"),
  FLW_SECRET_KEY: z.string().min(1),
  FLW_PUBLIC_KEY: z.string().min(1),
  FLW_SECRET_HASH: z.string().min(1),
  FLW_BASE_URL: z.string().url().default("https://api.flutterwave.com"),
  RESEND_API_KEY: z.string().min(1),
  BLOB_READ_WRITE_TOKEN: z.string().min(1),
  CRON_SECRET: z.string().min(1).optional(),
});

// Validate at module load — crash at boot, not at first request
function getEnv() {
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    console.error(
      "❌ Invalid environment variables:",
      parsed.error.flatten().fieldErrors,
    );
    throw new Error("Invalid environment variables");
  }
  return parsed.data;
}

export const env = getEnv();
