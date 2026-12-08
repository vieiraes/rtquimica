// E2E do RTQuímico contra o ambiente LOCAL (portal da infraestrutura-local: app em localhost:5308 + Supabase local).
// Ligue o cartão RTQuímico no portal antes. Uma passada só, sem repetição: os testes criam e apagam os próprios dados.
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "e2e",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [["list"]],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:5308",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    locale: "pt-BR",
    timezoneId: "America/Sao_Paulo",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
