export type TProgramArchive = {
  id: string;
  year: number;
  gdriveUrl: string;
  createdAt?: string;
  updatedAt?: string;
};

export type TCreateProgramArchivePayload = {
  year: number;
  gdriveUrl: string;
};

export type TUpdateProgramArchivePayload = {
  year?: number;
  gdriveUrl?: string;
};

export type TProgramArchiveResponse = {
  isSuccess: boolean;
  message: string;
  data: TProgramArchive[] | { items: TProgramArchive[] };
};

export type TProgramArchiveDetailResponse = {
  isSuccess: boolean;
  message: string;
  data: TProgramArchive;
};

export type TDeleteProgramArchiveResponse = {
  isSuccess: boolean;
  message: string;
  data: {
    message: string;
  };
};
