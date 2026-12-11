import axios from 'axios';

const apiBaseUrl = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');

// Default config
const instance = axios.create({
    baseURL: apiBaseUrl,
});

// Add a request interceptor to attach JWT token
instance.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
        if (token) {
            config.headers['Authorization'] = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Add a response interceptor for global error handling
instance.interceptors.response.use(
    (response) => {
        return response;
    },
    (error) => {
        if (error.response && error.response.status === 401) {
            const requestUrl = String(error.config?.url || '');
            const isAuthCredentialCheck =
                requestUrl.includes('/auth/login') ||
                requestUrl.includes('/auth/student/login') ||
                requestUrl.includes('/auth/change-password') ||
                requestUrl.includes('/auth/student/change-password');

            if (!isAuthCredentialCheck) {
                localStorage.removeItem('token');
                localStorage.removeItem('authRole');
                if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
                    window.location.replace('/login');
                }
            }
        }
        return Promise.reject(error);
    }
);

export default instance;
