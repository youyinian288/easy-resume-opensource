import { useEffect, useRef, useState } from "react";
import { toAIConnection, type AIModelProfile } from "@/config/ai-models";
import { combineAbortSignals } from "@/shared/utils/abortSignal";
import { fetchAIClient } from "@/services/aiClient";
import { ResumeImportError } from "@/domain/resume/importSchema";

export type ProbeStatus =
  | { status: "idle" }
  | { status: "running" }
  | { status: "success" }
  | { status: "error"; error: unknown };

export function useConnectionProbe(profile: AIModelProfile) {
  const [state, setState] = useState<ProbeStatus>({ status: "idle" });
  const abortRef = useRef<AbortController | null>(null);
  const runEpoch = useRef(0);
  const { provider, protocol, apiKey, model, baseUrl } = profile;

  useEffect(() => {
    runEpoch.current += 1;
    abortRef.current?.abort();
    setState({ status: "idle" });
    return () => {
      runEpoch.current += 1;
      abortRef.current?.abort();
    };
  }, [provider, protocol, apiKey, model, baseUrl]);

  const run = async () => {
    const epoch = ++runEpoch.current;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setState({ status: "running" });

    try {
      const response = await fetchAIClient(profile, "/api/ai-test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ connection: toAIConnection(profile) }),
        signal: combineAbortSignals([
          controller.signal,
          AbortSignal.timeout(130_000),
        ]),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.ok) {
        throw new ResumeImportError(
          payload?.code || "upstreamError",
          response.status,
          payload?.upstream,
        );
      }
      if (runEpoch.current === epoch) {
        setState({ status: "success" });
      }
    } catch (err) {
      if (runEpoch.current === epoch) {
        setState({
          status: "error",
          error:
            err instanceof ResumeImportError
              ? err
              : new ResumeImportError(
                  err instanceof Error && err.name === "TimeoutError"
                    ? "timeout"
                    : "networkError",
                ),
        });
      }
    }
  };

  return { state, run };
}
