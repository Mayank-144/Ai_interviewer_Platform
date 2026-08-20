import React, { useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useNavigate, Link, useLocation } from 'react-router-dom';

const Login = () => {
    const { login } = useContext(AuthContext);
    const navigate = useNavigate();
    const location = useLocation();

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const user = await login(email, password);
            const from = location.state?.from || (user.role === 'hr' ? '/' : '/join');
            navigate(from, { replace: true });
        } catch (err) {
            console.error('Login error:', err);
            const serverError = err.response?.data?.error;
            if (serverError) {
                setError(serverError);
            } else if (err.code === 'ERR_NETWORK' || !err.response) {
                setError('Cannot connect to backend server. If using Render free tier, the server may be waking up (please wait 30-50s and retry) or VITE_API_URL is not configured.');
            } else {
                setError(err.message || 'Failed to login');
            }
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center p-4">
            <div className="glass-card max-w-md w-full p-8 space-y-8 animate-fadeIn">
                <div>
                    <h2 className="mt-2 text-center text-3xl font-bold text-white tracking-tight">
                        Welcome Back
                    </h2>
                    <p className="mt-2 text-center text-sm text-gray-400">
                        Sign in to access your interview dashboard
                    </p>
                </div>
                <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
                    {error && (
                        <div className="bg-red-500/10 border border-red-500/50 rounded-md p-3 text-red-400 text-sm text-center font-medium">
                            {error}
                        </div>
                    )}
                    <div className="space-y-4">
                        <div>
                            <label className="label">Email address</label>
                            <input
                                type="email"
                                required
                                className="input-field"
                                placeholder="Enter your email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                            />
                        </div>
                        <div>
                            <label className="label">Password</label>
                            <input
                                type="password"
                                required
                                className="input-field"
                                placeholder="Enter your password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                            />
                        </div>
                    </div>

                    <div>
                        <button type="submit" className="btn btn-primary w-full">
                            Sign In
                        </button>
                    </div>
                </form>
                <div className="text-center mt-6">
                    <p className="text-sm text-gray-400">
                        Don't have an account?{' '}
                        <Link to="/signup" state={location.state} className="font-medium text-indigo-400 hover:text-indigo-300 transition-colors">
                            Create an account
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
};

export default Login;
