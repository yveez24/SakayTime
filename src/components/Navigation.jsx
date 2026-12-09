
import React from 'react';

export default function Navigation({
    user,
    onHome,
    onLogin,
    onRegister,
    onProfile,
    onLogout
}) {
    return (
        <nav className="header-actions" aria-label="Main navigation">
            <a href="#home" className="nav-link active" onClick={onHome}>Home</a>
            <a href="#routes" className="nav-link">Routes</a>
            <a href="#terminals" className="nav-link">Terminals</a>
            <a href="#fares" className="nav-link">Fare Inquiry</a>

            {user ? (
                <>
                    <button type="button" className="button button-outline" onClick={onProfile}>
                        My account
                    </button>
                    <button type="button" className="button button-primary" onClick={onLogout}>
                        Log out
                    </button>
                </>
            ) : (
                <>
                    <button type="button" className="button button-primary" onClick={onLogin}>
                        Sign in
                    </button>
                    <button type="button" className="button button-outline" onClick={onRegister}>
                        Register
                    </button>
                </>
            )}
        </nav>
    );
}
