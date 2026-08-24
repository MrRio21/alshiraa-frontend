import { Navigate } from 'react-router-dom'
import { Loader2, Ship } from 'lucide-react'
import { LoginForm } from './LoginForm'
import { useAuth } from '@/hooks/useAuth'

const PATTERN_SVG = encodeURIComponent(
  '<svg width="60" height="60" viewBox="0 0 60 60" xmlns="http://www.w3.org/2000/svg"><g fill="none" fill-rule="evenodd"><g fill="#ffffff" fill-opacity="0.4"><circle cx="30" cy="30" r="2"/></g></svg>'
)

function BrandContent({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`relative z-10 text-center ${compact ? 'px-6' : 'px-12'}`}>
      <div
        className={`mx-auto mb-4 flex items-center justify-center rounded-2xl bg-white/10 backdrop-blur-sm ${
          compact ? 'h-16 w-16' : 'mb-8 h-24 w-24'
        }`}
      >
        <Ship className={compact ? 'h-8 w-8 text-white' : 'h-12 w-12 text-white'} />
      </div>
      <h1 className={`font-bold text-white ${compact ? 'text-2xl mb-2' : 'text-4xl mb-4'}`}>
        GSL ERP
      </h1>
      <p className={compact ? 'text-base text-white/80' : 'text-xl text-white/80'}>
        نظام إدارة الشحنات
      </p>
      {!compact && (
        <p className="mt-6 text-sm text-white/60 max-w-md mx-auto">
          منصة متكاملة لإدارة عمليات الشحن واللوجستيات والتخليص الجمركي
        </p>
      )}
    </div>
  )
}

function BrandBackground() {
  return (
    <>
      <div
        className="absolute inset-0 opacity-10"
        style={{
          backgroundImage: `url("data:image/svg+xml,${PATTERN_SVG}")`,
        }}
      />
      <div className="absolute top-20 left-20 h-16 w-16 rounded-full bg-white/10 animate-float" />
      <div className="absolute bottom-32 right-16 h-24 w-24 rounded-full bg-white/5 animate-float-delayed" />
      <div
        className="absolute top-1/2 right-1/4 h-12 w-12 rounded-full bg-white/5 animate-float"
        style={{ animationDelay: '1s' }}
      />
    </>
  )
}

export function LoginPage() {
  const { isAuthenticated, isSessionReady } = useAuth()

  if (!isSessionReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f0f4f8]">
        <Loader2 className="h-8 w-8 animate-spin text-navy-700" />
      </div>
    )
  }

  if (isAuthenticated) {
    return <Navigate to="/" replace />
  }

  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <div className="relative flex h-48 flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#0f2044] via-[#1B4F9C] to-[#2d6bc4] lg:hidden">
        <BrandBackground />
        <BrandContent compact />
      </div>

      <div className="relative hidden lg:flex lg:w-1/2 flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#0f2044] via-[#1B4F9C] to-[#2d6bc4]">
        <BrandBackground />
        <BrandContent />
      </div>

      <div className="flex w-full flex-1 flex-col items-center justify-center bg-[#f0f4f8] p-6 lg:w-1/2">
        <div className="w-full max-w-md">
          <div className="rounded-2xl bg-white p-8 shadow-xl">
            <h2 className="mb-2 text-2xl font-bold text-slate-900">مرحباً بعودتك 👋</h2>
            <p className="mb-6 text-sm text-slate-500">سجل الدخول إلى حسابك للمتابعة</p>
            <LoginForm />
            <div className="mt-6 text-center text-xs text-slate-400">
              © 2026 Global Sail Logistics. جميع الحقوق محفوظة.
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
