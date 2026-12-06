"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useT } from "../lang";
import { bestMatch, fingerprint, learn, loadVoiceModel, VoiceTap, type Profile } from "./voices";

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
  start: (track?: MediaStreamTrack) => void;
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
/**
 * One sentence of captions. who: a person's number, "?" when no voice matched,
 * "…" while we're still working out who it was, null when voices aren't used.
 */
type Line = { id: number; text: string; who: number | "?" | "…" | null };

// Text sizes in px; the second one is the default. Saved per phone.
const SIZES = [32, 44, 60, 80, 104];
const SIZE_KEY = "readme-size";
const NAMES_KEY = "readme-names";
const KEEP = 300;
// One color per person, in the order of the names. All dark enough to read on white.
const COLORS = ["#000000", "#0047bb", "#b3001b", "#00703c", "#6a1b9a", "#a14a00", "#00727a", "#c2185b"];
const UNKNOWN = "#555555";
// Cosine similarity needed to put a name on a sentence, and to learn from it.
const MATCH = 0.25;
const LEARN = 0.45;
// Recognition reports a sentence a little after it started; look back this far,
// but never before the previous sentence ended.
const LEAD_MS = 2500;

export function Captions() {
  const t = useT().readme;
  const [lines, setLines] = useState<Line[]>([]);
  const [interim, setInterim] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [size, setSize] = useState(1);
  const [names, setNames] = useState<string[]>([""]);
  const [people, setPeople] = useState<string[]>([]); // names in use while listening
  const [enrolled, setEnrolled] = useState(0); // how many people have said their first sentence
  const [modelReady, setModelReady] = useState(false);
  const [renamed, setRenamed] = useState<Record<number, string>>({});

  const linesRef = useRef<Line[]>([]);
  const nextId = useRef(1);
  const recRef = useRef<Recognition | null>(null);
  const tapRef = useRef<VoiceTap | null>(null);
  const profilesRef = useRef<Profile[]>([]);
  const peopleRef = useRef<string[]>([]);
  const enrolledRef = useRef(0);
  const queueRef = useRef<Promise<void>>(Promise.resolve());
  const utterStartRef = useRef<number | null>(null);
  const lastEndRef = useRef(0);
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
    try {
      const list: unknown = JSON.parse(localStorage.getItem(NAMES_KEY) ?? "[]");
      if (Array.isArray(list) && list.length) setNames([...list.filter((n): n is string => typeof n === "string"), ""]);
    } catch {}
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

  const setWho = (id: number, who: Line["who"]) => {
    linesRef.current = linesRef.current.map((l) => (l.id === id ? { ...l, who } : l));
    setLines(linesRef.current);
  };

  /** Works out who said a sentence, one sentence at a time so the setup order holds. */
  const identify = (id: number, from: number, to: number) => {
    const tap = tapRef.current;
    if (!tap) return;
    const audio = tap.slice(from, to);
    queueRef.current = queueRef.current.then(async () => {
      let print: Float32Array | null = null;
      try {
        print = await fingerprint(audio);
      } catch (e) {
        console.error("voice model", e);
      }
      if (window.location.hash === "#debug") console.log("voice audio", id, audio.length / 16000, print ? "print" : "too short");
      // Setup: the next person on the list says their first sentence.
      if (enrolledRef.current < peopleRef.current.length) {
        const who = enrolledRef.current;
        setWho(id, who);
        if (print) {
          profilesRef.current = [...profilesRef.current, { id: who, embedding: print, count: 1 }];
          enrolledRef.current = who + 1;
          setEnrolled(enrolledRef.current);
        }
        return;
      }
      const match = print ? bestMatch(profilesRef.current, print) : null;
      if (window.location.hash === "#debug") console.log("voice", id, match);
      if (!print || !match || match.score < MATCH) return setWho(id, "?");
      setWho(id, match.id);
      if (match.score >= LEARN) {
        profilesRef.current = profilesRef.current.map((p) => (p.id === match.id ? learn(p, print) : p));
      }
    });
  };

  const addLine = (text: string) => {
    const clean = text.trim();
    const now = performance.now();
    const from = Math.max(lastEndRef.current, (utterStartRef.current ?? now) - LEAD_MS);
    utterStartRef.current = null;
    lastEndRef.current = now;
    if (!clean) return;
    const voices = peopleRef.current.length > 0 && tapRef.current;
    const line: Line = { id: nextId.current++, text: clean, who: voices ? "…" : null };
    linesRef.current = [...linesRef.current, line].slice(-KEEP);
    setLines(linesRef.current);
    if (voices) identify(line.id, from, now);
  };

  const stopTap = () => {
    tapRef.current?.stop();
    tapRef.current = null;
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
      utterStartRef.current ??= performance.now();
      let live = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        const text = res[0]?.transcript ?? "";
        if (res.isFinal) addLine(text);
        else live += text;
      }
      if (live) utterStartRef.current ??= performance.now();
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
        stopTap();
        letSleep();
      }
    };

    recRef.current = rec;
    try {
      // Share the microphone with the voice matcher where the browser allows it (Chrome).
      const track = tapRef.current?.track;
      if (track && track.readyState === "live") {
        try {
          rec.start(track);
        } catch {
          rec.start();
        }
      } else rec.start();
      setStatus("listening");
    } catch {
      wantRef.current = false;
      recRef.current = null;
      setStatus("failed");
      letSleep();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- addLine and stopTap only touch refs and setters
  }, []);

  useEffect(() => {
    listenRef.current = listen;
  }, [listen]);

  const start = async () => {
    wantRef.current = true;
    keepAwake();
    const list = names.map((n) => n.trim()).filter(Boolean);
    localStorage.setItem(NAMES_KEY, JSON.stringify(list));
    setNames([...list, ""]);
    // Every start begins a new setup: each person says a sentence, in the order of the names.
    peopleRef.current = list;
    setPeople(list);
    profilesRef.current = [];
    lastEndRef.current = performance.now();
    enrolledRef.current = 0;
    setEnrolled(0);
    setRenamed({});
    if (list.length) {
      setStatus("listening");
      const tap = new VoiceTap();
      try {
        await tap.start();
        tapRef.current = tap;
        loadVoiceModel().then(
          () => setModelReady(true),
          (e) => console.error("voice model", e),
        );
      } catch {
        // No second microphone stream (or no permission): captions without names.
        tap.stop();
        peopleRef.current = [];
        setPeople([]);
      }
      if (!wantRef.current) return stopTap();
    }
    listen();
  };

  const stop = () => {
    wantRef.current = false;
    setStatus("idle");
    recRef.current?.stop();
    if (!recRef.current) stopTap();
    letSleep();
  };

  const clear = () => {
    linesRef.current = [];
    setLines([]);
    setInterim("");
    interimRef.current = "";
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
      tapRef.current?.stop();
      letSleep();
    };
  }, []);

  const nameOf = (who: number) => renamed[who] ?? people[who] ?? `${t.person} ${who + 1}`;
  const colorOf = (who: Line["who"]) => (typeof who === "number" ? COLORS[who % COLORS.length] : who === null ? "#000000" : UNKNOWN);

  const rename = (who: number) => {
    const next = window.prompt(t.renamePrompt, nameOf(who))?.trim();
    if (next) setRenamed((r) => ({ ...r, [who]: next }));
  };

  const listening = status === "listening";
  const empty = lines.length === 0 && !interim;
  const message =
    status === "unsupported" ? t.unsupported : status === "denied" ? t.denied : status === "failed" ? t.failed : null;
  // During setup, ask each named person in turn to say something.
  const nextUp = listening && enrolled < people.length ? people[enrolled] : null;
  const loading = listening && people.length > 0 && !modelReady;

  const small = "flex h-11 min-w-11 items-center justify-center rounded-full border-2 px-3 text-base font-bold disabled:opacity-30";
  const light = `${small} border-black bg-white text-black`;

  return (
    <div className="fixed inset-0 bg-white text-black" style={{ colorScheme: "light" }}>
      <h1 className="sr-only">{t.title}</h1>
      <div
        ref={scrollRef}
        aria-live="polite"
        className="absolute inset-0 overflow-y-auto px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[calc(4.5rem+env(safe-area-inset-bottom))] font-semibold"
        style={{ fontSize: SIZES[size], lineHeight: 1.15, overflowWrap: "break-word" }}
      >
        {message ? (
          <p className="text-[0.6em] text-red-700">{message}</p>
        ) : empty && !listening ? (
          <div className="text-xl font-normal">
            <p className="text-[1.6em] leading-tight font-bold text-neutral-500">{t.hint}</p>
            <p className="mt-8 text-2xl font-bold">{t.whoTitle}</p>
            <p className="mt-1 text-neutral-600">{t.whoBody}</p>
            <div className="mt-3 flex flex-col gap-3">
              {names.map((n, i) => (
                <input
                  key={i}
                  value={n}
                  onChange={(e) => {
                    const next = [...names];
                    next[i] = e.target.value;
                    // Always one empty box at the end for the next person.
                    while (next.length > 1 && !next[next.length - 1].trim() && !next[next.length - 2].trim()) next.pop();
                    if (next[next.length - 1].trim()) next.push("");
                    setNames(next);
                  }}
                  placeholder={`${t.person} ${i + 1}`}
                  aria-label={`${t.person} ${i + 1}`}
                  autoComplete="off"
                  enterKeyHint="next"
                  className="h-14 rounded-xl border-2 px-4 text-2xl font-bold outline-none placeholder:text-neutral-400"
                  style={{ color: COLORS[i % COLORS.length], borderColor: n.trim() ? COLORS[i % COLORS.length] : "#d4d4d4" }}
                />
              ))}
            </div>
            <p className="mt-6 text-base text-neutral-500">{t.privacy}</p>
          </div>
        ) : (
          <>
            {lines.map((l, i) => {
              const who = l.who;
              const showName = typeof who === "number" && who !== lines[i - 1]?.who;
              return (
                <div key={l.id} className="mb-[0.3em]" style={{ color: colorOf(who) }}>
                  {showName && (
                    <button
                      type="button"
                      onClick={() => rename(who)}
                      className="mt-[0.2em] block text-[0.45em] leading-tight font-black tracking-wide uppercase underline decoration-2 underline-offset-4"
                    >
                      {nameOf(who)}
                    </button>
                  )}
                  <p>{l.text}</p>
                </div>
              );
            })}
            {interim && <p className="text-neutral-500">{interim}</p>}
            {(nextUp || (empty && listening)) && (
              <p className="text-[0.5em] text-neutral-500">
                {nextUp ? t.sayHello(nextUp) : t.listening}
                {loading && <span className="block text-[0.6em]">{t.loadingVoices}</span>}
              </p>
            )}
          </>
        )}
      </div>

      <div className="absolute right-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] flex items-center gap-2">
        {!empty && (
          <button type="button" onClick={clear} className={light}>
            {t.clear}
          </button>
        )}
        <button type="button" onClick={() => changeSize(-1)} disabled={size === 0} aria-label={t.smaller} className={light}>
          A−
        </button>
        <button type="button" onClick={() => changeSize(1)} disabled={size === SIZES.length - 1} aria-label={t.bigger} className={light}>
          A+
        </button>
        {listening ? (
          <button type="button" onClick={stop} className={`${small} gap-1.5 border-red-600 bg-red-600 text-white`}>
            <span aria-hidden className="size-2.5 animate-pulse rounded-full bg-white" />
            {t.stop}
          </button>
        ) : (
          <button
            type="button"
            onClick={start}
            disabled={status === "unsupported"}
            className={`${small} border-black bg-black text-white`}
          >
            🎤 {t.start}
          </button>
        )}
      </div>
    </div>
  );
}
