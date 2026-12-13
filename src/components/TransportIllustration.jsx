import React from 'react';

export default function TransportIllustration() {
    return (
        <div className="transport-illustration" aria-label="Illustration of a bus, passenger van, commuter and terminal">
            <svg viewBox="0 0 620 340" role="img" aria-hidden="true">
                <defs>
                    <linearGradient id="busBody" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#ffffff"/>
                        <stop offset="100%" stopColor="#dceaff"/>
                    </linearGradient>
                    <linearGradient id="vanBody" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#ffda78"/>
                        <stop offset="100%" stopColor="#ffad45"/>
                    </linearGradient>
                </defs>

                {/* Soft background */}
                <circle cx="300" cy="155" r="130" fill="#ffffff" opacity=".10"/>
                <circle cx="475" cy="75" r="38" fill="#ffffff" opacity=".10"/>

                {/* Terminal departure sign */}
                <rect x="470" y="32" width="104" height="68" rx="10" fill="#ffffff"/>
                <rect x="480" y="43" width="84" height="31" rx="5" fill="#0863d9"/>
                <text x="522" y="63" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="bold">DEPARTURE</text>
                <path d="M522 100 V145" stroke="#dceaff" strokeWidth="7"/>
                <path d="M493 145 H551" stroke="#dceaff" strokeWidth="7" strokeLinecap="round"/>

                {/* Bus */}
                <rect x="55" y="132" width="330" height="124" rx="23" fill="url(#busBody)"/>
                <path d="M55 174 H385" stroke="#0863d9" strokeWidth="10"/>
                <rect x="75" y="148" width="49" height="27" rx="5" fill="#76b9f5"/>
                <rect x="133" y="148" width="49" height="27" rx="5" fill="#76b9f5"/>
                <rect x="191" y="148" width="49" height="27" rx="5" fill="#76b9f5"/>
                <rect x="249" y="148" width="49" height="27" rx="5" fill="#76b9f5"/>
                <rect x="307" y="148" width="49" height="27" rx="5" fill="#76b9f5"/>
                <rect x="337" y="187" width="29" height="56" rx="5" fill="#9dcfff"/>
                <rect x="69" y="194" width="18" height="12" rx="4" fill="#ffcf70"/>
                <rect x="351" y="194" width="20" height="12" rx="4" fill="#ffcf70"/>
                <circle cx="120" cy="259" r="25" fill="#233b63"/>
                <circle cx="120" cy="259" r="11" fill="#dceaff"/>
                <circle cx="310" cy="259" r="25" fill="#233b63"/>
                <circle cx="310" cy="259" r="11" fill="#dceaff"/>
                <text x="220" y="222" textAnchor="middle" fill="#0863d9" fontSize="17" fontWeight="bold">SAKAYTIME</text>

                {/* Passenger van */}
                <path d="M385 207 L405 164 Q411 153 426 153 H510 Q525 153 533 168 L552 207 V247 H385 Z" fill="url(#vanBody)"/>
                <path d="M414 169 H455 V199 H399 Z" fill="#83c5f8"/>
                <path d="M464 169 H505 Q512 169 517 180 L527 199 H464 Z" fill="#83c5f8"/>
                <rect x="388" y="207" width="158" height="9" rx="4" fill="#ffffff"/>
                <circle cx="420" cy="249" r="20" fill="#233b63"/>
                <circle cx="420" cy="249" r="9" fill="#dceaff"/>
                <circle cx="510" cy="249" r="20" fill="#233b63"/>
                <circle cx="510" cy="249" r="9" fill="#dceaff"/>

                {/* Road */}
                <path d="M25 291 H585" stroke="#ffffff" strokeWidth="12" strokeLinecap="round" opacity=".8"/>
                <path d="M70 291 H145 M205 291 H280 M340 291 H415 M475 291 H550" stroke="#0863d9" strokeWidth="5" strokeLinecap="round"/>

                {/* Commuter */}
                <circle cx="83" cy="91" r="19" fill="#f3bb8d"/>
                <path d="M65 87 Q67 60 89 67 Q105 70 102 88 Q88 79 65 87" fill="#263b5b"/>
                <path d="M63 116 Q83 103 103 116 L111 159 H55 Z" fill="#ffcf70"/>
                <path d="M67 157 L59 186 M96 157 L106 186" stroke="#f3bb8d" strokeWidth="10" strokeLinecap="round"/>
                <rect x="105" y="127" width="25" height="31" rx="5" fill="#0863d9"/>
                <path d="M68 185 L56 205 M103 185 L116 205" stroke="#233b63" strokeWidth="9" strokeLinecap="round"/>

                {/* Decorative stars */}
                <path d="M414 112 L420 125 L434 131 L420 137 L414 151 L408 137 L394 131 L408 125 Z" fill="#ffda78"/>
                <circle cx="165" cy="80" r="6" fill="#ffda78"/>
                <circle cx="560" cy="130" r="5" fill="#ffffff"/>
            </svg>
        </div>
    );
}
