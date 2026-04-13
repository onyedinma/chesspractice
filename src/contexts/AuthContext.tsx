import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { authAPI, setAuthToken } from '../services/api';

interface User {
    id: number;
    name: string;
    username: string;
    email: string;
    role: 'student' | 'admin';
}

interface AuthContextType {
    user: User | null;
    loading: boolean;
    login: (username: string, password: string) => Promise<void>;
    register: (name: string, username: string, password: string, email?: string) => Promise<void>;
    logout: () => void;
    isAdmin: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        checkSession();
    }, []);

    const checkSession = async () => {
        try {
            const response = await authAPI.checkSession();
            if (response.data?.loggedIn && response.data?.user) {
                setUser(response.data.user);
            }
        } catch (error) {
            console.log('No active session');
        } finally {
            setLoading(false);
        }
    };

    const login = async (username: string, password: string) => {
        const response = await authAPI.login(username, password);
        if (response.data?.success) {
            setAuthToken(response.data.token);
            setUser(response.data.user);
        } else {
            throw new Error(response.data?.error || 'Login failed');
        }
    };

    const register = async (name: string, username: string, password: string, email?: string) => {
        const response = await authAPI.register(name, username, password, email);
        if (response.data?.success) {
            setAuthToken(response.data.token);
            setUser(response.data.user);
        } else {
            throw new Error(response.data?.error || 'Registration failed');
        }
    };

    const logout = () => {
        authAPI.logout();
        setUser(null);
    };

    return (
        <AuthContext.Provider value={{
            user,
            loading,
            login,
            register,
            logout,
            isAdmin: user?.role === 'admin'
        }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within AuthProvider');
    }
    return context;
};
