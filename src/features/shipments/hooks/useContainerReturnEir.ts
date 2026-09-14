import { useEffect, useState } from 'react'
import axios from 'axios'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { axiosInstance } from '@/lib/axios'
import { useAuthStore } from '@/store/authStore'
import { documentTypeKeys, shipmentKeys } from '@/lib/query-keys'
import { getPaginatedItems, normalizePaginatedResponse } from '@/lib/normalizePagination'
import type { LaravelPaginatedPayload } from '@/lib/normalizePagination'
import type { DocumentType } from '@/features/document-types/types/documentType.type'
import type { PaginatedResponse } from '@/types/api.type'
import { followUpService } from '../api/followUpService'
import { shipmentDocumentService, shipmentRequirementService } from '../api/clearanceWorkflowServices'
import { followUpMutationError } from './useFollowUpMutations'
import { invalidateShipmentLists } from './useShipments'
import { openShipmentDocumentFile } from '../utils/openShipmentDocument'
import {
  containerReturnEirFileName,
  containerReturnEirImageError,
  EIR_IMAGE_ATTACHED_MARKER,
  isContainerReturnEirDocument,
  isDeliveryOrderInvoiceDocument,
} from '../utils/representativeQueue'
import { isBillOfLadingDocumentType } from '../utils/entryDocuments'
import { t } from '@/i18n/t'

const DOCUMENT_TYPE_LIST_PARAMS = { per_page: 200, status: 'active' } as const

function isForbidden(error: unknown): boolean {
  return axios.isAxiosError(error) && error.response?.status === 403
}

function looksLikeEirType(type: Pick<DocumentType, 'code' | 'name_ar' | 'name_en'>): boolean {
  return isContainerReturnEirDocument({ document_type: type, original_name: type.name_ar })
}

async function fetchDocumentTypeList(): Promise<PaginatedResponse<DocumentType>> {
  const res = await axiosInstance.get<LaravelPaginatedPayload<DocumentType>>('/document-types', {
    params: DOCUMENT_TYPE_LIST_PARAMS,
    skipGlobalErrorHandler: true,
  })
  return normalizePaginatedResponse(res.data)
}

