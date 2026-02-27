import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { useRouter } from 'expo-router';
import api from '@/lib/api';
import * as Device from 'expo-device';

interface User {
    id: number;
    name: string;
    email: string;
    role: 'parent' | 'teacher' | 'principal' | 'student';
    school_id?: number;
    profile_image_url?: string | null;
    school?: { id: number; name: string } | null;
}

interface AuthContextType {
    user: User | null;
    token: string | null;
    loading: boolean;
    login: (email: string, password: string) => Promise<void>;
    logout: () => Promise<void>;
    refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
    user: null,
    token: null,
    loading: true,
    login: async () => { },
    logout: async () => { },
    refreshUser: async () => { },
});

export function useAuth() {
    return useContext(AuthContext);
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [token, setToken] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const router = useRouter();

    // Helper methods to abstract SecureStore vs localStorage
    const setTokenAsync = async (newToken: string) => {
        if (Platform.OS === 'web') {
            localStorage.setItem('mobile_token', newToken);
        } else {
            await SecureStore.setItemAsync('token', newToken);
        }
    };

    const getTokenAsync = async () => {
        if (Platform.OS === 'web') {
            return localStorage.getItem('mobile_token');
        } else {
            return await SecureStore.getItemAsync('token');
        }
    };

    const removeTokenAsync = async () => {
        if (Platform.OS === 'web') {
            localStorage.removeItem('mobile_token');
        } else {
            await SecureStore.deleteItemAsync('token');
        }
    };

    // Check for existing token on startup
    useEffect(() => {
        (async () => {
            try {
                const storedToken = await getTokenAsync();
                if (storedToken) {
                    setToken(storedToken);
                    const response = await api.get('/mobile/me');
                    setUser(response.data.user);
                }
            } catch {
                await removeTokenAsync();
                setToken(null);
                setUser(null);
            } finally {
                setLoading(false);
            }
        })();
    }, []);

    const login = useCallback(async (email: string, password: string) => {
        const response = await api.post('/mobile/login', { email, password });
        const { user: userData, token: newToken } = response.data;

        await setTokenAsync(newToken);
        setToken(newToken);
        setUser(userData);

        // --- Register Push Token After Successful Login ---
        if (Device.isDevice) {
            try {
                const { getPermissionsAsync, requestPermissionsAsync, getExpoPushTokenAsync } = require('expo-notifications');
                const Constants = require('expo-constants');

                // Skip if running in Expo Go (SDK 53+ limitation)
                if (Constants.default?.appOwnership === 'expo') {
                    console.log('Skipping push token registration in Expo Go.');
                    return;
                }

                const { status: existingStatus } = await getPermissionsAsync();
                let finalStatus = existingStatus;

                if (existingStatus !== 'granted') {
                    const { status } = await requestPermissionsAsync();
                    finalStatus = status;
                }

                if (finalStatus === 'granted') {
                    const projectId =
                        Constants.default?.expoConfig?.extra?.eas?.projectId ??
                        Constants.default?.easConfig?.projectId;

                    const pushTokenData = await getExpoPushTokenAsync({ projectId });

                    // The token we need to send to Laravel
                    const tokenString = pushTokenData.data;

                    await api.post('/mobile/push-token', {
                        token: tokenString,
                        device_name: Device.modelName || 'Unknown Device',
                    });
                }
            } catch (err) {
                console.error('Failed to register push token during login:', err);
            }
        }
    }, []);

    const logout = useCallback(async () => {
        try {
            await api.post('/mobile/logout');
        } catch {
            // Even if API call fails, clear local state
        }
        await removeTokenAsync();
        setToken(null);
        setUser(null);
        router.replace('/login');
    }, [router]);

    const refreshUser = useCallback(async () => {
        try {
            const response = await api.get('/mobile/me');
            setUser(response.data.user);
        } catch {
            // silently fail
        }
    }, []);

    return (
        <AuthContext.Provider value={{ user, token, loading, login, logout, refreshUser }}>
            {children}
        </AuthContext.Provider>
    );
}
