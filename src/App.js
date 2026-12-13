
import React, { useEffect, useState } from 'react';
import AdminDashboard from './admin/AdminDashboard.jsx';
import STLogo from './components/STLogo.jsx';
import TransportIllustration from './components/TransportIllustration.jsx';
import Navigation from './components/Navigation.jsx';
import CommuterPage from './pages/CommuterPage.jsx';
import Home from './pages/Home.jsx';
import Routes from './pages/Routes.jsx';
import Fare from './pages/Fare.jsx';
import Terminal from './pages/Terminal.jsx';
import Schedules from './pages/Schedules.jsx';
import Announcements from './pages/Announcements.jsx';
import Vehicles from './pages/Vehicles.jsx';

const API_BASE = '/api';
const TOKEN_KEY = 'sakaytime_token';
const USER_KEY = 'sakaytime_user';

async function apiRequest(endpoint, options = {}) {
    const token = localStorage.getItem(TOKEN_KEY);

    const response = await fetch(`${API_BASE}${endpoint}`, {
        ...options,
        headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...options.headers
        }
    });

    const result = await response.json();

    if (!response.ok || result.success === false) {
        throw new Error(result.message || 'Something went wrong. Please try again.');
    }

    return result;
}

function App() {
    const [user, setUser] = useState(null);
    const [page, setPage] = useState('home');
    const [authMode, setAuthMode] = useState('login');

    const [form, setForm] = useState({
        full_name: '',
        email: '',
        password: ''
    });

    const [loading, setLoading] = useState(false);
    const [checkingSession, setCheckingSession] = useState(true);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');

    useEffect(() => {
        let active = true;

        async function restoreSession() {
            const token = localStorage.getItem(TOKEN_KEY);

            if (!token) {
                setCheckingSession(false);
                return;
            }

            try {
                const result = await apiRequest('/auth/me');
                const currentUser = result.data.user;

                if (active) {
                    setUser(currentUser);
                    localStorage.setItem(USER_KEY, JSON.stringify(currentUser));
                }
            } catch {
                localStorage.removeItem(TOKEN_KEY);
                localStorage.removeItem(USER_KEY);
            } finally {
                if (active) setCheckingSession(false);
            }
        }

        restoreSession();

        return () => {
            active = false;
        };
    }, []);

    function updateField(event) {
        setForm(previous => ({
            ...previous,
            [event.target.name]: event.target.value
        }));

        setError('');
    }

    function switchAuthMode(mode) {
        setAuthMode(mode);
        setForm({
            full_name: '',
            email: '',
            password: ''
        });
        setError('');
        setNotice('');
    }

    async function submitAuth(event) {
        event.preventDefault();

        setError('');
        setNotice('');

        if (authMode === 'register' && form.full_name.trim().length < 2) {
            setError('Please enter your full name.');
            return;
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
            setError('Please enter a valid email address.');
            return;
        }

        if (form.password.length < (authMode === 'register' ? 8 : 1)) {
            setError(
                authMode === 'register'
                    ? 'Password must be at least 8 characters.'
                    : 'Please enter your password.'
            );
            return;
        }

        setLoading(true);

        try {
            const endpoint = authMode === 'register'
                ? '/auth/register'
                : '/auth/login';

            const payload = authMode === 'register'
                ? {
                    full_name: form.full_name.trim(),
                    email: form.email.trim(),
                    password: form.password
                }
                : {
                    email: form.email.trim(),
                    password: form.password
                };

            const result = await apiRequest(endpoint, {
                method: 'POST',
                body: JSON.stringify(payload)
            });

            const {
                user: authenticatedUser,
                token
            } = result.data;

            if (!authenticatedUser || !token) {
                throw new Error(
                    'The server returned an incomplete authentication response.'
                );
            }

            localStorage.setItem(TOKEN_KEY, token);
            localStorage.setItem(USER_KEY, JSON.stringify(authenticatedUser));

            setUser(authenticatedUser);
            setPage('home');
            setForm({
                full_name: '',
                email: '',
                password: ''
            });

            setNotice(result.message || 'Welcome to SakayTime!');
        } catch (requestError) {
            setError(requestError.message);
        } finally {
            setLoading(false);
        }
    }

    function continueAsGuest() {
        setUser(null);
        setPage('home');
        setError('');
        setNotice('You are browsing SakayTime as a guest.');
    }

    function logout() {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);

        setUser(null);
        setPage('home');
        setAuthMode('login');
        setNotice('You have been logged out.');
        setError('');
    }

    function openLogin() {
        setPage('login');
        switchAuthMode('login');
    }

    function openRegister() {
        setPage('login');
        switchAuthMode('register');
    }

    // Session loading
    if (checkingSession) {
        return (
            <main className="app-loading">
                <div className="loading-mark">S</div>
                <p>Preparing your SakayTime experience...</p>
            </main>
        );
    }

    // Admin account handling
    if (user?.role === 'admin') {
        return <AdminDashboard onLogout={logout} />;
    }

    // Login and registration
    if (!user && page === 'login') {
        return (
            <main className="auth-page">
                <section className="auth-brand-panel">
                    <div className="brand-lockup">
                        <STLogo />
                        <span>SakayTime</span>
                    </div>

                    <div className="auth-brand-copy">
                        <span className="eyebrow">
                            YOUR JOURNEY, RIGHT ON TIME
                        </span>

                        <h1>Travel around Iloilo with confidence.</h1>

                        <p>
                            Find the transportation information you need
                            before you begin your journey.
                        </p>

                        <TransportIllustration />
                    </div>

                    <div className="auth-brand-footer">
                        Public Transportation Information System
                    </div>
                </section>

                <section className="auth-form-panel">
                    <div className="auth-form-wrap">
                        <div className="auth-mobile-brand">
                            <STLogo />
                            <strong>SakayTime</strong>
                        </div>

                        <span className="eyebrow">
                            {authMode === 'login'
                                ? 'WELCOME BACK'
                                : 'GET STARTED'}
                        </span>

                        <h2>
                            {authMode === 'login'
                                ? 'Sign in to your account'
                                : 'Create your account'}
                        </h2>

                        <p className="auth-description">
                            {authMode === 'login'
                                ? 'Enter your details to continue.'
                                : 'Join SakayTime and make your trips easier to plan.'}
                        </p>

                        {notice && (
                            <div className="notice-message">{notice}</div>
                        )}

                        {error && (
                            <div className="error-message" role="alert">
                                {error}
                            </div>
                        )}

                        <form onSubmit={submitAuth}>
                            {authMode === 'register' && (
                                <label className="form-field">
                                    <span>Full name</span>
                                    <input
                                        name="full_name"
                                        type="text"
                                        autoComplete="name"
                                        placeholder="Enter your full name"
                                        value={form.full_name}
                                        onChange={updateField}
                                        required
                                    />
                                </label>
                            )}

                            <label className="form-field">
                                <span>Email address</span>
                                <input
                                    name="email"
                                    type="email"
                                    autoComplete="email"
                                    placeholder="you@example.com"
                                    value={form.email}
                                    onChange={updateField}
                                    required
                                />
                            </label>

                            <label className="form-field">
                                <span>Password</span>
                                <input
                                    name="password"
                                    type="password"
                                    autoComplete={
                                        authMode === 'login'
                                            ? 'current-password'
                                            : 'new-password'
                                    }
                                    placeholder="Enter your password"
                                    value={form.password}
                                    onChange={updateField}
                                    minLength={
                                        authMode === 'register' ? 8 : undefined
                                    }
                                    required
                                />
                            </label>

                            <button
                                className="button button-primary auth-submit"
                                type="submit"
                                disabled={loading}
                            >
                                {loading
                                    ? 'Please wait...'
                                    : authMode === 'login'
                                        ? 'Sign in'
                                        : 'Create account'}
                            </button>
                        </form>

                        <p className="auth-switch">
                            {authMode === 'login'
                                ? "Don't have an account?"
                                : 'Already have an account?'}
                            {' '}
                            <button
                                type="button"
                                className="text-button"
                                onClick={() => switchAuthMode(
                                    authMode === 'login'
                                        ? 'register'
                                        : 'login'
                                )}
                            >
                                {authMode === 'login'
                                    ? 'Create an account'
                                    : 'Sign in'}
                            </button>
                        </p>

                        <button
                            type="button"
                            className="guest-button"
                            onClick={continueAsGuest}
                        >
                            Continue as guest
                        </button>
                    </div>
                </section>
            </main>
        );
    }

    // Commuter profile
    if (user && page === 'profile') {
        return (
            <CommuterPage
                user={user}
                onHome={() => setPage('home')}
                onLogout={logout}
            />
        );
    }

    // Transportation information pages
    if (page === 'routes') {
        return (
            <main className="content-page">
                <button
                    className="button button-outline"
                    onClick={() => setPage('home')}
                >
                    ← Home
                </button>
                <Routes />
            </main>
        );
    }

    if (page === 'terminals') {
        return (
            <main className="content-page">
                <button
                    className="button button-outline"
                    onClick={() => setPage('home')}
                >
                    ← Home
                </button>
                <Terminal />
            </main>
        );
    }

    if (page === 'fares') {
        return (
            <main className="content-page">
                <button
                    className="button button-outline"
                    onClick={() => setPage('home')}
                >
                    ← Home
                </button>
                <Fare />
            </main>
        );
    }

    // Commuter schedules
    if (page === 'vehicles') {
        return <Vehicles onHome={() => setPage('home')} />;
    }

    if (page === 'schedules') {
        return <Schedules onHome={() => setPage('home')} />;
    }

    // Published announcements
    if (page === 'announcements') {
        return <Announcements onHome={() => setPage('home')} />;
    }

    // Homepage
    return (
        <>
            {notice && (
                <div className="notice-message" role="status">
                    {notice}
                </div>
            )}

            <Home
                user={user}
                onHome={() => setPage('home')}
                onLogin={openLogin}
                onRegister={openRegister}
                onProfile={() => setPage('profile')}
                onLogout={logout}
                onRoutes={() => setPage('routes')}
                onTerminals={() => setPage('terminals')}
                onVehicles={() => setPage('vehicles')}
                onFare={() => setPage('fares')}
                onSchedules={() => setPage('schedules')}
                onAnnouncements={() => setPage('announcements')}
            />
        </>
    );
}

export default App;
