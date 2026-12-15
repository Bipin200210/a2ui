import {
    Component,
    createContext,
    useContext,
    useState,
    useRef,
    useEffect,
    useCallback,
    useMemo,
    type ComponentProps,
    type ReactNode,
} from "react";
import {
    CopilotKitProvider,
    CopilotChat,
    CopilotChatInput,
    CopilotChatView,
    CopilotChatMessageView,
    CopilotChatAttachmentQueue,
    OpenGenerativeUIActivityType,
    OpenGenerativeUIContentSchema,
    useAgent,
    useAgentContext,
    useCopilotKit,
    type CopilotKitCoreErrorCode,
} from "@copilotkit/react-core/v2";
import {
    COPILOTKIT_CONFIG,
    classifyTransportError,
    resolveTransportConfig,
    sanitizeDiagnosticMessage,
    type TransportMode,
} from "./transport";
import { getOpenGenerativeUiDesignSkill, getOpenGenerativeUiPrompt } from "./openGenerativeUiPrompt";
import LuveloOpenGenerativeUIActivity from "./open-gen-ui/LuveloOpenGenUIRenderer";
import ClinicalContext from "./ClinicalContext";
import { useClinicalContext } from "./useClinicalContext";
import PatientContextCard from "./components/PatientContextCard";
import WelcomeScreen from "./components/WelcomeScreen";
import SpeechToTextButton from "./components/SpeechToTextButton";
import MedicalQuestionResults from "./components/MedicalQuestionResults";
import FollowUpQuestions from "./components/FollowUpQuestions";
import DiagnosisResults from "./components/DiagnosisResults";
import { parseAgentResponse } from "./components/diagnosisParsers";
import "@copilotkit/react-core/v2/styles.css";
import "./App.css";
import "./AttachmentProgress.css";
import "./ChatPolish.css";
import "./components/PatientHeader.css";
const AGENT_ID = COPILOTKIT_CONFIG.agentId;
type ChatInputProps = ComponentProps<typeof CopilotChatInput>;
type ChatViewProps = ComponentProps<typeof CopilotChatView>;
type ChatMessage = NonNullable<ChatViewProps["messages"]>[number];
type MessageFilter = NonNullable<ComponentProps<typeof CopilotKitProvider>["messageFilter"]>;
interface DiagnosisItem {
    diagnosis?: string;
    description?: string;
    symptoms_in_common?: string[];
    symptoms_not_in_common?: string[];
}
function parseJSON(value: unknown): unknown {
    if (typeof value !== "string")
        return value;
    try {
        return JSON.parse(value);
    }
    catch {
        return value;
    }
}
function asObject(value: unknown): Record<string, unknown> {
    return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}
function fileToBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => { const dataUrl = reader.result as string; resolve(dataUrl.substring(dataUrl.indexOf(",") + 1)); };
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
    });
}
function formatFinalResult(value: unknown): string {
    const parsed = parseJSON(value);
    if (typeof parsed === "string")
        return parsed;
    if (parsed == null)
        return "No analysis result was received.";
    const object = asObject(parsed);
    const items = Array.isArray(parsed) ? parsed : Array.isArray(object.data) ? object.data : null;
    if (items && items.length > 0 && items.every(item => typeof asObject(item).diagnosis === "string")) {
        let output = "";
        items.forEach((rawItem, index) => {
            const item = rawItem as DiagnosisItem;
            output += `### ${index + 1}. ${item.diagnosis}\n\n`;
            if (item.description)
                output += item.description + "\n\n";
            if (Array.isArray(item.symptoms_in_common) && item.symptoms_in_common.length) {
                output += "**Matching symptoms:**\n\n";
                item.symptoms_in_common.forEach(symptom => { output += `- ${symptom}\n`; });
                output += "\n";
            }
            if (Array.isArray(item.symptoms_not_in_common) && item.symptoms_not_in_common.length) {
                output += "**Non-matching symptoms:**\n\n";
                item.symptoms_not_in_common.forEach(symptom => { output += `- ${symptom}\n`; });
                output += "\n";
            }
            output += "---\n\n";
        });
        return output;
    }
    for (const field of ["response", "answer", "message", "text", "content"]) {
        const text = object[field];
        if (typeof text === "string" && text.trim())
            return text;
    }
    if (object.data != null)
        return formatFinalResult(object.data);
    return "```json\n" + JSON.stringify(parsed, null, 2) + "\n```";
}
// Render from display copies only. Agent history is never modified.
function getDisplayResponse(raw: string) {
    const parsed = parseAgentResponse(raw);
    const clean = parsed.cleanContent
        .split("\n")
        .filter((line) => {
            const normalized = line.trim().replace(/[*_#]/g, "").trim();
            return !/^API\s*Name\s*:/i.test(normalized);
        })
        .join("\n")
        .trim();

    return { ...parsed, cleanContent: clean };
}

// Keep the toolbar component stable while the chat input value changes.
const SpeechToolbarContext = createContext<{
    onAddFile?: () => void;
    disabled: boolean;
    active: boolean;
    scope: string;
}>({ disabled: true, active: false, scope: "" });

function SpeechToolbar() {
    const { onAddFile } = useContext(SpeechToolbarContext);

    return (
        <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
            <button
                type="button"
                className="lv-attachment-button"
                aria-label="Attach file"
                disabled={!onAddFile}
                onClick={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    onAddFile?.();
                }}
            >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                    <path d="M12 5v14M5 12h14" />
                </svg>
            </button>
        </div>
    );
}

// Keep the microphone next to the native CopilotKit send button.
function SpeechSendToolbar(
    props: ComponentProps<typeof CopilotChatInput.SendButton>
) {
    const { disabled, active, scope } = useContext(SpeechToolbarContext);

    return (
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
            {active && (
                <SpeechToTextButton
                    key={scope}
                    disabled={disabled}
                />
            )}
            <CopilotChatInput.SendButton {...props} />
        </div>
    );
}

const SpeechVisibilityContext = createContext({ active: false, scope: "" });

const AttachmentProgressContext = createContext({
    isProcessing: false,
    progressLabel: "",
});

const ChatErrorContext = createContext("");

interface WelcomeInputControls {
    prepareDraft: (text: string) => void;
    openAttachment: () => void;
}

interface ChatInputBridge {
    isBusy: boolean;
    canEdit: () => boolean;
    registerWelcomeControls: (controls: WelcomeInputControls) => () => void;
    submitUserMessage: (runSubmit: () => Promise<void>) => Promise<boolean>;
}

const ChatInputBridgeContext = createContext<ChatInputBridge | null>(null);

function LuveloChatInput(props: ChatInputProps) {
    const bridge = useContext(ChatInputBridgeContext);
    const { active, scope } = useContext(SpeechVisibilityContext);
    const [localDraft, setLocalDraft] = useState("");
    const { value: propsValue, onChange: onChangeProp, onAddFile: onAddFileProp, onSubmitMessage: onSubmitProp, isRunning } = props;
    const controlled = typeof propsValue === "string" && typeof onChangeProp === "function";
    const draft = controlled ? propsValue : localDraft;
    const draftRef = useRef(draft);
    const changeRef = useRef<(value: string) => void>(() => {});
    const addFileRef = useRef(onAddFileProp);

    useEffect(() => {
        draftRef.current = draft;
    }, [draft]);

    useEffect(() => {
        addFileRef.current = onAddFileProp;
    }, [onAddFileProp]);

    useEffect(() => {
        changeRef.current = (value) => {
            draftRef.current = value;
            if (!controlled) setLocalDraft(value);
            onChangeProp?.(value);
        };
    }, [controlled, onChangeProp]);

    useEffect(() => {
        if (!bridge) return;
        return bridge.registerWelcomeControls({
            prepareDraft: (text: string) => {
                if (bridge.canEdit()) {
                    const previous = draftRef.current.trim();
                    changeRef.current(previous ? previous + "\n" + text : text);
                }
            },
            openAttachment: () => {
                if (bridge.canEdit()) {
                    addFileRef.current?.();
                }
            },
        });
    }, [bridge]);

    const busy = Boolean(bridge?.isBusy);

    return (
        <SpeechToolbarContext.Provider
            value={{
                onAddFile: onAddFileProp
                    ? () => {
                          if (!bridge || bridge.canEdit()) onAddFileProp();
                      }
                    : undefined,
                disabled: Boolean(isRunning) || busy,
                active,
                scope,
            }}
        >
            <CopilotChatInput
                {...props}
                value={draft}
                onChange={(value) => changeRef.current(value)}
                onSubmitMessage={async (...args) => {
                    if (bridge && !bridge.canEdit()) return;
                    if (!controlled) changeRef.current("");
                    if (!bridge) {
                        await onSubmitProp?.(...args);
                        return;
                    }
                    await bridge.submitUserMessage(async () => {
                        await onSubmitProp?.(...args);
                    });
                }}
                addMenuButton={SpeechToolbar}
                sendButton={SpeechSendToolbar}
            />
        </SpeechToolbarContext.Provider>
    );
}

function ChatErrorBanner() {
    const message = useContext(ChatErrorContext);
    if (!message) return null;

    return (
        <div
            role="alert"
            style={{ margin: "8px 12px", padding: "8px 10px", color: "#991b1b", background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 8, fontSize: 12 }}
        >
            {message}
        </div>
    );
}

function AttachmentProgress({ normalRunning = false }: { normalRunning?: boolean }) {
    const { isProcessing, progressLabel } = useContext(AttachmentProgressContext);
    if (!isProcessing && !normalRunning) return null;

    return (
        <div className="luvelo-attachment-progress" role="status" aria-live="polite">
            <span className="luvelo-attachment-progress-dot" aria-hidden="true" />
            {isProcessing && <span>{progressLabel || "Sending attachment to CopilotKit Cloud..."}</span>}
        </div>
    );
}

// User messages are rendered as plain text by CopilotKit. Use real JSX
// for this one display-only bubble, leaving the agent history untouched.
function FollowUpAnswersBubble({ content }: { content: string }) {
    const [copied, setCopied] = useState(false);
    const entries = content.split(/\r?\n\s*\r?\n(?=\d+[.)]\s)/);

    return (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", width: "100%", gap: 8 }}>
            <div style={{ width: "88%", maxWidth: "100%", boxSizing: "border-box", borderRadius: 20, background: "#f2f2f5", padding: "14px 16px", color: "#303749", fontSize: 12, lineHeight: "18px", overflowWrap: "anywhere" }}>
                <b style={{ display: "block", marginBottom: 10 }}>Follow-up Answers</b>
                {entries.map((entry, index) => {
                    const match = entry.match(/^([\s\S]*?)\r?\n[ \t]*Answer[ \t]*:[ \t]*([\s\S]*)$/i);
                    return (
                        <div key={index} style={{ paddingBottom: index === entries.length - 1 ? 0 : 10, marginBottom: index === entries.length - 1 ? 0 : 10, borderBottom: index === entries.length - 1 ? "none" : "1px solid #d9dbe0", whiteSpace: "pre-wrap" }}>
                            {match ? (
                                <>
                                    <b style={{ display: "block", marginBottom: 6 }}>{match[1].trim()}</b>
                                    <div><b>Answer:</b> {match[2].trim()}</div>
                                </>
                            ) : entry}
                        </div>
                    );
                })}
            </div>
            <button type="button" aria-label={copied ? "Copied" : "Copy follow-up answers"} title={copied ? "Copied" : "Copy"}
                onClick={async () => {
                    try {
                        await navigator.clipboard.writeText("Follow-up Answers\n\n" + content);
                        setCopied(true);
                    } catch { setCopied(false); }
                }}
                style={{ background: "transparent", border: 0, padding: 4, color: "#777", cursor: "pointer", display: "flex", alignItems: "center" }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    {copied ? <path d="m5 12 4 4L19 6" /> : <><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" /></>}
                </svg>
            </button>
        </div>
    );
}

function ChatTranscript({ messages, isRunning, localReplies, submitClinical, requestHypothesis, hiddenRequests }: {
    messages: ChatMessage[];
    isRunning: boolean;
    localReplies: ReadonlySet<string>;
    submitClinical: (content: string) => Promise<void>;
    requestHypothesis: (content: string) => Promise<string>;
    hiddenRequests: ReadonlySet<string>;
}) {
    const scrollRef = useRef<HTMLDivElement>(null);
    const followBottom = useRef(true);
    const lastVisibleResponse = useRef<string | undefined>(undefined);
    const [showScrollDown, setShowScrollDown] = useState(false);

    const updateScrollButton = useCallback(() => {
        const element = scrollRef.current;
        if (!element) return;
        const distance = element.scrollHeight - element.scrollTop - element.clientHeight;
        setShowScrollDown(distance > 52);
    }, []);

    useEffect(() => {
        const element = scrollRef.current;
        if (!element) return;
        const sync = () => {
            if (followBottom.current) element.scrollTop = element.scrollHeight;
            updateScrollButton();
        };
        sync();
        const observer = new ResizeObserver(sync);
        observer.observe(element);
        const stack = element.firstElementChild;
        if (stack) observer.observe(stack);
        return () => observer.disconnect();
    }, [updateScrollButton]);

    useEffect(() => {
        const element = scrollRef.current;
        if (element && followBottom.current) element.scrollTop = element.scrollHeight;
        updateScrollButton();
    }, [messages, isRunning, updateScrollButton]);

    function scrollToLatest() {
        const element = scrollRef.current;
        if (!element) return;
        followBottom.current = true;
        element.scrollTop = element.scrollHeight;
        updateScrollButton();
    }

    // Keep ordinary messages together so the standard renderer can associate
    // tool calls with tool results. Split only around completed diagnosis cards.
    const rows: Array<
        | { kind: "messages"; key: string; messages: ChatMessage[] }
        | { kind: "diagnosis"; key: string; content: string; originalDescription: string }
        | { kind: "followup"; key: string; content: string; originalDescription: string }
        | { kind: "answers"; key: string; content: string }
        | { kind: "medical"; key: string; content: string }
    > = [];
    let pending: ChatMessage[] = [];
    const flush = () => {
        if (!pending.length) return;
        rows.push({ kind: "messages", key: pending[0].id, messages: pending });
        pending = [];
    };

    const lastUserIndex = messages.reduce(
        (last, message, index) => message.role === "user" ? index : last,
        -1
    );

    let currentUserId = "";
    let originalDescription = "";
    messages.forEach((message, index) => {
        if (message.role === "user") {
            currentUserId = message.id;
            if (hiddenRequests.has(currentUserId)) return;
            const text = typeof message.content === "string" ? message.content : Array.isArray(message.content) ? message.content.map(part => { const obj = asObject(part); return typeof obj.text === "string" ? obj.text : ""; }).join("\n") : "";
            const improve = text.match(/Original Description:\s*([\s\S]*?)\s*Diseases:/i);
            const refine = text.match(/Refined Diagnosis Request:\s*([\s\S]*?)\s*Refine Diagnosis:\s*true/i);
            originalDescription = improve?.[1]?.trim() || refine?.[1]?.trim() || text.trim();
            if (improve && /Improve Result:\s*true/i.test(text)) {
                pending.push({ ...message, content: "Improve Results" });
                return;
            }
            if (refine) {
                const answers = refine[1].split("Additional Clinical Information:").pop() || "";
                flush();
                rows.push({ kind: "answers", key: message.id, content: answers.trim() });
                return;
            }
        }
        const isLocalReply = localReplies.has(message.id);
        if (hiddenRequests.has(currentUserId) && !isLocalReply) return;
        const hasToolCalls =
            message.role === "assistant" &&
            Array.isArray((message as { toolCalls?: unknown[] }).toolCalls) &&
            (message as { toolCalls?: unknown[] }).toolCalls!.length > 0;
        if (
            message.role !== "assistant" ||
            typeof message.content !== "string" ||
            hasToolCalls
        ) {
            pending.push(message);
            return;
        }

        // Buffer plain-text assistant replies until the run completes so API Name
        // markers do not flash during DxGPT runs.
        if (isRunning && index > lastUserIndex && !isLocalReply) {
            return;
        }

        const parsed = getDisplayResponse(message.content);

        if (parsed.apiName === "medicalquestion" && parsed.cleanContent) {
            flush();
            rows.push({ kind: "medical", key: message.id, content: parsed.cleanContent });
        } else if (parsed.apiName === "followupquestions" && parsed.cleanContent) {
            flush();
            rows.push({ kind: "followup", key: message.id, content: parsed.cleanContent, originalDescription });
        } else if (parsed.isDiagnosis && parsed.cleanContent) {
            flush();
            const json = parseJSON(
                parsed.cleanContent
                    .replace(/^```(?:json)?\s*\n/i, "")
                    .replace(/\n```\s*$/, "")
            );
            const content = typeof json === "string"
                ? parsed.cleanContent
                : formatFinalResult(json);
            rows.push({ kind: "diagnosis", key: message.id, content, originalDescription });
        } else {
            pending.push({ ...message, content: parsed.cleanContent });
        }
    });
    flush();

    // Track only responses actually rendered in the main transcript.
    // Hidden hypothesis requests and tool acknowledgements do not trigger this.
    let latestResponseId: string | undefined;
    for (const row of rows) {
        if (row.kind === "diagnosis" || row.kind === "medical" || row.kind === "followup") {
            latestResponseId = row.key;
        } else if (row.kind === "messages") {
            for (const message of row.messages) {
                if (message.role === "assistant" && typeof message.content === "string" && message.content.trim()) {
                    latestResponseId = message.id;
                }
            }
        }
    }

    useEffect(() => {
        if (!latestResponseId || latestResponseId === lastVisibleResponse.current) return;
        lastVisibleResponse.current = latestResponseId;
        followBottom.current = true;
        const element = scrollRef.current;
        if (element) element.scrollTop = element.scrollHeight;
        updateScrollButton();
    }, [latestResponseId, updateScrollButton]);

    return (
        <div className="luvelo-transcript-frame">
        <div
            className="luvelo-transcript"
            ref={scrollRef}
            onScroll={() => {
                const element = scrollRef.current;
                if (element) {
                    followBottom.current = element.scrollHeight - element.scrollTop - element.clientHeight <= 24;
                    updateScrollButton();
                }
            }}
            style={{ flex: "1 1 0", minHeight: 0, minWidth: 0, overflowY: "auto", padding: "12px", boxSizing: "border-box" }}
        >
            <div className="luvelo-transcript-stack" style={{ display: "flex", flexDirection: "column", gap: "8px", width: "100%", minWidth: 0 }}>
                {rows.map(row => (
                    <div key={row.key} style={{ display: "flow-root", flex: "0 0 auto", width: "100%", minWidth: 0, position: "relative" }}>
                        {row.kind === "diagnosis" ? (
                            <DiagnosisResults content={row.content} originalDescription={row.originalDescription} onSubmitClinical={submitClinical} onHypothesisRequest={requestHypothesis} />
                        ) : row.kind === "medical" ? (
                            <MedicalQuestionResults content={row.content} />
                        ) : row.kind === "answers" ? (
                            <FollowUpAnswersBubble content={row.content} />
                        ) : row.kind === "followup" ? (
                            <FollowUpQuestions content={row.content} originalDescription={row.originalDescription} onSubmitClinical={submitClinical} />
                        ) : (
                            <CopilotChatMessageView messages={row.messages} isRunning={false}>
                                {({ messageElements }) => (
                                    <div className="luvelo-native-message-stack" style={{ display: "flex", flexDirection: "column", gap: "8px", width: "100%", minWidth: 0 }}>
                                        {messageElements}
                                    </div>
                                )}
                            </CopilotChatMessageView>
                        )}
                    </div>
                ))}
            </div>
        </div>
        {showScrollDown && (
            <div className="luvelo-scroll-latest-row">
            <button type="button" className="luvelo-scroll-latest"
                aria-label="Scroll to latest message" title="Scroll to latest message"
                onClick={scrollToLatest}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M12 5v14m-6-6 6 6 6-6" />
                </svg>
            </button>
            </div>
        )}
        </div>
    );
}

function PatientHealthIdContext({ healthId }: { healthId: string }) {
    useAgentContext({
        description: "Current patient Health ID from the OutSystems screen (PatientHealthId). Use it for every patient lookup.",
        value: healthId ? JSON.stringify({ PatientHealthId: healthId }) : "No patient Health ID provided.",
    });
    return null;
}

function OpenGenerativeUiRoutingContext() {
    const prompt = useMemo(() => getOpenGenerativeUiPrompt(), []);
    useAgentContext({
        description: "Open Generative UI routing instructions (generateSandboxedUi only)",
        value: prompt,
    });
    return null;
}

function LuveloChat({
    mode = "embedded",
    agentId = AGENT_ID,
    cloudError,
    clearCloudError,
    hideHeader = false,
}: {
    mode?: "embedded" | "floating";
    agentId?: string;
    cloudError: string;
    clearCloudError: () => void;
    hideHeader?: boolean;
}) {
    const isEmbedded = mode === "embedded";
    const { patient, hasPatientContext } = useClinicalContext();
    const [isOpen, setIsOpen] = useState(() => isEmbedded);
    const [isExpanded, setIsExpanded] = useState(false);
    const activePatientKey = patient ? `${patient.patientId}:${patient.visitId}` : null;
    const [drawerPatientKey, setDrawerPatientKey] = useState<string | null>(null);
    const patientDrawerVisible = hasPatientContext && activePatientKey !== null && drawerPatientKey === activePatientKey;
    const [isProcessing, setIsProcessing] = useState(false);
    const [progressLabel, setProgressLabel] = useState("");
    const [attachmentError, setAttachmentError] = useState("");
    const welcomeInputRef = useRef<{
        prepareDraft: (text: string) => void;
        openAttachment: () => void;
    } | null>(null);
    const attachmentCountRef = useRef(0);
    const localReplies = useRef(new Set<string>());
    const processingRef = useRef(false);
    const submittingRef = useRef(false);
    const { agent } = useAgent({ agentId });
    const { copilotkit } = useCopilotKit();
    const submitClinical = useCallback(async (content: string) => {
        if (processingRef.current || submittingRef.current || agent.isRunning) {
            throw new Error("Another request is in progress.");
        }
        submittingRef.current = true;
        try {
            agent.addMessage({ id: crypto.randomUUID(), role: "user", content });
            await copilotkit.runAgent({ agent });
        } finally {
            submittingRef.current = false;
        }
    }, [agent, copilotkit]);
    const addAssistantMessage = useCallback((content: string) => {
        const id = crypto.randomUUID();
        localReplies.current.add(id);
        agent.addMessage({ id, role: "assistant", content });
    }, [agent]);
    const [quickActionRunning, setQuickActionRunning] = useState(false);
    const handleQuickAction = useCallback(async (prompt: string) => {
        if (processingRef.current || submittingRef.current || agent.isRunning) return;
        setQuickActionRunning(true);
        clearCloudError();
        try {
            await submitClinical(prompt);
        } catch (error) {
            const classified = classifyTransportError(error);
            console.error("[Luvelo] Quick action failed:", classified.code);
            if (!classified.isAbort) {
                addAssistantMessage(classified.userMessage);
            }
        } finally {
            setQuickActionRunning(false);
        }
    }, [agent, submitClinical, clearCloudError, addAssistantMessage]);
    const hiddenRequests = useRef(new Set<string>());
    // The hidden request uses the same agent and shared submission lock.
    const requestHypothesis = useCallback(async (content: string): Promise<string> => {
        if (processingRef.current || submittingRef.current || agent.isRunning) {
            throw new Error("Another request is in progress.");
        }
        submittingRef.current = true;
        try {
            const requestId = crypto.randomUUID();
            const existingIds = new Set(agent.messages.map(message => message.id));
            hiddenRequests.current.add(requestId);
            agent.addMessage({ id: requestId, role: "user", content });
            await copilotkit.runAgent({ agent });
            const replies = agent.messages.filter(message =>
                !existingIds.has(message.id) && message.role === "assistant"
            );
            const text = replies.map(message => typeof message.content === "string" ? message.content : "")
                .filter(value => value.trim());
            const marked = text.filter(value => getDisplayResponse(value).apiName === "hypothesis");
            const response = marked.length ? marked.map(value => getDisplayResponse(value).cleanContent).join("\n\n") : text[text.length - 1];
            if (!response?.trim()) throw new Error("No hypothesis response received.");
            return getDisplayResponse(response).cleanContent;
        } finally {
            submittingRef.current = false;
        }
    }, [agent, copilotkit]);
    const CustomChatView = useCallback((props: ChatViewProps) => {
        attachmentCountRef.current = props.attachments?.length ?? 0;
        const messages = props.messages ?? [];
        if (messages.length === 0) {
            return <CopilotChatView {...props} />;
        }
        return (
            <CopilotChatView {...props}>
                {({ input, suggestionView }) => (
                    <div
                        onDragOver={props.onDragOver}
                        onDragLeave={props.onDragLeave}
                        onDrop={props.onDrop}
                        style={{ display: "flex", flexDirection: "column", height: "100%", minHeight: 0, width: "100%" }}
                    >
                        <ChatTranscript
                            messages={messages}
                            isRunning={Boolean(props.isRunning)}
                            localReplies={localReplies.current}
                            submitClinical={submitClinical}
                            requestHypothesis={requestHypothesis}
                            hiddenRequests={hiddenRequests.current}
                        />
                        <div style={{ flexShrink: 0 }}>
                            {suggestionView}
                            <ChatErrorBanner />
                            <AttachmentProgress
                                normalRunning={Boolean(props.isRunning)}
                            />
                            {props.attachments && props.attachments.length > 0 && (
                                <CopilotChatAttachmentQueue
                                    attachments={props.attachments}
                                    onRemoveAttachment={(id) => props.onRemoveAttachment?.(id)}
                                />
                            )}
                            {input}
                        </div>
                    </div>
                )}
            </CopilotChatView>
        );
    }, [submitClinical, requestHypothesis]);
    const canEdit = useCallback(
        () => !processingRef.current && !submittingRef.current,
        []
    );
    const registerWelcomeControls = useCallback((controls: WelcomeInputControls) => {
        welcomeInputRef.current = controls;
        return () => {
            if (welcomeInputRef.current === controls) {
                welcomeInputRef.current = null;
            }
        };
    }, []);
    const submitUserMessage = useCallback(
        async (runSubmit: () => Promise<void>): Promise<boolean> => {
            if (processingRef.current || submittingRef.current) return false;
            submittingRef.current = true;
            clearCloudError();
            const hasAttachment = attachmentCountRef.current > 0;
            try {
                if (hasAttachment) {
                    processingRef.current = true;
                    setIsProcessing(true);
                    setProgressLabel("Sending attachment to CopilotKit Cloud...");
                }
                await runSubmit();
                return true;
            } catch (error) {
                const classified = classifyTransportError(error);
                console.error("[CopilotKit] Request failed:", classified.code);
                if (!classified.isAbort) {
                    addAssistantMessage(classified.userMessage);
                }
                return false;
            } finally {
                processingRef.current = false;
                setIsProcessing(false);
                setProgressLabel("");
                submittingRef.current = false;
            }
        },
        [clearCloudError, addAssistantMessage]
    );
    const chatInputBridge = useMemo<ChatInputBridge>(
        () => ({
            isBusy: isProcessing || quickActionRunning,
            canEdit,
            registerWelcomeControls,
            submitUserMessage,
        }),
        [isProcessing, quickActionRunning, canEdit, registerWelcomeControls, submitUserMessage]
    );

    const widgetClassName = [
        "luvelo-widget",
        isEmbedded ? "luvelo-embedded" : "",
        hideHeader ? "luvelo-no-header" : "",
    ]
        .filter(Boolean)
        .join(" ");

    return (
        <div className={widgetClassName}>
            {!isEmbedded && (
                <button
                    type="button"
                    className="luvelo-launcher"
                    onClick={() => {
                        if (isOpen) setIsExpanded(false);
                        setIsOpen(!isOpen);
                    }}
                    aria-label={isOpen ? "Minimize Luvelo AI" : "Open Luvelo AI"}
                    aria-expanded={isOpen}
                >
                    <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M12 21s-8.5-5.3-8.5-12A4.5 4.5 0 0 1 12 6.4 4.5 4.5 0 0 1 20.5 9c0 6.7-8.5 12-8.5 12Z" />
                        <path d="m8.8 12.3 2 2 4.6-5" />
                    </svg>
                </button>
            )}
            <div
                className={`luvelo-panel ${isEmbedded || isOpen ? "luvelo-open" : "luvelo-closed"}${isExpanded ? " luvelo-expanded" : ""}`}
                aria-hidden={!isEmbedded && !isOpen}
            >
                {!hideHeader && (
                    <header className="luvelo-header">
                        <div className="luvelo-avatar" aria-hidden="true">
                            {isEmbedded ? (
                                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
                                    <path d="M12 8v5M9.5 10.5h5" />
                                </svg>
                            ) : (
                                <svg width="100%" height="100%" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M24 41S6 29.8 6 16.5A9.5 9.5 0 0 1 24 12a9.5 9.5 0 0 1 18 4.5C42 29.8 24 41 24 41Z" />
                                    <path d="m17 24 4.5 4.5L32 18" />
                                </svg>
                            )}
                        </div>
                        <div className="luvelo-brand">
                            {isEmbedded ? (
                                <div className="luvelo-title">Luvelo &nbsp;|&nbsp; ✨ Patient Care Assistant</div>
                            ) : (
                                <>
                                    <span className="luvelo-brand-name">Luvelo</span>
                                    <span className="luvelo-brand-divider" aria-hidden="true" />
                                    <span className="luvelo-brand-sparkles" aria-hidden="true">
                                        <svg width="42" height="42" viewBox="0 0 32 32" fill="currentColor">
                                            <path d="M13 1.5 16.2 11l9.3 3.2-9.3 3.2L13 27l-3.2-9.6L.5 14.2 9.8 11 13 1.5Z" />
                                            <path d="m25 3 1.6 4.4L31 9l-4.4 1.6L25 15l-1.6-4.4L19 9l4.4-1.6L25 3Z" />
                                            <path d="m25 19 1.6 4.4L31 25l-4.4 1.6L25 31l-1.6-4.4L19 25l4.4-1.6L25 19Z" />
                                        </svg>
                                    </span>
                                    <span className="luvelo-title">Patient Care Assistant</span>
                                </>
                            )}
                        </div>
                        {hasPatientContext && patient && (
                            <button type="button" className="lv-patient-header-profile"
                                aria-label="View patient profile" aria-expanded={patientDrawerVisible}
                                aria-controls="lv-patient-drawer"
                                onClick={() => setDrawerPatientKey(current => current === activePatientKey ? null : activePatientKey)}>
                                <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                    <rect x="3" y="4" width="18" height="16" rx="3" />
                                    <circle cx="9" cy="10" r="2" />
                                    <path d="M5.5 16a3.5 3.5 0 0 1 7 0M15 9h3M15 13h3" />
                                </svg>
                                <span className="lv-patient-header-text">
                                    <span className="lv-patient-header-name" title={patient.displayName}>{patient.displayName}</span>
                                    <span className="lv-patient-header-id" title={patient.healthId}>{patient.healthId || "Health ID unavailable"}</span>
                                </span>
                            </button>
                        )}
                        {!isEmbedded && (
                            <>
                                <button
                                    type="button"
                                    className="luvelo-header-action"
                                    onClick={() => setIsExpanded(expanded => !expanded)}
                                    aria-label={isExpanded ? "Restore chatbot size" : "Expand chatbot"}
                                    title={isExpanded ? "Restore" : "Expand"}
                                >
                                    <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                        {isExpanded
                                            ? <path d="M8 3v5H3M16 21v-5h5M3 8l6-6m12 14-6 6" />
                                            : <path d="M15 3h6v6M9 21H3v-6m18-12-7 7M3 21l7-7" />}
                                    </svg>
                                </button>
                                <button
                                    type="button"
                                    className="luvelo-collapse luvelo-header-action"
                                    onClick={() => {
                                        setIsOpen(false);
                                        setIsExpanded(false);
                                    }}
                                    aria-label="Close chatbot"
                                >
                                    <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
                                        <path d="m6 6 12 12M18 6 6 18" />
                                    </svg>
                                </button>
                            </>
                        )}
                    </header>
                )}
                {patientDrawerVisible && patient && (
                    <PatientContextCard patient={patient} onClose={() => setDrawerPatientKey(null)} />
                )}
                <main className="luvelo-chat-body" style={patientDrawerVisible ? { display: "none" } : undefined}>
                    <ChatErrorContext.Provider value={attachmentError || cloudError}>
                    <ChatInputBridgeContext.Provider value={chatInputBridge}>
                    <AttachmentProgressContext.Provider value={{ isProcessing, progressLabel }}>
                    <SpeechVisibilityContext.Provider value={{
                        active: (isEmbedded || isOpen) && !patientDrawerVisible,
                        scope: `${patient?.patientId || ""}:${patient?.visitId || ""}`
                    }}>
                    <CopilotChat
                        agentId={agentId}
                        chatView={CustomChatView}
                        input={LuveloChatInput}
                        attachments={{
                            enabled: true,
                            accept: ".jpg,.jpeg,.png,.webp,.pdf,.doc,.docx,.xls,.xlsx,.txt",
                            maxSize: 20 * 1024 * 1024,
                            maxConcurrentUploads: 1,
                            onUpload: async (file) => {
                                setAttachmentError("");
                                const base64 = await fileToBase64(file);
                                return {
                                    type: "data",
                                    value: base64,
                                    mimeType: file.type || "application/octet-stream",
                                    metadata: { size: file.size },
                                };
                            },
                            onUploadFailed: (error) => {
                                setAttachmentError(error.message);
                                console.error("[CopilotKit] Attachment upload failed:", error.message);
                            },
                        }}
                        labels={{ chatInputPlaceholder: 'Type your request, e.g., "Show medical history for John Doe"...' }}
                        welcomeScreen={({ input, suggestionView }) => (
                            <WelcomeScreen
                                disabled={isProcessing || quickActionRunning || agent.isRunning}
                                onMedicalHistory={() => {
                                    const target = patient?.displayName ? ` for ${patient.displayName}` : "";
                                    const prompt = `Show medical history${target}, including diagnoses, conditions, allergies, and treatments.`;
                                    if (attachmentCountRef.current > 0) {
                                        welcomeInputRef.current?.prepareDraft(prompt);
                                        return;
                                    }
                                    void handleQuickAction(prompt);
                                }}
                                onVisitHistory={() => {
                                    const target = patient?.displayName ? ` for ${patient.displayName}` : "";
                                    const prompt = `Show visit history${target} as an interactive horizontal alternating timeline with past and upcoming visits, reasons, and notes.`;
                                    if (attachmentCountRef.current > 0) {
                                        welcomeInputRef.current?.prepareDraft(prompt);
                                        return;
                                    }
                                    void handleQuickAction(prompt);
                                }}
                                onSurgeryDetails={() => {
                                    const target = patient?.displayName ? ` for ${patient.displayName}` : "";
                                    const prompt = `Show surgery details${target}, including past surgeries, dates, procedure, and outcome.`;
                                    if (attachmentCountRef.current > 0) {
                                        welcomeInputRef.current?.prepareDraft(prompt);
                                        return;
                                    }
                                    void handleQuickAction(prompt);
                                }}
                            >
                                {suggestionView}
                                {input}
                            </WelcomeScreen>
                        )}
                    />
                    </SpeechVisibilityContext.Provider>
                    </AttachmentProgressContext.Provider>
                    </ChatInputBridgeContext.Provider>
                    </ChatErrorContext.Provider>
                </main>
            </div>
        </div>
    );
}

class ChatErrorBoundary extends Component<
    { mode: "embedded" | "floating"; hideHeader: boolean; children: ReactNode },
    { hasError: boolean; message: string }
> {
    constructor(props: { mode: "embedded" | "floating"; hideHeader: boolean; children: ReactNode }) {
        super(props);
        this.state = { hasError: false, message: "" };
    }

    static getDerivedStateFromError(error: Error) {
        const raw = error?.message || "";
        const isAgentMissing = /not found|unknown agent|no agent/i.test(raw);
        return {
            hasError: true,
            message: isAgentMissing
                ? "The configured agent is not registered or reachable on the active CopilotKit transport."
                : raw || "Unable to initialize the clinical assistant.",
        };
    }

    componentDidCatch(error: Error) {
        console.error("[Luvelo] Chat initialization error:", error?.name || "Error");
    }

    render() {
        if (this.state.hasError) {
            const widgetClassName = [
                "luvelo-widget",
                this.props.mode === "embedded" ? "luvelo-embedded" : "",
                this.props.hideHeader ? "luvelo-no-header" : "",
            ]
                .filter(Boolean)
                .join(" ");
            return (
                <div className={widgetClassName}>
                    <div className="luvelo-panel luvelo-open" style={{ padding: 16 }}>
                        <div role="alert" style={{ color: "#991b1b", background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 8, padding: 12, fontSize: 13 }}>
                            {this.state.message}
                        </div>
                    </div>
                </div>
            );
        }
        return this.props.children;
    }
}

export interface AppProps {
    patientHealthId?: string;
    mode?: "embedded" | "floating";
    transport?: TransportMode;
    publicApiKey?: string;
    agentId?: string;
    cloudUrl?: string;
    agentHeaders?: Record<string, string>;
    hideHeader?: boolean;
}

export default function App({
    patientHealthId = "",
    mode = "embedded",
    transport,
    publicApiKey,
    agentId,
    cloudUrl,
    agentHeaders,
    hideHeader = false,
}: AppProps) {
    const screenPatientHealthId = patientHealthId.trim();
    const config = useMemo(
        () =>
            resolveTransportConfig({
                transport,
                publicApiKey,
                agentId,
                cloudUrl,
            }),
        [transport, publicApiKey, agentId, cloudUrl]
    );
    const buildOutgoingPrefix = useCallback(() => {
        return screenPatientHealthId
            ? "[SCREEN_PATIENT_CONTEXT]" + JSON.stringify({ PatientHealthId: screenPatientHealthId }) + "[/SCREEN_PATIENT_CONTEXT]\n\n"
            : "";
    }, [screenPatientHealthId]);
    const normalizeMessages: MessageFilter = useCallback((messages) => {
        let lastUserIndex = -1;
        for (let i = messages.length - 1; i >= 0; i--) {
            if (messages[i].role === "user") {
                lastUserIndex = i;
                break;
            }
        }
        return messages.map((message, index) => {
            if (message.role !== "user" || index !== lastUserIndex)
                return message;
            const prefix = buildOutgoingPrefix();
            if (!prefix) return message;
            if (!Array.isArray(message.content)) {
                return { ...message, content: prefix + (message.content ?? "") };
            }
            const textIndex = message.content.findIndex((part) => part.type === "text");
            if (textIndex < 0) {
                return {
                    ...message,
                    content: [{ type: "text", text: prefix }, ...message.content],
                };
            }
            return {
                ...message,
                content: message.content.map((part, partIndex) =>
                    partIndex === textIndex && part.type === "text"
                        ? { ...part, text: prefix + part.text }
                        : part
                ),
            };
        });
    }, [buildOutgoingPrefix]);
    const openGenerativeUiConfig = useMemo(
        () => ({ designSkill: getOpenGenerativeUiDesignSkill() }),
        []
    );
    const activityRenderers = useMemo(
        () => [
            {
                activityType: OpenGenerativeUIActivityType,
                content: OpenGenerativeUIContentSchema,
                render: LuveloOpenGenerativeUIActivity,
            },
        ],
        []
    );
    const [cloudError, setCloudError] = useState("");
    const clearCloudError = useCallback(() => setCloudError(""), []);
    const handleProviderError = useCallback((event: {
        error: Error;
        code: CopilotKitCoreErrorCode;
        context: Record<string, unknown>;
    }) => {
        const statusCandidate = event.context?.runtimeStatus ?? event.context?.status;
        const errorInput = typeof statusCandidate === "number"
            ? { message: event.error?.message ?? "", status: statusCandidate }
            : event.error;
        const classified = classifyTransportError(errorInput);
        if (classified.isAbort) {
            console.info("[Luvelo] Request cancelled");
            return;
        }
        setCloudError(classified.userMessage);
        console.error(
            "[Luvelo] CopilotKit transport error:",
            event.code,
            classified.code,
            sanitizeDiagnosticMessage(event.error)
        );
    }, []);

    useEffect(() => {
        console.log("[CopilotKit] Transport:", config.transport);
        console.log("[CopilotKit] Cloud URL:", config.cloudUrl);
        console.log("[CopilotKit] Agent ID:", config.agentId);
    }, [config.transport, config.cloudUrl, config.agentId]);

    if (config.error) {
        console.error("[Luvelo] Transport configuration error:", config.error);
        const widgetClassName = [
            "luvelo-widget",
            mode === "embedded" ? "luvelo-embedded" : "",
            hideHeader ? "luvelo-no-header" : "",
        ]
            .filter(Boolean)
            .join(" ");
        return (
            <div className={widgetClassName}>
                <div className="luvelo-panel luvelo-open" style={{ padding: 16 }}>
                    <div role="alert" style={{ color: "#991b1b", background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 8, padding: 12, fontSize: 13 }}>
                        {config.error}
                    </div>
                </div>
            </div>
        );
    }

    return (
        <CopilotKitProvider
            publicApiKey={config.publicApiKey}
            runtimeUrl={config.cloudUrl}
            useSingleEndpoint={true}
            credentials="omit"
            headers={agentHeaders}
            agentId={config.agentId}
            messageFilter={normalizeMessages}
            onError={handleProviderError}
            openGenerativeUI={openGenerativeUiConfig}
            renderActivityMessages={activityRenderers}
        >
            <ClinicalContext />
            <OpenGenerativeUiRoutingContext />
            <PatientHealthIdContext healthId={screenPatientHealthId} />

            <ChatErrorBoundary mode={mode} hideHeader={hideHeader}>
                <LuveloChat
                    mode={mode}
                    agentId={config.agentId}
                    cloudError={cloudError}
                    clearCloudError={clearCloudError}
                    hideHeader={hideHeader}
                />
            </ChatErrorBoundary>

        </CopilotKitProvider>
    );
}
