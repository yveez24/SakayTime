import React from 'react';
function App() {
    return React.createElement(
        'main',
        {
            style: {
                minHeight: '100vh',
                fontFamily: 'Arial, sans-serif',
                background: '#f4f7fb',
                color: '#172b4d'
            }
        },
        React.createElement(
            'header',
            {
                style: {
                    background: '#123d73',
                    color: '#ffffff',
                    padding: '22px 8%'
                }
            },
            React.createElement('h1', { style: { margin: 0 } }, 'SakayTime'),
            React.createElement(
                'p',
                { style: { marginBottom: 0 } },
                'Your journey, right on time.'
            )
        ),
        React.createElement(
            'section',
            {
                style: {
                    maxWidth: '900px',
                    margin: '70px auto',
                    padding: '30px 24px',
                    textAlign: 'center'
                }
            },
            React.createElement(
                'h2',
                { style: { fontSize: '36px' } },
                'Plan your journey around Iloilo.'
            ),
            React.createElement(
                'p',
                { style: { fontSize: '17px', lineHeight: 1.7 } },
                'Find public transportation routes, departure schedules, terminals, fare information, and announcements in one place.'
            ),
            React.createElement(
                'div',
                {
                    style: {
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                        gap: '16px',
                        marginTop: '40px'
                    }
                },
                ...[
                    ['Routes', 'Explore available transportation routes.'],
                    ['Schedules', 'Check available departure schedules.'],
                    ['Fares', 'View transportation fare information.'],
                    ['Announcements', 'Stay updated with travel information.']
                ].map(([title, description]) =>
                    React.createElement(
                        'article',
                        {
                            key: title,
                            style: {
                                background: '#ffffff',
                                padding: '24px',
                                borderRadius: '12px',
                                boxShadow: '0 3px 12px rgba(0,0,0,0.06)'
                            }
                        },
                        React.createElement('h3', null, title),
                        React.createElement('p', null, description)
                    )
                )
            )
        ),
        React.createElement(
            'footer',
            {
                style: {
                    textAlign: 'center',
                    padding: '24px',
                    color: '#64748b'
                }
            },
            'SakayTime | Public Transportation Information System'
        )
    );
}
export default App;