export function useContainerReturnEir(shipmentId: number, options?: { preview?: boolean }) {
  const queryClient = useQueryClient()
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const canStoreDocuments = hasPermission('documents.store')
  const [actionError, setActionError] = useState<string | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const loadPreview = options?.preview !== false

  const documentsQuery = useQuery({
    queryKey: shipmentKeys.documents(shipmentId),
    queryFn: () => shipmentDocumentService.list(shipmentId, { skipGlobalErrorHandler: true }),
    enabled: shipmentId > 0,
    retry: (count, error) => (isForbidden(error) ? false : count < 1),
  })

  const documentTypesQuery = useQuery({
    queryKey: documentTypeKeys.list(DOCUMENT_TYPE_LIST_PARAMS),
    queryFn: fetchDocumentTypeList,
    retry: (count, error) => (isForbidden(error) ? false : count < 1),
  })

  const documents = getPaginatedItems(documentsQuery.data)
  const documentTypes = getPaginatedItems(documentTypesQuery.data)
  const eirDocument = documents.find(isContainerReturnEirDocument)

  useEffect(() => {
    if (!loadPreview || !eirDocument?.id) {
      setPreviewUrl(null)
      return
    }

    let cancelled = false
    let objectUrl: string | null = null

    void shipmentDocumentService
      .download(shipmentId, eirDocument.id)
      .then((blob) => {
        const url = URL.createObjectURL(blob)
        if (cancelled) {
          URL.revokeObjectURL(url)
          return
        }
        objectUrl = url
        setPreviewUrl(url)
      })
      .catch(() => {
        if (!cancelled) setPreviewUrl(null)
      })

    return () => {
      cancelled = true
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [loadPreview, shipmentId, eirDocument?.id])

  const pickTypeId = (types: DocumentType[]): number | null => {
    const usable = types.filter(
      (type) =>
        type.is_active !== false &&
        !isBillOfLadingDocumentType(type) &&
        !isDeliveryOrderInvoiceDocument({ document_type: type })
    )
    const matchedType = usable.find((type) => looksLikeEirType(type))
    if (matchedType) return matchedType.id
    if (
      eirDocument?.document_type_id &&
      !isBillOfLadingDocumentType(eirDocument.document_type)
    ) {
      return eirDocument.document_type_id
    }
    return usable[0]?.id ?? null
  }

  const uploadDocument = useMutation({
    mutationFn: (data: { document_type_id: number; file: File }) =>
      shipmentDocumentService.upload(
        shipmentId,
        {
          document_type_id: data.document_type_id,
          file: data.file,
          original_name: containerReturnEirFileName(data.file),
        },
        { skipGlobalErrorHandler: true }
      ),
    onSuccess: async () => {
      queryClient.invalidateQueries({ queryKey: shipmentKeys.documents(shipmentId) })
      queryClient.invalidateQueries({ queryKey: shipmentKeys.followUp(shipmentId) })
      try {
        await followUpService.updateDeliveryOrder(shipmentId, {
          container_return_email: EIR_IMAGE_ATTACHED_MARKER,
        })
        queryClient.invalidateQueries({ queryKey: shipmentKeys.followUpDeliveryOrder(shipmentId) })
        queryClient.invalidateQueries({ queryKey: shipmentKeys.detail(shipmentId) })
        queryClient.invalidateQueries({ queryKey: shipmentKeys.representativeLists() })
        invalidateShipmentLists(queryClient)
      } catch {
        // The image is the source of truth in the UI even if the queue marker is rejected.
      }
      toast.success(t('تم إرفاق صورة رجوع الحاوية'))
    },
  })

  const attachImage = async (file: File | undefined) => {
    if (!file) return
    setActionError(null)

    const fileError = containerReturnEirImageError(file)
    if (fileError) {
      setActionError(fileError)
      return
    }

    if (!canStoreDocuments) {
      setActionError(t('ليست لديك صلاحية رفع المستندات.'))
      return
    }

    let types = documentTypes
    if (!types.length) {
      try {
        const listed = await queryClient.fetchQuery({
          queryKey: documentTypeKeys.list(DOCUMENT_TYPE_LIST_PARAMS),
          queryFn: fetchDocumentTypeList,
        })
        types = getPaginatedItems(listed)
      } catch {
        types = []
      }
    }

    let documentTypeId = pickTypeId(types)
    if (!documentTypeId) {
      try {
        const requirements = await queryClient.fetchQuery({
          queryKey: shipmentKeys.documentRequirements(shipmentId),
          queryFn: () =>
            shipmentRequirementService.listDocumentRequirements(shipmentId, {
              skipGlobalErrorHandler: true,
            }),
        })
        documentTypeId =
          getPaginatedItems(requirements).find((item) => item.document_type_id)?.document_type_id ??
          null
      } catch {
        documentTypeId = null
      }
    }

    if (!documentTypeId) {
      setActionError(t('تعذر تحديد نوع المستند.'))
      return
    }

    try {
      await uploadDocument.mutateAsync({ document_type_id: documentTypeId, file })
    } catch (error) {
      setActionError(followUpMutationError(error, t('فشل إرفاق صورة رجوع الحاوية')))
    }
  }

  const viewImage = () => {
    setActionError(null)
    if (previewUrl) {
      window.open(previewUrl, '_blank', 'noopener')
      return
    }
    if (!eirDocument?.id) return
    void openShipmentDocumentFile({ shipmentId, documentId: eirDocument.id }).catch((error) =>
      setActionError(followUpMutationError(error, t('تعذر عرض الصورة')))
    )
  }

  return {
    hasImage: Boolean(eirDocument),
    imageUrl: previewUrl,
    imageName: eirDocument?.original_name ?? null,
    attaching: uploadDocument.isPending,
    loading: documentsQuery.isLoading,
    actionError,
    attachImage,
    viewImage,
  }
}
