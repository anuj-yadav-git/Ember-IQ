import {
  CodeExecutionError,
  executeCode,
} from "../services/jdoodleService.js";

const MAX_CODE_LENGTH = 50000;
const MAX_STDIN_LENGTH = 10000;

export const runCode = async (req, res) => {
  try {
    const { language, code, stdin } = req.body ?? {};

    if (typeof language !== "string" || !language.trim()) {
      return res.status(400).json({
        success: false,
        output: "",
        error: "Language is required",
      });
    }

    if (typeof code !== "string" || !code.trim()) {
      return res.status(400).json({
        success: false,
        output: "",
        error: "Code is required",
      });
    }

    if (code.length > MAX_CODE_LENGTH) {
      return res.status(400).json({
        success: false,
        output: "",
        error: `Code exceeds maximum length of ${MAX_CODE_LENGTH} characters`,
      });
    }

    if (stdin !== undefined && typeof stdin !== "string") {
      return res.status(400).json({
        success: false,
        output: "",
        error: "stdin must be a string",
      });
    }

    const safeStdin = stdin ?? "";
    if (safeStdin.length > MAX_STDIN_LENGTH) {
      return res.status(400).json({
        success: false,
        output: "",
        error: `stdin exceeds maximum length of ${MAX_STDIN_LENGTH} characters`,
      });
    }

    const result = await executeCode(language, code, safeStdin);

    return res.status(200).json(result);
  } catch (error) {
    if (error instanceof CodeExecutionError) {
      return res.status(error.statusCode).json({
        success: false,
        output: "",
        error: error.message,
      });
    }

    console.error("Unexpected code execution error:", error);

    return res.status(500).json({
      success: false,
      output: "",
      error: "Internal server error",
    });
  }
};
