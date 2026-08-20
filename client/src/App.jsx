import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import UploadResume from './components/UploadResume';
import MonitorView from './components/MonitorView';
import InterviewRoom from './components/InterviewRoom';
import ErrorBoundary from './components/ErrorBoundary';
import Login from './components/Login';
import Signup from './components/Signup';
import Navbar from './components/Navbar';
import Dashboard from './components/Dashboard';
import ProtectedRoute from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';

function App() {
    return (
        <ErrorBoundary>
            <AuthProvider>
                <Router>
                    <Navbar />
                    <Routes>
                        <Route path="/login" element={<Login />} />
                        <Route path="/signup" element={<Signup />} />

                        {/* HR Protected Routes */}
                        <Route path="/" element={
                            <ProtectedRoute allowedRoles={['hr']}>
                                <UploadResume />
                            </ProtectedRoute>
                        } />
                        <Route path="/dashboard" element={
                            <ProtectedRoute allowedRoles={['hr']}>
                                <Dashboard />
                            </ProtectedRoute>
                        } />
                        <Route path="/monitor/:sessionId" element={
                            <ProtectedRoute allowedRoles={['hr']}>
                                <MonitorView />
                            </ProtectedRoute>
                        } />

                        {/* Candidate Protected Routes */}
                        <Route path="/interview/:sessionId" element={
                            <ProtectedRoute allowedRoles={['candidate']}>
                                <InterviewRoom />
                            </ProtectedRoute>
                        } />

                        {/* Candidate Default Join View - to be built later, redirect to login for now */}
                        <Route path="/join" element={
                            <ProtectedRoute allowedRoles={['candidate']}>
                                <div className="p-8 text-center mt-10 text-xl font-medium">Please use the invite link provided by your recruiter to join your interview.</div>
                            </ProtectedRoute>
                        } />
                    </Routes>
                </Router>
            </AuthProvider>
        </ErrorBoundary>
    );
}

export default App;
