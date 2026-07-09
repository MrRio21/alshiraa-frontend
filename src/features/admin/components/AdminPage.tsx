import { Settings } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ModuleStubPage } from '@/components/shared/ModuleStubPage'
import { Button } from '@/components/ui/button'

export default function AdminPage() {
  return (
    <div className="space-y-6 animate-slide-up">
      <ModuleStubPage title="الإدارة" icon={Settings} />
      <div className="flex flex-wrap gap-3">
        <Button asChild variant="outline">
          <Link to="/users">المستخدمون</Link>
        </Button>
        <Button asChild variant="outline">
          <Link to="/roles">الأدوار والصلاحيات</Link>
        </Button>
      </div>
    </div>
  )
}
