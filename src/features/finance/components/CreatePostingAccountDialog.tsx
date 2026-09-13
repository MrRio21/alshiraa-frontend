import { useEffect, useMemo, useState } from 'react'
import { Loader2 } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { flattenFinanceAccounts } from '../constants/finance.constants'
import { useAccountsChart, useCreatePostingAccount } from '../hooks/useAccountsChart'
import type { FinanceAccount, PostingAccountKind } from '../types/financeAccount.type'
import { t } from '@/i18n/t'

const PARENT_CODE: Record<PostingAccountKind, string> = {
  treasury: '1110',
  bank: '1120',
}

function findAccountByCode(nodes: FinanceAccount[], code: string): FinanceAccount | undefined {
  for (const node of nodes) {
    if (node.code === code) return node
    if (node.children?.length) {
      const found = findAccountByCode(node.children, code)
      if (found) return found
    }
  }
  return undefined
}

/** Preview of backend nextChildCode — display only; code is not sent on create. */
function previewNextChildCode(tree: FinanceAccount[], parentCode: string): string {
  const parent = findAccountByCode(tree, parentCode)
  if (!parent) return String(Number(parentCode) + 1)

  const childNums = (parent.children ?? [])
    .map((c) => c.code)
    .filter((c): c is string => Boolean(c) && /^\d+$/.test(c))
    .map((c) => Number(c))

  let candidate =
    childNums.length === 0 ? Number(parent.code) + 1 : Math.max(...childNums) + 1

  const used = new Set(
    flattenFinanceAccounts(tree)
      .map((a) => a.code)
      .filter((c): c is string => Boolean(c))
  )
  while (used.has(String(candidate))) candidate += 1

  return String(candidate)
}

interface Props {
  open: boolean
  kind: PostingAccountKind | null
  onOpenChange: (open: boolean) => void
}

export function CreatePostingAccountDialog({ open, kind, onOpenChange }: Props) {
  const [nameAr, setNameAr] = useState('')
  const [nameEn, setNameEn] = useState('')
  const [isActive, setIsActive] = useState(true)
  const { data: tree = [] } = useAccountsChart(open)
  const { mutate, isPending } = useCreatePostingAccount()

  const previewCode = useMemo(() => {
    if (!kind) return ''
    return previewNextChildCode(tree, PARENT_CODE[kind])
  }, [kind, tree])

  useEffect(() => {
    if (!open) return
    setNameAr('')
    setNameEn('')
    setIsActive(true)
  }, [open, kind])

  const close = () => {
    if (isPending) return
    onOpenChange(false)
  }

  const confirm = () => {
    if (!kind || !nameAr.trim() || !nameEn.trim()) return
    mutate(
      {
        kind,
        payload: {
          name_ar: nameAr.trim(),
          name_en: nameEn.trim(),
          is_active: isActive,
        },
      },
      { onSuccess: () => onOpenChange(false) }
    )
  }

  const isTreasury = kind === 'treasury'
  const parentCode = kind ? PARENT_CODE[kind] : ''

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : close())}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{isTreasury ? t('إضافة خزينة') : t('إضافة حساب بنكي')}</DialogTitle>
          <DialogDescription>
            {isTreasury
              ? `يُنشأ حساب ترحيل تحت الصندوق (${parentCode}). الرمز يُولَّد تلقائياً.`
              : `يُنشأ حساب ترحيل تحت البنك (${parentCode}). الرمز يُولَّد تلقائياً.`}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-1">
          <div>
            <Label htmlFor="account-name-ar">{t('الاسم (عربي)')}</Label>
            <input
              id="account-name-ar"
              className="input mt-1 w-full"
              value={nameAr}
              onChange={(e) => setNameAr(e.target.value)}
              placeholder={isTreasury ? t('مثال: خزينة فرعية') : t('مثال: بنك الراجحي')}
            />
          </div>
          <div>
            <Label htmlFor="account-name-en">{t('الاسم (إنجليزي)')}</Label>
            <input
              id="account-name-en"
              className="input mt-1 w-full"
              dir="ltr"
              value={nameEn}
              onChange={(e) => setNameEn(e.target.value)}
              placeholder={isTreasury ? 'Branch Treasury' : 'Al Rajhi Bank'}
            />
          </div>
          <div>
            <Label htmlFor="account-code">{t('الرمز')}</Label>
            <input
              id="account-code"
              className="input mt-1 w-full font-mono bg-slate-50 text-slate-600"
              dir="ltr"
              value={previewCode}
              readOnly
              tabIndex={-1}
            />
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
            />
            
            {t('حساب نشط')}
          </label>
        </div>

        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" disabled={isPending} onClick={close}>
            
            {t('إلغاء')}
          </Button>
          <Button
            type="button"
            className="btn-primary"
            disabled={isPending || !kind || !nameAr.trim() || !nameEn.trim()}
            onClick={confirm}
          >
            {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            
            {t('إنشاء')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
