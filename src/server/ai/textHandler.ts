import { AI_MODEL_CONFIGS, type AIModelType } from "@/config/ai";
import { AI_PROVIDER_DEFINITIONS } from "@/config/ai-models";
import {
  ResumeImportError,
  parseJsonPayload,
} from "@/domain/resume/importSchema";
import { GRAMMAR_PROMPT, POLISH_PROMPT } from "@/server/ai/prompts";
import {
  asRecord,
  createTextStream,
  fetchAI,
  readAIOutput,
  validateAIConnection,
} from "@/server/ai/providerClient";
import {
  readLimitedJson,
  upstreamErrorResponse,
} from "@/server/ai/requestGuard";
import { combineAbortSignals } from "@/shared/utils/abortSignal";

function resolveConnection(body: Record<string, unknown>) {
  if (body.connection) {
    return validateAIConnection(body.connection);
  }

  const provider = body.modelType;
  if (
    typeof provider !== "string" ||
    !Object.hasOwn(AI_MODEL_CONFIGS, provider)
  ) {
    throw new ResumeImportError("invalidProvider");
  }

  const legacy = AI_MODEL_CONFIGS[provider as AIModelType];
  const preset = AI_PROVIDER_DEFINITIONS[provider as AIModelType];
  return validateAIConnection({
    provider,
    protocol: preset.protocol,
    apiKey: body.apiKey,
    model: legacy.requiresModelId
      ? body.model || preset.defaultModel
      : legacy.defaultModel,
    baseUrl: provider === "openai" ? body.apiEndpoint : preset.baseUrl,
  });
}

export async function handleTextRequest(
  request: Request,
  task: "polish" | "grammar" | "test",
  fetcher: typeof fetch = fetch
): Promise<Response> {
  try {
    const body = asRecord(await readLimitedJson(request));
    const connection = resolveConnection(body);

    if (
      task !== "test" &&
      (typeof body.content !== "string" || !body.content.trim())
    ) {
      throw new ResumeImportError("invalidRequest");
    }

    const customNote =
      typeof body.customInstructions === "string"
        ? body.customInstructions.trim()
        : "";
    const systemPrompt =
      task === "grammar"
        ? GRAMMAR_PROMPT
        : task === "test"
          ? "Reply with exactly OK."
          : `${POLISH_PROMPT}${customNote ? `\n\n用户额外要求：\n${customNote}` : ""}`;
    const userText =
      task === "test" ? "Test this connection." : String(body.content);

    const abort = new AbortController();
    const signal = combineAbortSignals([
      request.signal,
      abort.signal,
      AbortSignal.timeout(120_000),
    ]);

    const response = await fetchAI(
      connection,
      {
        system: systemPrompt,
        text: userText,
        json: task === "grammar",
        stream: task === "polish",
        disableThinking: task === "grammar",
      },
      signal,
      fetcher
    );

    if (task === "polish") {
      if (!response.body) {
        throw new ResumeImportError("emptyOutput", 502);
      }
      return new Response(
        createTextStream(response.body, connection.protocol, abort),
        {
          headers: {
            "Content-Type": "text/plain; charset=utf-8",
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
          },
        }
      );
    }

    let text: string;
    try {
      text = readAIOutput(connection.protocol, await response.json());
    } catch (err) {
      if (err instanceof ResumeImportError) throw err;
      throw new ResumeImportError("invalidOutput", 502);
    }

    if (task === "test") {
      if (!/^OK[.!]?$/i.test(text.trim())) {
        throw new ResumeImportError("invalidOutput", 502);
      }
      return Response.json({ ok: true });
    }

    const parsed = asRecord(parseJsonPayload(text));
    if (!Array.isArray(parsed.errors)) {
      throw new ResumeImportError("invalidOutput", 502);
    }
    return Response.json({
      choices: [{ message: { content: JSON.stringify(parsed) } }],
    });
  } catch (err) {
    if (err instanceof ResumeImportError && err.upstream) {
      return upstreamErrorResponse(err);
    }
    const isKnown = err instanceof ResumeImportError;
    const isTimeout =
      err instanceof Error &&
      (err.name === "TimeoutError" || err.name === "AbortError");
    const code = isKnown ? err.code : isTimeout ? "timeout" : "networkError";

    return Response.json(
      { code, error: { code, message: `AI request failed (${code})` } },
      { status: isKnown ? err.status : isTimeout ? 504 : 502 }
    );
  }
}
