import {
    Component,
    createContext,
    useContext,
    useState,
    useRef,
    useEffect,
    useCallback,
    useMemo,
    useSyncExternalStore,
    type ComponentProps,
    type ReactNode,
} from "react";
import { EventType } from "@ag-ui/core";
import {
    CopilotKitProvider,
    CopilotChat,
    CopilotChatInput,
    CopilotChatView,
    CopilotChatMessageView,
    CopilotChatAttachmentQueue,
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
import { luveloA2uiCatalog } from "./a2ui/catalog";
import A2UISkeleton from "./a2ui/A2UISkeleton";
import A2UIMessage, { readA2UIEnvelope, type A2UIEnvelope } from "./a2ui/A2UIMessage";
import { looksLikeA2UIEnvelope, readA2UIFallbackText } from "./a2ui/envelope";
import ClinicalContext from "./ClinicalContext";
import { useClinicalContext } from "./useClinicalContext";
import PatientContextCard from "./components/PatientContextCard";
import WelcomeScreen from "./components/WelcomeScreen";
import SpeechToTextButton from "./components/SpeechToTextButton";
import MedicalQuestionResults from "./components/MedicalQuestionResults";
import FollowUpQuestions from "./components/FollowUpQuestions";
import DiagnosisResults from "./components/DiagnosisResults";
import AgentActivityPanel from "./components/AgentActivityPanel";
import { createAgentActivityTracker, type AgentActivity } from "./agentActivity";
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
    cancelActivity: () => void;
}

const ChatInputBridgeContext = createContext<ChatInputBridge | null>(null);
const AgentActivitiesContext = createContext<readonly AgentActivity[]>([]);

function AgentActivityProvider({ tracker, children }: {
    tracker: ReturnType<typeof createAgentActivityTracker>;
    children: ReactNode;
}) {
    const activities = useSyncExternalStore(tracker.subscribe, tracker.getSnapshot);
    return <AgentActivitiesContext.Provider value={activities}>{children}</AgentActivitiesContext.Provider>;
}

