"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useT } from "../lang";

/* The Web Speech API isn't in TypeScript's DOM types yet; this is the part we use. */
type Alternative = { transcript: string };
type Result = { isFinal: boolean; length: number; [i: number]: Alternative };
type ResultEvent = { resultIndex: number; results: { length: number; [i: number]: Result } };
type ErrorEvent = { error: string };
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: ResultEvent) => void) | null;
  onerror: ((e: ErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};
type RecognitionCtor = new () => Recognition;

function recognitionCtor(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

type Status = "idle" | "listening" | "unsupported" | "denied" | "failed";

// Text sizes in px; the second one is the default. Saved per phone.
const SIZES = [32, 44, 60, 80, 104];
const SIZE_KEY = "readme-size";
const KEEP_LINES = 300;

export function Captions() {
  const t = useT().readme;
  const [lines, setLines] = useState<string[]>([]);
  const [interim, setInterim] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [size, setSize] = useState(1);

  const recRef = useRef<Recognition | null>(null);
  const wantRef = useRef(false); // true while the person wants us listening
  const interimRef = useRef("");
  const langRef = useRef("nl-BE");
  const wakeRef = useRef<{ release: () => Promise<void> } | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const listenRef = useRef<() => void>(() => {});

  useEffect(() => {
    const stored = localStorage.getItem(SIZE_KEY);
    const saved = stored === null ? NaN : Number(stored);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read once from this phone's storage
    if (Number.isInteger(saved) && saved >= 0 && saved < SIZES.length) setSize(saved);
    if (!recognitionCtor()) setStatus("unsupported");
  }, []);

  const changeSize = (step: number) => {
    setSize((s) => {
      const next = Math.min(SIZES.length - 1, Math.max(0, s + step));
      localStorage.setItem(SIZE_KEY, String(next));
      return next;
    });
  };

  // Keep the newest words in view.
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lines, interim, size]);

  const addLine = (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    setLines((prev) => [...prev, clean].slice(-KEEP_LINES));
  };

  const keepAwake = async () => {
    try {
      const nav = navigator as unknown as { wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> } };
      if (nav.wakeLock && !wakeRef.current) {
        const lock = await nav.wakeLock.request("screen");
        wakeRef.current = lock;
      }
    } catch {
      // Not allowed (battery saver, older phone): the page still works.
    }
  };

  const letSleep = () => {
    wakeRef.current?.release().catch(() => {});
    wakeRef.current = null;
  };

  const listen = useCallback(() => {
    const Ctor = recognitionCtor();
    if (!Ctor) return setStatus("unsupported");

    const rec = new Ctor();
    rec.lang = langRef.current;
    // Chrome on Android repeats words in continuous mode, so there we listen
    // one sentence at a time and start again right away.
    rec.continuous = !/android/i.test(navigator.userAgent);
    rec.interimResults = true;

    rec.onresult = (e) => {
      let live = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        const text = res[0]?.transcript ?? "";
        if (res.isFinal) addLine(text);
        else live += text;
      }
      interimRef.current = live;
      setInterim(live);
    };

    rec.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") {
        wantRef.current = false;
        setStatus("denied");
      } else if (e.error === "language-not-supported" && langRef.current !== "nl-NL") {
        langRef.current = "nl-NL"; // onend starts again in Dutch from the Netherlands
      }
      // "no-speech", "aborted", "network": onend tries again while we still want to listen.
    };

    rec.onend = () => {
      // Safari sometimes stops without marking the last words final: keep them.
      if (interimRef.current) addLine(interimRef.current);
      interimRef.current = "";
      setInterim("");
      if (recRef.current !== rec) return;
      if (wantRef.current) {
        setTimeout(() => {
          if (wantRef.current && recRef.current === rec) listenRef.current();
        }, 150);
      } else {
        recRef.current = null;
        letSleep();
      }
    };

    recRef.current = rec;
    try {
      rec.start();
      setStatus("listening");
    } catch {
      wantRef.current = false;
      recRef.current = null;
      setStatus("failed");
      letSleep();
    }
  }, []);

  useEffect(() => {
    listenRef.current = listen;
  }, [listen]);

  const start = () => {
    wantRef.current = true;
    keepAwake();
    listen();
  };

  const stop = () => {
    wantRef.current = false;
    setStatus("idle");
    recRef.current?.stop();
    letSleep();
  };

  // The screen lock is dropped when the page is hidden; take it again on return.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible" && wantRef.current) {
        wakeRef.current = null;
        keepAwake();
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      wantRef.current = false;
      recRef.current?.abort();
      letSleep();
    };
  }, []);

  const listening = status === "listening";
  const empty = lines.length === 0 && !interim;
  const message =
    status === "unsupported" ? t.unsupported : status === "denied" ? t.denied : status === "failed" ? t.failed : null;

  return (
    <div className="fixed inset-0 flex flex-col bg-white text-black" style={{ colorScheme: "light" }}>
      <div className="flex items-center justify-between gap-2 border-b-2 border-black px-4 py-2 pt-[max(0.5rem,env(safe-area-inset-top))]">
        <h1 className="flex items-center gap-2 text-lg font-bold">
          {listening && <span aria-hidden className="size-3 animate-pulse rounded-full bg-red-600" />}
          {listening ? t.listening : t.title}
        </h1>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => changeSize(-1)}
            disabled={size === 0}
            aria-label={t.smaller}
            className="h-12 w-14 rounded-xl border-2 border-black text-lg font-bold disabled:opacity-30"
          >
            A−
          </button>
          <button
            type="button"
            onClick={() => changeSize(1)}
            disabled={size === SIZES.length - 1}
            aria-label={t.bigger}
            className="h-12 w-14 rounded-xl border-2 border-black text-2xl font-bold disabled:opacity-30"
          >
            A+
          </button>
        </div>
      </div>

      <div
        ref={scrollRef}
        aria-live="polite"
        className="flex-1 overflow-y-auto px-5 py-4 font-semibold"
        style={{ fontSize: SIZES[size], lineHeight: 1.2, overflowWrap: "break-word" }}
      >
        {message ? (
          <p className="text-[0.6em] text-red-700">{message}</p>
        ) : empty ? (
          <>
            <p className="text-[0.6em] text-neutral-500">{t.hint}</p>
            <p className="mt-6 text-base font-normal text-neutral-500">{t.privacy}</p>
          </>
        ) : (
          <>
            {lines.map((line, i) => (
              <p key={i} className="mb-[0.4em]">
                {line}
              </p>
            ))}
            {interim && <p className="text-neutral-600">{interim}</p>}
          </>
        )}
      </div>

      <div className="flex gap-3 border-t-2 border-black px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        {listening ? (
          <button
            type="button"
            onClick={stop}
            className="h-20 flex-1 rounded-2xl bg-red-600 text-3xl font-black text-white active:bg-red-700"
          >
            ■ {t.stop}
          </button>
        ) : (
          <button
            type="button"
            onClick={start}
            disabled={status === "unsupported"}
            className="h-20 flex-1 rounded-2xl bg-black text-3xl font-black text-white active:bg-neutral-800 disabled:opacity-30"
          >
            🎤 {t.start}
          </button>
        )}
        {!empty && (
          <button
            type="button"
            onClick={() => {
              setLines([]);
              setInterim("");
              interimRef.current = "";
            }}
            className="h-20 rounded-2xl border-2 border-black px-4 text-xl font-bold"
          >
            {t.clear}
          </button>
        )}
      </div>
    </div>
  );
}
