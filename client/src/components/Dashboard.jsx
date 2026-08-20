import React, { useEffect, useState, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';

export default function Dashboard() {
    const { token, user } = useContext(AuthContext);
    const [candidates, setCandidates] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const navigate = useNavigate();

    useEffect(() => {
        const fetchCandidates = async () => {
            try {
                if (!token) return;
                const apiBaseUrl = import.meta.env.VITE_API_URL ? import.meta.env.VITE_API_URL + '/api' : 'http://localhost:5000/api';
                const res = await axios.get(`${apiBaseUrl}/sessions`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                setCandidates(res.data);
            } catch (err) {
                console.error("Dashboard Fetch Error:", err);
                setError('Failed to fetch candidates');
            } finally {
                setLoading(false);
            }
        };

        fetchCandidates();
    }, [token]);

    const getScoreColor = (score) => {
        if (score >= 8) return 'text-emerald-400';
        if (score >= 6) return 'text-yellow-400';
        if (score >= 4) return 'text-orange-400';
        return 'text-red-400';
    };

    const getRecommendationStyle = (rec) => {
        if (!rec || rec === 'Pending') return 'badge-info';
        if (rec === 'STRONG HIRE') return 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30';
        if (rec === 'HIRE') return 'bg-green-500/20 text-green-400 border border-green-500/30';
        if (rec === 'MAYBE') return 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30';
        return 'bg-red-500/20 text-red-400 border border-red-500/30';
    };

    const getStatusStyle = (status) => {
        if (status === 'completed') return 'badge-success';
        if (status === 'active') return 'badge-danger animate-pulse'; // Usually means live
        return 'badge-info';
    };

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh]">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-500 mb-4"></div>
                <p className="text-slate-400">Loading Dashboard...</p>
            </div>
        );
    }

    const totalCandidates = candidates.length;
    const completedInterviews = candidates.filter(c => c.status === 'completed').length;
    const pendingInterviews = candidates.filter(c => c.status !== 'completed').length;

    let avgScore = 0;
    if (completedInterviews > 0) {
        const totalScore = candidates.reduce((acc, curr) => acc + (curr.overallScore || 0), 0);
        avgScore = (totalScore / completedInterviews).toFixed(1);
    }

    return (
        <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-white mb-2 flex items-center gap-3">
                        <span className="p-2 bg-indigo-500/20 text-indigo-400 rounded-lg">📊</span>
                        Applicant Tracking System
                    </h1>
                    <p className="text-slate-400">Manage your AI interview sessions and candidate reports</p>
                </div>
                <div className="mt-4 md:mt-0">
                    <Link to="/" className="btn btn-primary shadow-lg shadow-indigo-500/20">
                        <span className="mr-2">➕</span> New Interview
                    </Link>
                </div>
            </div>

            {error && (
                <div className="mb-6 p-4 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 flex items-center gap-3">
                    <span>⚠️</span> {error}
                </div>
            )}

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
                <div className="glass-card p-6 rounded-xl border border-slate-700/50">
                    <p className="text-slate-400 text-sm font-medium mb-1">Total Candidates</p>
                    <p className="text-3xl font-bold text-white">{totalCandidates}</p>
                </div>
                <div className="glass-card p-6 rounded-xl border border-emerald-500/20">
                    <p className="text-emerald-400 text-sm font-medium mb-1">Completed</p>
                    <p className="text-3xl font-bold text-white">{completedInterviews}</p>
                </div>
                <div className="glass-card p-6 rounded-xl border border-blue-500/20">
                    <p className="text-blue-400 text-sm font-medium mb-1">Pending/Active</p>
                    <p className="text-3xl font-bold text-white">{pendingInterviews}</p>
                </div>
                <div className="glass-card p-6 rounded-xl border border-purple-500/20">
                    <p className="text-purple-400 text-sm font-medium mb-1">Avg Score</p>
                    <p className="text-3xl font-bold text-white">{avgScore} <span className="text-lg text-slate-500 font-normal">/10</span></p>
                </div>
            </div>

            {/* Candidate Table */}
            <div className="glass-card rounded-xl border border-slate-700/50 overflow-hidden">
                <div className="overflow-x-auto">
                    {candidates.length === 0 ? (
                        <div className="p-12 text-center flex flex-col items-center">
                            <span className="text-6xl mb-4 opacity-50">📂</span>
                            <h3 className="text-xl font-bold text-slate-300 mb-2">No Candidates Found</h3>
                            <p className="text-slate-500">Upload a resume from the home page to start your first interview session.</p>
                        </div>
                    ) : (
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="border-b border-slate-700/50 bg-slate-800/30">
                                    <th className="p-4 font-semibold text-slate-300">Candidate Name</th>
                                    <th className="p-4 font-semibold text-slate-300">Date</th>
                                    <th className="p-4 font-semibold text-slate-300">Status</th>
                                    <th className="p-4 font-semibold text-slate-300">Score</th>
                                    <th className="p-4 font-semibold text-slate-300">Recommendation</th>
                                    <th className="p-4 font-semibold text-slate-300 text-right">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-700/30">
                                {candidates.map((c) => (
                                    <tr key={c._id} className="hover:bg-slate-800/40 transition-colors">
                                        <td className="p-4">
                                            <div className="font-medium text-white">{c.candidateName}</div>
                                            <div className="text-xs text-slate-500 font-mono mt-1">ID: {c._id.substring(0, 8)}...</div>
                                        </td>
                                        <td className="p-4 text-slate-400">
                                            {new Date(c.createdAt).toLocaleDateString()}
                                            <div className="text-xs mt-1 opacity-75">{new Date(c.createdAt).toLocaleTimeString()}</div>
                                        </td>
                                        <td className="p-4">
                                            <span className={`badge ${getStatusStyle(c.status)} text-xs px-2 py-1`}>
                                                {c.status.toUpperCase()}
                                            </span>
                                        </td>
                                        <td className="p-4">
                                            {c.status === 'completed' ? (
                                                <span className={`font-bold ${getScoreColor(c.overallScore)}`}>
                                                    {c.overallScore}<span className="text-xs text-slate-500">/10</span>
                                                </span>
                                            ) : (
                                                <span className="text-slate-500 italic">N/A</span>
                                            )}
                                        </td>
                                        <td className="p-4">
                                            {c.status === 'completed' ? (
                                                <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getRecommendationStyle(c.recommendation)}`}>
                                                    {c.recommendation || 'Pending'}
                                                </span>
                                            ) : (
                                                <span className="text-slate-500 italic">N/A</span>
                                            )}
                                        </td>
                                        <td className="p-4 text-right">
                                            <Link
                                                to={`/monitor/${c._id}`}
                                                className="inline-flex items-center gap-2 px-4 py-2 bg-slate-700 hover:bg-indigo-600 text-white text-sm font-medium rounded-lg transition-colors shadow-sm"
                                            >
                                                {c.status === 'completed' ? '📄 View Report' : '👁️ Monitor'}
                                            </Link>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>
        </div>
    );
}
