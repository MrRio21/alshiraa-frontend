import { useMutation } from '@tanstack/react-query';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { login } from '../api/login';
import { getCurrentUser } from '../api/getCurrentUser';
import { useAuthStore } from '@/store/authStore';
import { getValidationErrors, getErrorMessage } from '@/lib/axios';
import { API_CONFIG } from '@/lib/apiConfig';
import { queryClient } from '@/lib/queryClient';
import { shipmentKeys } from '@/lib/query-keys';
import { normalizeAuthUser } from '../utils/normalizeAuthUser';
import { t } from '@/i18n/t';
import type { LoginInput } from '../schemas/login.schema';
export function useLogin() {
    const navigate = useNavigate();
    const setAuth = useAuthStore((state) => state.setAuth);
    return useMutation({
        mutationFn: async (credentials: LoginInput) => {
            const loginData = await login(credentials);
            localStorage.setItem(API_CONFIG.storageKeys.token, loginData.token);
            try {
                const user = await getCurrentUser();
                return { user, token: loginData.token };
            }
            catch (error) {
                // Only 401 should clear the session; keep token on 403 per contract.
                if (axios.isAxiosError(error) && error.response?.status === 403) {
                    const fallbackUser = normalizeAuthUser(loginData.user);
                    return { user: fallbackUser, token: loginData.token };
                }
                throw error;
            }
        },
        onSuccess: ({ user, token }) => {
            queryClient.removeQueries({ queryKey: shipmentKeys.myLists() });
            setAuth(user, token);
            toast.success(t('مرحباً {{name}}، تم تسجيل الدخول بنجاح', { name: user.name }));
            navigate('/', { replace: true });
        },
        onError: (error: unknown) => {
            if (axios.isAxiosError(error) && error.response?.status === 401) {
                localStorage.removeItem(API_CONFIG.storageKeys.token);
            }
            else if (!axios.isAxiosError(error) || error.response?.status !== 403) {
                localStorage.removeItem(API_CONFIG.storageKeys.token);
            }
            const fieldErrors = getValidationErrors(error);
            if (fieldErrors?.email?.[0]) {
                toast.error(fieldErrors.email[0]);
                return;
            }
            if (fieldErrors?.password?.[0]) {
                toast.error(fieldErrors.password[0]);
                return;
            }
            toast.error(getErrorMessage(error, t('فشل تسجيل الدخول')));
        },
    });
}
