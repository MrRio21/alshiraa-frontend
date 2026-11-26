import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from 'react-i18next';
import { Loader2, Mail, Lock, Eye, EyeOff } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLogin } from '../hooks/useLogin';
import { loginSchema, type LoginInput } from '../schemas/login.schema';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { t as translate } from '@/i18n/t';
import { cn } from '@/lib/utils';
export function LoginForm() {
    const [showPassword, setShowPassword] = useState(false);
    const { mutate: loginUser, isPending } = useLogin();
    const { t } = useTranslation('auth');
    const { register, handleSubmit, formState: { errors }, } = useForm<LoginInput>({
        resolver: zodResolver(loginSchema),
    });
    return (<form onSubmit={handleSubmit((data) => loginUser(data))} className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="email">{t('email')}</Label>
        <div className="relative">
          <Mail className="absolute end-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400"/>
          <Input id="email" type="email" placeholder="admin@example.com" className={cn('pe-10', errors.email && 'border-red-400')} {...register('email')}/>
        </div>
        {errors.email && (<p className="text-sm text-red-500">{translate(errors.email.message ?? '')}</p>)}
      </div>

      <div className="space-y-2">
        <Label htmlFor="password">{t('password')}</Label>
        <div className="relative">
          <Lock className="absolute end-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400"/>
          <Input id="password" type={showPassword ? 'text' : 'password'} placeholder="••••••••" className={cn('pe-10 ps-10', errors.password && 'border-red-400')} {...register('password')}/>
          <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute start-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600" aria-label={showPassword ? t('hidePassword') : t('showPassword')}>
            {showPassword ? (<EyeOff className="h-5 w-5"/>) : (<Eye className="h-5 w-5"/>)}
          </button>
        </div>
        {errors.password && (<p className="text-sm text-red-500">{translate(errors.password.message ?? '')}</p>)}
      </div>

      <label className="flex items-center gap-2 text-sm text-slate-600">
        <input type="checkbox" className="rounded border-slate-300"/>
        {t('rememberMe')}
      </label>

      <Button type="submit" disabled={isPending} className="w-full bg-brand-red py-3 font-semibold text-white hover:bg-brand-red-dark">
        {isPending ? (<Loader2 className="h-5 w-5 animate-spin"/>) : (t('signIn'))}
      </Button>

      <div className="relative flex items-center py-2">
        <div className="flex-grow border-t border-slate-200"/>
        <span className="mx-4 flex-shrink text-sm text-slate-400">{t('or')}</span>
        <div className="flex-grow border-t border-slate-200"/>
      </div>

      <div className="text-center">
        <Link to="/forgot-password" className="text-sm text-navy-700 hover:underline">
          {t('forgotPassword')}
        </Link>
      </div>
    </form>);
}
