import fs from "fs";
import path from "path";

export function loadLocalEnv(): void {
  const candidates = [
    path.resolve(process.cwd(), ".env.local"),
    path.resolve(process.cwd(), ".env"),
    path.resolve(process.cwd(), "..", ".env.local"),
    path.resolve(process.cwd(), "..", ".env"),
  ];

  for (const envPath of candidates) {
    if (!fs.existsSync(envPath) || !fs.statSync(envPath).isFile()) continue;
    const raw = fs.readFileSync(envPath, "utf-8");
    for (const rawLine of raw.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith("#")) continue;
      const eqIdx = line.indexOf("=");
      if (eqIdx <= 0) continue;

      const key = line.slice(0, eqIdx).trim();
      let value = line.slice(eqIdx + 1).trim();
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }

      if (process.env[key] === undefined) {
        process.env[key] = value;
      }
    }
  }
}

export async function fetchWithRetry(
  url: string,
  options: RequestInit,
  retries: number = 3,
  backoffMs: number = 1000
): Promise<Response> {
  try {
    const response = await fetch(url, options);

    if (!response.ok && (response.status >= 500 || response.status === 429)) {
      if (retries > 0) {
        console.warn(`Fetch failed (${response.status}) for ${url}. Retrying in ${backoffMs}ms...`);
        await new Promise((resolve) => setTimeout(resolve, backoffMs));
        return fetchWithRetry(url, options, retries - 1, backoffMs * 2);
      }
    }

    return response;
  } catch (error) {
    if (retries > 0) {
      console.warn(`Fetch threw error for ${url}: ${(error as Error).message}. Retrying in ${backoffMs}ms...`);
      await new Promise((resolve) => setTimeout(resolve, backoffMs));
      return fetchWithRetry(url, options, retries - 1, backoffMs * 2);
    }
    throw error;
  }
}
