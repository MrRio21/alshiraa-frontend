import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate } from 'react-router-dom'
import { Loader2, ChevronLeft, UserCog } from 'lucide-react'
import { useCreateUser } from '../hooks/useUsers'
import { createUserSchema, type CreateUserFormData } from '../schemas/user.schema'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

const DEFAULTS: CreateUserFormData = {
  name: '',
  email: '',
  password: '',
  password_confirmation: '',
}

export function UserCreatePage() {
  const navigate = useNavigate()
  const { mutate: createUser, isPending } = useCreateUser()

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CreateUserFormData>({
    resolver: zodResolver(createUserSchema),
    defaultValues: DEFAULTS,
  })

  const onSubmit = (data: CreateUserFormData) => {
    createUser(data, { onSuccess: () => navigate('/users') })
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-slide-up">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
            <Link to="/users" className="hover:text-navy-700 transition-colors">
              المستخدمون
            </Link>
            <ChevronLeft className="h-4 w-4" />
            <span>إضافة مستخدم</span>
          </div>
          <h1 className="text-xl font-bold text-slate-800">إضافة مستخدم جديد</h1>
          <p className="text-slate-500 text-sm mt-0.5">
            يتم إنشاء المستخدم عبر نقطة تسجيل الحسابات الداخلية
          </p>
        </div>
        <Link to="/users">
          <Button variant="outline">العودة للقائمة</Button>
        </Link>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <div className="card overflow-hidden">
          <div className="bg-slate-50 px-6 py-4 border-b border-slate-100 flex items-center gap-2">
            <UserCog className="h-5 w-5 text-navy-700" />
            <h2 className="font-semibold text-slate-800">بيانات المستخدم</h2>
          </div>
          <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2 md:col-span-2">
              <Label>
                الاسم الكامل <span className="text-red-500">*</span>
              </Label>
              <Input {...register('name')} placeholder="محمد أحمد" />
              {errors.name && <p className="text-sm text-red-500">{errors.name.message}</p>}
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label>
                البريد الإلكتروني <span className="text-red-500">*</span>
              </Label>
              <Input {...register('email')} type="email" placeholder="user@example.com" dir="ltr" />
              {errors.email && <p className="text-sm text-red-500">{errors.email.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>
                كلمة المرور <span className="text-red-500">*</span>
              </Label>
              <Input {...register('password')} type="password" dir="ltr" autoComplete="new-password" />
              {errors.password && (
                <p className="text-sm text-red-500">{errors.password.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>
                تأكيد كلمة المرور <span className="text-red-500">*</span>
              </Label>
              <Input
                {...register('password_confirmation')}
                type="password"
                dir="ltr"
                autoComplete="new-password"
              />
              {errors.password_confirmation && (
                <p className="text-sm text-red-500">{errors.password_confirmation.message}</p>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pb-8">
          <Link to="/users">
            <Button type="button" variant="outline">
              إلغاء
            </Button>
          </Link>
          <Button type="submit" disabled={isPending} className="min-w-[150px]">
            {isPending && <Loader2 className="h-4 w-4 animate-spin ml-2" />}
            إنشاء مستخدم
          </Button>
        </div>
      </form>
    </div>
  )
}
