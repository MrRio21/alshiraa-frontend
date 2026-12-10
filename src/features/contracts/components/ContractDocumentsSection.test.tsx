import { describe, expect, it, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { seedAuthUser } from '@/test/authFixtures'
import { contractDocumentService } from '../api/contractDocumentService'
import { downloadAuthorizedFile, openBlobInNewTab } from '@/lib/authorizedDownload'
import type { ContractDocument } from '../types/contract.type'
import { ContractDocumentsSection } from './ContractDocumentsSection'

vi.mock('@/lib/authorizedDownload', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/authorizedDownload')>()),
  downloadAuthorizedFile: vi.fn(),
  openBlobInNewTab: vi.fn(),
}))

const doc: ContractDocument = {
  id: 7,
  client_contract_id: null,
  carrier_contract_id: 3,
  document_status: 'signed',
  original_name: 'carrier.pdf',
  mime_type: 'application/pdf',
  file_size: 2048,
  download_url: '/api/v1/carrier-contracts/3/documents/7/file',
  uploaded_by: 1,
  created_at: '2026-12-01T00:00:00Z',
  updated_at: '2026-12-01T00:00:00Z',
}

function renderSection(permissions: string[]) {
  seedAuthUser({ roles: ['transport'], permissions })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <ContractDocumentsSection contractId={3} owner="carrier-contract" />
    </QueryClientProvider>
  )
}

describe('ContractDocumentsSection (carrier contract)', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.spyOn(contractDocumentService, 'getAll').mockResolvedValue({
      data: [doc],
      pagination: { total: 1, per_page: 50, current_page: 1, last_page: 1 },
    } as never)
  })

  it('lists the carrier contract documents and opens one through the authorized download', async () => {
    const user = userEvent.setup()
    const blob = new Blob(['pdf'])
    vi.mocked(downloadAuthorizedFile).mockResolvedValue(blob)
    renderSection(['carrier-contract-documents.index', 'carrier-contract-documents.show'])

    expect(await screen.findByText('carrier.pdf')).toBeInTheDocument()
    expect(contractDocumentService.getAll).toHaveBeenCalledWith(3, { per_page: 50 }, 'carrier-contract')

    await user.click(screen.getByTitle('تحميل / عرض'))
    await waitFor(() => expect(openBlobInNewTab).toHaveBeenCalledWith(blob))
    expect(downloadAuthorizedFile).toHaveBeenCalledWith(doc.download_url)
  })

  it('uses the carrier permissions, not the client contract ones', async () => {
    renderSection(['contract-documents.show', 'contract-documents.store'])

    expect(await screen.findByText('carrier.pdf')).toBeInTheDocument()
    expect(screen.queryByTitle('تحميل / عرض')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /رفع مستند/ })).not.toBeInTheDocument()
  })

  it('refuses a file type the server would reject before uploading', async () => {
    const user = userEvent.setup({ applyAccept: false })
    const upload = vi.spyOn(contractDocumentService, 'upload')
    renderSection(['carrier-contract-documents.index', 'carrier-contract-documents.store'])

    await user.click(await screen.findByRole('button', { name: /رفع مستند/ }))
    const input = document.querySelector('input[type="file"]') as HTMLInputElement
    await user.upload(input, new File(['x'], 'setup.exe', { type: 'application/octet-stream' }))
    await user.click(screen.getByRole('button', { name: 'رفع' }))

    expect(screen.getByText(/نوع الملف غير مسموح/)).toBeInTheDocument()
    expect(upload).not.toHaveBeenCalled()
  })
})
