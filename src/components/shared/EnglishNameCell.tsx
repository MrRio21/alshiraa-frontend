interface EnglishNameCellProps {
  value?: string | null
}

/** يعرض الاسم الإنجليزي أو — بلون خافت عند غياب القيمة */
export function EnglishNameCell({ value }: EnglishNameCellProps) {
  const trimmed = value?.trim()

  return (
    <span dir="ltr" className="block text-left leading-normal text-sm text-slate-700">
      {trimmed ? trimmed : <span className="text-slate-400">—</span>}
    </span>
  )
}
