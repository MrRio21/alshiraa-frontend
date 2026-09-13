import { useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { logout } from '../api/logout';
import { useAuthStore } from '@/store/authStore';
import { queryClient } from '@/lib/queryClient';
import { t } from '@/i18n/t';
import { API_CONFIG } from '@/lib/apiConfig';
export function useLogout() {
    const navigate = useNavigate();
    const authLogout = useAuthStore((state) => state.logout);
    return useMutation({
        mutationFn: logout,
        onSettled: () => {
            authLogout();
            queryClient.clear();
            localStorage.removeItem('auth_token');
            localStorage.removeItem(API_CONFIG.storageKeys.authStore);
            toast.success(t('تم تسجيل الخروج بنجاح'));
            navigate('/login', { replace: true });
        },
    });
}
