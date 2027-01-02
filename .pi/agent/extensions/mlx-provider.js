// Local provider on port 8000 — served by mlx-serve on Splash.
//
// Pi only names the endpoint and the model id. Engine selection is
// server-side: with the incoai/Qwen4-35B-A3B-DFlash2 draft on disk and
// no --no-splash flag in the launchd plist, mlx-serve 27.1.1 serves
// Qwen4-35B-A3B oQ4e on Splash (M3 or newer, macOS 26.4 or newer).
// Without the draft, the same id falls back to MLX+MTP. See
// ~/Library/LaunchAgents/local.mlx-serve.plist for setup and flags.
//
// Measured on the M4 Max, 2027-01-01, temperature 0: Splash coding
// 284.8 tok/s and reasoning 233.6 tok/s against 167.0 and 160.4 on
// MLX; prose 120.8 against 124.3; 38k-token prefill TTFT 26.2 s
// against 29.1 s; about 24.8 GB resident with kv_quant 8 against
// about 35.2 GB on MLX. Quality was effectively tied: 21/22 against
// 22/22 verifiable (one format-only failure) and 4.43/5 against
// 4.46/5 blind, on the same weights.
//
// Splash limits that pi must respect: no JSON mode or JSON schemas,
// no forced tool_choice, no logprobs, no video or audio input, no
// embeddings. Tool calling with tool_choice "auto" works. If a pi
// feature needs a refused API, force MLX server-side with
// --no-splash instead of changing this provider.
//
// One model, deliberately. contextWindow must match --ctx-size in
// the launchd plist; both are pinned to 1048576 because the server
// auto-sizer rolls a different context across restarts.
export default function (pi) {
  const free = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 };

  pi.registerProvider("local", {
    baseUrl: "http://127.0.0.1:8000/v1",
    apiKey: "omlx", // ignored by mlx-serve, which runs unauthenticated
    api: "openai-completions",
    models: [
      {
        // mlx-serve derives this exact id from the basename of the
        // symlink at ~/.mlx-serve/models/<id>. It must exist — see the
        // launchd plist for the symlink and the DFlash2 draft pull.
        id: "mlx-community--Qwen4-35B-A3B-oQ4e-mtp",
        name: "Qwen4-35B-A3B oQ4e+Splash",
        reasoning: false,
        input: ["text", "image"],
        cost: free,
        // Thinking works via chat_template_kwargs.enable_thinking but
        // it overthinks easy problems. Left off via
        // defaultThinkingLevel in settings.json.
        contextWindow: 1048576,
        maxTokens: 32768,
      },
    ],
    compat: {
      supportsDeveloperRole: false,
      maxTokensField: "max_tokens",
    },
  });
}
