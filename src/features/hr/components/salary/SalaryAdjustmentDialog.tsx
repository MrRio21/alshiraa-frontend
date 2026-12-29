import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NumberInput } from "@/components/ui/number-input";
import { SearchableOptionSelect } from "@/components/shared/SearchableOptionSelect";
import { fieldErrors } from "@/features/accounting/components/expenses/expenseFormUtils";
import { t } from "@/i18n/t";
import {
  useCreateSalaryAdjustment,
  useSalaryAdjustmentEmployeeOptions,
  useUpdateSalaryAdjustment,
} from "../../hooks/useSalaryAdjustments";
import {
  SALARY_ADJUSTMENT_KIND_LABELS,
  type SalaryAdjustment,
  type SalaryAdjustmentKind,
} from "../../types/salaryAdjustment.types";

/** Add a line (`adjustment` null) or edit one; the employee is fixed once saved. */
export type SalaryAdjustmentDialogState = {
  adjustment: SalaryAdjustment | null;
  month: string;
} | null;

interface SalaryAdjustmentDialogProps {
  state: SalaryAdjustmentDialogState;
  onClose: () => void;
}

export function SalaryAdjustmentDialog({
  state,
  onClose,
}: SalaryAdjustmentDialogProps) {
  return (
    <Dialog open={state !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        {state ? (
          <SalaryAdjustmentForm
            key={`${state.adjustment?.id ?? "new"}-${state.month}`}
            state={state}
            onClose={onClose}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function SalaryAdjustmentForm({
  state,
  onClose,
}: {
  state: NonNullable<SalaryAdjustmentDialogState>;
  onClose: () => void;
}) {
  const editing = state.adjustment;
  const create = useCreateSalaryAdjustment();
  const update = useUpdateSalaryAdjustment();
  const { data: employeeOptions = [], isLoading: loadingEmployees } =
    useSalaryAdjustmentEmployeeOptions(editing === null);

  const [employeeId, setEmployeeId] = useState<number | null>(
    editing?.employee_id ?? null,
  );
  const [month, setMonth] = useState(editing?.month ?? state.month);
  const [kind, setKind] = useState<SalaryAdjustmentKind>(
    editing?.kind ?? "addition",
  );
  const [title, setTitle] = useState(editing?.title ?? "");
  const [amount, setAmount] = useState(
    editing ? String(Number(editing.amount)) : "",
  );
  const [notes, setNotes] = useState(editing?.notes ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const isPending = create.isPending || update.isPending;
  const error = (field: string) =>
    errors[field] ? (
      <p className="text-sm text-red-500">{errors[field]}</p>
    ) : null;

  const submit = () => {
    const local: Record<string, string> = {};
    if (!editing && !employeeId) local.employee_id = t("يُرجى اختيار الموظف");
    if (!month) local.month = t("يُرجى اختيار الشهر");
    if (!title.trim()) local.title = t("اكتب البند");
    if (!(Number(amount) > 0)) local.amount = t("يجب أن يكون المبلغ أكبر من صفر");
    setErrors(local);
    if (Object.keys(local).length > 0) return;

    const data = {
      month,
      kind,
      title: title.trim(),
      amount: Number(amount),
      notes: notes.trim() || null,
    };
    const onError = (err: unknown) => setErrors(fieldErrors(err));
    if (editing) {
      update.mutate({ id: editing.id, data }, { onSuccess: onClose, onError });
    } else {
      create.mutate(
        { ...data, employee_id: employeeId as number },
        { onSuccess: onClose, onError },
      );
    }
  };

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <DialogHeader>
        <DialogTitle>
          {editing ? t("تعديل بند المرتب") : t("إضافة بند على المرتب")}
        </DialogTitle>
      </DialogHeader>

      <div className="space-y-2">
        <Label htmlFor="sa-employee">
          {t("الموظف")} <span className="text-red-500">*</span>
        </Label>
        {editing ? (
          <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">
            {editing.employee?.name}
          </p>
        ) : (
          <SearchableOptionSelect
            id="sa-employee"
            options={employeeOptions}
            isLoading={loadingEmployees}
            value={employeeId}
            onChange={setEmployeeId}
            placeholder={t("— اختر الموظف —")}
            searchPlaceholder={t("ابحث بالاسم أو الرقم الوظيفي...")}
          />
        )}
        {error("employee_id")}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="sa-month">
            {t("الشهر")} <span className="text-red-500">*</span>
          </Label>
          <Input
            id="sa-month"
            type="month"
            dir="ltr"
            value={month}
            onChange={(event) => setMonth(event.target.value)}
          />
          {error("month")}
        </div>
        <div className="space-y-2">
          <Label htmlFor="sa-kind">{t("النوع")}</Label>
          <select
            id="sa-kind"
            className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm"
            value={kind}
            onChange={(event) =>
              setKind(event.target.value as SalaryAdjustmentKind)
            }
          >
            {Object.entries(SALARY_ADJUSTMENT_KIND_LABELS).map(
              ([value, label]) => (
                <option key={value} value={value}>
                  {t(label)}
                </option>
              ),
            )}
          </select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="sa-title">
            {t("البند")} <span className="text-red-500">*</span>
          </Label>
          <Input
            id="sa-title"
            placeholder={t("مكافأة، غياب، جزاء...")}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
          {error("title")}
        </div>
        <div className="space-y-2">
          <Label htmlFor="sa-amount">
            {t("المبلغ")} <span className="text-red-500">*</span>
          </Label>
          <NumberInput
            id="sa-amount"
            allowDecimal
            value={amount}
            onValueChange={setAmount}
          />
          {error("amount")}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="sa-notes">{t("ملاحظات")}</Label>
        <Input
          id="sa-notes"
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
        />
      </div>

      <DialogFooter className="gap-2">
        <Button type="button" variant="outline" onClick={onClose}>
          {t("إلغاء")}
        </Button>
        <Button type="submit" disabled={isPending}>
          {isPending ? <Loader2 className="ms-2 h-4 w-4 animate-spin" /> : null}
          {t("حفظ")}
        </Button>
      </DialogFooter>
    </form>
  );
}
