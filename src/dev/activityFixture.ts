import { ProxiedCopilotRuntimeAgent } from "@copilotkit/core";
import { EventType, type RunAgentInput } from "@ag-ui/core";

export function createActivityFixture(delayMs = 700, fail = false) {
    const stop = new AbortController();
    return new ProxiedCopilotRuntimeAgent({
        // The injected fetch implements the response entirely in memory.
        runtimeUrl: "https://agent-activity-fixture.invalid",
        agentId: "activity-fixture",
        transport: "single",
        fetch: async (_url, options) => {
            const request = JSON.parse(String(options?.body)) as { method: string; body: RunAgentInput };
            if (request.method === "agent/stop") {
                stop.abort();
                return new Response(null, { status: 204 });
            }
            const { threadId, runId } = request.body;
            const activity = { messageId: `${runId}-activity`, activityType: "run-progress" };
            const toolCallId = `${runId}-tool`;
            const messageId = `${runId}-response`;
            const batches = [
                [{ type: EventType.RUN_STARTED, threadId, runId }],
                [
                    { type: EventType.STEP_STARTED, stepName: "call-agent" },
                    { type: EventType.ACTIVITY_SNAPSHOT, ...activity, content: { status: "processing" } },
                ],
                [
                    { type: EventType.TOOL_CALL_START, toolCallId, toolCallName: "AskMedicalQuestionAPI" },
                    { type: EventType.TOOL_CALL_ARGS, toolCallId, delta: "{}" },
                    { type: EventType.TOOL_CALL_END, toolCallId },
                ],
                fail ? [{ type: EventType.RUN_ERROR, message: "Synthetic fixture error" }] : [
                    { type: EventType.TOOL_CALL_RESULT, toolCallId, messageId: `${runId}-result`, content: "Fixture tool response", role: "tool" },
                    { type: EventType.ACTIVITY_DELTA, ...activity, patch: [{ op: "replace", path: "/status", value: "completed" }] },
                    { type: EventType.STEP_FINISHED, stepName: "call-agent" },
                ],
                ...(fail ? [] : [[
                    { type: EventType.TEXT_MESSAGE_START, messageId, role: "assistant" },
                    { type: EventType.TEXT_MESSAGE_CONTENT, messageId, delta: "This response came from the local activity fixture." },
                    { type: EventType.TEXT_MESSAGE_END, messageId },
                    { type: EventType.RUN_FINISHED, threadId, runId },
                ]]),
            ];
            const signal = options?.signal ? AbortSignal.any([options.signal, stop.signal]) : stop.signal;
            let timer: ReturnType<typeof setTimeout>;
            let removeAbortListener: (() => void) | undefined;
            const encoder = new TextEncoder();
            const stream = new ReadableStream<Uint8Array>({
                start(controller) {
                    const abort = () => {
                        clearTimeout(timer);
                        removeAbortListener?.();
                        controller.error(new DOMException("Fixture cancelled", "AbortError"));
                    };
                    if (signal.aborted) {
                        abort();
                        return;
                    }
                    signal.addEventListener("abort", abort, { once: true });
                    removeAbortListener = () => signal.removeEventListener("abort", abort);
                    let index = 0;
                    const send = () => {
                        const chunk = batches[index++].map(event => `data: ${JSON.stringify(event)}\n\n`).join("");
                        controller.enqueue(encoder.encode(chunk));
                        if (index < batches.length) {
                            timer = setTimeout(send, delayMs);
                        } else {
                            removeAbortListener?.();
                            controller.close();
                        }
                    };
                    timer = setTimeout(send, delayMs);
                },
                cancel() {
                    clearTimeout(timer);
                    removeAbortListener?.();
                },
            });
            return new Response(stream, { headers: { "Content-Type": "text/event-stream" } });
        },
    });
}
