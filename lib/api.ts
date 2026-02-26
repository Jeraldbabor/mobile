import axios from 'axios';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import Constants from 'expo-constants';

const getBaseUrl = () => {
    // If we have an explicit environment variable provided by Expo, use it over anything else
    if (process.env.EXPO_PUBLIC_API_URL) {
        return process.env.EXPO_PUBLIC_API_URL;
    }

    // For web and iOS simulator
    if (Platform.OS === 'web' || Platform.OS === 'ios') {
        const debuggerHost = Constants.expoConfig?.hostUri;
        if (debuggerHost) {
            // Extracts IP for physical devices running Expo Go
            const hostIp = debuggerHost.split(':')[0];
            return `http://${hostIp}:8000/api`;
        }
        return 'http://localhost:8000/api';
    }

    // Android Emulator IP to reach host localhost explicitly (10.0.2.2 usually)
    // But check for debuggerHost first to support physical Android apps on same wifi!
    const debuggerHost = Constants.expoConfig?.hostUri;
    if (debuggerHost) {
        const hostIp = debuggerHost.split(':')[0];
        return `http://${hostIp}:8000/api`;
    }

    // Fallback for physical devices (like your phone) to hit your laptop's Laravel backend
    return 'http://192.168.1.16:8000/api';
};

const API_BASE_URL = getBaseUrl();

const api = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
    },
    timeout: 15000,
});

// Attach token to every request
api.interceptors.request.use(async (config) => {
    let token = null;
    if (Platform.OS === 'web') {
        token = localStorage.getItem('mobile_token');
    } else {
        token = await SecureStore.getItemAsync('token');
    }

    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// Handle 401 responses
api.interceptors.response.use(
    (response) => response,
    async (error) => {
        if (error.response?.status === 401) {
            if (Platform.OS === 'web') {
                localStorage.removeItem('mobile_token');
            } else {
                await SecureStore.deleteItemAsync('token');
            }
        }
        return Promise.reject(error);
    }
);

export default api;
