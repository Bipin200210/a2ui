import type { ReactNode } from "react";
import "./WelcomeScreen.css";

interface WelcomeScreenProps {
    onMedicalHistory?: () => void;
    onVisitHistory?: () => void;
    onSurgeryDetails?: () => void;
    disabled?: boolean;
    children?: ReactNode;
}

/** Simple welcome screen: centered greeting with the composer below. */
export default function WelcomeScreen({ children }: WelcomeScreenProps) {
    return (
        <div className="lv-welcome-dashboard lv-welcome-simple">
            <div className="lv-welcome-intro">
                <h2>Hello! I&apos;m Luvelo AI.</h2>
                <p>How can I help you today?</p>
            </div>
            <div className="lv-welcome-bottom">
                <div className="lv-welcome-composer">{children}</div>
            </div>
        </div>
    );
}
