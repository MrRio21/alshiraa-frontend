import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { axiosInstance, getErrorMessage } from '@/lib/axios'
import { shipmentKeys } from '@/lib/query-keys'
import { shipmentDocumentService } from '@/features/shipments/api/clearanceWorkflowServices'
import { t } from '@/i18n/t'
import { normalizePaginatedResponse, type LaravelPaginatedPayload } from '@/lib/normalizePagination'
import type { DocumentType } from '@/features/document-types/types/documentType.type'
import { getLocale } from '@/i18n/locale'
import {
  CONTAINER_ATTACHMENT_TYPE_CODES,
  OTHER_ATTACHMENT_TYPE_CODE,
  PORT_APPOINTMENT_TYPE_CODE,
  TRANSPORT_ATTACHMENT_TYPE_CODES,
} from '../types/transportShipment.type'

export interface TransportDocumentTypes {
  /** Shipment-level: customs declaration, exit permit, transport order, return email, transport notice. */
  shipment: DocumentType[]
  /** Per container: client POD, Fasah appointment. */
  container: DocumentType[]
  /** "Other attachment" — extra files with a typed name, on the shipment or a container. */
  other: DocumentType | null
  /** The container's port (Fasah) appointment — uploaded at transport prep, not at intake. */
  portAppointment: DocumentType | null
}

function pick(types: DocumentType[], codes: readonly string[]): DocumentType[] {
  return types
    .filter((type) => type.code != null && codes.includes(type.code))
    .sort((a, b) => codes.indexOf(a.code!) - codes.indexOf(b.code!))
}

async function fetchTransportDocumentTypes(): Promise<TransportDocumentTypes> {
  const res = await axiosInstance.get<LaravelPaginatedPayload<DocumentType>>('/document-types', {
    params: { per_page: 100 },
    skipGlobalErrorHandler: true,
  })
  const all = normalizePaginatedResponse(res.data).data
  return {
    shipment: pick(all, TRANSPORT_ATTACHMENT_TYPE_CODES),
    container: pick(all, CONTAINER_ATTACHMENT_TYPE_CODES),
    other: all.find((type) => type.code === OTHER_ATTACHMENT_TYPE_CODE) ?? null,
    portAppointment: all.find((type) => type.code === PORT_APPOINTMENT_TYPE_CODE) ?? null,
  }
}

export function useTransportDocumentTypes() {
  return useQuery({
    queryKey: ['document-types', 'transport-attachments'],
    queryFn: fetchTransportDocumentTypes,
    staleTime: 5 * 60_000,
  })
}

export function documentTypeLabel(type: Pick<DocumentType, 'name_ar' | 'name_en'>): string {
  return getLocale() === 'en' ? type.name_en || type.name_ar : type.name_ar
}

/** Upload size limit — matches StoreShipmentDocumentRequest (max:20480 KB). */
export const MAX_ATTACHMENT_BYTES = 20 * 1024 * 1024

/** The shipment's documents, shared by the shipment and container sections. */
export function useShipmentDocuments(shipmentId: number) {
  return useQuery({
    queryKey: shipmentKeys.documents(shipmentId),
    queryFn: () => shipmentDocumentService.list(shipmentId, { skipGlobalErrorHandler: true }),
    enabled: shipmentId > 0,
  })
}

/** Uploads one file, optionally to a single container of the shipment. */
export function useUploadShipmentDocument(shipmentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      typeId,
      file,
      containerId,
      title,
    }: {
      typeId: number
      file: File
      containerId?: number | null
      title?: string | null
    }) =>
      shipmentDocumentService.upload(shipmentId, {
        document_type_id: typeId,
        file,
        shipment_container_id: containerId ?? null,
        title: title ?? null,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: shipmentKeys.documents(shipmentId) })
      toast.success(t('تم رفع المرفق'))
    },
    onError: (error) => toast.error(getErrorMessage(error, t('تعذر رفع المرفق'))),
  })
}

/** Swaps the file of an existing document (e.g. a corrected client POD). */
export function useReplaceShipmentDocument(shipmentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ documentId, file }: { documentId: number; file: File }) =>
      shipmentDocumentService.replaceFile(shipmentId, documentId, file),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: shipmentKeys.documents(shipmentId) })
      toast.success(t('تم استبدال الملف'))
    },
    onError: (error) => toast.error(getErrorMessage(error, t('تعذر استبدال الملف'))),
  })
}

export function useDeleteShipmentDocument(shipmentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (documentId: number) => shipmentDocumentService.remove(shipmentId, documentId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: shipmentKeys.documents(shipmentId) })
      toast.success(t('تم حذف الملف'))
    },
    onError: (error) => toast.error(getErrorMessage(error, t('تعذر حذف الملف'))),
  })
}

/**
 * Upload / replace / delete for one shipment's files, with the in-flight
 * ids so each row can show its own spinner.
 */
export function useShipmentDocumentActions(shipmentId: number) {
  const upload = useUploadShipmentDocument(shipmentId)
  const replace = useReplaceShipmentDocument(shipmentId)
  const remove = useDeleteShipmentDocument(shipmentId)
  return {
    upload,
    replace,
    remove,
    replacingId: replace.isPending ? (replace.variables?.documentId ?? null) : null,
    deletingId: remove.isPending ? (remove.variables ?? null) : null,
  }
}
