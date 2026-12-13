
import React from 'react';
import STLogo from '../components/STLogo.jsx';
import Navigation from '../components/Navigation.jsx';
import './Home.css';

export default function Home({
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
    const services = [
        {
            number: '01',
            title: 'Routes',
            description: 'Browse available bus and passenger van routes.',
            link: '#routes',
            action: onRoutes
        },
        {
            number: '02',
            title: 'Terminals',
            description: 'Find transportation terminal information.',
            link: '#terminals',
            action: onTerminals
        },
        {
            number: '03',
            title: 'Fare Inquiry',
            description: 'Check fare information for your journey.',
            link: '#fares',
            action: onFare
        },
        {
            number: '04',
            title: 'Schedules',
            description: 'Check departure times and operating days.',
            link: '#schedules',
            action: onSchedules
        },
        {
            number: '05',
            title: 'Announcements',
            description: 'Read the latest transportation updates.',
            link: '#announcements',
            action: onAnnouncements
        }
    ];

    return (
        <main className="home-clean" id="home">
            <header className="hc-header">
                <a href="#home" className="hc-brand" onClick={onHome}>
                    <STLogo />
                    <span>SakayTime</span>
                </a>

                <Navigation
                    user={user}
                    onHome={onHome}
                    onLogin={onLogin}
                    onRegister={onRegister}
                    onProfile={onProfile}
                    onLogout={onLogout}
                    onRoutes={onRoutes}
                    onTerminals={onTerminals}
                    onFare={onFare}
                    onVehicles={onVehicles}
                    onSchedules={onSchedules}
                    onAnnouncements={onAnnouncements}
                />
            </header>

            <section className="hc-hero">
                <div className="hc-hero-copy">
                    <span className="hc-eyebrow">
                        YOUR JOURNEY STARTS HERE
                    </span>

                    <h1>
                        Travel around
                        <span>Aklan with confidence.</span>
                    </h1>

                    <p>
                        Discover bus and van routes, check departure schedules,
                        and access transportation information before your trip.
                    </p>

                    <div className="hc-actions">
                        <a href="#hc-services" className="hc-primary">
                            Explore transportation
                            <span>→</span>
                        </a>

                        {!user ? (
                            <button onClick={onRegister} className="hc-secondary">
                                Create account
                            </button>
                        ) : (
                            <button onClick={onProfile} className="hc-secondary">
                                My account
                            </button>
                        )}
                    </div>

                    <div className="hc-note">
                        Public transportation information for commuters
                    </div>
                </div>

                <div className="hc-hero-panel">
                    <span className="hc-panel-label">SAKAYTIME</span>
                    <h2>Travel informed. Arrive prepared.</h2>
                    <p>
                        Your reference for public transportation information
                        across Aklan.
                    </p>

                    <div className="hc-panel-divider" />

                    <div className="hc-panel-item">
                        <strong>BUS</strong>
                        <span>Route and departure information</span>
                    </div>

                    <div className="hc-panel-item">
                        <strong>VAN</strong>
                        <span>Passenger van information</span>
                    </div>

                    <div className="hc-panel-item">
                        <strong>TRAVEL</strong>
                        <span>Useful details before your journey</span>
                    </div>
                </div>
            </section>

            <section className="hc-steps">
                <div>
                    <span>01</span>
                    <strong>Plan your journey</strong>
                    <p>Explore transportation information.</p>
                </div>
                <div>
                    <span>02</span>
                    <strong>Check departures</strong>
                    <p>View available schedules.</p>
                </div>
                <div>
                    <span>03</span>
                    <strong>Travel informed</strong>
                    <p>Prepare before commuting.</p>
                </div>
            </section>

            <section className="hc-services" id="hc-services">
                <div className="hc-section-heading">
                    <span className="hc-eyebrow">SAKAYTIME SERVICES</span>
                    <h2>Everything you need for your journey.</h2>
                    <p>
                        Explore the transportation information available
                        on SakayTime.
                    </p>
                </div>

                <div className="hc-service-grid">
                    {services.map((service) => (
                        <a
                            href={service.link}
                            className="hc-service-card"
                            key={service.number}
                            onClick={(event) => {
                                if (service.action) {
                                    event.preventDefault();
                                    service.action();
                                }
                            }}
                        >
                            <span className="hc-service-number">
                                {service.number}
                            </span>
                            <h3>{service.title}</h3>
                            <p>{service.description}</p>
                            <span className="hc-service-link">
                                Explore →
                            </span>
                        </a>
                    ))}
                </div>
            </section>

            <footer className="hc-footer">
                <div className="hc-footer-brand">
                    <STLogo />
                    <div>
                        <strong>SakayTime</strong>
                        <span>Ride Smart. Travel Better.</span>
                    </div>
                </div>

                <p>
                    Public Transportation Departure Schedule and
                    Waiting Time Information System
                </p>

                <span>AKLAN, PHILIPPINES</span>
            </footer>
        </main>
    );
}
