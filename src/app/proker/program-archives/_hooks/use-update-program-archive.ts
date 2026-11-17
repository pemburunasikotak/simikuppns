import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateProgramArchive } from "@/api/proker/programArchives/api";
import { TUpdateProgramArchivePayload } from "@/api/proker/programArchives/type";
import { queryKeys } from "@/commons/constants/query-key";

export const useUpdateProgramArchive = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: TUpdateProgramArchivePayload }) =>
      updateProgramArchive(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [queryKeys.proker.programArchives] });
    },
  });
};

export default useUpdateProgramArchive;