function LatestAgentActivity() {
    const activity = useContext(AgentActivitiesContext).at(-1);
    return activity ? <AgentActivityPanel key={activity.id} activity={activity} /> : null;
}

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
                onStop={props.onStop && (() => {
                    bridge?.cancelActivity();
                    props.onStop?.();
                })}
                onSubmitMessage={onSubmitProp && (async (...args) => {
                    if (bridge && !bridge.canEdit()) return;
                    if (!controlled) changeRef.current("");
                    if (!bridge) {
                        await onSubmitProp(...args);
                        return;
                    }
                    await bridge.submitUserMessage(async () => {
                        await onSubmitProp(...args);
                    });
                })}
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
    const activities = useContext(AgentActivitiesContext);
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
        | { kind: "a2ui"; key: string; envelope: A2UIEnvelope }
        | { kind: "a2ui-loading"; key: string }
        | { kind: "activity"; key: string; activity: AgentActivity }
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
    const activityByUser = new Map(activities.map(activity => [activity.userMessageId, activity]));
    const placedActivities = new Set<number>();
    const placeActivity = (activity: AgentActivity) => {
        flush();
        placedActivities.add(activity.id);
        rows.push({ kind: "activity", key: `activity-${activity.id}`, activity });
    };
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
            } else if (refine) {
                const answers = refine[1].split("Additional Clinical Information:").pop() || "";
                flush();
                rows.push({ kind: "answers", key: message.id, content: answers.trim() });
            } else {
                pending.push(message);
            }
            const activity = activityByUser.get(currentUserId);
            if (activity) placeActivity(activity);
            return;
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

        const envelope = isLocalReply ? null : readA2UIEnvelope(message.content);
        if (envelope) {
            flush();
            rows.push({ kind: "a2ui", key: message.id, envelope });
            return;
        }
        // A broken or unsupported A2UI reply: show its plain-text fallback, never raw JSON.
        // While the reply is still streaming, show a skeleton instead of partial JSON.
        if (!isLocalReply && message.role === "assistant" && looksLikeA2UIEnvelope(message.content)) {
            flush();
            if (isRunning && index === messages.length - 1) {
                rows.push({ kind: "a2ui-loading", key: message.id });
            } else {
                pending.push({ ...message, content: readA2UIFallbackText(message.content) });
            }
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
    const newestActivity = activities.at(-1);
    if (newestActivity && !placedActivities.has(newestActivity.id)) placeActivity(newestActivity);

    // Track only responses actually rendered in the main transcript.
    // Hidden hypothesis requests and tool acknowledgements do not trigger this.
    let latestResponseId: string | undefined;
    for (const row of rows) {
        if (row.kind === "diagnosis" || row.kind === "medical" || row.kind === "followup" || row.kind === "a2ui") {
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
                        {row.kind === "activity" ? (
                            <AgentActivityPanel activity={row.activity} />
                        ) : row.kind === "diagnosis" ? (
                            <DiagnosisResults content={row.content} originalDescription={row.originalDescription} onSubmitClinical={submitClinical} onHypothesisRequest={requestHypothesis} />
                        ) : row.kind === "medical" ? (
                            <MedicalQuestionResults content={row.content} />
                        ) : row.kind === "answers" ? (
                            <FollowUpAnswersBubble content={row.content} />
                        ) : row.kind === "a2ui" ? (
                            <A2UIMessage envelope={row.envelope} />
                        ) : row.kind === "a2ui-loading" ? (
                            <A2UISkeleton />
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

function LuveloChat({
    mode = "embedded",
    agentId = AGENT_ID,
    screenPatientHealthId,
    cloudError,
    clearCloudError,
    hideHeader = false,
}: {
    mode?: "embedded" | "floating";
    agentId?: string;
    screenPatientHealthId: string;
    cloudError: string;
    clearCloudError: () => void;
    hideHeader?: boolean;
}) {
    const isEmbedded = mode === "embedded";
    const { context, patient, hasPatientContext } = useClinicalContext();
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
    const activityScope = JSON.stringify([context.contextScope, screenPatientHealthId, context.patientHealthId, patient?.patientId, patient?.visitId]);
    const [activitySession, setActivitySession] = useState(() => ({
        agent, scope: activityScope, tracker: createAgentActivityTracker(),
    }));
    if (activitySession.agent !== agent || activitySession.scope !== activityScope) {
        setActivitySession({ agent, scope: activityScope, tracker: createAgentActivityTracker() });
    }
    const activityTracker = activitySession.tracker;

    useEffect(() => {
        if (!import.meta.env.DEV) {
            const subscription = agent.subscribe(activityTracker.subscriber);
            return () => subscription.unsubscribe();
        }

        const knownTypes = new Set<string>(Object.values(EventType));
        const runs = new Map<string, { number: number; startedAt: number }>();
        let nextRunNumber = 0;
        const subscription = agent.subscribe({
            ...activityTracker.subscriber,
            onEvent(params) {
                activityTracker.subscriber.onEvent?.(params);
                const { event, input } = params;
                const { type } = event;
                if (!knownTypes.has(type)) return;

                const now = performance.now();
                let run = runs.get(input.runId);
                if (!run) {
                    run = { number: ++nextRunNumber, startedAt: now };
                    runs.set(input.runId, run);
                }

                let category = "other";
                if (type.startsWith("RUN_")) category = "run";
                else if (type.startsWith("TOOL_CALL_")) category = "tool";
                else if (type.startsWith("STEP_")) category = "step";
                else if (type.startsWith("ACTIVITY_")) category = "activity";
                else if (type.startsWith("TEXT_MESSAGE_") || type === EventType.MESSAGES_SNAPSHOT) category = "response";
                else if (type.startsWith("REASONING_")) category = "reasoning";

                // Log only protocol types and local timing/correlation, never payloads or IDs.
                console.info("[Luvelo AG-UI]", {
                    category,
                    type,
                    run: run.number,
                    elapsedMs: Math.round(now - run.startedAt),
                });
            },
            onRunFinalized(params) {
                activityTracker.subscriber.onRunFinalized?.(params);
                runs.delete(params.input.runId);
            },
        });

        return () => subscription.unsubscribe();
    }, [agent, activityTracker]);

    const trackActivity = useCallback(async (submit: () => void | Promise<void>) => {
        const latestUserId = () => agent.messages.findLast(message => message.role === "user")?.id;
        const id = activityTracker.begin(latestUserId());
        let outcome: "cancelled" | "failed" | undefined;
        try {
            await submit();
        } catch (error) {
            outcome = classifyTransportError(error).isAbort ? "cancelled" : "failed";
            throw error;
        } finally {
            activityTracker.finish(id, latestUserId(), outcome);
        }
    }, [agent, activityTracker]);

    const submitClinical = useCallback(async (content: string) => {
        if (processingRef.current || submittingRef.current || agent.isRunning) {
            throw new Error("Another request is in progress.");
        }
        submittingRef.current = true;
        try {
            await trackActivity(async () => {
                agent.addMessage({ id: crypto.randomUUID(), role: "user", content });
                await copilotkit.runAgent({ agent });
            });
        } finally {
            submittingRef.current = false;
        }
    }, [agent, copilotkit, trackActivity]);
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
        const selectSuggestion: ChatViewProps["onSelectSuggestion"] = props.onSelectSuggestion && (async (...args) => {
            if (processingRef.current || submittingRef.current || agent.isRunning) return;
            submittingRef.current = true;
            clearCloudError();
            try {
                await trackActivity(() => props.onSelectSuggestion?.(...args));
            } finally {
                submittingRef.current = false;
            }
        });
        if (messages.length === 0) {
            return <CopilotChatView {...props} onSelectSuggestion={selectSuggestion} />;
        }
        return (
            <CopilotChatView {...props} onSelectSuggestion={selectSuggestion}>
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
    }, [agent, clearCloudError, trackActivity, submitClinical, requestHypothesis]);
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
                await trackActivity(runSubmit);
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
        [clearCloudError, addAssistantMessage, trackActivity]
    );
    const chatInputBridge = useMemo<ChatInputBridge>(
        () => ({
            isBusy: isProcessing || quickActionRunning,
            canEdit,
            registerWelcomeControls,
            submitUserMessage,
            cancelActivity: activityTracker.requestCancellation,
        }),
        [isProcessing, quickActionRunning, canEdit, registerWelcomeControls, submitUserMessage, activityTracker]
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
            {!isEmbedded && !isOpen && (
                <button type="button" className="luvelo-launcher" onClick={() => setIsOpen(true)} aria-label="Open Luvelo AI">
                    L
                </button>
            )}
            <div
                className={`luvelo-panel ${isEmbedded || isOpen ? "luvelo-open" : "luvelo-closed"}${isExpanded ? " luvelo-expanded" : ""}`}
                aria-hidden={!isEmbedded && !isOpen}
            >
                {!hideHeader && (
                    <header className="luvelo-header">
                        <div className="luvelo-avatar">
                            <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M6 3v2M10 3v2" />
                                <path d="M4 5h8v4a4 4 0 0 1-8 0V5Z" />
                                <path d="M8 13v3a5 5 0 0 0 10 0v-3" />
                                <circle cx="18" cy="10" r="3" />
                            </svg>
                        </div>
                        <div className="luvelo-brand">
                            <div className="luvelo-title">Luvelo AI</div>
                            <div className="luvelo-subtitle">
                                <span className="luvelo-status" aria-hidden="true" />
                                Clinical Assistant
                            </div>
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
                            <button type="button" className="luvelo-collapse" onClick={() => { setIsOpen(false); setIsExpanded(false); }} aria-label="Minimize chatbot">
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="m6 9 6 6 6-6" />
                                </svg>
                            </button>
                        )}
                    </header>
                )}
                {patientDrawerVisible && patient && (
                    <PatientContextCard patient={patient} onClose={() => setDrawerPatientKey(null)} />
                )}
                <main className="luvelo-chat-body" style={patientDrawerVisible ? { display: "none" } : undefined}>
                    <AgentActivityProvider tracker={activityTracker}>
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
                        labels={{ chatInputPlaceholder: "Ask Luvelo AI anything..." }}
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
                                <LatestAgentActivity />
                                {suggestionView}
                                {input}
                            </WelcomeScreen>
                        )}
                    />
                    </SpeechVisibilityContext.Provider>
                    </AttachmentProgressContext.Provider>
                    </ChatInputBridgeContext.Provider>
                    </ChatErrorContext.Provider>
                    </AgentActivityProvider>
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
    const { context: applicationContext } = useClinicalContext();
    const buildOutgoingPrefix = useCallback(() => {
        // The agent only reads the message text, so the screen context must
        // travel inside it. Always send [APPLICATION_CONTEXT]; add the patient
        // block whenever a Health ID is known (mount arg, setHealthId or setContext).
        const ctx = applicationContext as unknown as Record<string, unknown>;
        const healthId =
            screenPatientHealthId ||
            String(ctx?.patientHealthId ?? "").trim();
        const appBlock =
            "[APPLICATION_CONTEXT]" +
            JSON.stringify({
                source: ctx?.source ?? "OutSystems",
                application: ctx?.application ?? "",
                screen: ctx?.screen ?? "",
                screenTitle: ctx?.screenTitle ?? "",
                activeTab: ctx?.activeTab ?? "",
                PatientHealthId: healthId || null,
                data: ctx?.data ?? {},
            }) +
            "[/APPLICATION_CONTEXT]\n";
        const patientBlock = healthId
            ? "[SCREEN_PATIENT_CONTEXT]" + JSON.stringify({ PatientHealthId: healthId }) + "[/SCREEN_PATIENT_CONTEXT]\n"
            : "";
        return appBlock + patientBlock + "\n";
    }, [screenPatientHealthId, applicationContext]);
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
    const a2uiConfig = useMemo(
        () => ({ catalog: luveloA2uiCatalog, includeSchema: true, loadingComponent: A2UISkeleton }),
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
            a2ui={a2uiConfig}
        >
            <ClinicalContext />
            <PatientHealthIdContext healthId={screenPatientHealthId} />

            <ChatErrorBoundary mode={mode} hideHeader={hideHeader}>
                <LuveloChat
                    mode={mode}
                    agentId={config.agentId}
                    screenPatientHealthId={screenPatientHealthId}
                    cloudError={cloudError}
                    clearCloudError={clearCloudError}
                    hideHeader={hideHeader}
                />
            </ChatErrorBoundary>

        </CopilotKitProvider>
    );
}
