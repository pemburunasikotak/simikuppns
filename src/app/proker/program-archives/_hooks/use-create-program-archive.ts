import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createProgramArchive } from "@/api/proker/programArchives/api";
import { TCreateProgramArchivePayload } from "@/api/proker/programArchives/type";
import { queryKeys } from "@/commons/constants/query-key";

export const useCreateProgramArchive = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: TCreateProgramArchivePayload) => createProgramArchive(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [queryKeys.proker.programArchives] });
    },
  });
};

export default useCreateProgramArchive;
