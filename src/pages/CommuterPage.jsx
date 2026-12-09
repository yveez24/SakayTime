import React from 'react';
export default function CommuterPage({ user, onHome, onLogout }) {
    return (
        <main className="commuter-shell">
            <div className="commuter-heading">
                <span className="eyebrow">COMMUTER ACCOUNT</span>
                <h1>Welcome, {user?.full_name?.split(' ')[0] || 'Commuter'}.</h1>
                <p>Your SakayTime account is ready.</p>
            </div>
            <section className="profile-panel">
                <h2>My profile</h2>
                <p><strong>Name:</strong> {user?.full_name}</p>
                <p><strong>Email:</strong> {user?.email}</p>
                <p><strong>Account type:</strong> Commuter</p>
                <button className="button button-outline" onClick={onHome}>Back to home</button>
                <button className="button button-primary" onClick={onLogout}>Log out</button>
            </section>
            <p className="commuter-note">
                Routes, terminals and fare information are available through the commuter navigation.
            </p>
        </main>
    );
}
