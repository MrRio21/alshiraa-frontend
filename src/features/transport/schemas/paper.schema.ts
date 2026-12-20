import { z } from 'zod'
import { t } from '@/i18n/t'

/** Port permits and extra papers: the same form rows for drivers and vehicles. */

const requiredText = () => z.string().min(1, t('هذا الحقل مطلوب'))

/** One port permit row: every field is required once the row is added. */
export const portPermitSchema = z.object({
  port_id: z
    .number()
    .nullable()
    .refine((value): boolean => value !== null, t('هذا الحقل مطلوب')),
  permit_number: requiredText(),
  issue_date: requiredText(),
  expiry_date: requiredText(),
})

/** A paper the user adds and names: a card with its own fields and files. */
export const extraPaperSchema = z
  .object({
    /** Null for a card added in this form. */
    id: z.number().nullable(),
    /** Client-side key of the card (opens it, keys the row); never sent. */
    uid: z.string(),
    name: z.string().trim().min(1, t('اكتب اسم الكارد')).max(150),
    number: z.string(),
    issue_date: z.string(),
    expiry_date: z.string(),
    notes: z.string().max(1000),
    /** Files picked in this form. */
    files: z.array(z.instanceof(File)).max(10, t('حتى 10 ملفات في الكارد')),
    /** Saved files still kept (shown with a view button). */
    stored_files: z.array(z.object({ id: z.number(), name: z.string() })),
    removed_file_ids: z.array(z.number()),
  })
  .superRefine((paper, ctx) => {
    if (paper.issue_date && paper.expiry_date && paper.expiry_date < paper.issue_date) {
      ctx.addIssue({ code: 'custom', path: ['expiry_date'], message: t('تاريخ الانتهاء قبل تاريخ الإصدار') })
    }
  })

export type ExtraPaperFormInput = z.infer<typeof extraPaperSchema>

export type PortPermitFormInput = z.infer<typeof portPermitSchema>

/** The fields every form with paper cards carries. */
export interface PapersFormFields {
  port_permits: PortPermitFormInput[]
  extra_papers: ExtraPaperFormInput[]
}
