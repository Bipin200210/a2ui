import { HttpAgent } from "@ag-ui/client";
import type { BaseEvent, RunAgentInput } from "@ag-ui/core";
import type { Observable } from "rxjs";
import { COPILOTKIT_CONFIG } from "./transport";

export interface LuveloHttpAgentConfig {
    url: string;
    agentId: string;
    headers?: Record<string, string>;
    getContextPrefix: (content: string, isArrayContent: boolean) => string;
}

/**
 * Cloud-restricted AG-UI HttpAgent that preserves multimodal attachment parts
 * while adding the screen patient context to the latest user message.
 */
export class LuveloHttpAgent extends HttpAgent {
    private readonly getContextPrefix: (
        content: string,
        isArrayContent: boolean
    ) => string;

    constructor(config: LuveloHttpAgentConfig) {
        if (config.url !== COPILOTKIT_CONFIG.cloudUrl) {
            throw new Error(
                "Only the configured CopilotKit Cloud endpoint is permitted."
            );
        }
        super({
            url: config.url,
            agentId: config.agentId,
            headers: config.headers,
        });
        this.getContextPrefix = config.getContextPrefix;
    }

    override run(input: RunAgentInput): Observable<BaseEvent> {
        let lastUserIndex = -1;
        for (let i = input.messages.length - 1; i >= 0; i--) {
            if (input.messages[i].role === "user") {
                lastUserIndex = i;
                break;
            }
        }

        const normalizedMessages = input.messages.map((message, index) => {
            if (message.role !== "user" || index !== lastUserIndex) {
                return message;
            }

            const content = message.content;
            const text = Array.isArray(content)
                ? content
                      .filter((part) => part.type === "text")
                      .map((part) => part.text)
                      .join("\n")
                : (content ?? "");
            const prefix = this.getContextPrefix(text, Array.isArray(content));

            if (!prefix) return message;
            if (Array.isArray(content)) {
                const textIndex = content.findIndex(
                    (part) => part.type === "text"
                );
                return {
                    ...message,
                    content:
                        textIndex < 0
                            ? [{ type: "text" as const, text: prefix }, ...content]
                            : content.map((part, partIndex) =>
                                  partIndex === textIndex && part.type === "text"
                                      ? { ...part, text: prefix + part.text }
                                      : part
                              ),
                };
            }

            return { ...message, content: prefix + text };
        });

        return super.run({
            ...input,
            messages: normalizedMessages,
        });
    }
}
