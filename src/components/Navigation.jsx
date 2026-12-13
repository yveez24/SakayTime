
import React from 'react';

export default function Navigation({
    user,
    onHome,
    onLogin,
    onRegister,
    onProfile,
    onLogout,
    onRoutes,
    onTerminals,
    onFare,
    onVehicles,
    onSchedules,
    onAnnouncements
}) {
    return (
        <nav className="header-actions" aria-label="Main navigation">
            <a href="#home" className="nav-link" onClick={(e) => {
                e.preventDefault();
                onHome?.();
            }}>
                Home
            </a>

            <a href="#routes" className="nav-link" onClick={(e) => {
                e.preventDefault();
                onRoutes?.();
            }}>
                Routes
            </a>

            <a href="#terminals" className="nav-link" onClick={(e) => {
                e.preventDefault();
                onTerminals?.();
            }}>
                Terminals
            </a>

            <a href="#vehicles" className="nav-link" onClick={(e) => {
                e.preventDefault();
                onVehicles?.();
            }}>
                Vehicles
            </a>

            <a href="#schedules" className="nav-link" onClick={(e) => {
                e.preventDefault();
                onSchedules?.();
            }}>
                Schedules
            </a>

            <a href="#fares" className="nav-link" onClick={(e) => {
                e.preventDefault();
                onFare?.();
            }}>
                Fare Inquiry
            </a>

            <a href="#announcements" className="nav-link" onClick={(e) => {
                e.preventDefault();
                onAnnouncements?.();
            }}>
                Announcements
            </a>

            {user ? (
                <>
                    <button
                        type="button"
                        className="button button-outline"
                        onClick={onProfile}
                    >
                        My account
                    </button>

                    <button
                        type="button"
                        className="button button-primary"
                        onClick={onLogout}
                    >
                        Log out
                    </button>
                </>
            ) : (
                <>
                    <button
                        type="button"
                        className="button button-primary"
                        onClick={onLogin}
                    >
                        Sign in
                    </button>

                    <button
                        type="button"
                        className="button button-outline"
                        onClick={onRegister}
                    >
                        Register
                    </button>
                </>
            )}
        </nav>
    );
}
