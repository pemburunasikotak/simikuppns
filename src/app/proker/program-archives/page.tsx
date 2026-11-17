import { useState, useMemo } from "react";
import { GridColDef } from "@mui/x-data-grid";
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Grid,
  IconButton,
  InputAdornment,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import {
  AddOutlined,
  ArchiveOutlined,
  CloseOutlined,
  ContentCopyOutlined,
  DeleteOutlined,
  EditOutlined,
  OpenInNewOutlined,
  SearchOutlined,
} from "@mui/icons-material";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useSnackbar } from "notistack";
import { AxiosError } from "axios";

import { Page } from "@/app/_components/ui";
import DataTable from "@/app/_components/ui/data-table";
import useModal from "@/app/_components/ui/modal";
import { ProkerSessionUser } from "@/libs/localstorage/proker-session";
import { paths } from "@/commons/constants/paths";

import { TProgramArchive } from "@/api/proker/programArchives/type";
import useGetProgramArchives from "./_hooks/use-get-program-archives";
import useCreateProgramArchive from "./_hooks/use-create-program-archive";
import useUpdateProgramArchive from "./_hooks/use-update-program-archive";
import useDeleteProgramArchive from "./_hooks/use-delete-program-archive";

const archiveSchema = z.object({
  year: z.coerce
    .number({ invalid_type_error: "Tahun harus berupa angka" })
    .min(2000, "Tahun minimal 2000")
    .max(2100, "Tahun maksimal 2100"),
  gdriveUrl: z
    .string()
    .min(1, "Link Google Drive wajib diisi")
    .url("Format URL tidak valid (harus diawali http:// atau https://)"),
});

type TArchiveFormData = z.infer<typeof archiveSchema>;

