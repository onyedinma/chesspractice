import React from 'react';
import { ChakraProvider } from '@chakra-ui/react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Practice from './pages/Practice';
import PuzzleHistory from './pages/PuzzleHistory';
import theme from './theme';
import { AnimatePresence } from 'framer-motion';
import PageTransition from './components/PageTransition';

import AdminDashboard from './pages/admin/AdminDashboard';
import BankDetail from './pages/admin/BankDetail';
import PuzzleCreator from './pages/admin/PuzzleCreator';
import StudentRecords from './pages/admin/StudentRecords';

// Protected route wrapper
const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const { user, loading } = useAuth();

    if (loading) {
        return null;
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    return <>{children}</>;
};

// Admin route wrapper
const AdminRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const { user, loading, isAdmin } = useAuth();

    if (loading) {
        return null;
    }

    if (!user || !isAdmin) {
        return <Navigate to="/" replace />;
    }

    return <>{children}</>;
};

// Public route (redirect if logged in)
const PublicRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const { user, loading } = useAuth();

    if (loading) {
        return null;
    }

    if (user) {
        return <Navigate to="/" replace />;
    }

    return <>{children}</>;
};


function AppRoutes() {
    const location = useLocation();

    return (
        <AnimatePresence mode="wait">
            <Routes location={location} key={location.pathname}>
                <Route path="/login" element={
                    <PublicRoute>
                        <PageTransition>
                            <Login />
                        </PageTransition>
                    </PublicRoute>
                } />
                <Route path="/register" element={
                    <PublicRoute>
                        <PageTransition>
                            <Register />
                        </PageTransition>
                    </PublicRoute>
                } />
                <Route path="/" element={
                    <ProtectedRoute>
                        <PageTransition>
                            <Home />
                        </PageTransition>
                    </ProtectedRoute>
                } />
                <Route path="/practice/:bankId" element={
                    <ProtectedRoute>
                        {/* Note: PageTransition removed here because framer-motion transforms 
                            interfere with react-chessboard drag-and-drop calculations */}
                        <Practice />
                    </ProtectedRoute>
                } />
                <Route path="/history" element={
                    <ProtectedRoute>
                        <PageTransition>
                            <PuzzleHistory />
                        </PageTransition>
                    </ProtectedRoute>
                } />
                <Route path="/admin" element={
                    <AdminRoute>
                        <AdminDashboard />
                    </AdminRoute>
                } />
                <Route path="/admin/bank/:bankId" element={
                    <AdminRoute>
                        <BankDetail />
                    </AdminRoute>
                } />
                <Route path="/admin/bank/:bankId/add-puzzle" element={
                    <AdminRoute>
                        <PuzzleCreator />
                    </AdminRoute>
                } />
                <Route path="/admin/students" element={
                    <AdminRoute>
                        <StudentRecords />
                    </AdminRoute>
                } />
                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
        </AnimatePresence>
    );
}

function App() {
    return (
        <ChakraProvider theme={theme}>
            <BrowserRouter>
                <AuthProvider>
                    <AppRoutes />
                </AuthProvider>
            </BrowserRouter>
        </ChakraProvider>
    );
}

export default App;
