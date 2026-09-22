import { useState } from 'react'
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
import {
  shipmentChargeService,
  shipmentDocumentService,
  shipmentRequirementService,
} from '../api/clearanceWorkflowServices'
import { followUpMutationError } from './useFollowUpMutations'
import type { Shipment } from '../types/shipment.type'
import { chargeHasInvoice, findChargeByCode, isChargePaid } from '../utils/followUpWorkspace'
import {
  DELIVERY_ORDER_FEE_CODE,
  MAX_REPRESENTATIVE_DO_INVOICES,
  isDeliveryOrderInvoiceDocument,
} from '../utils/representativeQueue'
import { isBillOfLadingDocumentType } from '../utils/entryDocuments'
import { openShipmentDocumentFile } from '../utils/openShipmentDocument'
import { t } from '@/i18n/t'

const DOCUMENT_TYPE_LIST_PARAMS = { per_page: 200, status: 'active' } as const

function isForbidden(error: unknown): boolean {
  return axios.isAxiosError(error) && error.response?.status === 403
}

function looksLikeDoInvoiceType(type: Pick<DocumentType, 'code' | 'name_ar' | 'name_en'>): boolean {
  return isDeliveryOrderInvoiceDocument({ document_type: type })
}

function invoiceFileName(file: File): string {
  return `فاتورة إذن التسليم - ${file.name}`
}

async function fetchDocumentTypeList(): Promise<PaginatedResponse<DocumentType>> {
  const res = await axiosInstance.get<LaravelPaginatedPayload<DocumentType>>('/document-types', {
    params: DOCUMENT_TYPE_LIST_PARAMS,
    skipGlobalErrorHandler: true,
  })
  return normalizePaginatedResponse(res.data)
}

export function useRepresentativeDoInvoice(shipment: Shipment) {
  const queryClient = useQueryClient()
  const hasPermission = useAuthStore((state) => state.hasPermission)
  const canStoreDocuments = hasPermission('documents.store')
  const [actionError, setActionError] = useState<string | null>(null)
  const [attachingDocument, setAttachingDocument] = useState(false)

  const chargesQuery = useQuery({
    queryKey: shipmentKeys.charges(shipment.id),
    queryFn: () => shipmentChargeService.list(shipment.id, { skipGlobalErrorHandler: true }),
    enabled: shipment.id > 0,
    retry: (count, error) => (isForbidden(error) ? false : count < 1),
  })

  const documentsQuery = useQuery({
    queryKey: shipmentKeys.documents(shipment.id),
    queryFn: () => shipmentDocumentService.list(shipment.id, { skipGlobalErrorHandler: true }),
    enabled: shipment.id > 0,
    retry: (count, error) => (isForbidden(error) ? false : count < 1),
  })

  const documentTypesQuery = useQuery({
    queryKey: documentTypeKeys.list(DOCUMENT_TYPE_LIST_PARAMS),
    queryFn: fetchDocumentTypeList,
    retry: (count, error) => (isForbidden(error) ? false : count < 1),
  })

  const uploadDocument = useMutation({
    mutationFn: (data: { document_type_id: number; file: File }) =>
      shipmentDocumentService.upload(
        shipment.id,
        {
          document_type_id: data.document_type_id,
          file: data.file,
          original_name: invoiceFileName(data.file),
        },
        { skipGlobalErrorHandler: true }
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: shipmentKeys.documents(shipment.id) })
      queryClient.invalidateQueries({ queryKey: shipmentKeys.followUp(shipment.id) })
      toast.success(t('تم إرفاق فاتورة إذن التسليم'))
    },
  })

  const charges = getPaginatedItems(chargesQuery.data)
  const documents = getPaginatedItems(documentsQuery.data)
  const documentTypes = getPaginatedItems(documentTypesQuery.data)
  const charge = findChargeByCode(charges, DELIVERY_ORDER_FEE_CODE)
  const invoiceDocuments = documents.filter(isDeliveryOrderInvoiceDocument)
  const invoiceDocument = invoiceDocuments[0]
  const paid = isChargePaid(charge)
  const hasInvoice = chargeHasInvoice(charge) || invoiceDocuments.length > 0
  const canAttachMore = invoiceDocuments.length < MAX_REPRESENTATIVE_DO_INVOICES

  const pickTypeId = (types: DocumentType[]): number | null => {
    const usable = types.filter(
      (type) => type.is_active !== false && !isBillOfLadingDocumentType(type)
    )
    const matchedType = usable.find((type) => looksLikeDoInvoiceType(type))
    if (matchedType) return matchedType.id
    if (
      invoiceDocument?.document_type_id &&
      !isBillOfLadingDocumentType(invoiceDocument.document_type)
    ) {
      return invoiceDocument.document_type_id
    }
    const fromDocs = documents.find(
      (doc) => doc.document_type_id && !isBillOfLadingDocumentType(doc.document_type)
    )?.document_type_id
    if (fromDocs) return fromDocs
    return usable[0]?.id ?? null
  }

  const attachAsDocument = async (file: File) => {
    if (!canStoreDocuments) {
      setActionError(t('ليست لديك صلاحية رفع المستندات.'))
      return
    }
    setAttachingDocument(true)
    try {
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
            queryKey: shipmentKeys.documentRequirements(shipment.id),
            queryFn: () =>
              shipmentRequirementService.listDocumentRequirements(shipment.id, {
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
        setActionError(followUpMutationError(error, t('فشل إرفاق فاتورة إذن التسليم')))
      }
    } finally {
      setAttachingDocument(false)
    }
  }

  const attachInvoice = (file: File | undefined) => {
    if (!file) return
    if (!canAttachMore) {
      setActionError(t('يمكن إرفاق فاتورتين كحد أقصى.'))
      return
    }
    setActionError(null)
    void attachAsDocument(file)
  }

  const viewDocument = (documentId: number | null | undefined) => {
    if (!documentId) return
    setActionError(null)
    void openShipmentDocumentFile({ shipmentId: shipment.id, documentId }).catch((error) =>
      setActionError(followUpMutationError(error, t('تعذر عرض الفاتورة')))
    )
  }

  const viewInvoice = () => {
    setActionError(null)
    if (charge && chargeHasInvoice(charge)) {
      shipmentChargeService
        .downloadInvoice(shipment.id, charge.id)
        .then((blob) => {
          const url = URL.createObjectURL(blob)
          window.open(url, '_blank', 'noopener')
        })
        .catch((error) => setActionError(followUpMutationError(error, t('تعذر عرض الفاتورة'))))
      return
    }
    viewDocument(invoiceDocument?.id)
  }

  return {
    paid,
    hasInvoice,
    invoiceDocuments,
    canAttachMore,
    attaching: attachingDocument,
    actionError,
    attachInvoice,
    viewInvoice,
    viewDocument,
  }
}
