const BASE_URL = "https://api.infrai.cc";
const KEY = process.env.INFRAI_API_KEY;

type Envelope<T> = { ok: boolean; data?: T; error?: { code?: string; message?: string; hint?: string }; metadata?: unknown };

export class InfraiError extends Error {
  code: string;
  status: number;
  constructor(code: string, message: string, status: number) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

async function call<T>(method: string, path: string, body: Record<string, unknown>): Promise<T> {
  if (!KEY) throw new Error("Set INFRAI_API_KEY before running the network example.");
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
    const envelope = await response.json() as Envelope<T>;
    if (!envelope.ok) {
      const error = envelope.error ?? {};
      if (response.status === 429 && attempt < 3) {
        const retryAfter = Number(response.headers.get("Retry-After") ?? "0");
        const delay = retryAfter > 0 ? retryAfter * 1000 : 250 * 2 ** attempt;
        await new Promise((resolve) => setTimeout(resolve, delay));
        continue;
      }
      throw new InfraiError(error.code ?? "INFRAI_REQUEST_REJECTED", error.message ?? error.hint ?? "Infrai request rejected", response.status);
    }
    return envelope.data as T;
  }
  throw new Error("Infrai request retry budget exhausted.");
}

export const infrai = {
  errors: {
    capture: (body: Record<string, unknown>) => call("POST", "/v1/errors/capture", body)
  },
  metrics: {
    report: (body: Record<string, unknown>) => call("POST", "/v1/metrics/report", body)
  },
  cron: {
    create: (body: Record<string, unknown>) => call<{ job_id: string }>("POST", "/v1/cron/create", body)
  }
};
