import prokerAxiosInstance from "@/libs/axios/proker-config";
import {
  TProgramArchive,
  TCreateProgramArchivePayload,
  TUpdateProgramArchivePayload,
  TDeleteProgramArchiveResponse,
} from "./type";

export const getProgramArchives = async (
  params?: Record<string, unknown>
): Promise<TProgramArchive[]> => {
  const { data } = await prokerAxiosInstance.get("/api/v1/program-archives", { params });
  if (Array.isArray(data)) return data;
  if (data?.data) {
    if (Array.isArray(data.data)) return data.data;
    if (Array.isArray(data.data.items)) return data.data.items;
  }
  if (Array.isArray(data?.items)) return data.items;
  return [];
};

export const getProgramArchiveById = async (id: string): Promise<TProgramArchive> => {
  const { data } = await prokerAxiosInstance.get(`/api/v1/program-archives/${id}`);
  return data?.data || data;
};

export const createProgramArchive = async (
  payload: TCreateProgramArchivePayload
): Promise<TProgramArchive> => {
  const { data } = await prokerAxiosInstance.post("/api/v1/program-archives", payload);
  return data?.data || data;
};

export const updateProgramArchive = async (
  id: string,
  payload: TUpdateProgramArchivePayload
): Promise<TProgramArchive> => {
  const { data } = await prokerAxiosInstance.patch(`/api/v1/program-archives/${id}`, payload);
  return data?.data || data;
};

export const deleteProgramArchive = async (
  id: string
): Promise<TDeleteProgramArchiveResponse> => {
  const { data } = await prokerAxiosInstance.delete(`/api/v1/program-archives/${id}`);
  return data;
};
