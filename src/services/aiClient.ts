import type { AIConnection } from "@/config/ai-models";
import {
  MAX_PDF_REQUEST_BYTES,
  PDF_IMPORT_TIMEOUT_MS,
  type PdfImportConnection,
} from "@/config/pdf-import";
import {
  ResumeImportError,
  validateMarkdownInput,
} from "@/domain/resume/importSchema";
import type { Translator } from "@/i18n/LocaleProvider";
import { combineAbortSignals } from "@/shared/utils/abortSignal";

export async function fetchAIClient(
  _connection: Pick<AIConnection, "provider" | "apiKey">,
  url: string,
  options: RequestInit,
  fetcher: typeof fetch = fetch
): Promise<Response> {
  return fetcher(url, options);
}

async function postResumeImport(
  connection: PdfImportConnection,
  payload: Record<string, unknown>,
  signal?: AbortSignal
) {
  const serialized = JSON.stringify({ ...connection, ...payload });
  if (new Blob([serialized]).size > MAX_PDF_REQUEST_BYTES) {
    throw new ResumeImportError("requestTooLarge");
  }

  try {
    const response = await fetchAIClient(connection, "/api/resume-import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: serialized,
      signal: combineAbortSignals([
        AbortSignal.timeout(PDF_IMPORT_TIMEOUT_MS + 10_000),
        ...(signal ? [signal] : []),
      ]),
    });

    const data = await response.json().catch(() => null);
    if (!response.ok) {
      throw new ResumeImportError(
        data?.code || (response.status === 413 ? "requestTooLarge" : "upstreamError")
      );
    }
    if (!data) {
      throw new ResumeImportError("invalidOutput");
    }
    return data;
  } catch (err) {
    if (signal?.aborted) {
      throw new ResumeImportError("cancelled");
    }
    if (err instanceof ResumeImportError) {
      throw err;
    }
    const isTimeout =
      err instanceof Error && ["TimeoutError", "AbortError"].includes(err.name);
    throw new ResumeImportError(isTimeout ? "timeout" : "networkError");
  }
}

export function requestPdfImport(
  connection: PdfImportConnection,
  images: string[],
  test = false,
  signal?: AbortSignal
) {
  return postResumeImport(connection, { images, test }, signal);
}

export function requestMarkdownImport(
  connection: PdfImportConnection,
  markdown: string,
  signal?: AbortSignal
) {
  return postResumeImport(
    connection,
    { format: "markdown", markdown: validateMarkdownInput(markdown) },
    signal
  );
}

export function requestResumeTranslateEn(
  connection: PdfImportConnection,
  markdown: string,
  customInstructions?: string,
  signal?: AbortSignal
) {
  const note = customInstructions?.trim();
  return postResumeImport(
    connection,
    {
      format: "translate-en",
      markdown: validateMarkdownInput(markdown),
      ...(note ? { customInstructions: note } : {}),
    },
    signal
  );
}

export function pdfImportErrorMessage(error: unknown, t: Translator): string {
  const code = error instanceof ResumeImportError ? error.code : "invalidPdf";
  const key = `dashboard.resumes.importDialog.errors.${code}`;
  const translated = t(key);
  return translated === key
    ? t("dashboard.resumes.importDialog.importFailed")
    : translated;
}
