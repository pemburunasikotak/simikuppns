import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteProgramArchive } from "@/api/proker/programArchives/api";
import { queryKeys } from "@/commons/constants/query-key";

export const useDeleteProgramArchive = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteProgramArchive(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [queryKeys.proker.programArchives] });
    },
  });
};

export default useDeleteProgramArchive;
