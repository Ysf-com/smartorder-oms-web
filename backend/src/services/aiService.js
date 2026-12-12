const DEFAULT_AI_ENGINE_BASE_URL = "https://qaos-oms-ai-engine.onrender.com";
const AI_ENGINE_TIMEOUT_MS = Number(process.env.AI_ENGINE_TIMEOUT_MS) || 90000;
const AI_SERVICE_API_KEY = process.env.AI_SERVICE_API_KEY;

async function extractOrderText(rawChat) {
  const baseUrl = (process.env.AI_ENGINE_BASE_URL || DEFAULT_AI_ENGINE_BASE_URL).replace(/\/+$/, "");
  let response;

  try {
    response = await fetch(`${baseUrl}/api/v1/extract-orders`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        ...(AI_SERVICE_API_KEY ? { "X-API-Key": AI_SERVICE_API_KEY } : {}),
      },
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

async function predictProductionDuration(requestBody) {
  const baseUrl = (process.env.AI_ENGINE_BASE_URL || DEFAULT_AI_ENGINE_BASE_URL).replace(/\/+$/, "");
  let response;

  try {
    response = await fetch(`${baseUrl}/api/v1/duration-prediction/predict`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        ...(AI_SERVICE_API_KEY ? { "X-API-Key": AI_SERVICE_API_KEY } : {}),
      },
      body: JSON.stringify(requestBody),
      signal: AbortSignal.timeout(AI_ENGINE_TIMEOUT_MS),
    });
  } catch (error) {
    const timedOut = error.name === "TimeoutError" || error.name === "AbortError";
    throw Object.assign(
      new Error(timedOut
        ? "Prediksi AI melewati batas waktu. Coba lagi sebentar."
        : "Layanan prediksi AI tidak dapat dihubungi saat ini."),
      { status: timedOut ? 504 : 502 }
    );
  }

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = typeof payload.detail === "string"
      ? payload.detail
      : "Prediksi durasi gagal diproses oleh layanan AI.";
    const status = response.status === 422 ? 422 : response.status === 504 ? 504 : 502;
    throw Object.assign(new Error(message), { status });
  }

  const validDate = typeof payload?.estimated_completion_date === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(payload.estimated_completion_date) &&
    !Number.isNaN(Date.parse(`${payload.estimated_completion_date}T00:00:00Z`));
  if (!payload || !Number.isInteger(payload.estimated_days) || payload.estimated_days < 0 ||
      !validDate || !Number.isInteger(payload.total_quantity) || payload.total_quantity < 0 ||
      typeof payload.model_version !== "string" || !payload.model_version.trim()) {
    throw Object.assign(new Error("Respons prediksi AI memiliki format yang tidak dikenali."), { status: 502 });
  }

  return payload;
}

module.exports = { extractOrderText, predictProductionDuration };
