// Pi extension: register the Limen provider with model discovery.
//
// At startup it fetches /v1/models from the shim and maps each model's
// `context_window` to Pi's `contextWindow`, so the footer percentage and
// the compaction point follow what the shim reports. Discovery failure
// is fatal: the factory throws, Pi prints the load error and exits.
// There is no static fallback model.
//
// This extension owns the whole provider registration, apiKey included
// ("$LIMEN_API_KEY" env interpolation, same syntax as models.json), so
// no `limen` entry is needed in ~/.pi/agent/models.json. The key lives
// in one place only: the LIMEN_API_KEY environment variable.
//
// Install: drop this file in ~/.pi/agent/extensions/ (plain name, no
// yadm ##os.Darwin suffix: Pi scans that directory) and restart Pi.
// The fetch runs once at startup; restart Pi to pick up a new value.

export default async function (pi) {
  const baseUrl = "https://ai.davidepucci.it/v1";
  const apiKey = process.env.LIMEN_API_KEY;
  if (!apiKey) {
    throw new Error(
      "limen: LIMEN_API_KEY is not set; export it before starting Pi",
    );
  }

  let res;
  try {
    res = await fetch(`${baseUrl}/models`, {
      headers: { Authorization: `Bearer ${apiKey}` },
    });
  } catch (err) {
    throw new Error(`limen: model discovery failed: ${err.message}`);
  }
  if (!res.ok) {
    throw new Error(
      `limen: model discovery failed: HTTP ${res.status} from ${baseUrl}/models; check LIMEN_API_KEY`,
    );
  }
  const payload = await res.json();
  const models = payload.data.map((m) => ({
    id: m.id,
    name: m.name ?? m.id,
    reasoning: false,
    input: ["text", "image"],
    cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
    contextWindow: m.context_window ?? 1000000,
    maxTokens: m.max_tokens ?? 16384,
  }));
  if (models.length === 0) {
    throw new Error("limen: model discovery returned no models");
  }

  pi.registerProvider("limen", {
    baseUrl,
    apiKey: "$LIMEN_API_KEY",
    api: "openai-completions",
    models,
  });
}
