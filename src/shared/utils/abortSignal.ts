export function combineAbortSignals(signals: AbortSignal[]): AbortSignal {
  if (typeof AbortSignal.any === "function") {
    return AbortSignal.any(signals);
  }

  const controller = new AbortController();
  const forwardAbort = (source: AbortSignal) => {
    if (!controller.signal.aborted) {
      controller.abort(source.reason);
    }
  };

  for (const signal of signals) {
    if (signal.aborted) {
      forwardAbort(signal);
      break;
    }
    signal.addEventListener("abort", () => forwardAbort(signal), { once: true });
  }

  return controller.signal;
}
