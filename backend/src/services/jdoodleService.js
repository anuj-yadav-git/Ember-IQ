import { ENV } from "../lib/env.js";

const JDOODLE_API = "https://api.jdoodle.com/v1/execute";
const REQUEST_TIMEOUT_MS = 15000;

export const LANGUAGE_CONFIG = {
  javascript: {
    language: "nodejs",
    versionIndex: "5", // Node 20.9.0 LTS
  },
  python: {
    language: "python3",
    versionIndex: "5", // Python 3.11.5
  },
  java: {
    language: "java",
    versionIndex: "4", // JDK 17.0.1 LTS
  },
};

export class CodeExecutionError extends Error {
  constructor(message, statusCode = 500) {
    super(message);
    this.name = "CodeExecutionError";
    this.statusCode = statusCode;
  }
}

const ERROR_PATTERNS = [
  /^\s*Traceback \(most recent call last\):/m,
  /^\s*(SyntaxError|ReferenceError|TypeError|RangeError|URIError|IndentationError|NameError|ValueError|IndexError|KeyError|ZeroDivisionError|AttributeError|ImportError|ModuleNotFoundError):/m,
  /\.java:\d+: error:/m,
  /Exception in thread "/m,
  /^JDoodle - output Limit reached/im,
  /\b(Time limit exceeded|Memory limit exceeded|Execution Timed Out)\b/i,
];

function hasExecutionError(output, data) {
  if (data?.isExecutionSuccess === false || data?.isCompiled === false) {
    return true;
  }
  if (!output) return false;
  return ERROR_PATTERNS.some((pattern) => pattern.test(output));
}

function mapUpstreamStatus(status, message) {
  if (status === 401 || status === 403) {
    console.error("JDoodle authentication failed:", status, message);
    return new CodeExecutionError(
      "Code execution service authentication failed",
      502
    );
  }
  if (status === 429) {
    return new CodeExecutionError(
      "Daily code execution limit reached. Please try again later.",
      429
    );
  }
  return new CodeExecutionError(
    message || "Code execution service request failed",
    502
  );
}

export const executeCode = async (language, code, stdin = "") => {
  const normalizedLanguage = language.trim().toLowerCase();
  const config = LANGUAGE_CONFIG[normalizedLanguage];

  if (!config) {
    throw new CodeExecutionError(`Unsupported language: ${language}`, 400);
  }

  if (!ENV.JDOODLE_CLIENT_ID || !ENV.JDOODLE_CLIENT_SECRET) {
    throw new CodeExecutionError(
      "Code execution service is not configured",
      500
    );
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let response;
  try {
    response = await fetch(JDOODLE_API, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      signal: controller.signal,
      body: JSON.stringify({
        clientId: ENV.JDOODLE_CLIENT_ID,
        clientSecret: ENV.JDOODLE_CLIENT_SECRET,
        script: code,
        stdin,
        language: config.language,
        versionIndex: config.versionIndex,
      }),
    });
  } catch (error) {
    if (error.name === "AbortError") {
      throw new CodeExecutionError("Code execution request timed out", 504);
    }
    console.error("JDoodle network error:", error);
    throw new CodeExecutionError(
      "Unable to reach code execution service",
      502
    );
  } finally {
    clearTimeout(timeoutId);
  }

  const rawText = await response.text();
  let data = null;
  try {
    data = rawText ? JSON.parse(rawText) : {};
  } catch {
    console.error(
      "JDoodle returned non-JSON response:",
      response.status,
      rawText.slice(0, 300)
    );
    throw new CodeExecutionError(
      "Invalid response from code execution service",
      502
    );
  }

  if (!response.ok) {
    throw mapUpstreamStatus(response.status, data?.error);
  }

  const upstreamStatus = Number(data?.statusCode);
  if (upstreamStatus && upstreamStatus !== 200) {
    throw mapUpstreamStatus(upstreamStatus, data?.error || data?.output);
  }

  if (data?.error) {
    return {
      success: false,
      output: "",
      error: String(data.error),
      cpuTime: data.cpuTime ?? null,
      memory: data.memory ?? null,
    };
  }

  const rawOutput = typeof data?.output === "string" ? data.output : "";
  const isError = hasExecutionError(rawOutput, data);

  if (isError) {
    return {
      success: false,
      output: "",
      error: rawOutput || "Code execution failed",
      cpuTime: data?.cpuTime ?? null,
      memory: data?.memory ?? null,
    };
  }

  return {
    success: true,
    output: rawOutput,
    error: "",
    cpuTime: data?.cpuTime ?? null,
    memory: data?.memory ?? null,
  };
};
