import { useAuth } from "@clerk/clerk-react";
import { useMutation } from "@tanstack/react-query";
import { codeApi } from "../api/code";

export const useExecuteCode = () => {
  const { getToken } = useAuth();

  return useMutation({
    mutationKey: ["executeCode"],
    mutationFn: async (payload) => {
      const token = await getToken();
      return codeApi.executeCode({ ...payload, token });
    },
  });
};
