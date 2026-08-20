import React, { useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useNavigate, Link, useLocation } from 'react-router-dom';

const Signup = () => {
    const { register } = useContext(AuthContext);
    const navigate = useNavigate();
    const location = useLocation();

    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [role, setRole] = useState('candidate');
    const [error, setError] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await register(name, email, password, role);

            const from = location.state?.from || (role === 'hr' ? '/' : '/join');
            navigate(from, { replace: true });
        } catch (err) {
            console.error('Signup error:', err);
            const serverError = err.response?.data?.error;
            if (serverError) {
                setError(serverError);
            } else if (err.code === 'ERR_NETWORK' || !err.response) {
                setError('Cannot connect to backend server. If using Render free tier, the server may be waking up (please wait 30-50s and retry) or VITE_API_URL is not configured.');
            } else {
                setError(err.message || 'Failed to sign up');
            }
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center p-4">
            <div className="glass-card max-w-md w-full p-8 space-y-8 animate-fadeIn">
                <div>
                    <h2 className="mt-2 text-center text-3xl font-bold text-white tracking-tight">
                        Create your account
                    </h2>
                    <p className="mt-2 text-center text-sm text-gray-400">
                        Join the platform to start interviewing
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
                            <label className="label">Full Name</label>
                            <input
                                type="text"
                                required
                                className="input-field"
                                placeholder="Enter your full name"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                            />
                        </div>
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
                                placeholder="Password (min 6 characters)"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                            />
                        </div>
                        <div>
                            <label className="label mb-2">I am a...</label>
                            <div className="flex space-x-6">
                                <label className="flex items-center cursor-pointer group">
                                    <input
                                        type="radio"
                                        className="form-radio h-4 w-4 text-primary bg-secondary border-gray-600 focus:ring-primary/50"
                                        name="role"
                                        value="candidate"
                                        checked={role === 'candidate'}
                                        onChange={() => setRole('candidate')}
                                    />
                                    <span className="ml-2 text-sm text-gray-300 group-hover:text-white transition-colors">Candidate</span>
                                </label>
                                <label className="flex items-center cursor-pointer group">
                                    <input
                                        type="radio"
                                        className="form-radio h-4 w-4 text-primary bg-secondary border-gray-600 focus:ring-primary/50"
                                        name="role"
                                        value="hr"
                                        checked={role === 'hr'}
                                        onChange={() => setRole('hr')}
                                    />
                                    <span className="ml-2 text-sm text-gray-300 group-hover:text-white transition-colors">HR / Recruiter</span>
                                </label>
                            </div>
                        </div>
                    </div>

                    <div>
                        <button type="submit" className="btn btn-primary w-full">
                            Sign Up
                        </button>
                    </div>
                </form>
                <div className="text-center mt-6">
                    <p className="text-sm text-gray-400">
                        Already have an account?{' '}
                        <Link to="/login" state={location.state} className="font-medium text-indigo-400 hover:text-indigo-300 transition-colors">
                            Sign in here
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
};

export default Signup;
