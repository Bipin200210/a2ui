import { useEffect, useRef, useState } from "react";

type RecordingStatus = "idle" | "recording";

export function useSpeechToText() {
    const [status, setStatus] =
        useState<RecordingStatus>("idle");

    const [error, setError] = useState("");

    const mediaRecorderRef =
        useRef<MediaRecorder | null>(null);

    const streamRef =
        useRef<MediaStream | null>(null);

    const audioChunksRef =
        useRef<Blob[]>([]);

    const busyRef = useRef(false);

    const mountedRef = useRef(true);


    // Release microphone

    function releaseMicrophone() {

        streamRef.current
            ?.getTracks()
            .forEach(track => track.stop());

        streamRef.current = null;

    }


    // Select supported audio format

    function getSupportedMimeType(): string {

        const formats = [
            "audio/webm;codecs=opus",
            "audio/webm",
            "audio/mp4"
        ];

        return formats.find(format =>
            MediaRecorder.isTypeSupported(format)
        ) || "";

    }


    function reportTranscriptionUnavailable(audioBlob: Blob) {
        audioChunksRef.current = [];
        busyRef.current = false;
        if (!mountedRef.current) return;
        setStatus("idle");
        setError(
            audioBlob.size > 0
                ? "Voice transcription is unavailable in cloud-only mode. Please type your message instead."
                : "No audio was recorded."
        );
    }


    // Start microphone recording

    async function startRecording() {

        if (busyRef.current) {
            return;
        }

        busyRef.current = true;

        setError("");

        try {

            if (
                !navigator.mediaDevices?.getUserMedia ||
                typeof MediaRecorder === "undefined"
            ) {

                throw new Error(
                    "Microphone recording is not supported."
                );

            }

            const stream =
                await navigator.mediaDevices.getUserMedia({
                    audio: true
                });

            if (!mountedRef.current) {

                stream.getTracks()
                    .forEach(track => track.stop());

                busyRef.current = false;

                return;

            }

            streamRef.current = stream;

            audioChunksRef.current = [];

            const mimeType = getSupportedMimeType();

            if (!mimeType) {
                throw new Error(
                    "No supported audio format is available."
                );
            }

            const recorder = new MediaRecorder(
                stream,
                { mimeType }
            );

            mediaRecorderRef.current = recorder;


            // Collect recorded audio

            recorder.ondataavailable = event => {

                if (event.data.size > 0) {

                    audioChunksRef.current.push(
                        event.data
                    );

                }

            };


            // Recording stopped

            recorder.onstop = () => {

                const audioBlob = new Blob(
                    audioChunksRef.current,
                    {
                        type: recorder.mimeType
                    }
                );

                releaseMicrophone();

                mediaRecorderRef.current = null;

                if (mountedRef.current) {

                    reportTranscriptionUnavailable(audioBlob);

                }

            };


            // Recording error

            recorder.onerror = () => {

                recorder.onstop = null;

                releaseMicrophone();

                mediaRecorderRef.current = null;

                audioChunksRef.current = [];

                busyRef.current = false;

                if (mountedRef.current) {

                    setError("Audio recording failed.");

                    setStatus("idle");

                }

            };

            recorder.start();

            setStatus("recording");

        } catch (err) {

            releaseMicrophone();

            busyRef.current = false;

            if (mountedRef.current) {

                setError(
                    err instanceof Error
                        ? err.message
                        : "Unable to access microphone."
                );

                setStatus("idle");

            }

        }

    }


    // Stop recording

    function stopRecording() {

        const recorder = mediaRecorderRef.current;

        if (
            recorder &&
            recorder.state === "recording"
        ) {

            recorder.stop();

        }

    }


    // Cleanup when component is removed

    useEffect(() => {

        mountedRef.current = true;

        return () => {

            mountedRef.current = false;

            const recorder = mediaRecorderRef.current;

            if (recorder) {

                recorder.onstop = null;

                recorder.ondataavailable = null;

                recorder.onerror = null;

                if (recorder.state !== "inactive") {

                    recorder.stop();

                }

            }

            releaseMicrophone();

            audioChunksRef.current = [];

            busyRef.current = false;

        };

    }, []);


    return {

        status,

        error,

        isRecording: status === "recording",

        startRecording,

        stopRecording

    };

}