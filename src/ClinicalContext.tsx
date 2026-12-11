import { useMemo } from "react";
import { useAgentContext } from "@copilotkit/react-core/v2";

import { useClinicalContext } from "./useClinicalContext";

export default function ClinicalContext() {
    const { context } = useClinicalContext();
    const serializedContext = useMemo(() => JSON.stringify(context), [context]);

    useAgentContext({
        description: "Current clinical application context",
        value: serializedContext,
    });

    return null;
}
