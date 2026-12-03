import {
  MAX_PDF_IMPORT_PAGES,
  MAX_PDF_REQUEST_BYTES,
  PDF_IMPORT_PRESETS,
  PDF_IMPORT_PROVIDERS,
  PDF_IMPORT_TIMEOUT_MS,
  type PdfImportConnection,
} from "@/config/pdf-import";
import {
  MARKDOWN_IMPORT_PROMPT,
  parseJsonPayload,
  RESUME_IMPORT_PROMPT,
  RESUME_TRANSLATE_EN_PROMPT,
  ResumeImportError,
  validateMarkdownInput,
  validateResume,
  VISION_TEST_PROMPT,
} from "@/domain/resume/importSchema";
import {
  asRecord,
  buildAIRequest,
  fetchAI,
  readAIOutput,
  validateAIConnection,
  type AIGenerationInput,
} from "@/server/ai/providerClient";
import { readLimitedJson } from "@/server/ai/requestGuard";
import { combineAbortSignals } from "@/shared/utils/abortSignal";

export { readAIOutput as readVisionOutput };

const DATA_IMAGE_PATTERN =
  /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/;

type ValidatedImportInput = PdfImportConnection &
  (
    | { format: "pdf"; images: string[]; test: boolean }
    | { format: "markdown"; markdown: string; test: false }
    | {
        format: "translate-en";
        markdown: string;
        customInstructions: string;
        test: false;
      }
  );

export function validateImportInput(value: unknown): ValidatedImportInput {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new ResumeImportError("invalidRequest");
  }

  const body = value as Record<string, unknown>;
  const provider = body.provider ?? "gemini";
  if (
    !PDF_IMPORT_PROVIDERS.includes(provider as PdfImportConnection["provider"])
  ) {
    throw new ResumeImportError("invalidProvider");
  }

  const preset =
    PDF_IMPORT_PRESETS[provider as PdfImportConnection["provider"]];
  const connection = validateAIConnection({
    ...body,
    provider,
    model: body.model ?? preset.model,
  });

  if (body.format === "markdown" || body.format === "translate-en") {
    if (body.test || body.images !== undefined) {
      throw new ResumeImportError("invalidRequest");
    }
    const markdown = validateMarkdownInput(body.markdown);
    if (body.format === "markdown") {
      return { ...connection, format: "markdown", markdown, test: false };
    }
    const customInstructions =
      typeof body.customInstructions === "string"
        ? body.customInstructions.trim().slice(0, 1000)
        : "";
    return {
      ...connection,
      format: "translate-en",
      markdown,
      customInstructions,
      test: false,
    };
  }

  if (body.format !== undefined && body.format !== "pdf") {
    throw new ResumeImportError("invalidRequest");
  }
  if (!Array.isArray(body.images) || body.images.length === 0) {
    throw new ResumeImportError("invalidImages");
  }
  if (body.images.length > MAX_PDF_IMPORT_PAGES) {
    throw new ResumeImportError("tooManyPages");
  }

  let totalBytes = 0;
  for (const img of body.images) {
    if (typeof img !== "string" || !DATA_IMAGE_PATTERN.test(img)) {
      throw new ResumeImportError("invalidImages");
    }
    totalBytes += img.length;
  }
  if (totalBytes > MAX_PDF_REQUEST_BYTES) {
    throw new ResumeImportError("requestTooLarge", 413);
  }

  return {
    ...connection,
    format: "pdf",
    images: body.images,
    test: body.test === true,
  };
}

function buildGenerationPayload(input: ValidatedImportInput): AIGenerationInput {
  if (input.format === "markdown") {
    return {
      system: MARKDOWN_IMPORT_PROMPT,
      text: JSON.stringify({ format: "markdown", document: input.markdown }),
      json: true,
    };
  }
  if (input.format === "translate-en") {
    return {
      system: RESUME_TRANSLATE_EN_PROMPT,
      text: JSON.stringify({
        format: "markdown",
        document: input.markdown,
        ...(input.customInstructions
          ? { customInstructions: input.customInstructions }
          : {}),
      }),
      json: true,
    };
  }
  return {
    system: input.test ? VISION_TEST_PROMPT : RESUME_IMPORT_PROMPT,
    text: input.test
      ? "Read the image."
      : "Extract this resume. Images are supplied in page order.",
    images: input.images,
    json: true,
  };
}

export function buildVisionRequest(input: ValidatedImportInput) {
  return buildAIRequest(input, buildGenerationPayload(input));
}

export async function handleResumeImport(
  request: Request,
  fetcher: typeof fetch = fetch
): Promise<Response> {
  try {
    const input = validateImportInput(await readLimitedJson(request));
    const response = await fetchAI(
      input,
      buildGenerationPayload(input),
      combineAbortSignals([
        request.signal,
        AbortSignal.timeout(PDF_IMPORT_TIMEOUT_MS),
      ]),
      fetcher
    );

    let parsed: unknown;
    try {
      const output = readAIOutput(input.protocol, await response.json());
      parsed = parseJsonPayload(output);
    } catch (err) {
      if (err instanceof ResumeImportError) throw err;
      if (
        err instanceof Error &&
        (err.name === "TimeoutError" || err.name === "AbortError")
      ) {
        throw err;
      }
      throw new ResumeImportError("invalidOutput", 502);
    }

    if (input.test) {
      const code = asRecord(parsed).code;
      if (typeof code !== "string") {
        throw new ResumeImportError("visionTestFailed", 502);
      }
      return Response.json({ code: code.trim() });
    }

    return Response.json(validateResume(parsed));
  } catch (err) {
    const isKnown = err instanceof ResumeImportError;
    const isTimeout =
      err instanceof Error &&
      (err.name === "TimeoutError" || err.name === "AbortError");
    return Response.json(
      { code: isKnown ? err.code : isTimeout ? "timeout" : "networkError" },
      { status: isKnown ? err.status : isTimeout ? 504 : 502 }
    );
  }
}
