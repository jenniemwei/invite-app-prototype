"use client";
import { useEffect, useRef, useState } from "react";
import { Mic, Square, RotateCcw, Upload } from "lucide-react";
import type { ReplyVoice } from "@/lib/demo-rsvp";

export function ReplyVoiceEditor({
  value,
  onChange,
  onBusy,
}: {
  value: ReplyVoice;
  onChange: (value: ReplyVoice) => void;
  onBusy: (busy: boolean) => void;
}) {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState("");
  const recorder = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const active = useRef(true);
  const started = useRef(0);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
      if (recorder.current?.state === "recording") recorder.current.stop();
      stream.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);
  useEffect(() => {
    if (!recording) return;
    const timer = setInterval(() => {
      const elapsed = Math.min(
        60,
        Math.floor((Date.now() - started.current) / 1000),
      );
      setSeconds(elapsed);
      if (elapsed >= 60 && recorder.current?.state === "recording")
        recorder.current.stop();
    }, 250);
    return () => clearInterval(timer);
  }, [recording]);
  async function readAudio(blob: Blob, duration: number) {
    if (!blob.size)
      throw new Error("No audio was captured. Try recording again.");
    if (blob.size > 1_450_000)
      throw new Error("Choose a smaller audio file (under 1.4 MB).");
    const src = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () =>
        reject(new Error("This recording could not be read."));
      reader.readAsDataURL(blob);
    });
    if (active.current)
      onChange({ ...value, src, seconds: Math.min(60, duration) });
  }
  async function start() {
    setError("");
    onBusy(true);
    try {
      if (
        !navigator.mediaDevices?.getUserMedia ||
        typeof MediaRecorder === "undefined"
      )
        throw new Error(
          "Recording is unavailable here. You can upload an audio file.",
        );
      const media = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!active.current) {
        media.getTracks().forEach((track) => track.stop());
        return;
      }
      stream.current = media;
      const mimeType = [
        "audio/webm;codecs=opus",
        "audio/mp4",
        "audio/ogg;codecs=opus",
      ].find((type) => MediaRecorder.isTypeSupported(type));
      const next = new MediaRecorder(media, {
        ...(mimeType ? { mimeType } : {}),
        audioBitsPerSecond: 48000,
      });
      recorder.current = next;
      const chunks: Blob[] = [];
      next.ondataavailable = (event) => {
        if (event.data.size) chunks.push(event.data);
      };
      next.onerror = () => {
        media.getTracks().forEach((track) => track.stop());
        if (active.current) {
          setRecording(false);
          onBusy(false);
          setError("Recording stopped. Try again or upload audio.");
        }
      };
      next.onstop = async () => {
        media.getTracks().forEach((track) => track.stop());
        if (!active.current) return;
        setRecording(false);
        try {
          await readAudio(
            new Blob(chunks, { type: next.mimeType || "audio/webm" }),
            (Date.now() - started.current) / 1000,
          );
        } catch (e) {
          setError(
            e instanceof Error ? e.message : "Could not save this recording.",
          );
        } finally {
          if (active.current) onBusy(false);
        }
      };
      started.current = Date.now();
      setSeconds(0);
      setRecording(true);
      next.start();
    } catch (e) {
      stream.current?.getTracks().forEach((track) => track.stop());
      if (active.current) {
        onBusy(false);
        setError(
          e instanceof DOMException && e.name === "NotAllowedError"
            ? "Microphone access was declined. Allow access or upload audio."
            : e instanceof Error
              ? e.message
              : "Could not start recording.",
        );
      }
    }
  }
  return (
    <div className="rsvp-voice-editor">
      <h2>Voice note</h2>
      <button
        className="rsvp-record"
        type="button"
        aria-label={
          recording
            ? "Stop recording"
            : value.src
              ? "Record again"
              : "Start recording"
        }
        onClick={() => (recording ? recorder.current?.stop() : void start())}
      >
        {recording ? (
          <Square size={28} />
        ) : value.src ? (
          <RotateCcw size={28} />
        ) : (
          <Mic size={28} />
        )}
      </button>
      <p role="status">
        {recording
          ? `Recording · 0:${String(seconds).padStart(2, "0")}`
          : "Up to 60 seconds"}
      </p>
      {value.src && !recording && (
        <audio controls src={value.src} aria-label="Preview voice note" />
      )}
      <label className="rsvp-upload">
        <Upload size={20} />
        Upload audio
        <input
          aria-label="Upload audio"
          type="file"
          accept="audio/*"
          disabled={recording}
          onChange={async (event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (!file) return;
            setError("");
            onBusy(true);
            try {
              if (!file.type.startsWith("audio/"))
                throw new Error("Choose an audio file.");
              if (file.size > 1_450_000)
                throw new Error("Choose a smaller audio file (under 1.4 MB).");
              const url = URL.createObjectURL(file);
              const duration = await new Promise<number>((resolve, reject) => {
                const audio = new Audio();
                const timer = setTimeout(() => {
                  URL.revokeObjectURL(url);
                  reject(new Error("This audio could not be opened."));
                }, 5000);
                audio.onloadedmetadata = () => {
                  clearTimeout(timer);
                  URL.revokeObjectURL(url);
                  if (Number.isFinite(audio.duration) && audio.duration <= 60)
                    resolve(audio.duration);
                  else
                    reject(new Error("Choose an audio clip up to 60 seconds."));
                };
                audio.onerror = () => {
                  clearTimeout(timer);
                  URL.revokeObjectURL(url);
                  reject(new Error("This audio format could not be opened."));
                };
                audio.src = url;
              });
              await readAudio(file, duration);
            } catch (e) {
              if (active.current)
                setError(
                  e instanceof Error ? e.message : "Could not read this audio.",
                );
            } finally {
              if (active.current) onBusy(false);
            }
          }}
        />
      </label>
      {error && (
        <p role="alert" className="fc-error">
          {error}
        </p>
      )}
    </div>
  );
}