export default function ProgramArchivesPage() {
  const { enqueueSnackbar } = useSnackbar();
  const modal = useModal();

  const user = ProkerSessionUser.get()?.user;
  const userRoleKeys = user?.roles?.map((r: { key: string }) => r.key) || [];
  const isAdmin = userRoleKeys.includes("admin_sim_proker");

  const { data: archives = [], isLoading } = useGetProgramArchives();
  const createMutation = useCreateProgramArchive();
  const updateMutation = useUpdateProgramArchive();
  const deleteMutation = useDeleteProgramArchive();

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  const [openModal, setOpenModal] = useState(false);
  const [selectedArchive, setSelectedArchive] = useState<TProgramArchive | null>(null);

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<TArchiveFormData>({
    resolver: zodResolver(archiveSchema),
    defaultValues: {
      year: new Date().getFullYear(),
      gdriveUrl: "",
    },
  });

  const handleOpenAdd = () => {
    setSelectedArchive(null);
    reset({
      year: new Date().getFullYear(),
      gdriveUrl: "",
    });
    setOpenModal(true);
  };

  const handleOpenEdit = (archive: TProgramArchive) => {
    setSelectedArchive(archive);
    reset({
      year: archive.year,
      gdriveUrl: archive.gdriveUrl,
    });
    setOpenModal(true);
  };

  const handleCloseModal = () => {
    setOpenModal(false);
    setSelectedArchive(null);
  };

  const onSubmit = async (data: TArchiveFormData) => {
    try {
      if (selectedArchive) {
        await updateMutation.mutateAsync({
          id: selectedArchive.id,
          payload: {
            year: data.year,
            gdriveUrl: data.gdriveUrl,
          },
        });
        enqueueSnackbar("Arsip program berhasil diperbarui", { variant: "success" });
      } else {
        await createMutation.mutateAsync({
          year: data.year,
          gdriveUrl: data.gdriveUrl,
        });
        enqueueSnackbar("Arsip program berhasil ditambahkan", { variant: "success" });
      }
      handleCloseModal();
    } catch (err: unknown) {
      const error = err as AxiosError<{ message?: string }>;
      enqueueSnackbar(
        error?.response?.data?.message || "Gagal menyimpan arsip program",
        { variant: "error" }
      );
    }
  };

  const handleDelete = (archive: TProgramArchive) => {
    modal.confirm({
      title: "Hapus Arsip Program",
      description: `Apakah anda yakin ingin menghapus arsip program tahun ${archive.year}?`,
      icon: <DeleteOutlined sx={{ height: 40, width: 40, color: "error.main" }} />,
      onOk: async () => {
        try {
          await deleteMutation.mutateAsync(archive.id);
          enqueueSnackbar("Arsip program berhasil dihapus", { variant: "success" });
        } catch (err: unknown) {
          const error = err as AxiosError<{ message?: string }>;
          enqueueSnackbar(
            error?.response?.data?.message || "Gagal menghapus arsip program",
            { variant: "error" }
          );
        }
      },
    });
  };

  const handleCopyLink = (url: string) => {
    navigator.clipboard.writeText(url);
    enqueueSnackbar("Link berhasil disalin ke clipboard", { variant: "info" });
  };

  const filteredArchives = useMemo(() => {
    const list = Array.isArray(archives) ? archives : [];
    return list.filter((item) => {
      const q = search.toLowerCase().trim();
      if (!q) return true;
      return (
        String(item.year).includes(q) ||
        (item.gdriveUrl && item.gdriveUrl.toLowerCase().includes(q))
      );
    });
  }, [archives, search]);

  const paginatedArchives = useMemo(() => {
    const start = (page - 1) * perPage;
    return filteredArchives.slice(start, start + perPage);
  }, [filteredArchives, page, perPage]);

  const paginationInfo = useMemo(() => {
    return {
      total: filteredArchives.length,
      page,
      limit: perPage,
      page_size: Math.ceil(filteredArchives.length / perPage) || 1,
    };
  }, [filteredArchives.length, page, perPage]);

  const columns: GridColDef<TProgramArchive>[] = useMemo(() => {
    const cols: GridColDef<TProgramArchive>[] = [
      {
        field: "no",
        headerName: "No",
        width: 70,
        align: "center",
        headerAlign: "center",
        sortable: false,
        renderCell: (params) => {
          const rowIndex = paginatedArchives.findIndex((r) => r.id === params.row.id);
          return (page - 1) * perPage + (rowIndex >= 0 ? rowIndex + 1 : 1);
        },
      },
      {
        field: "year",
        headerName: "Tahun",
        width: 140,
        align: "center",
        headerAlign: "center",
        renderCell: (params) => (
          <Chip
            label={params.value}
            sx={{
              bgcolor: "#EEF2FF",
              color: "#2563EB",
              fontWeight: 700,
              fontSize: "13px",
              height: "28px",
              borderRadius: "6px",
            }}
          />
        ),
      },
      {
        field: "gdriveUrl",
        headerName: "Link Google Drive",
        flex: 1,
        minWidth: 350,
        renderCell: (params) => {
          const url = params.value || "";
          return (
            <Stack direction="row" alignItems="center" spacing={1} sx={{ py: 1, width: "100%" }}>
              <Tooltip title={url}>
                <Typography
                  component="a"
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  sx={{
                    color: "primary.main",
                    textDecoration: "none",
                    fontWeight: 500,
                    fontSize: "13px",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                    display: "inline-block",
                    maxWidth: { xs: 200, sm: 350, md: 500 },
                    "&:hover": {
                      textDecoration: "underline",
                    },
                  }}
                >
                  {url}
                </Typography>
              </Tooltip>

              <Tooltip title="Buka Link di Tab Baru">
                <IconButton
                  size="small"
                  component="a"
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  sx={{ color: "primary.main" }}
                >
                  <OpenInNewOutlined fontSize="small" />
                </IconButton>
              </Tooltip>

              <Tooltip title="Salin Link">
                <IconButton
                  size="small"
                  onClick={() => handleCopyLink(url)}
                  sx={{ color: "text.secondary" }}
                >
                  <ContentCopyOutlined fontSize="small" />
                </IconButton>
              </Tooltip>
            </Stack>
          );
        },
      },
    ];

    if (isAdmin) {
      cols.push({
        field: "actions",
        headerName: "Aksi",
        width: 140,
        align: "center",
        headerAlign: "center",
        sortable: false,
        renderCell: (params) => {
          return (
            <Stack direction="row" spacing={1} justifyContent="center" alignItems="center" sx={{ height: "100%" }}>
              <Tooltip title="Ubah">
                <IconButton
                  size="small"
                  color="warning"
                  onClick={() => handleOpenEdit(params.row)}
                >
                  <EditOutlined fontSize="small" />
                </IconButton>
              </Tooltip>
              <Tooltip title="Hapus">
                <IconButton
                  size="small"
                  color="error"
                  onClick={() => handleDelete(params.row)}
                >
                  <DeleteOutlined fontSize="small" />
                </IconButton>
              </Tooltip>
            </Stack>
          );
        },
      });
    }

    return cols;
  }, [paginatedArchives, page, perPage, isAdmin]);

  return (
    <Page
      title="Program Archives"
      breadcrumbs={[
        {
          label: "Proker",
          path: "/proker",
        },
        {
          label: "Program Archives",
          path: paths.proker.programArchives,
        },
      ]}
    >
      <Box sx={{ mb: 3 }}>
        <Stack
          direction={{ xs: "column", sm: "row" }}
          justifyContent="space-between"
          alignItems={{ xs: "stretch", sm: "center" }}
          spacing={2}
          sx={{ mb: 3 }}
        >
          <Box>
            <Typography variant="h5" fontWeight="bold" sx={{ color: "text.primary" }}>
              Arsip Program
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Daftar arsip dokumen dan data program kerja per tahun yang tersimpan di Google Drive.
            </Typography>
          </Box>

          {isAdmin && (
            <Button
              variant="contained"
              startIcon={<AddOutlined />}
              onClick={handleOpenAdd}
              sx={{ height: 42, minWidth: 160 }}
            >
              Tambah Arsip
            </Button>
          )}
        </Stack>

        <Box sx={{ mb: 2.5, maxWidth: 360 }}>
          <TextField
            fullWidth
            size="small"
            placeholder="Cari tahun atau link..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchOutlined fontSize="small" sx={{ color: "text.secondary" }} />
                </InputAdornment>
              ),
            }}
          />
        </Box>

        <DataTable
          loading={isLoading}
          rows={paginatedArchives}
          columns={columns}
          checkboxSelection={false}
          paginationInfo={paginationInfo}
          handleChange={(pagination) => {
            if (pagination.page !== undefined) setPage(pagination.page);
            if (pagination.per_page !== undefined) setPerPage(pagination.per_page);
          }}
        />
      </Box>

      {/* Modal Dialog Add / Edit */}
      <Dialog open={openModal} onClose={handleCloseModal} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Stack direction="row" alignItems="center" spacing={1}>
            <ArchiveOutlined color="primary" />
            <Typography variant="h6" fontWeight="bold">
              {selectedArchive ? "Ubah Arsip Program" : "Tambah Arsip Program"}
            </Typography>
          </Stack>
          <IconButton size="small" onClick={handleCloseModal}>
            <CloseOutlined fontSize="small" />
          </IconButton>
        </DialogTitle>
        <Divider />

        <form onSubmit={handleSubmit(onSubmit)}>
          <DialogContent sx={{ pt: 3 }}>
            <Grid container spacing={2.5}>
              <Grid size={{ xs: 12 }}>
                <Controller
                  name="year"
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      label="Tahun Program"
                      type="number"
                      required
                      fullWidth
                      placeholder="Contoh: 2025"
                      error={!!errors.year}
                      helperText={errors.year?.message}
                      slotProps={{
                        htmlInput: { min: 2000, max: 2100 },
                      }}
                    />
                  )}
                />
              </Grid>

              <Grid size={{ xs: 12 }}>
                <Controller
                  name="gdriveUrl"
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      label="Link Google Drive"
                      required
                      fullWidth
                      placeholder="https://drive.google.com/drive/folders/..."
                      error={!!errors.gdriveUrl}
                      helperText={
                        errors.gdriveUrl?.message ||
                        "Tautan folder Google Drive tempat arsip program disimpan."
                      }
                    />
                  )}
                />
              </Grid>
            </Grid>
          </DialogContent>

          <Divider />
          <DialogActions sx={{ px: 3, py: 2 }}>
            <Button variant="outlined" color="inherit" onClick={handleCloseModal}>
              Batal
            </Button>
            <Button
              type="submit"
              variant="contained"
              loading={createMutation.isPending || updateMutation.isPending}
            >
              Simpan
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </Page>
  );
}
