const NETWORK_ERROR_CODES = new Set([
  "UND_ERR_CONNECT_TIMEOUT",
  "ECONNABORTED",
  "ECONNRESET",
  "ETIMEDOUT",
  "ENOTFOUND",
  "EAI_AGAIN",
  "P1001",
]);

function getCause(error: unknown): unknown {
  if (!error || typeof error !== "object") return null;
  return (error as { cause?: unknown }).cause ?? null;
}

function getCode(error: unknown): string | null {
  if (!error || typeof error !== "object") return null;
  const code = (error as { code?: unknown }).code;
  return typeof code === "string" ? code : null;
}

function getMessage(error: unknown): string {
  if (!error || typeof error !== "object") return "";
  const message = (error as { message?: unknown }).message;
  return typeof message === "string" ? message.toLowerCase() : "";
}

export function isConnectivityError(error: unknown): boolean {
  const directCode = getCode(error);
  if (directCode && NETWORK_ERROR_CODES.has(directCode)) {
    return true;
  }

  const message = getMessage(error);
  if (
    message.includes("fetch failed") ||
    message.includes("connect timeout") ||
    message.includes("connection reset") ||
    message.includes("forcibly closed") ||
    message.includes("unable to reach")
  ) {
    return true;
  }

  const cause = getCause(error);
  if (cause) {
    const causeCode = getCode(cause);
    if (causeCode && NETWORK_ERROR_CODES.has(causeCode)) {
      return true;
    }

    const causeMessage = getMessage(cause);
    if (
      causeMessage.includes("fetch failed") ||
      causeMessage.includes("connect timeout") ||
      causeMessage.includes("connection reset") ||
      causeMessage.includes("forcibly closed") ||
      causeMessage.includes("getaddrinfo")
    ) {
      return true;
    }
  }

  return false;
}
