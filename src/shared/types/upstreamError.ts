export interface UpstreamErrorDetails {
  status: number;
  code?: string;
  type?: string;
  message?: string;
  requestId?: string;
}

export function upstreamErrorMessage(details: UpstreamErrorDetails): string {
  const parts = [`HTTP ${details.status}`];
  if (details.code) parts.push(details.code);
  if (details.message) parts.push(details.message);
  if (details.requestId) parts.push(`Request ID: ${details.requestId}`);
  return parts.join(" · ");
}
