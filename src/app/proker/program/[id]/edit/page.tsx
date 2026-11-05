import { useSnackbar } from "notistack";
import { useNavigate, useParams } from "react-router";
import { useEffect, useState } from "react";

import { Page } from "@/app/_components/ui";
import { TProkerProgramPayload } from "@/api/proker/program/type";
import { uploadProkerDocument } from "@/api/proker/program/api";

import ProgramForm from "../../_components/form";
import useUpdateProgram from "../../_hooks/use-update-program";
import useGetProgram from "../../_hooks/use-get-program";
import useGetListProgramIndicator from "../_hooks/use-get-list-program-indicator";
import useGetListIKU from "@/app/proker/unit/[id]/_hooks/use-get-list-iku";
import { TProgramFormData } from "../../_components/form/schema";

const EditProgramPage = () => {
  const { id } = useParams<{ id: string }>();
  const { enqueueSnackbar } = useSnackbar();
  const navigate = useNavigate();

  const { data: programData, isLoading: isLoadingProgram } = useGetProgram(id as string);
  const { data: indicatorsResponse, isLoading: isLoadingIndicators } = useGetListProgramIndicator(
    id as string,
    { limit: 100 }
  );
  const allIKUsQuery = useGetListIKU({ limit: 100, page: 1 });
  const mutation = useUpdateProgram(id as string);

  const [isUploading, setIsUploading] = useState(false);
  const [defaultValues, setDefaultValues] = useState<Partial<TProgramFormData> | null>(null);

  useEffect(() => {
    if (!programData?.data) return;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const data = programData.data as any;

    const extractArray = (res: unknown): Record<string, unknown>[] => {
      if (!res) return [];
      if (Array.isArray(res)) return res as Record<string, unknown>[];
      if (typeof res === "object") {
        const r = res as Record<string, unknown>;
        if (Array.isArray(r.data)) return r.data as Record<string, unknown>[];
        if (r.data && typeof r.data === "object") {
          const d = r.data as Record<string, unknown>;
          if (Array.isArray(d.data)) return d.data as Record<string, unknown>[];
          if (Array.isArray(d.items)) return d.items as Record<string, unknown>[];
        }
        if (Array.isArray(r.items)) return r.items as Record<string, unknown>[];
      }
      return [];
    };

    const allIKUs = extractArray(allIKUsQuery.data);

    // 1. Resolve IKU ID
    let resolvedIkuId =
      data.ikuId ||
      data.iku_id ||
      data.iku?.id ||
      data.defaultProgram?.ikuId ||
      "";

    if (!resolvedIkuId && (data.categoryId || data.category?.id)) {
      const catId = String(data.categoryId || data.category?.id);
      const matched = allIKUs.find((iku) => String(iku.id) === catId);
      if (matched) {
        resolvedIkuId = String(matched.id);
      }
    }

    if (!resolvedIkuId) {
      const targetCode =
        data.ikuCode ||
        data.iku?.code ||
        data.code?.match(/^(IKU[-_ ]?\d+)/i)?.[1] ||
        (data.code?.startsWith("IKU") ? data.code.split(/[-_ ]/)[0] : null);

      if (targetCode && allIKUs.length > 0) {
        const cleanTarget = targetCode.toLowerCase().replace(/[^a-z0-9]/g, "");
        const matched = allIKUs.find((iku) => {
          const codeClean = String(iku.code || "").toLowerCase().replace(/[^a-z0-9]/g, "");
          return codeClean === cleanTarget;
        });
        if (matched) {
          resolvedIkuId = String(matched.id);
        }
      }
    }

    // 2. Resolve Indicators
    const isPaginated = indicatorsResponse?.data && !Array.isArray(indicatorsResponse.data);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const fetchedIndicators: any[] = isPaginated
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ? (indicatorsResponse?.data as any).items || []
      : Array.isArray(indicatorsResponse?.data)
        ? indicatorsResponse.data
        : [];

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const embeddedIndicators: any[] = Array.isArray(data.indicators) ? data.indicators : [];

    const primaryList = embeddedIndicators.length > 0 ? embeddedIndicators : fetchedIndicators;
    const secondaryList = primaryList === embeddedIndicators ? fetchedIndicators : embeddedIndicators;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const mergedList = primaryList.map((ind: any) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const match = secondaryList.find((s: any) => s?.id && s.id === ind?.id);
      return match ? { ...match, ...ind } : ind;
    });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    secondaryList.forEach((s: any) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      if (s?.id && !mergedList.some((m: any) => m?.id === s.id)) {
        mergedList.push(s);
      }
    });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const mappedIndicators = mergedList.map((ind: any) => {
      const unitId =
        ind.unitId ||
        (typeof ind.unit === "object" && ind.unit !== null ? ind.unit.id : "") ||
        (typeof ind.unit === "string" ? ind.unit : "") ||
        "";

      const masterUnitTypeId =
        ind.masterUnitTypeId ||
        (typeof ind.masterUnitType === "object" && ind.masterUnitType !== null ? ind.masterUnitType.id : "") ||
        (typeof ind.masterUnitType === "string" ? ind.masterUnitType : "") ||
        "";

      const picIds = Array.isArray(ind.picIds)
        ? ind.picIds
        : Array.isArray(ind.pics)
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          ? ind.pics.map((p: any) => (typeof p === "object" && p !== null ? p.userId || p.id : p)).filter(Boolean)
          : ind.picId
            ? [ind.picId]
            : [];

      const budgetVal =
        ind.budget !== undefined && ind.budget !== null && ind.budget !== ""
          ? Number(String(ind.budget).replace(/\D/g, ""))
          : undefined;

      const propDoc =
        ind.proposalDocumentId ||
        ind.proposalDocument ||
        ind.proposalURL ||
        ind.propsal ||
        ind.proposal ||
        "";

      const rabDoc =
        ind.rabDocumentId ||
        ind.rabDocument ||
        ind.rabURL ||
        ind.rab ||
        "";

      return {
        id: ind.id || undefined,
        name: ind.name || "",
        category: ind.category || "TUSI",
        unitId,
        masterUnitTypeId,
        picIds,
        budget: budgetVal,
        targetQ1: ind.targetQ1 !== undefined && ind.targetQ1 !== null ? Number(ind.targetQ1) : 0,
        targetQ2: ind.targetQ2 !== undefined && ind.targetQ2 !== null ? Number(ind.targetQ2) : 0,
        targetQ3: ind.targetQ3 !== undefined && ind.targetQ3 !== null ? Number(ind.targetQ3) : 0,
        targetQ4: ind.targetQ4 !== undefined && ind.targetQ4 !== null ? Number(ind.targetQ4) : 0,
        order: ind.order !== undefined && ind.order !== null ? Number(ind.order) : undefined,
        propsal: propDoc,
        rab: rabDoc,
        proposalDocumentId: typeof propDoc === "string" && propDoc ? propDoc : undefined,
        rabDocumentId: typeof rabDoc === "string" && rabDoc ? rabDoc : undefined,
        pics: ind.pics,
      };
    });

    setDefaultValues({
      title: data.title || "",
      code: data.code || "",
      description: data.description || "",
      objective: data.objective || "",
      year: data.year,
      ikuId: resolvedIkuId || undefined,
      indicators: mappedIndicators,
    });
  }, [programData, indicatorsResponse, allIKUsQuery.data]);

  const handleSubmit = async (data: TProgramFormData) => {
    setIsUploading(true);
    try {
      const indicators = await Promise.all(
        (data.indicators || []).map(async (ind) => {
          let propsalUrl = ind.propsal;
          let rabUrl = ind.rab;

          if (ind.propsal instanceof File) {
            propsalUrl = await uploadProkerDocument(ind.propsal, "PROPOSAL");
          }
          if (ind.rab instanceof File) {
            rabUrl = await uploadProkerDocument(ind.rab, "RAB");
          }

          return {
            ...ind,
            propsal: propsalUrl,
            rab: rabUrl,
            proposalDocumentId: typeof propsalUrl === "string" && propsalUrl ? propsalUrl : undefined,
            rabDocumentId: typeof rabUrl === "string" && rabUrl ? rabUrl : undefined,
          };
        })
      );

      const payload: TProkerProgramPayload = {
        ...data,
        ikuId: data.ikuId,
        ...(data.ikuId ? { categoryId: data.ikuId } : {}),
        indicators,
      };

      mutation.mutate(payload, {
        onSuccess: () => {
          enqueueSnackbar("Berhasil mengubah Program", { variant: "success" });
          navigate("/proker/program");
        },
        onError: () => {
          enqueueSnackbar("Gagal mengubah Program", { variant: "error" });
        },
      });
    } catch {
      enqueueSnackbar("Gagal mengupload dokumen", { variant: "error" });
    } finally {
      setIsUploading(false);
    }
  };

  const isLoading = isLoadingProgram || isLoadingIndicators;

  return (
    <Page
      title="Ubah Program"
      loading={isLoading}
      breadcrumbs={[
        {
          label: "Manajemen Program",
          path: "/proker/program",
        },
        {
          label: "Program",
          path: "/proker/program",
        },
        {
          label: "Ubah Program",
          path: null,
        },
      ]}
    >
      {defaultValues && (
        <ProgramForm
          loading={mutation.isPending || isUploading}
          handleSubmit={handleSubmit}
          defaultValues={defaultValues as TProgramFormData}
        />
      )}
    </Page>
  );
};

export default EditProgramPage;
