import { useState, type ReactNode } from "react";
import "./WelcomeScreen.css";

interface WelcomeScreenProps {
    onMedicalHistory: () => void;
    onVisitHistory: () => void;
    onSurgeryDetails: () => void;
    disabled?: boolean;
    children?: ReactNode;
}

function HeroIllustration() {
    return (
        <div className="lv-welcome-hero-art" aria-hidden="true">
            <svg viewBox="0 0 380 280" fill="none">
                <circle cx="196" cy="140" r="132" fill="#FFF1F2" />
                <rect x="195" y="28" width="132" height="155" rx="13" fill="#FFFFFF" stroke="#FECDD3" strokeWidth="5" transform="rotate(7 195 28)" />
                <circle cx="239" cy="77" r="13" fill="#BE1230" opacity="0.18" />
                <circle cx="239" cy="73" r="7" fill="#BE1230" />
                <path d="M222 105c4-12 12-18 20-18s16 6 20 18" fill="#BE1230" opacity="0.85" />
                <rect x="263" y="65" width="44" height="9" rx="4.5" fill="#FECDD3" />
                <rect x="263" y="83" width="36" height="8" rx="4" fill="#FFE4E6" />
                <rect x="219" y="119" width="89" height="8" rx="4" fill="#FFE4E6" />
                <rect x="219" y="137" width="75" height="8" rx="4" fill="#FFE4E6" />
                <path d="M139 119h51l14 17h119a13 13 0 0 1 13 13v73a17 17 0 0 1-17 17H142a17 17 0 0 1-17-17v-86a17 17 0 0 1 17-17Z" fill="#BE1230" />
                <path d="M151 119h40l12 17h-59a17 17 0 0 1 7-17Z" fill="#9F1239" />
                <rect x="224" y="157" width="18" height="58" rx="5" fill="#FFFFFF" />
                <rect x="204" y="177" width="58" height="18" rx="5" fill="#FFFFFF" />
                <path d="M39 54v31a31 31 0 0 0 62 0V54" stroke="#9F1239" strokeWidth="10" strokeLinecap="round" />
                <path d="M33 53h14m48 0h14" stroke="#475569" strokeWidth="10" strokeLinecap="round" />
                <path d="M70 116v34a27 27 0 0 0 54 0v-13" stroke="#9F1239" strokeWidth="10" strokeLinecap="round" />
                <circle cx="124" cy="134" r="17" fill="#FFFFFF" stroke="#9F1239" strokeWidth="8" />
                <circle cx="124" cy="134" r="6" fill="#BE1230" />
            </svg>
        </div>
    );
}

function CardIcon({ type }: { type: "history" | "visit" | "surgery" }) {
    return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"
            strokeLinejoin="round" aria-hidden="true">
            {type === "history" && (
                <>
                    <rect x="5" y="4" width="14" height="17" rx="2" />
                    <path d="M9 4V2.5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1V4" />
                    <path d="M12 10v6M9 13h6" />
                </>
            )}
            {type === "visit" && (
                <>
                    <rect x="3" y="5" width="18" height="16" rx="2" />
                    <path d="M16 3v4M8 3v4M3 10h18" />
                    <path d="M8 14h.01M12 14h.01M16 14h.01M8 17.5h.01M12 17.5h.01" />
                </>
            )}
            {type === "surgery" && (
                <>
                    <path d="m14.5 4.5 5 5-9.5 9.5H5v-5l9.5-9.5Z" />
                    <path d="m12 7 5 5" />
                    <path d="M4 20h16" />
                </>
            )}
        </svg>
    );
}

function QuickPromptCard({
    title,
    description,
    icon,
    onClick,
    disabled,
}: {
    title: string;
    description: string;
    icon: ReactNode;
    onClick: () => void;
    disabled?: boolean;
}) {
    return (
        <button type="button" className="lv-welcome-prompt-card" onClick={onClick} disabled={disabled}>
            <div className="lv-welcome-prompt-icon">{icon}</div>
            <div className="lv-welcome-prompt-title">{title}</div>
            <div className="lv-welcome-prompt-desc">{description}</div>
        </button>
    );
}

export default function WelcomeScreen({
    onMedicalHistory,
    onVisitHistory,
    onSurgeryDetails,
    disabled = false,
    children,
}: WelcomeScreenProps) {
    const [timestamp] = useState(() =>
        new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
    );
    return (
        <div className="lv-welcome-dashboard">
            <div className="lv-welcome-body">
                <div className="lv-welcome-hero">
                    <div className="lv-welcome-hero-copy">
                        <h2>Hello there! 👋</h2>
                        <p>
                            I can help you quickly get a patient&apos;s{" "}
                            <span className="lv-welcome-accent">Medical History</span>,{" "}
                            <span className="lv-welcome-accent">Visit History</span>, and{" "}
                            <span className="lv-welcome-accent">Surgery Details</span>.
                        </p>
                    </div>
                    <HeroIllustration />
                </div>

                <div className="lv-welcome-section-heading">
                    <span className="lv-welcome-heading-bar" aria-hidden="true" />
                    <span>Try asking me about</span>
                </div>

                <div className="lv-welcome-cards-grid">
                    <QuickPromptCard
                        title="Medical History"
                        description="Diagnoses, conditions, allergies and treatments"
                        icon={<CardIcon type="history" />}
                        onClick={onMedicalHistory}
                        disabled={disabled}
                    />
                    <QuickPromptCard
                        title="Visit History"
                        description="Past and upcoming visits, reasons and notes"
                        icon={<CardIcon type="visit" />}
                        onClick={onVisitHistory}
                        disabled={disabled}
                    />
                    <QuickPromptCard
                        title="Surgery Details"
                        description="Past surgeries, dates, procedure and outcome"
                        icon={<CardIcon type="surgery" />}
                        onClick={onSurgeryDetails}
                        disabled={disabled}
                    />
                </div>

                <div className="lv-welcome-assistant-msg">
                    <div className="lv-welcome-assistant-avatar" aria-hidden="true">
                        <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
                            <path d="M12 8v5M9.5 10.5h5" />
                        </svg>
                    </div>
                    <div>
                        <div className="lv-welcome-assistant-bubble">
                            Hi! I&apos;m the Luvelo Patient Care Assistant. Would you like to view the
                            patient&apos;s Medical History, Visit History, or Surgery Details?
                        </div>
                        <div className="lv-welcome-assistant-time">
                            {timestamp}
                        </div>
                    </div>
                </div>
            </div>

            <div className="lv-welcome-bottom">
                {children}
            </div>
        </div>
    );
}
