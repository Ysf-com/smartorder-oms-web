const DEFAULT_AI_ENGINE_BASE_URL = "https://qaos-oms-ai-engine.onrender.com";
const AI_ENGINE_TIMEOUT_MS = Number(process.env.AI_ENGINE_TIMEOUT_MS) || 90000;

async function extractOrderText(rawChat) {
  const baseUrl = (process.env.AI_ENGINE_BASE_URL || DEFAULT_AI_ENGINE_BASE_URL).replace(/\/+$/, "");
  let response;

  try {
    response = await fetch(`${baseUrl}/api/v1/extract-orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ raw_chat: rawChat }),
      signal: AbortSignal.timeout(AI_ENGINE_TIMEOUT_MS),
    });
  } catch (error) {
    const timedOut = error.name === "TimeoutError" || error.name === "AbortError";
    throw Object.assign(
      new Error(timedOut
        ? "Ekstraksi AI melewati batas waktu. Coba lagi sebentar."
        : "Layanan AI tidak dapat dihubungi saat ini."),
      { status: timedOut ? 504 : 502 }
    );
  }

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = typeof payload.detail === "string"
      ? payload.detail
      : "Ekstraksi pesanan gagal diproses oleh layanan AI.";
    const status = [400, 422, 429].includes(response.status)
      ? response.status
      : response.status === 504 ? 504 : 502;
    throw Object.assign(new Error(message), { status });
  }

  if (!payload || !Array.isArray(payload.items)) {
    throw Object.assign(new Error("Respons ekstraksi AI memiliki format yang tidak dikenali."), { status: 502 });
  }

  return payload;
}

module.exports = { extractOrderText };
