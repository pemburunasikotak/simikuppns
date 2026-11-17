import { useQuery } from "@tanstack/react-query";
import { getProgramArchives } from "@/api/proker/programArchives/api";
import { queryKeys } from "@/commons/constants/query-key";

export const useGetProgramArchives = (params?: Record<string, unknown>) => {
  return useQuery({
    queryKey: [queryKeys.proker.programArchives, params],
    queryFn: () => getProgramArchives(params),
  });
};

export default useGetProgramArchives;
