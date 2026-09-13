import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { t } from '@/i18n/t'

interface TablePaginationProps {
  currentPage: number
  pageCount: number
  onPageChange: (page: number) => void
}

export function TablePagination({
  currentPage,
  pageCount,
  onPageChange,
}: TablePaginationProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 p-4 border-t">
      <Button
        variant="outline"
        size="sm"
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage <= 1}
      >
        <ChevronRight className="h-4 w-4" />
        
        {t('السابق')}
      </Button>
      <span className="text-sm text-gray-600">
        
        {t('صفحة')} {currentPage}  {t('من')} {pageCount}
      </span>
      <Button
        variant="outline"
        size="sm"
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage >= pageCount}
      >
        
        {t('التالي')}
        <ChevronLeft className="h-4 w-4" />
      </Button>
    </div>
  )
}
