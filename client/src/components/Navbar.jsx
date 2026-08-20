import React, { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const Navbar = () => {
    const { user, logout } = useContext(AuthContext);
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    if (!user) return null; // Don't show navbar if not logged in

    return (
        <nav className="bg-white shadow-sm border-b border-gray-200 px-4 py-3 flex justify-between items-center">
            <div className="font-bold text-xl text-blue-600">AI Interviewer</div>
            <div className="flex items-center space-x-4">
                <div className="text-sm">
                    <span className="text-gray-500">Signed in as </span>
                    <span className="font-medium text-gray-900">{user.name}</span>
                    <span className="ml-2 px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 uppercase tracking-wide">
                        {user.role}
                    </span>
                </div>
                {user.role === 'hr' && (
                    <button
                        onClick={() => navigate('/dashboard')}
                        className="text-sm text-blue-600 hover:text-blue-800 font-medium transition-colors ml-4"
                    >
                        Dashboard
                    </button>
                )}
                <button
                    onClick={handleLogout}
                    className="text-sm text-red-600 hover:text-red-800 font-medium transition-colors"
                >
                    Logout
                </button>
            </div>
        </nav>
    );
};

export default Navbar;
