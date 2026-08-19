import React, { createContext, useState, useEffect } from 'react';
import axios from 'axios';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [token, setToken] = useState(sessionStorage.getItem('token') || null);
    const [loading, setLoading] = useState(true);

    const apiBaseUrl = import.meta.env.VITE_API_URL ? import.meta.env.VITE_API_URL + '/api' : 'https://ai-interviewer-platform-rx6x.onrender.com/api';

    useEffect(() => {
        if (token) {
            sessionStorage.setItem('token', token);
            fetchUser();
        } else {
            sessionStorage.removeItem('token');
            setUser(null);
            setLoading(false);
        }
    }, [token]);

    const fetchUser = async () => {
        try {
            const config = {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            };
            const { data } = await axios.get(`${apiBaseUrl}/auth/me`, config);
            setUser(data);
        } catch (error) {
            console.error('Error fetching user', error);
            setToken(null); // Invalid token
        } finally {
            setLoading(false);
        }
    };

    const login = async (email, password) => {
        const { data } = await axios.post(`${apiBaseUrl}/auth/login`, { email, password });
        setToken(data.token);
        setUser(data);
        return data;
    };

    const register = async (name, email, password, role) => {
        const { data } = await axios.post(`${apiBaseUrl}/auth/register`, { name, email, password, role });
        setToken(data.token);
        setUser(data);
        return data;
    };

    const logout = () => {
        setToken(null);
        setUser(null);
    };

    return (
        <AuthContext.Provider value={{ user, token, loading, login, register, logout }}>
            {children}
        </AuthContext.Provider>
    );
};
