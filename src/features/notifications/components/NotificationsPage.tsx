import { Bell } from 'lucide-react'
import { ListPageShell } from '@/components/shared/ListPageShell'

export default function NotificationsPage() {
  return (
    <ListPageShell
      title="الإشعارات"
      description="الإشعارات والتنبيهات"
      icon={Bell}
    />
  )
}
