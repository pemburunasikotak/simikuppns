import { useQuery } from "@tanstack/react-query";
import { getProgramArchiveById } from "@/api/proker/programArchives/api";
import { queryKeys } from "@/commons/constants/query-key";

export const useGetProgramArchiveById = (id: string, enabled = true) => {
  return useQuery({
    queryKey: [queryKeys.proker.programArchives, id],
    queryFn: () => getProgramArchiveById(id),
    enabled: !!id && enabled,
  });
};

export default useGetProgramArchiveById;
