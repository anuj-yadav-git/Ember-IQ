import axiosInstance from "../lib/axios";

export const codeApi = {
  executeCode: async ({ language, code, stdin = "", token }) => {
    const config = token
      ? { headers: { Authorization: `Bearer ${token}` } }
      : undefined;

    const response = await axiosInstance.post(
      "/code/execute",
      {
        language,
        code,
        stdin,
      },
      config
    );
    return response.data;
  },
};
