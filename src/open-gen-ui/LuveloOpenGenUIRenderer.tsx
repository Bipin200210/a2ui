import { useMemo, type ComponentProps } from "react";
import { OpenGenerativeUIActivityRenderer } from "@copilotkit/react-core/v2";
import {
    enhanceOpenGenerativeUiContent,
    type LuveloOpenGenerativeUIContent,
} from "./sandboxEnhancer";

type RendererProps = ComponentProps<typeof OpenGenerativeUIActivityRenderer>;

/**
 * Wraps CopilotKit's native `OpenGenerativeUIActivityRenderer` with Luvelo's default
 * sandbox stylesheet and empty-SVG collapse.
 */
export default function LuveloOpenGenerativeUIActivity(props: RendererProps) {
    const enhancedContent = useMemo(
        () =>
            enhanceOpenGenerativeUiContent(
                props.content as LuveloOpenGenerativeUIContent
            ),
        [props.content]
    );
    return <OpenGenerativeUIActivityRenderer {...props} content={enhancedContent} />;
}
