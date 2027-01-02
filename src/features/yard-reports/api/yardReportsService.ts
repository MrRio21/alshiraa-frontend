import { isAxiosError } from 'axios'
import { t } from '@/i18n/t'
import { axiosInstance } from '@/lib/axios'
import { blobAsErrorMessage, downloadAuthorizedFile } from '@/lib/authorizedDownload'
import type { YardReportKey, YardReportParams, YardReportResult } from '../types/yardReport.type'

const path = (report: YardReportKey) => `/yard-container-reports/${report}`

export const yardReportsService = {
  run: async (report: YardReportKey, params: YardReportParams): Promise<YardReportResult> => {
    const res = await axiosInstance.get<YardReportResult>(path(report), { params })
    return res.data
  },

  /** A refusal (too long to print) comes as a file too: its message is read out of it. */
  file: async (report: YardReportKey, format: 'pdf' | 'excel', params: YardReportParams): Promise<Blob> => {
    try {
      return await downloadAuthorizedFile(`${path(report)}/${format}`, { ...params })
    } catch (error) {
      if (isAxiosError(error) && error.response?.data instanceof Blob) {
        error.message = await blobAsErrorMessage(error.response.data, t('تعذر تحميل الملف'))
      }
      throw error
    }
  },
}
