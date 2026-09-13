import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import type { ApiEnvelope } from '@/types/global.type';
import { API_CONFIG } from './apiConfig';
import { useAuthStore } from '@/store/authStore';
import { getLocale, getLocaleFromWindow, localizedLoginPath } from '@/i18n/locale';
import { t } from '@/i18n/t';
const API_BASE_URL = API_CONFIG.baseURL;
declare module 'axios' {
    export interface AxiosRequestConfig {
        /** When true, the response interceptor will not show global error toasts. */
        skipGlobalErrorHandler?: boolean;
    }
}
export const axiosInstance = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'Accept-Language': getLocale(),
        'X-Requested-With': 'XMLHttpRequest',
    },
    withCredentials: false,
    timeout: 15000,
});
function unwrapApiEnvelope(data: unknown): unknown {
    if (data &&
        typeof data === 'object' &&
        'success' in data &&
        'data' in data &&
        (data as ApiEnvelope<unknown>).success !== false) {
        return unwrapApiEnvelope((data as ApiEnvelope<unknown>).data);
    }
    return data;
}
function shouldSkipGlobalHandler(config?: InternalAxiosRequestConfig): boolean {
    return config?.skipGlobalErrorHandler === true;
}
function isSelfServiceAuthUrl(url: string): boolean {
    return (url.includes('/auth/me') ||
        url.includes('/auth/profile') ||
        url.includes('/auth/change-password') ||
        url.includes('/auth/logout'));
}
let lastForbiddenToastAt = 0;
const FORBIDDEN_TOAST_COOLDOWN_MS = 2000;
function showForbiddenToast() {
    const now = Date.now();
    if (now - lastForbiddenToastAt < FORBIDDEN_TOAST_COOLDOWN_MS)
        return;
    lastForbiddenToastAt = now;
    import('sonner').then(({ toast }) => {
        toast.error(t('forbidden', { ns: 'common' }));
    });
}
axiosInstance.interceptors.request.use((config) => {
    const token = localStorage.getItem('auth_token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    config.headers['Accept-Language'] = getLocale();
    if (config.data instanceof FormData) {
        delete config.headers['Content-Type'];
    }
    return config;
}, (error) => Promise.reject(error));
axiosInstance.interceptors.response.use((response) => {
    response.data = unwrapApiEnvelope(response.data);
    return response;
}, (error: AxiosError<ApiEnvelope<null>>) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    const skipHandler = shouldSkipGlobalHandler(error.config);
    if (status === 401) {
        if (!url.includes('/auth/login')) {
            useAuthStore.getState().logout();
            localStorage.removeItem(API_CONFIG.storageKeys.authStore);
            if (!window.location.pathname.includes('/login')) {
                window.location.href = localizedLoginPath(getLocaleFromWindow());
            }
        }
    }
    if (status === 403 && !skipHandler && !isSelfServiceAuthUrl(url)) {
        showForbiddenToast();
    }
    if (status === 409 && !skipHandler) {
        import('sonner').then(({ toast }) => {
            toast.error(getErrorMessage(error, t('conflict', { ns: 'common' })));
        });
    }
    return Promise.reject(error);
});
const DEBUG_ERROR_KEYS = new Set(['sql', 'exception', 'file', 'line', 'trace']);
function isFieldMessageList(value: unknown): value is string[] {
    return Array.isArray(value) && value.every((item) => typeof item === 'string');
}
function looksLikeSqlDump(message: string): boolean {
    const trimmed = message.trim();
    const lower = trimmed.toLowerCase();
    return (lower.startsWith('sqlstate') ||
        lower.startsWith('select ') ||
        lower.startsWith('insert ') ||
        lower.startsWith('update ') ||
        lower.startsWith('delete ') ||
        lower.includes('unknown column') ||
        lower.includes('column not found'));
}
/**
 * Extract the 422/409 field-error map from a failed Axios error.
 * Debug keys such as `sql` from 500 QueryExceptions are ignored.
 */
export function getValidationErrors(error: unknown): Record<string, string[]> | null {
    if (!axios.isAxiosError(error))
        return null;
    const status = error.response?.status;
    if (status !== 422 && status !== 409)
        return null;
    const data = error.response?.data as ApiEnvelope<null> | undefined;
    const errors = data?.errors;
    if (!errors || typeof errors !== 'object')
        return null;
    const fields: Record<string, string[]> = {};
    for (const [key, value] of Object.entries(errors)) {
        if (DEBUG_ERROR_KEYS.has(key) || !isFieldMessageList(value))
            continue;
        fields[key] = value;
    }
    return Object.keys(fields).length > 0 ? fields : null;
}
/** True when Axios aborted the wait because the request exceeded `timeout`. */
export function isRequestTimeoutError(error: unknown): boolean {
    if (!axios.isAxiosError(error))
        return false;
    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT')
        return true;
    const message = error.message ?? '';
    return /timeout of \d+ms exceeded/i.test(message);
}
/**
 * Extract a human-readable message from any API error.
 */
export function getErrorMessage(error: unknown, fallback = t('error', { ns: 'common' })): string {
    if (!axios.isAxiosError<ApiEnvelope<null>>(error)) {
        if (error instanceof Error && error.message) {
            return looksLikeSqlDump(error.message) ? fallback : error.message;
        }
        return fallback;
    }
    if (isRequestTimeoutError(error)) {
        return t('timeout', { ns: 'common' });
    }
    const message = error.response?.data?.message ?? error.message;
    if (message === 'Network Error' || error.code === 'ERR_NETWORK') {
        return t('networkError', { ns: 'common' });
    }
    if (!message || looksLikeSqlDump(message))
        return fallback;
    return message;
}
/** Returns true when the global interceptor already surfaced this HTTP status. */
export function isGloballyHandledHttpError(error: unknown, status: number): boolean {
    return axios.isAxiosError(error) && error.response?.status === status;
}
