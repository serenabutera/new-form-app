import React, { useState, useMemo, useRef } from "react";

// =====================================================================
// FORM — daily-life tracker (prototype v5)
// + Journals tab (browse all entries by date)
// + Summary tab with sub-tabs: Habits / Weight / Symptoms / Mood
// + Weight day-to-day deltas & trend · Symptom frequency summary
// + Vocabulary word of the day (bundled real list)
// + Horoscopes bundled per zodiac sign (offline, labeled)
// + Expanded font set (serif + script, per uploaded reference)
// Photo-to-theme kept; will be wired to user-supplied images.
// In-memory state. Fully self-contained — no external integrations.
// =====================================================================

const MONO = "'SF Mono','Roboto Mono',ui-monospace,Menlo,monospace";
const FONTS = {
  System: "ui-sans-serif,-apple-system,'Helvetica Neue',Arial,sans-serif",
  Gatehouse: "'Hoefler Text','Playfair Display',Georgia,serif",
  Hearthside: "'Iowan Old Style','Palatino Linotype',Palatino,serif",
  Renewable: "Georgia,'Times New Roman',serif",
  Cairngorm: "'Optima','Gill Sans','Avenir',sans-serif",
  Baskerville: "Baskerville,'Baskerville Old Face',Georgia,serif",
  Didot: "Didot,'Bodoni MT','Times New Roman',serif",
};

const todayKey = () => new Date().toISOString().slice(0, 10);
const fmtDay = (k) => new Date(k + "T00:00").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
const fmtLong = (k) => new Date(k + "T00:00").toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
const monthName = (d) => d.toLocaleDateString("en-US", { month: "long", year: "numeric" });
const addDays = (date, n) => { const d = new Date(date); d.setDate(d.getDate() + n); return d; };
const keyOf = (d) => d.toISOString().slice(0, 10);

// Lightweight hash so the PIN is never stored as plain text.
// (A privacy gate, not encryption — see Settings note.)
const hashPin = (pin) => {
  let h = 5381;
  const salt = "form-pin-v1";
  const str = salt + pin;
  for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) >>> 0;
  return String(h);
};


// Palettes sampled from the user's own wallpaper references.
const VIVID_THEMES = {
  Solstice: ["#7a93d6", "#f0a85e", "#e8503a"],   // cornflower → coral → red-orange sun
  Tidewater: ["#c0461f", "#8fb89a", "#efe6cf"],   // rust → teal-green → cream waves
  Ember: ["#c0391c", "#e8632a", "#f59c4a"],       // deep red-orange → orange → tangerine
  Foliage: ["#3d5a26", "#9cb83f", "#d6e0c2"],     // forest green → lime → sage-white
  Blush: ["#9db8d8", "#f2a3ab", "#cdb8d0"],       // powder blue → soft pink
  Sienna: ["#7a4a2e", "#a9966a", "#e0cdac"],      // deep brown → tan → cream
};
const NEUTRAL = ["#111111", "#555555", "#999999"];

const ZODIAC = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
// Bundled offline horoscopes (one per sign) — labeled as bundled content in-app.
const HOROSCOPES = {
  Aries: "Your drive is high today — channel it into one task you've been avoiding rather than scattering across five.",
  Taurus: "Comfort calls, but a small change in routine will pay off. Trust steady effort over speed.",
  Gemini: "Conversations open doors today. Write down the idea that arrives mid-sentence.",
  Cancer: "Protect your energy. Saying no to one thing makes room for what actually restores you.",
  Leo: "Visibility favors you, but quiet consistency is what builds the thing you're proud of.",
  Virgo: "Let 'good enough' be enough on one task today. Precision elsewhere will thank you.",
  Libra: "Balance comes from choosing, not avoiding. Make the small decision you've been postponing.",
  Scorpio: "Intensity is a tool today. Focus it on a single goal and momentum follows.",
  Sagittarius: "A craving for novelty is real — feed it with learning, not distraction.",
  Capricorn: "Your patience is an advantage. One disciplined hour outweighs a frantic afternoon.",
  Aquarius: "An unconventional approach solves a stuck problem. Trust the odd idea.",
  Pisces: "Feelings run deep today; journaling will turn the fog into something usable.",
};
const QUOTES = [
  "Discipline is choosing between what you want now and what you want most.",
  "You do not rise to the level of your goals. You fall to the level of your systems.",
  "Small habits don't add up. They compound.",
  "The mood follows the action more often than the action follows the mood.",
];
// Bundled real vocabulary list (word · part of speech · definition)
const VOCAB = [
  { w: "Sonder", p: "n.", d: "the realization that each passerby is living a life as vivid and complex as your own." },
  { w: "Ephemeral", p: "adj.", d: "lasting for a very short time; fleeting." },
  { w: "Petrichor", p: "n.", d: "the pleasant earthy smell after rain falls on dry ground." },
  { w: "Sanguine", p: "adj.", d: "optimistic or positive, especially in a difficult situation." },
  { w: "Halcyon", p: "adj.", d: "denoting a period that is idyllically happy and peaceful." },
  { w: "Equanimity", p: "n.", d: "calmness and composure, especially in a difficult situation." },
  { w: "Lucid", p: "adj.", d: "expressed clearly; easy to understand." },
  { w: "Verdant", p: "adj.", d: "green with growing plants; lush." },
  { w: "Quotidian", p: "adj.", d: "of or occurring every day; ordinary." },
  { w: "Limerence", p: "n.", d: "the state of being infatuated or obsessed with another person." },
  { w: "Susurrus", p: "n.", d: "a soft murmuring or rustling sound." },
  { w: "Alacrity", p: "n.", d: "brisk and cheerful readiness." },
  { w: "Nascent", p: "adj.", d: "just coming into existence and beginning to show potential." },
  { w: "Diaphanous", p: "adj.", d: "light, delicate, and translucent." },
];
const SYMPTOMS = ["Cramps", "Headache", "Bloating", "Fatigue", "Nausea", "Tender", "Acne", "Cravings", "Mood swings", "Back pain"];

const SEED_CATS = [
  { id: "selfcare", label: "Self-care" },
  { id: "school", label: "School / Study" },
  { id: "health", label: "Health" },
  { id: "music", label: "Music" },
];
const SEED_HABITS = [
  { id: 1, name: "Shower", cat: "selfcare", points: 3 },
  { id: 2, name: "Straighten hair", cat: "selfcare", points: 2 },
  { id: 3, name: "Gym", cat: "health", points: 5 },
  { id: 4, name: "Study 1 hour", cat: "school", points: 4 },
  { id: 5, name: "Drink water", cat: "health", points: 1 },
  { id: 6, name: "Focus playlist", cat: "music", points: 1 },
];
const SEED_REWARDS = [
  { id: 1, name: "Boba tea", cost: 15 },
  { id: 2, name: "Movie night", cost: 30 },
  { id: 3, name: "New book", cost: 50 },
];
const SAMPLE_JOURNALS = [
  "Felt scattered this morning but the gym reset me. Got through two chapters after.",
  "Rough sleep. Kept the streak alive on water and shower at least.",
  "Good day — finally finished the essay draft. Treated myself to boba.",
];

const blankDay = () => ({ done: {}, mood: null, journal: "", symptoms: [], weight: "", period: false });

function seedHistory(habits) {
  const days = {};
  const today = new Date();
  let w = 142;
  for (let i = 1; i <= 25; i++) {
    const d = addDays(today, -i); const k = keyOf(d);
    const done = {};
    habits.forEach((h) => { if (Math.random() > 0.45) done[h.id] = true; });
    w += (Math.random() - 0.5) * 0.8;
    days[k] = {
      done, mood: 1 + Math.floor(Math.random() * 5),
      journal: i % 4 === 0 ? SAMPLE_JOURNALS[(i / 4) % SAMPLE_JOURNALS.length | 0] : "",
      symptoms: Math.random() > 0.6 ? [SYMPTOMS[Math.floor(Math.random() * SYMPTOMS.length)]] : [],
      weight: w.toFixed(1), period: i % 28 < 5,
    };
  }
  return days;
}

// Persisted state: saves to the device's localStorage so data survives reloads.
// Falls back to plain in-memory state where storage is unavailable (e.g. preview).
function storageAvailable() {
  try {
    const k = "__form_test__";
    window.localStorage.setItem(k, "1");
    window.localStorage.removeItem(k);
    return true;
  } catch (e) { return false; }
}
const HAS_STORAGE = typeof window !== "undefined" && storageAvailable();

function usePersistedState(key, initial) {
  const [value, setValue] = useState(() => {
    if (!HAS_STORAGE) return typeof initial === "function" ? initial() : initial;
    try {
      const stored = window.localStorage.getItem(key);
      if (stored !== null) return JSON.parse(stored);
    } catch (e) {}
    return typeof initial === "function" ? initial() : initial;
  });
  React.useEffect(() => {
    if (!HAS_STORAGE) return;
    try { window.localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
  }, [key, value]);
  return [value, setValue];
}

export default function App() {
  const [cats, setCats] = usePersistedState("form.cats", SEED_CATS); // empty buckets to start
  const [habits, setHabits] = usePersistedState("form.habits", []);   // no habits until user adds or loads examples
  const [rewards, setRewards] = usePersistedState("form.rewards", []);
  const [history, setHistory] = usePersistedState("form.history", {}); // no past data
  const [onboarded, setOnboarded] = usePersistedState("form.onboarded", false);
  const [activeDay, setActiveDay] = useState(todayKey());
  const [tab, setTab] = useState("today");

  // First-open choices
  const startEmpty = () => { setOnboarded(true); };
  const startWithExamples = () => {
    setHabits(SEED_HABITS);
    setRewards(SEED_REWARDS);
    setOnboarded(true);
  };
  // Wipe everything back to zero (Settings > Reset)
  const resetAll = () => {
    setHabits([]); setRewards([]); setHistory({}); setCats(SEED_CATS); setSpent(0);
  };

  const [vivid, setVivid] = usePersistedState("form.vivid", true);
  const [themeName, setThemeName] = usePersistedState("form.themeName", "Solstice");
  const [customColors, setCustomColors] = usePersistedState("form.customColors", null);
  const [fontKey, setFontKey] = usePersistedState("form.fontKey", "Gatehouse");
  const colors = customColors || (vivid ? VIVID_THEMES[themeName] : NEUTRAL);
  const accent = colors[0];
  const gradient = `linear-gradient(135deg, ${colors[0]}, ${colors[1]}, ${colors[2] || colors[1]})`;
  const vividOn = vivid || !!customColors;

  const [profile, setProfile] = usePersistedState("form.profile", {
    name: "", sign: "", cycleStart: "", cycleLen: 28, periodLen: 5,
    trackHealth: false, trackPeriod: false, trackWeight: false, weightUnit: "lbs",
  });

  const [habitModal, setHabitModal] = useState(false);
  const [editingHabit, setEditingHabit] = useState(null);
  const [catModal, setCatModal] = useState(false);
  const [rewardModal, setRewardModal] = useState(false);
  const [journalOpen, setJournalOpen] = useState(false);
  const [spent, setSpent] = usePersistedState("form.spent", 0);
  const [lastExport, setLastExport] = useState(null); // Date of last export this session
  const [reminderDismissed, setReminderDismissed] = useState(false);

  // ---- PIN lock ----
  const [pinHash, setPinHash] = usePersistedState("form.pinHash", null); // null = no PIN set
  // If a PIN was already saved on this device, start locked on every open.
  const [locked, setLocked] = useState(() => {
    if (!HAS_STORAGE) return false;
    try {
      const stored = window.localStorage.getItem("form.pinHash");
      return stored !== null && JSON.parse(stored) != null;
    } catch (e) { return false; }
  });

  // ---- Export: download all app data as a JSON backup file ----
  const exportData = () => {
    const payload = {
      app: "FORM", version: 5, exportedAt: new Date().toISOString(),
      cats, habits, rewards, history, profile, spent, pinHash,
      theme: { vivid, themeName, customColors, fontKey },
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `FORM-backup-${todayKey()}.json`;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setLastExport(new Date());
    setReminderDismissed(true);
  };

  // ---- Import: restore from a previously exported backup ----
  const importData = (file) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const d = JSON.parse(reader.result);
        if (d.cats) setCats(d.cats);
        if (d.habits) setHabits(d.habits);
        if (d.rewards) setRewards(d.rewards);
        if (d.history) setHistory(d.history);
        if (d.profile) setProfile(d.profile);
        if (typeof d.spent === "number") setSpent(d.spent);
        if ("pinHash" in d) setPinHash(d.pinHash || null);
        if (d.theme) {
          if (typeof d.theme.vivid === "boolean") setVivid(d.theme.vivid);
          if (d.theme.themeName) setThemeName(d.theme.themeName);
          setCustomColors(d.theme.customColors || null);
          if (d.theme.fontKey) setFontKey(d.theme.fontKey);
        }
        alert("Backup restored successfully.");
      } catch (e) {
        alert("That file couldn't be read as a FORM backup.");
      }
    };
    reader.readAsText(file);
  };

  // Monthly reminder: show if never exported this session, or >30 days ago
  const showExportReminder = !reminderDismissed && (() => {
    if (!lastExport) return true;
    return (Date.now() - lastExport.getTime()) > 30 * 86400000;
  })();

  const day = history[activeDay] || blankDay();
  const setDay = (patch) => setHistory((h) => ({ ...h, [activeDay]: { ...(h[activeDay] || blankDay()), ...patch } }));
  const toggle = (id) => { const done = { ...day.done }; done[id] ? delete done[id] : (done[id] = true); setDay({ done }); };

  const earnedTotal = useMemo(() => {
    let t = 0; Object.values(history).forEach((d) => habits.forEach((h) => { if (d.done[h.id]) t += h.points; })); return t;
  }, [history, habits]);
  const balance = earnedTotal - spent;
  const earnedToday = habits.filter((h) => day.done[h.id]).reduce((s, h) => s + h.points, 0);
  const totalPts = habits.reduce((s, h) => s + h.points, 0);

  const saveHabit = (data) => {
    if (editingHabit) setHabits((hs) => hs.map((h) => (h.id === editingHabit.id ? { ...h, ...data } : h)));
    else setHabits((hs) => [...hs, { id: Date.now(), ...data }]);
    setHabitModal(false); setEditingHabit(null);
  };
  const delHabit = (id) => { setHabits((hs) => hs.filter((h) => h.id !== id)); setHabitModal(false); setEditingHabit(null); };

  // Delete a category. Its habits move to the first remaining category,
  // or are removed if no categories remain.
  const delCat = (catId) => {
    const remaining = cats.filter((c) => c.id !== catId);
    const fallback = remaining[0]?.id || null;
    setHabits((hs) => fallback ? hs.map((h) => (h.cat === catId ? { ...h, cat: fallback } : h)) : hs.filter((h) => h.cat !== catId));
    setCats(remaining);
  };

  const dragId = useRef(null);
  const onDrop = (targetHabit, targetCat) => {
    const dId = dragId.current; if (dId == null) return;
    setHabits((hs) => {
      let arr = [...hs];
      const fromIdx = arr.findIndex((h) => h.id === dId); if (fromIdx < 0) return hs;
      const moved = { ...arr[fromIdx], cat: targetCat };
      arr.splice(fromIdx, 1);
      const toIdx = targetHabit ? arr.findIndex((h) => h.id === targetHabit.id) : arr.length;
      arr.splice(toIdx < 0 ? arr.length : toIdx, 0, moved);
      return arr;
    });
    dragId.current = null;
  };
  const redeem = (r) => { if (balance >= r.cost) setSpent((s) => s + r.cost); };

  const cycle = useMemo(() => {
    if (!profile.cycleStart) return null;
    const start = new Date(profile.cycleStart + "T00:00");
    const diff = Math.floor((Date.now() - start) / 86400000);
    const cycleDay = ((diff % profile.cycleLen) + profile.cycleLen) % profile.cycleLen + 1;
    let phase = "Follicular";
    if (cycleDay <= profile.periodLen) phase = "Menstrual";
    else if (cycleDay >= 13 && cycleDay <= 16) phase = "Ovulation";
    else if (cycleDay > 16) phase = "Luteal";
    const cyclesElapsed = Math.floor(diff / profile.cycleLen) + 1;
    const nextStart = addDays(start, cyclesElapsed * profile.cycleLen);
    const daysUntil = Math.ceil((nextStart - new Date()) / 86400000);
    return { cycleDay, phase, nextStart, daysUntil, start };
  }, [profile]);

  const F = FONTS[fontKey];

  return (
    <div style={{ ...S.app, fontFamily: F }}>
      <style>{css}</style>
      {!onboarded ? (
        <Welcome gradient={gradient} F={F} onEmpty={startEmpty} onExamples={startWithExamples} />
      ) : locked && pinHash ? (
        <LockScreen pinHash={pinHash} gradient={gradient} vividOn={vividOn} onUnlock={() => setLocked(false)} />
      ) : (
      <>
      <div style={S.phone}>
        <div style={{ ...S.gradientHead, background: gradient, opacity: vividOn ? 1 : 0.12 }} />
        <div style={S.headOverlay}>
          <div style={S.brandRow}>
            <span style={{ ...S.brand, fontFamily: F }}>FORM</span>
            {colors.map((c, i) => <span key={i} style={{ ...S.dot, background: c }} />)}
          </div>
          <span style={S.headerDate}>{fmtDay(activeDay).toUpperCase()}</span>
        </div>

        <div style={S.body}>
          {showExportReminder && (
            <div style={S.reminderBanner}>
              <div style={S.reminderText}>Time for your monthly backup. Export your data to keep it safe.</div>
              <div style={S.reminderActions}>
                <button style={{ ...S.reminderBtn, background: "#111", color: "#fff" }} onClick={exportData}>EXPORT NOW</button>
                <button style={{ ...S.reminderBtn, background: "transparent", color: "#888" }} onClick={() => setReminderDismissed(true)}>LATER</button>
              </div>
            </div>
          )}
          {tab === "today" && (
            <Today {...{ profile, cycle, day, setDay, cats, habits, toggle, accent, gradient, vividOn, earnedToday, totalPts, balance, dragId, onDrop, F, onAddHabit: () => { setEditingHabit(null); setHabitModal(true); }, onEditHabit: (h) => { setEditingHabit(h); setHabitModal(true); }, onAddCat: () => setCatModal(true), onDelCat: delCat, onJournal: () => setJournalOpen(true) }} />
          )}
          {tab === "calendar" && <CalendarView history={history} habits={habits} accent={accent} cycle={cycle} profile={profile} onPick={(k) => { setActiveDay(k); setTab("today"); }} />}
          {tab === "journals" && <Journals history={history} F={F} onOpen={(k) => { setActiveDay(k); setTab("today"); setTimeout(() => setJournalOpen(true), 0); }} />}
          {tab === "rewards" && <Rewards rewards={rewards} balance={balance} accent={accent} gradient={gradient} vivid={vividOn} onRedeem={redeem} onAdd={() => setRewardModal(true)} onDel={(id) => setRewards((rs) => rs.filter((r) => r.id !== id))} />}
          {tab === "summary" && <Summary history={history} habits={habits} accent={accent} gradient={gradient} profile={profile} F={F} />}
          {tab === "settings" && <Settings {...{ vivid, setVivid, themeName, setThemeName, customColors, setCustomColors, fontKey, setFontKey, profile, setProfile, accent, exportData, importData, lastExport, pinHash, setPinHash, setLocked, resetAll }} />}
        </div>

        <div style={S.tabBar}>
          {[["today", "Today"], ["calendar", "Cal"], ["journals", "Journal"], ["rewards", "Rewards"], ["summary", "Summary"], ["settings", "Set"]].map(([id, label]) => (
            <button key={id} onClick={() => { setTab(id); if (id === "today") setActiveDay(todayKey()); }}
              style={{ ...S.tabBtn, color: tab === id ? "#111" : "#bbb", borderTop: tab === id ? "1px solid #111" : "1px solid transparent" }}>{label}</button>
          ))}
        </div>
      </div>

      {habitModal && <HabitModal accent={accent} cats={cats} initial={editingHabit} onClose={() => { setHabitModal(false); setEditingHabit(null); }} onSave={saveHabit} onDelete={editingHabit ? () => delHabit(editingHabit.id) : null} />}
      {catModal && <CatModal onClose={() => setCatModal(false)} onSave={(label) => { setCats((c) => [...c, { id: "c" + Date.now(), label }]); setCatModal(false); }} />}
      {rewardModal && <RewardModal onClose={() => setRewardModal(false)} onSave={(d) => { setRewards((rs) => [...rs, { id: Date.now(), ...d }]); setRewardModal(false); }} />}
      {journalOpen && <JournalModal day={day} setDay={setDay} dateLabel={fmtDay(activeDay)} onClose={() => setJournalOpen(false)} F={F} />}
      </>
      )}
    </div>
  );
}

/* ============================ WELCOME (first open) ============================ */
function Welcome({ gradient, F, onEmpty, onExamples }) {
  return (
    <div style={S.welcomeWrap}>
      <div style={{ ...S.welcomeGradient, background: gradient }} />
      <div style={S.welcomeInner}>
        <div style={{ ...S.welcomeBrand, fontFamily: F }}>FORM</div>
        <div style={S.welcomeTagline}>Habits, mood & life — tracked your way.</div>
        <div style={S.welcomeQ}>How would you like to start?</div>
        <button style={S.welcomePrimary} onClick={onEmpty}>START FRESH — EMPTY</button>
        <button style={S.welcomeSecondary} onClick={onExamples}>LOAD A FEW EXAMPLE HABITS</button>
        <div style={S.welcomeNote}>You can change, add, or delete anything later. Example habits are just there to show you how it works — delete them anytime.</div>
      </div>
    </div>
  );
}

/* ============================ LOCK SCREEN ============================ */
function LockScreen({ pinHash, gradient, vividOn, onUnlock }) {
  const [entry, setEntry] = useState("");
  const [error, setError] = useState(false);
  const press = (d) => {
    if (entry.length >= 6) return;
    const next = entry + d;
    setEntry(next);
    setError(false);
    if (next.length >= 4 && hashPin(next) === pinHash) { onUnlock(); }
  };
  const back = () => { setEntry(entry.slice(0, -1)); setError(false); };
  const submit = () => { if (hashPin(entry) === pinHash) onUnlock(); else { setError(true); setEntry(""); } };
  return (
    <div style={S.lockWrap}>
      <div style={{ ...S.lockGradient, background: gradient, opacity: vividOn ? 0.9 : 0.15 }} />
      <div style={S.lockInner}>
        <div style={S.lockBrand}>FORM</div>
        <div style={S.lockPrompt}>{error ? "Wrong PIN — try again" : "Enter your PIN"}</div>
        <div style={S.lockDots}>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <span key={i} style={{ ...S.lockDot, background: i < entry.length ? "#111" : "transparent", borderColor: error ? "#c0392b" : "#111", opacity: i < 4 || i < entry.length ? 1 : 0.25 }} />
          ))}
        </div>
        <div style={S.keypad}>
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
            <button key={n} style={S.key} onClick={() => press(String(n))}>{n}</button>
          ))}
          <button style={{ ...S.key, ...S.keyGhost }} onClick={back}>⌫</button>
          <button style={S.key} onClick={() => press("0")}>0</button>
          <button style={{ ...S.key, ...S.keyGhost }} onClick={submit}>OK</button>
        </div>
      </div>
    </div>
  );
}

/* ============================ TODAY ============================ */
function Today({ profile, cycle, day, setDay, cats, habits, toggle, accent, gradient, vividOn, earnedToday, totalPts, balance, dragId, onDrop, F, onAddHabit, onEditHabit, onAddCat, onDelCat, onJournal }) {
  const todayQuote = QUOTES[new Date().getDate() % QUOTES.length];
  const vocab = VOCAB[new Date().getDate() % VOCAB.length];
  const toggleSymptom = (s) => { const arr = day.symptoms || []; setDay({ symptoms: arr.includes(s) ? arr.filter((x) => x !== s) : [...arr, s] }); };
  return (
    <>
      {profile.name && <div style={{ ...S.greeting, fontFamily: F }}>Hey {profile.name},</div>}

      <div style={{ ...S.dailyCard, background: vividOn ? gradient : "#fff", color: vividOn ? "#fff" : "#111", border: vividOn ? "none" : "1px solid #eee" }}>
        <div style={{ ...S.label, color: vividOn ? "#ffffffcc" : "#999" }}>QUOTE OF THE DAY</div>
        <div style={{ ...S.quoteText, fontFamily: F }}>“{todayQuote}”</div>
        <div style={{ ...S.dailyMeta, borderColor: vividOn ? "#ffffff44" : "#eee" }}>
          <div style={{ ...S.miniLabel, color: vividOn ? "#ffffffcc" : "#aaa" }}>HOROSCOPE{profile.sign ? ` · ${profile.sign.toUpperCase()}` : ""}</div>
          <div style={S.miniText}>{profile.sign ? HOROSCOPES[profile.sign] : "Add your star sign in Settings."}</div>
        </div>
        <div style={{ ...S.miniLabel, color: vividOn ? "#ffffffcc" : "#aaa", marginTop: 12 }}>WORD OF THE DAY</div>
        <div style={S.miniText}><b style={{ fontFamily: F }}>{vocab.w}</b> <i>{vocab.p}</i> — {vocab.d}</div>
      </div>

      <div style={S.block}>
        <div style={S.label}>HOW ARE YOU TODAY</div>
        <div style={S.moodRow}>
          {[5, 4, 3, 2, 1].map((v) => (
            <button key={v} onClick={() => setDay({ mood: v })}
              style={{ ...S.moodBtn, borderColor: day.mood === v ? "#111" : "#e2e2e2", background: day.mood === v ? "#111" : "transparent", color: day.mood === v ? "#fff" : "#111" }}>
              <span style={S.moodNum}>{v}</span><span style={S.moodLbl}>{["ROUGH", "LOW", "OKAY", "GOOD", "GREAT"][v - 1]}</span>
            </button>
          ))}
        </div>
      </div>

      {(profile.trackPeriod || profile.trackHealth || profile.trackWeight) && (
        <div style={S.healthCard}>
          <div style={S.label}>HEALTH TODAY</div>
          {profile.trackPeriod && (
            <>
              <div style={S.healthRow}>
                <span style={S.healthQ}>Period today?</span>
                <button onClick={() => setDay({ period: !day.period })} style={{ ...S.periodToggle, background: day.period ? "#c0395b" : "transparent", color: day.period ? "#fff" : "#c0395b", borderColor: "#c0395b" }}>{day.period ? "● YES" : "○ NO"}</button>
              </div>
              {cycle && <div style={S.cycleInline}><span>Cycle day <b>{cycle.cycleDay}</b> · {cycle.phase}</span><span>Next period in <b>{cycle.daysUntil}d</b> ({cycle.nextStart.toLocaleDateString("en-US", { month: "short", day: "numeric" })})</span></div>}
            </>
          )}
          {profile.trackHealth && (
            <>
              <div style={{ ...S.healthQ, marginTop: 14 }}>Physical symptoms</div>
              <div style={S.symptomWrap}>{SYMPTOMS.map((s) => { const on = (day.symptoms || []).includes(s); return <button key={s} onClick={() => toggleSymptom(s)} style={{ ...S.symptomChip, background: on ? "#111" : "transparent", color: on ? "#fff" : "#777", borderColor: on ? "#111" : "#ddd" }}>{s}</button>; })}</div>
            </>
          )}
          {profile.trackWeight && (
            <div style={{ ...S.healthRow, marginTop: 14 }}>
              <span style={S.healthQ}>Weight today</span>
              <div style={S.weightInputWrap}><input type="number" inputMode="decimal" placeholder="—" value={day.weight} onChange={(e) => setDay({ weight: e.target.value })} style={S.weightInput} /><span style={S.weightUnit}>{profile.weightUnit}</span></div>
            </div>
          )}
        </div>
      )}

      <div style={S.scoreRow}>
        <div><div style={S.label}>POINTS TODAY</div><div style={S.scoreBig}>{earnedToday}<span style={S.scoreSlash}> / {totalPts}</span></div></div>
        <div style={{ textAlign: "right" }}><div style={S.label}>BALANCE</div><div style={S.scoreBig}>{balance}<span style={S.scoreSlash}> tok</span></div></div>
      </div>
      <div style={S.track}><div style={{ ...S.trackFill, width: `${totalPts ? (earnedToday / totalPts) * 100 : 0}%`, background: vividOn ? gradient : accent }} /></div>

      <div style={S.catHeader}><div style={S.label}>CATEGORIES &amp; HABITS</div><button style={{ ...S.addCatBtn, borderColor: accent, color: accent }} onClick={onAddCat}>+ CATEGORY</button></div>
      {cats.map((cat) => {
        const inCat = habits.filter((h) => h.cat === cat.id);
        return (
          <div key={cat.id} style={S.catBlock} onDragOver={(e) => e.preventDefault()} onDrop={() => onDrop(null, cat.id)}>
            <div style={S.catTitleRow}>
              <span style={S.catTitle}>{cat.label.toUpperCase()}</span>
              <button style={S.catDelBtn} onClick={() => {
                const msg = inCat.length
                  ? `Delete "${cat.label}"? Its ${inCat.length} habit${inCat.length !== 1 ? "s" : ""} will move to another category.`
                  : `Delete "${cat.label}"?`;
                if (confirm(msg)) onDelCat(cat.id);
              }}>✕</button>
            </div>
            {inCat.length === 0 && <div style={S.catEmpty}>Drag a habit here, or add one.</div>}
            {inCat.map((h) => {
              const done = !!day.done[h.id];
              return (
                <div key={h.id} draggable onDragStart={() => (dragId.current = h.id)} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.stopPropagation(); onDrop(h, cat.id); }} style={S.row} onClick={() => toggle(h.id)}>
                  <span style={S.grip}>⋮⋮</span>
                  <span style={{ ...S.check, borderColor: done ? "#111" : "#ccc", background: done ? "#111" : "transparent" }}>{done && <span style={S.checkMark}>✓</span>}</span>
                  <div style={{ flex: 1 }}><div style={{ ...S.rowName, textDecoration: done ? "line-through" : "none", color: done ? "#999" : "#111" }}>{h.name}</div></div>
                  <span style={S.pts}>{h.points} PT{h.points !== 1 ? "S" : ""}</span>
                  <button style={S.editBtn} onClick={(e) => { e.stopPropagation(); onEditHabit(h); }}>EDIT</button>
                </div>
              );
            })}
          </div>
        );
      })}
      <button style={{ ...S.addBtn, background: vividOn ? gradient : "#111" }} onClick={onAddHabit}>+ ADD HABIT</button>
      <button style={{ ...S.journalBtn, borderColor: accent }} onClick={onJournal}>{day.journal ? "EDIT TODAY'S JOURNAL" : "+ ADD JOURNAL ENTRY"}</button>
      <div style={S.legend}>DRAG ⋮⋮ TO REORDER OR MOVE A HABIT BETWEEN CATEGORIES</div>
    </>
  );
}

/* ============================ JOURNALS ============================ */
function Journals({ history, F, onOpen }) {
  const entries = Object.entries(history).filter(([, d]) => d.journal && d.journal.trim()).sort((a, b) => b[0].localeCompare(a[0]));
  return (
    <>
      <div style={S.label}>JOURNAL ENTRIES · {entries.length}</div>
      {entries.length === 0 && <div style={S.catEmpty}>No entries yet. Add one from the Today screen.</div>}
      <div style={S.list}>
        {entries.map(([k, d]) => (
          <div key={k} style={S.journalCard} onClick={() => onOpen(k)}>
            <div style={S.journalCardHead}>
              <span style={{ ...S.journalCardDate, fontFamily: F }}>{fmtLong(k)}</span>
              {d.mood && <span style={S.journalMoodTag}>{d.mood}/5</span>}
            </div>
            <div style={{ ...S.journalCardText, fontFamily: F }}>{d.journal}</div>
            {d.symptoms?.length > 0 && <div style={S.journalCardMeta}>{d.symptoms.join(" · ").toUpperCase()}</div>}
          </div>
        ))}
      </div>
    </>
  );
}

/* ============================ CALENDAR ============================ */
function CalendarView({ history, habits, accent, cycle, profile, onPick }) {
  const [cursor, setCursor] = useState(new Date());
  const year = cursor.getFullYear(), month = cursor.getMonth();
  const startWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < startWeekday; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const predicted = new Set();
  if (cycle && profile.trackPeriod) {
    let p = new Date(cycle.start);
    while (p < new Date(year, month + 1, 1)) {
      for (let i = 0; i < profile.periodLen; i++) { const pd = addDays(p, i); if (pd.getFullYear() === year && pd.getMonth() === month) predicted.add(pd.getDate()); }
      p = addDays(p, profile.cycleLen);
    }
  }
  return (
    <>
      <div style={S.calNav}><button style={S.calArrow} onClick={() => setCursor(new Date(year, month - 1, 1))}>‹</button><span style={S.calMonth}>{monthName(cursor)}</span><button style={S.calArrow} onClick={() => setCursor(new Date(year, month + 1, 1))}>›</button></div>
      {profile.trackPeriod && cycle && <div style={S.predictCard}><span style={S.predictDot} /><span style={S.predictText}>Next period expected <b>{cycle.nextStart.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}</b> · in {cycle.daysUntil} days</span></div>}
      <div style={S.weekdays}>{["S", "M", "T", "W", "T", "F", "S"].map((d, i) => <span key={i} style={S.weekday}>{d}</span>)}</div>
      <div style={S.calGrid}>
        {cells.map((d, i) => {
          if (!d) return <div key={i} />;
          const k = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
          const rec = history[k];
          const done = rec ? habits.filter((h) => rec.done[h.id]).length : 0;
          const intensity = habits.length ? done / habits.length : 0;
          const isToday = k === todayKey();
          const loggedPeriod = rec?.period;
          const predictedPeriod = predicted.has(d) && !loggedPeriod;
          return (
            <button key={i} onClick={() => onPick(k)} style={{ ...S.calCell, outline: isToday ? `2px solid ${accent}` : "none", borderColor: loggedPeriod ? "#c0395b" : predictedPeriod ? "#e7a9b8" : "#eee" }}>
              <span style={S.calNum}>{d}</span>
              {intensity > 0 && <span style={{ ...S.calFill, background: accent, opacity: 0.22 + intensity * 0.7 }} />}
              {loggedPeriod && <span style={{ ...S.periodMark, background: "#c0395b" }} />}
              {predictedPeriod && <span style={{ ...S.periodMark, background: "transparent", border: "1.5px solid #e7a9b8" }} />}
              {rec?.mood && <span style={S.calMood}>{rec.mood}</span>}
            </button>
          );
        })}
      </div>
      <div style={S.legend}>FILL = HABIT COMPLETION · NUMBER = MOOD<br />{profile.trackPeriod ? "● SOLID = LOGGED PERIOD · ○ OUTLINE = PREDICTED" : "ENABLE PERIOD TRACKING IN SETTINGS FOR CYCLE OVERLAY"}</div>
    </>
  );
}

/* ============================ REWARDS ============================ */
function Rewards({ rewards, balance, accent, gradient, vivid, onRedeem, onAdd, onDel }) {
  return (
    <>
      <div style={{ ...S.balanceCard, background: vivid ? gradient : "#fff", color: vivid ? "#fff" : "#111", border: vivid ? "none" : "1px solid #eee" }}><div style={{ ...S.label, color: vivid ? "#ffffffcc" : "#999" }}>TOKEN BALANCE</div><div style={S.balanceBig}>{balance}</div></div>
      <div style={S.label}>REWARDS · SPEND WHAT YOU EARNED</div>
      <div style={S.list}>
        {rewards.map((r) => { const ok = balance >= r.cost; return (
          <div key={r.id} style={S.row}><div style={{ flex: 1 }}><div style={S.rowName}>{r.name}</div><div style={S.rowCat}>{r.cost} TOKENS</div></div><button disabled={!ok} onClick={() => onRedeem(r)} style={{ ...S.redeemBtn, background: ok ? accent : "#ddd", cursor: ok ? "pointer" : "default" }}>{ok ? "REDEEM" : "LOCKED"}</button><button style={S.editBtn} onClick={() => onDel(r.id)}>DEL</button></div>
        ); })}
      </div>
      <button style={{ ...S.journalBtn, borderColor: accent, marginTop: 18 }} onClick={onAdd}>+ ADD REWARD</button>
    </>
  );
}

/* ============================ SUMMARY (sub-tabs) ============================ */
function Summary({ history, habits, accent, gradient, profile, F }) {
  const [sub, setSub] = useState("habits");
  const now = new Date();
  const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const monthDays = Object.entries(history).filter(([k]) => k.startsWith(ym)).sort((a, b) => a[0].localeCompare(b[0]));

  const subs = [["habits", "Habits"], ["mood", "Mood"]];
  if (profile.trackWeight) subs.push(["weight", "Weight"]);
  if (profile.trackHealth || profile.trackPeriod) subs.push(["symptoms", "Symptoms"]);

  return (
    <>
      <div style={{ ...S.summaryHero, background: gradient }}>
        <div style={{ ...S.label, color: "#ffffffcc" }}>{monthName(now).toUpperCase()}</div>
        <div style={S.summaryPoints}>{monthDays.reduce((s, [, d]) => s + habits.filter((h) => d.done[h.id]).reduce((x, h) => x + h.points, 0), 0)}</div>
        <div style={S.summaryPointsLbl}>POINTS EARNED THIS MONTH</div>
      </div>

      <div style={S.subTabRow}>
        {subs.map(([id, label]) => (
          <button key={id} onClick={() => setSub(id)} style={{ ...S.subTab, background: sub === id ? "#111" : "transparent", color: sub === id ? "#fff" : "#888", borderColor: sub === id ? "#111" : "#ddd" }}>{label}</button>
        ))}
      </div>

      {sub === "habits" && <HabitsSummary monthDays={monthDays} habits={habits} accent={accent} />}
      {sub === "mood" && <MoodSummary monthDays={monthDays} accent={accent} />}
      {sub === "weight" && <WeightSummary monthDays={monthDays} accent={accent} profile={profile} F={F} />}
      {sub === "symptoms" && <SymptomSummary monthDays={monthDays} accent={accent} />}
    </>
  );
}

function HabitsSummary({ monthDays, habits, accent }) {
  const perHabit = habits.map((h) => ({ ...h, count: monthDays.filter(([, d]) => d.done[h.id]).length }));
  const best = [...perHabit].sort((a, b) => b.count - a.count)[0];
  const worst = [...perHabit].sort((a, b) => a.count - b.count)[0];
  return (
    <>
      <div style={S.statGrid}><Stat label="DAYS LOGGED" value={monthDays.length} /><Stat label="HABITS TRACKED" value={habits.length} /></div>
      <div style={S.label}>COMPLETION BY HABIT</div>
      <div style={S.list}>{perHabit.map((h) => (
        <div key={h.id} style={{ padding: "10px 0", borderBottom: "1px solid #eee" }}><div style={S.barTop}><span style={{ color: "#111" }}>{h.name}</span><span>{h.count} days</span></div><div style={S.track}><div style={{ ...S.trackFill, width: `${monthDays.length ? (h.count / monthDays.length) * 100 : 0}%`, background: accent }} /></div></div>
      ))}</div>
      {best && worst && <div style={S.analysisCard}><div style={S.label}>ANALYSIS</div><p style={S.analysisText}>Strongest: <b>{best.name}</b> ({best.count} days). Weakest: <b>{worst.name}</b> ({worst.count} days). Try anchoring the weak one to a habit you already keep.</p></div>}
    </>
  );
}

function MoodSummary({ monthDays, accent }) {
  const moods = monthDays.map(([, d]) => d.mood).filter(Boolean);
  const avg = moods.length ? (moods.reduce((a, b) => a + b, 0) / moods.length).toFixed(1) : "—";
  const dist = [1, 2, 3, 4, 5].map((v) => moods.filter((m) => m === v).length);
  const maxd = Math.max(...dist, 1);
  return (
    <>
      <div style={S.statGrid}><Stat label="AVG MOOD" value={avg} /><Stat label="DAYS RATED" value={moods.length} /></div>
      <div style={S.label}>MOOD TREND</div>
      <Sparkline values={monthDays.map(([, d]) => d.mood || 0)} accent={accent} max={5} />
      <div style={{ ...S.label, marginTop: 22 }}>DISTRIBUTION</div>
      {[5, 4, 3, 2, 1].map((v) => (
        <div key={v} style={{ padding: "7px 0" }}><div style={S.barTop}><span style={{ color: "#111" }}>{["", "Rough", "Low", "Okay", "Good", "Great"][v]}</span><span>{dist[v - 1]}</span></div><div style={S.track}><div style={{ ...S.trackFill, width: `${(dist[v - 1] / maxd) * 100}%`, background: accent }} /></div></div>
      ))}
    </>
  );
}

function WeightSummary({ monthDays, accent, profile, F }) {
  const entries = monthDays.map(([k, d]) => ({ k, w: parseFloat(d.weight) })).filter((e) => !isNaN(e.w));
  if (entries.length === 0) return <div style={S.catEmpty}>No weight entries this month. Log weight on the Today screen.</div>;
  const first = entries[0].w, last = entries[entries.length - 1].w;
  const net = (last - first).toFixed(1);
  const min = Math.min(...entries.map((e) => e.w)), max = Math.max(...entries.map((e) => e.w));
  return (
    <>
      <div style={S.statGrid}><Stat label="CURRENT" value={`${last} ${profile.weightUnit}`} /><Stat label="NET CHANGE" value={`${net > 0 ? "+" : ""}${net}`} /></div>
      <div style={S.statGrid}><Stat label="LOWEST" value={`${min}`} /><Stat label="HIGHEST" value={`${max}`} /></div>
      <div style={S.label}>TREND</div>
      <Sparkline values={entries.map((e) => e.w)} accent={accent} />
      <div style={{ ...S.label, marginTop: 22 }}>DAY-TO-DAY CHANGE</div>
      <div style={S.list}>
        {entries.slice().reverse().map((e, i, arr) => {
          const prev = arr[i + 1];
          const delta = prev ? (e.w - prev.w) : 0;
          return (
            <div key={e.k} style={S.weightRow}>
              <span style={{ ...S.weightDate, fontFamily: F }}>{fmtDay(e.k)}</span>
              <span style={S.weightVal}>{e.w} {profile.weightUnit}</span>
              <span style={{ ...S.weightDelta, color: delta > 0 ? "#c0392b" : delta < 0 ? "#2e8b57" : "#bbb" }}>{prev ? `${delta > 0 ? "▲ +" : delta < 0 ? "▼ " : "– "}${Math.abs(delta).toFixed(1)}` : "—"}</span>
            </div>
          );
        })}
      </div>
    </>
  );
}

function SymptomSummary({ monthDays, accent }) {
  const counts = {};
  monthDays.forEach(([, d]) => (d.symptoms || []).forEach((s) => { counts[s] = (counts[s] || 0) + 1; }));
  const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  const periodDays = monthDays.filter(([, d]) => d.period).length;
  const max = Math.max(...sorted.map(([, c]) => c), 1);
  if (sorted.length === 0 && periodDays === 0) return <div style={S.catEmpty}>No symptoms logged this month.</div>;
  return (
    <>
      <div style={S.statGrid}><Stat label="SYMPTOM DAYS" value={monthDays.filter(([, d]) => d.symptoms?.length).length} /><Stat label="PERIOD DAYS" value={periodDays} /></div>
      <div style={S.label}>MOST FREQUENT SYMPTOMS</div>
      <div style={S.list}>
        {sorted.map(([s, c]) => (
          <div key={s} style={{ padding: "9px 0", borderBottom: "1px solid #eee" }}><div style={S.barTop}><span style={{ color: "#111" }}>{s}</span><span>{c}×</span></div><div style={S.track}><div style={{ ...S.trackFill, width: `${(c / max) * 100}%`, background: accent }} /></div></div>
        ))}
      </div>
    </>
  );
}

function Sparkline({ values, accent, max }) {
  if (!values.length) return null;
  const lo = Math.min(...values), hi = max || Math.max(...values);
  const range = hi - lo || 1;
  const W = 300, H = 70;
  const pts = values.map((v, i) => `${(i / (values.length - 1 || 1)) * W},${H - ((v - lo) / range) * H}`).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: 70 }}>
      <polyline points={pts} fill="none" stroke={accent} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      {values.map((v, i) => <circle key={i} cx={(i / (values.length - 1 || 1)) * W} cy={H - ((v - lo) / range) * H} r="2.5" fill={accent} />)}
    </svg>
  );
}
function Stat({ label, value }) { return <div style={S.statBox}><div style={S.label}>{label}</div><div style={S.statValue}>{value}</div></div>; }

/* ============================ SETTINGS ============================ */
function Settings({ vivid, setVivid, themeName, setThemeName, customColors, setCustomColors, fontKey, setFontKey, profile, setProfile, accent, exportData, importData, lastExport, pinHash, setPinHash, setLocked, resetAll }) {
  const fileRef = useRef();
  const backupRef = useRef();
  const set = (patch) => setProfile({ ...profile, ...patch });
  const [pinModal, setPinModal] = useState(false);

  const extractFromImage = (file) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      const w = (canvas.width = 80), h = (canvas.height = 80);
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, w, h);
      const data = ctx.getImageData(0, 0, w, h).data;
      const buckets = {};
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
        if (a < 128) continue;
        const max = Math.max(r, g, b), min = Math.min(r, g, b);
        const sat = max === 0 ? 0 : (max - min) / max, light = max / 255;
        if (light < 0.12 || light > 0.95) continue;
        const key = `${Math.round(r / 32)}-${Math.round(g / 32)}-${Math.round(b / 32)}`;
        if (!buckets[key]) buckets[key] = { r: 0, g: 0, b: 0, n: 0, score: 0 };
        const bk = buckets[key]; bk.r += r; bk.g += g; bk.b += b; bk.n++; bk.score += sat + 0.3;
      }
      let arr = Object.values(buckets).map((bk) => ({ r: Math.round(bk.r / bk.n), g: Math.round(bk.g / bk.n), b: Math.round(bk.b / bk.n), score: bk.score }));
      arr.sort((a, b) => b.score - a.score);
      const picks = []; const dist = (a, b) => Math.abs(a.r - b.r) + Math.abs(a.g - b.g) + Math.abs(a.b - b.b);
      for (const c of arr) { if (picks.every((p) => dist(p, c) > 60)) picks.push(c); if (picks.length === 3) break; }
      while (picks.length < 3 && arr.length) picks.push(arr[picks.length] || arr[0]);
      setCustomColors(picks.map((c) => `rgb(${c.r},${c.g},${c.b})`));
    };
    img.src = URL.createObjectURL(file);
  };

  const Switch = ({ on, onClick }) => <button onClick={onClick} style={{ ...S.switch, background: on ? "#111" : "#ddd" }}><span style={{ ...S.switchKnob, transform: on ? "translateX(18px)" : "translateX(0)" }} /></button>;

  return (
    <>
      <div style={S.label}>APP LOCK</div>
      <div style={S.dataNote}>Add a PIN to hide your habits, journals, and health data behind a lock screen. This is a privacy gate — keep your phone's own passcode on for full protection.</div>
      <div style={S.switchRow}>
        <span style={S.switchLbl}>PIN lock {pinHash ? "(on)" : "(off)"}</span>
        <button style={{ ...S.intBtn, background: pinHash ? "transparent" : "#111", color: pinHash ? "#111" : "#fff", borderColor: "#111" }} onClick={() => setPinModal(true)}>{pinHash ? "CHANGE" : "SET PIN"}</button>
      </div>
      {pinHash && (
        <div style={S.photoRow}>
          <button style={{ ...S.intBtn, background: "transparent", color: "#111", borderColor: "#ccc" }} onClick={() => setLocked(true)}>LOCK NOW</button>
          <button style={{ ...S.intBtn, background: "transparent", color: "#c0392b", borderColor: "#e0bcbc" }} onClick={() => { if (confirm("Remove the PIN lock?")) setPinHash(null); }}>REMOVE PIN</button>
        </div>
      )}

      <div style={{ ...S.label, marginTop: 28 }}>THEME MODE</div>
      <div style={S.toggleRow}>
        <button onClick={() => { setVivid(false); setCustomColors(null); }} style={{ ...S.toggleBtn, background: !vivid && !customColors ? "#111" : "transparent", color: !vivid && !customColors ? "#fff" : "#111" }}>NEUTRAL</button>
        <button onClick={() => { setVivid(true); setCustomColors(null); }} style={{ ...S.toggleBtn, background: vivid && !customColors ? "#111" : "transparent", color: vivid && !customColors ? "#fff" : "#111" }}>VIVID</button>
      </div>
      {vivid && !customColors && (
        <>
          <div style={{ ...S.label, marginTop: 22 }}>GRADIENT</div>
          <div style={S.themeGrid}>{Object.entries(VIVID_THEMES).map(([name, cols]) => (
            <button key={name} onClick={() => setThemeName(name)} style={{ ...S.themeSwatch, background: `linear-gradient(135deg,${cols.join(",")})`, outline: themeName === name ? "2px solid #111" : "none", outlineOffset: 2 }}><span style={S.themeName}>{name}</span></button>
          ))}</div>
        </>
      )}
      <div style={{ ...S.label, marginTop: 22 }}>THEME FROM PHOTO</div>
      <div style={S.dataNote}>Upload one of your own photos and the app pulls its vibrant colors into a gradient. A curated photo set is coming.</div>
      <div style={{ ...S.photoRow, marginTop: 10 }}>
        <button style={{ ...S.intBtn, background: "#111", color: "#fff", borderColor: "#111" }} onClick={() => fileRef.current.click()}>UPLOAD PHOTO</button>
        {customColors && <button style={{ ...S.intBtn, background: "transparent", color: "#111", borderColor: "#ccc" }} onClick={() => setCustomColors(null)}>CLEAR</button>}
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => e.target.files[0] && extractFromImage(e.target.files[0])} />
      </div>
      {customColors && <div style={S.extractedRow}><div style={{ ...S.extractedPreview, background: `linear-gradient(135deg,${customColors.join(",")})` }} /><span style={S.extractedNote}>Colors from your photo</span></div>}

      <div style={{ ...S.label, marginTop: 28 }}>FONT</div>
      <div style={S.fontList}>{Object.keys(FONTS).map((name) => (
        <button key={name} onClick={() => setFontKey(name)} style={{ ...S.fontBtn, fontFamily: FONTS[name], borderColor: fontKey === name ? "#111" : "#ddd", background: fontKey === name ? "#111" : "#fff", color: fontKey === name ? "#fff" : "#111" }}>{name}</button>
      ))}</div>

      <div style={{ ...S.label, marginTop: 28 }}>PROFILE</div>
      <input style={S.input} placeholder="Your name" value={profile.name} onChange={(e) => set({ name: e.target.value })} />
      <select style={S.input} value={profile.sign} onChange={(e) => set({ sign: e.target.value })}><option value="">Star sign…</option>{ZODIAC.map((z) => <option key={z} value={z}>{z}</option>)}</select>

      <div style={{ ...S.label, marginTop: 28 }}>HEALTH TRACKING</div>
      <div style={S.switchRow}><span style={S.switchLbl}>Period & cycle tracking</span><Switch on={profile.trackPeriod} onClick={() => set({ trackPeriod: !profile.trackPeriod })} /></div>
      {profile.trackPeriod && (
        <div style={S.indent}>
          <div style={S.miniText2}>Last period start date</div>
          <input type="date" style={S.input} value={profile.cycleStart} onChange={(e) => set({ cycleStart: e.target.value })} />
          <div style={S.miniText2}>Cycle length — {profile.cycleLen} days</div>
          <input type="range" min="21" max="35" value={profile.cycleLen} onChange={(e) => set({ cycleLen: +e.target.value })} style={{ width: "100%", accentColor: "#111" }} />
          <div style={S.miniText2}>Period length — {profile.periodLen} days</div>
          <input type="range" min="2" max="8" value={profile.periodLen} onChange={(e) => set({ periodLen: +e.target.value })} style={{ width: "100%", accentColor: "#111" }} />
        </div>
      )}
      <div style={S.switchRow}><span style={S.switchLbl}>Symptom check-in</span><Switch on={profile.trackHealth} onClick={() => set({ trackHealth: !profile.trackHealth })} /></div>
      <div style={S.switchRow}><span style={S.switchLbl}>Weight tracking</span><Switch on={profile.trackWeight} onClick={() => set({ trackWeight: !profile.trackWeight })} /></div>
      {profile.trackWeight && (
        <div style={S.indent}><div style={S.miniText2}>Unit</div><div style={S.toggleRow}>{["lbs", "kg"].map((u) => <button key={u} onClick={() => set({ weightUnit: u })} style={{ ...S.toggleBtn, background: profile.weightUnit === u ? "#111" : "transparent", color: profile.weightUnit === u ? "#fff" : "#111" }}>{u.toUpperCase()}</button>)}</div></div>
      )}

      <div style={{ ...S.label, marginTop: 28 }}>BACKUP &amp; RESTORE</div>
      <div style={S.dataNote}>Your data lives in this browser. Export a backup file every month to keep it safe — you can restore it here anytime, or on a new device.</div>
      <div style={{ ...S.photoRow, marginTop: 12 }}>
        <button style={{ ...S.intBtn, background: "#111", color: "#fff", borderColor: "#111" }} onClick={exportData}>EXPORT BACKUP</button>
        <button style={{ ...S.intBtn, background: "transparent", color: "#111", borderColor: "#ccc" }} onClick={() => backupRef.current.click()}>RESTORE</button>
        <input ref={backupRef} type="file" accept="application/json,.json" hidden onChange={(e) => e.target.files[0] && importData(e.target.files[0])} />
      </div>
      <div style={S.backupStatus}>{lastExport ? `Last export: ${lastExport.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })} at ${lastExport.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}` : "No backup exported yet this session."}</div>

      <div style={{ ...S.label, marginTop: 28 }}>RESET</div>
      <div style={S.dataNote}>Wipe all habits, history, moods, journals, weight, and rewards back to empty. This can't be undone — export a backup first if you want to keep anything.</div>
      <button style={{ ...S.intBtn, background: "transparent", color: "#c0392b", borderColor: "#e0bcbc", marginTop: 12 }} onClick={() => { if (confirm("Erase ALL your data and start from scratch? This cannot be undone.")) resetAll(); }}>RESET ALL DATA</button>

      <div style={{ ...S.label, marginTop: 28 }}>CONTENT &amp; DATA</div>
      <div style={S.dataNote}>Horoscopes and the word of the day are bundled offline content. Habits, moods, journals, weight, symptoms, and cycle data stay on your device.</div>

      {pinModal && <PinModal hasPin={!!pinHash} onClose={() => setPinModal(false)} onSet={(hash) => { setPinHash(hash); setPinModal(false); }} />}
    </>
  );
}

/* PIN setup / change modal */
function PinModal({ hasPin, onClose, onSet }) {
  const [step, setStep] = useState("enter"); // enter -> confirm
  const [first, setFirst] = useState("");
  const [val, setVal] = useState("");
  const [error, setError] = useState("");
  const next = () => {
    if (step === "enter") {
      if (val.length < 4) { setError("PIN must be at least 4 digits"); return; }
      setFirst(val); setVal(""); setError(""); setStep("confirm");
    } else {
      if (val !== first) { setError("PINs don't match — start over"); setVal(""); setFirst(""); setStep("enter"); return; }
      onSet(hashPin(val));
    }
  };
  return (
    <Overlay onClose={onClose}>
      <div style={S.modalTitle}>{hasPin ? "CHANGE PIN" : "SET PIN"}</div>
      <div style={S.label}>{step === "enter" ? "ENTER A 4–6 DIGIT PIN" : "RE-ENTER TO CONFIRM"}</div>
      <input
        type="password" inputMode="numeric" pattern="[0-9]*" maxLength={6} autoFocus
        value={val}
        onChange={(e) => { setVal(e.target.value.replace(/\D/g, "")); setError(""); }}
        style={{ ...S.input, letterSpacing: 8, fontSize: 22, textAlign: "center" }}
        placeholder="••••"
      />
      {error && <div style={S.pinError}>{error}</div>}
      <div style={S.pinNote}>If you forget your PIN, you'll need your backup file to get back in — so keep one saved.</div>
      <button style={S.saveBtn} disabled={val.length < 4} onClick={next}>{step === "enter" ? "NEXT" : "CONFIRM"}</button>
    </Overlay>
  );
}

/* ============================ MODALS ============================ */
function HabitModal({ accent, cats, initial, onClose, onSave, onDelete }) {
  const [name, setName] = useState(initial?.name || "");
  const [cat, setCat] = useState(initial?.cat || cats[0]?.id);
  const [points, setPoints] = useState(initial?.points ?? 2);
  const [confirmDel, setConfirmDel] = useState(false);
  return (
    <Overlay onClose={onClose}>
      <div style={S.modalTitle}>{initial ? "EDIT HABIT" : "NEW HABIT"}</div>
      <div style={S.label}>NAME</div>
      <input style={S.input} placeholder="e.g. Drink water" value={name} onChange={(e) => setName(e.target.value)} autoFocus />
      <div style={S.label}>CATEGORY</div>
      <div style={S.filterRow}>{cats.map((c) => <button key={c.id} onClick={() => setCat(c.id)} style={{ ...S.chip, background: cat === c.id ? "#111" : "transparent", color: cat === c.id ? "#fff" : "#777", borderColor: cat === c.id ? "#111" : "#ddd" }}>{c.label.toUpperCase()}</button>)}</div>
      <div style={{ ...S.label, marginTop: 16 }}>POINT VALUE — {points}</div>
      <input type="range" min="1" max="10" value={points} onChange={(e) => setPoints(+e.target.value)} style={{ width: "100%", accentColor: "#111" }} />
      <button style={S.saveBtn} disabled={!name.trim()} onClick={() => onSave({ name: name.trim(), cat, points })}>{initial ? "SAVE CHANGES" : "ADD HABIT"}</button>
      {onDelete && !confirmDel && <button style={S.deleteBtn} onClick={() => setConfirmDel(true)}>DELETE HABIT</button>}
      {onDelete && confirmDel && (
        <div style={S.confirmBox}>
          <div style={S.confirmText}>Delete “{initial.name}”? This can't be undone.</div>
          <div style={S.confirmRow}>
            <button style={{ ...S.confirmBtn, background: "#c0392b", color: "#fff" }} onClick={onDelete}>DELETE</button>
            <button style={{ ...S.confirmBtn, background: "transparent", color: "#888" }} onClick={() => setConfirmDel(false)}>CANCEL</button>
          </div>
        </div>
      )}
    </Overlay>
  );
}
function CatModal({ onClose, onSave }) {
  const [label, setLabel] = useState("");
  return <Overlay onClose={onClose}><div style={S.modalTitle}>NEW CATEGORY</div><input style={S.input} placeholder="Category name (e.g. Creativity)" value={label} onChange={(e) => setLabel(e.target.value)} autoFocus /><button style={S.saveBtn} disabled={!label} onClick={() => onSave(label)}>ADD CATEGORY</button></Overlay>;
}
function RewardModal({ onClose, onSave }) {
  const [name, setName] = useState(""); const [cost, setCost] = useState(20);
  return <Overlay onClose={onClose}><div style={S.modalTitle}>NEW REWARD</div><input style={S.input} placeholder="Reward name" value={name} onChange={(e) => setName(e.target.value)} autoFocus /><div style={S.label}>COST — {cost} TOKENS</div><input type="range" min="5" max="100" step="5" value={cost} onChange={(e) => setCost(+e.target.value)} style={{ width: "100%", accentColor: "#111" }} /><button style={S.saveBtn} disabled={!name} onClick={() => onSave({ name, cost })}>ADD REWARD</button></Overlay>;
}
function JournalModal({ day, setDay, dateLabel, onClose, F }) {
  const [text, setText] = useState(day.journal || "");
  return <Overlay onClose={onClose}><div style={S.modalTitle}>JOURNAL</div><div style={S.label}>{dateLabel.toUpperCase()}</div>{day.mood && <div style={S.journalMood}>Mood logged: {day.mood}/5</div>}<textarea style={{ ...S.textarea, fontFamily: F }} placeholder="What happened today? How did you feel?" value={text} onChange={(e) => setText(e.target.value)} autoFocus /><button style={S.saveBtn} onClick={() => { setDay({ journal: text }); onClose(); }}>SAVE ENTRY</button></Overlay>;
}
function Overlay({ children, onClose }) {
  return <div style={S.overlay} onClick={onClose}><div style={S.modal} onClick={(e) => e.stopPropagation()}><button style={S.closeBtn} onClick={onClose}>✕</button>{children}</div></div>;
}

/* ============================ STYLES ============================ */
const css = `*{box-sizing:border-box}::-webkit-scrollbar{width:0;height:0}input,textarea,button,select{font-family:inherit}`;
const S = {
  app: { display: "flex", justifyContent: "center", padding: 20, background: "#e8e6e1", minHeight: "100vh" },
  phone: { width: 390, height: 800, background: "#faf9f6", borderRadius: 44, overflow: "hidden", display: "flex", flexDirection: "column", boxShadow: "0 30px 80px rgba(0,0,0,.25)", border: "1px solid #ddd", position: "relative" },
  gradientHead: { position: "absolute", top: 0, left: 0, right: 0, height: 150, filter: "blur(8px)", transition: "opacity .4s" },
  headOverlay: { position: "relative", padding: "22px 24px 14px", display: "flex", justifyContent: "space-between", alignItems: "flex-end", zIndex: 2 },
  brandRow: { display: "flex", alignItems: "center", gap: 5 },
  brand: { fontSize: 24, fontWeight: 800, letterSpacing: 1, color: "#111" },
  dot: { width: 6, height: 6, borderRadius: "50%", display: "inline-block" },
  headerDate: { fontFamily: MONO, fontSize: 11, letterSpacing: 1, color: "#444" },
  body: { flex: 1, overflowY: "auto", padding: "8px 24px 30px", position: "relative", zIndex: 2 },
  label: { fontFamily: MONO, fontSize: 11, letterSpacing: 1.5, color: "#999", marginBottom: 10 },
  greeting: { fontSize: 24, fontWeight: 700, color: "#111", margin: "6px 0 16px" },

  dailyCard: { borderRadius: 20, padding: 18, marginBottom: 22 },
  quoteText: { fontSize: 17, lineHeight: 1.5, fontWeight: 500, marginTop: 4 },
  dailyMeta: { borderTop: "1px solid", paddingTop: 12, marginTop: 14 },
  miniLabel: { fontFamily: MONO, fontSize: 9.5, letterSpacing: 1 },
  miniText: { fontSize: 13, lineHeight: 1.5, marginTop: 4 },

  block: { marginBottom: 22 },
  moodRow: { display: "flex", gap: 6 },
  moodBtn: { flex: 1, border: "1px solid", borderRadius: 12, padding: "10px 1px", display: "flex", flexDirection: "column", alignItems: "center", cursor: "pointer", transition: "all .15s" },
  moodNum: { fontSize: 18, fontWeight: 700, lineHeight: 1 },
  moodLbl: { fontFamily: MONO, fontSize: 7.5, letterSpacing: .3, marginTop: 4 },

  healthCard: { background: "#fff", border: "1px solid #eee", borderRadius: 16, padding: 16, marginBottom: 22 },
  healthRow: { display: "flex", justifyContent: "space-between", alignItems: "center" },
  healthQ: { fontSize: 14, color: "#333", fontWeight: 500 },
  periodToggle: { fontFamily: MONO, fontSize: 11, letterSpacing: 1, border: "1.5px solid", borderRadius: 20, padding: "6px 14px", cursor: "pointer" },
  cycleInline: { display: "flex", flexDirection: "column", gap: 2, fontFamily: MONO, fontSize: 10.5, color: "#888", marginTop: 10, letterSpacing: .3, lineHeight: 1.5 },
  symptomWrap: { display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 },
  symptomChip: { fontFamily: MONO, fontSize: 10, letterSpacing: .5, padding: "6px 11px", borderRadius: 20, border: "1px solid", cursor: "pointer" },
  weightInputWrap: { display: "flex", alignItems: "center", gap: 6 },
  weightInput: { width: 70, padding: "8px 10px", border: "1px solid #ddd", borderRadius: 10, fontSize: 16, textAlign: "right", background: "#fff" },
  weightUnit: { fontFamily: MONO, fontSize: 11, color: "#999" },

  scoreRow: { display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 12 },
  scoreBig: { fontSize: 40, fontWeight: 800, color: "#111", lineHeight: 1, letterSpacing: -1 },
  scoreSlash: { fontSize: 16, fontWeight: 400, color: "#bbb" },
  track: { height: 6, background: "#ececec", borderRadius: 4, overflow: "hidden" },
  trackFill: { height: "100%", borderRadius: 4, transition: "width .4s" },

  catHeader: { display: "flex", justifyContent: "space-between", alignItems: "center", margin: "26px 0 14px" },
  addCatBtn: { fontFamily: MONO, fontSize: 10, letterSpacing: 1, border: "1px solid", background: "transparent", borderRadius: 20, padding: "6px 12px", cursor: "pointer" },
  catBlock: { marginBottom: 18, paddingBottom: 4, borderRadius: 12 },
  catTitleRow: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4, paddingBottom: 6, borderBottom: "1px solid #e6e6e6" },
  catTitle: { fontFamily: MONO, fontSize: 10.5, letterSpacing: 1.5, color: "#111", fontWeight: 700 },
  catDelBtn: { background: "none", border: "none", color: "#ccc", fontSize: 13, cursor: "pointer", padding: "2px 4px", lineHeight: 1 },
  catEmpty: { fontFamily: MONO, fontSize: 10.5, color: "#bbb", padding: "16px 0", letterSpacing: .5, lineHeight: 1.6 },
  row: { display: "flex", alignItems: "center", gap: 12, padding: "13px 0", borderBottom: "1px solid #f0f0f0", cursor: "pointer" },
  grip: { fontFamily: MONO, fontSize: 12, color: "#ccc", cursor: "grab", letterSpacing: -2 },
  check: { width: 22, height: 22, borderRadius: 6, border: "1.5px solid", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, transition: "all .15s" },
  checkMark: { color: "#fff", fontSize: 13, lineHeight: 1 },
  rowName: { fontSize: 15, fontWeight: 500 },
  rowCat: { fontFamily: MONO, fontSize: 9, letterSpacing: .8, color: "#bbb", marginTop: 3 },
  pts: { fontFamily: MONO, fontSize: 11, letterSpacing: .5, color: "#666", whiteSpace: "nowrap" },
  editBtn: { fontFamily: MONO, fontSize: 9, letterSpacing: .8, color: "#888", background: "#f0efe9", border: "1px solid #e0ded6", borderRadius: 8, cursor: "pointer", padding: "5px 9px", flexShrink: 0 },
  addBtn: { width: "100%", marginTop: 20, padding: 15, color: "#fff", border: "none", borderRadius: 14, fontFamily: MONO, fontSize: 12, letterSpacing: 1.5, cursor: "pointer" },
  journalBtn: { width: "100%", marginTop: 10, padding: 14, background: "transparent", color: "#111", border: "1px solid", borderRadius: 14, fontFamily: MONO, fontSize: 11, letterSpacing: 1.2, cursor: "pointer" },
  legend: { fontFamily: MONO, fontSize: 9, letterSpacing: .5, color: "#bbb", marginTop: 14, lineHeight: 1.7 },

  // journals
  journalCard: { background: "#fff", border: "1px solid #eee", borderRadius: 14, padding: 16, marginBottom: 12, cursor: "pointer" },
  journalCardHead: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 },
  journalCardDate: { fontSize: 15, fontWeight: 600, color: "#111" },
  journalMoodTag: { fontFamily: MONO, fontSize: 10, color: "#fff", background: "#111", borderRadius: 20, padding: "3px 9px" },
  journalCardText: { fontSize: 14, lineHeight: 1.55, color: "#444" },
  journalCardMeta: { fontFamily: MONO, fontSize: 9, letterSpacing: .8, color: "#c0395b", marginTop: 8 },

  // calendar
  calNav: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 },
  calArrow: { background: "none", border: "none", fontSize: 24, color: "#111", cursor: "pointer", padding: "0 8px" },
  calMonth: { fontSize: 17, fontWeight: 700, color: "#111" },
  predictCard: { display: "flex", alignItems: "center", gap: 10, background: "#fff5f7", border: "1px solid #f3d4dc", borderRadius: 12, padding: "12px 14px", marginBottom: 16 },
  predictDot: { width: 10, height: 10, borderRadius: "50%", border: "1.5px solid #c0395b", flexShrink: 0 },
  predictText: { fontSize: 12.5, color: "#92344a", lineHeight: 1.4 },
  weekdays: { display: "grid", gridTemplateColumns: "repeat(7,1fr)", marginBottom: 6 },
  weekday: { fontFamily: MONO, fontSize: 10, color: "#bbb", textAlign: "center" },
  calGrid: { display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 4 },
  calCell: { position: "relative", aspectRatio: "1", borderRadius: 10, border: "1px solid #eee", background: "#fff", cursor: "pointer", overflow: "hidden", display: "flex", alignItems: "flex-start", justifyContent: "flex-start", padding: 4 },
  calNum: { fontFamily: MONO, fontSize: 10, color: "#444", position: "relative", zIndex: 2 },
  calFill: { position: "absolute", inset: 0, zIndex: 1 },
  calMood: { position: "absolute", bottom: 2, right: 4, fontFamily: MONO, fontSize: 9, color: "#111", fontWeight: 700, zIndex: 2 },
  periodMark: { position: "absolute", top: 4, right: 4, width: 7, height: 7, borderRadius: "50%", zIndex: 2 },

  balanceCard: { borderRadius: 20, padding: 20, marginBottom: 22, textAlign: "center" },
  balanceBig: { fontSize: 48, fontWeight: 800, letterSpacing: -1, lineHeight: 1, marginTop: 4 },
  redeemBtn: { border: "none", color: "#fff", borderRadius: 10, padding: "8px 14px", fontFamily: MONO, fontSize: 10, letterSpacing: 1, fontWeight: 700 },
  list: { display: "flex", flexDirection: "column" },

  // summary
  summaryHero: { borderRadius: 20, padding: 24, textAlign: "center", marginBottom: 18, color: "#fff" },
  summaryPoints: { fontSize: 52, fontWeight: 800, letterSpacing: -2, lineHeight: 1 },
  summaryPointsLbl: { fontFamily: MONO, fontSize: 10, letterSpacing: 1.5, color: "#ffffffcc", marginTop: 6 },
  subTabRow: { display: "flex", gap: 6, marginBottom: 20, flexWrap: "wrap" },
  subTab: { fontFamily: MONO, fontSize: 10, letterSpacing: 1, padding: "8px 14px", borderRadius: 20, border: "1px solid", cursor: "pointer" },
  statGrid: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 16 },
  statBox: { background: "#fff", border: "1px solid #eee", borderRadius: 14, padding: 16 },
  statValue: { fontSize: 24, fontWeight: 800, color: "#111" },
  barTop: { display: "flex", justifyContent: "space-between", fontFamily: MONO, fontSize: 11, color: "#666", marginBottom: 6 },
  analysisCard: { background: "#fff", border: "1px solid #eee", borderRadius: 16, padding: 18, marginTop: 22 },
  analysisText: { fontSize: 13.5, lineHeight: 1.6, color: "#444", margin: 0 },
  weightRow: { display: "flex", alignItems: "center", justifyContent: "space-between", padding: "11px 0", borderBottom: "1px solid #eee" },
  weightDate: { fontSize: 13, color: "#444", flex: 1 },
  weightVal: { fontFamily: MONO, fontSize: 12, color: "#111", width: 80, textAlign: "right" },
  weightDelta: { fontFamily: MONO, fontSize: 11, width: 64, textAlign: "right" },

  toggleRow: { display: "flex", gap: 8 },
  toggleBtn: { flex: 1, padding: 12, border: "1px solid #111", borderRadius: 12, fontFamily: MONO, fontSize: 11, letterSpacing: 1.5, cursor: "pointer" },
  themeGrid: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 },
  themeSwatch: { height: 64, borderRadius: 14, border: "none", cursor: "pointer", display: "flex", alignItems: "flex-end", padding: 10 },
  themeName: { fontFamily: MONO, fontSize: 10, letterSpacing: 1, color: "#fff", textShadow: "0 1px 4px rgba(0,0,0,.4)" },
  photoRow: { display: "flex", gap: 10 },
  extractedRow: { display: "flex", alignItems: "center", gap: 12, marginTop: 14 },
  extractedPreview: { width: 80, height: 40, borderRadius: 10 },
  extractedNote: { fontFamily: MONO, fontSize: 10, color: "#999", letterSpacing: .5 },
  fontList: { display: "flex", flexDirection: "column", gap: 8 },
  fontBtn: { padding: "14px 16px", border: "1px solid", borderRadius: 12, cursor: "pointer", fontSize: 19, textAlign: "left" },
  miniText2: { fontFamily: MONO, fontSize: 10, color: "#999", margin: "12px 0 6px", letterSpacing: .5 },
  switchRow: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 0", borderTop: "1px solid #eee" },
  switchLbl: { fontSize: 15, color: "#111", fontWeight: 500 },
  switch: { width: 44, height: 26, borderRadius: 20, border: "none", cursor: "pointer", padding: 3, transition: "background .2s" },
  switchKnob: { display: "block", width: 20, height: 20, borderRadius: "50%", background: "#fff", transition: "transform .2s" },
  indent: { paddingLeft: 4, marginBottom: 6 },
  intBtn: { fontFamily: MONO, fontSize: 10, letterSpacing: 1, padding: "9px 16px", border: "1px solid", borderRadius: 10, cursor: "pointer" },
  dataNote: { fontSize: 12.5, color: "#888", lineHeight: 1.6 },
  backupStatus: { fontFamily: MONO, fontSize: 10, color: "#aaa", letterSpacing: .3, marginTop: 12 },
  reminderBanner: { background: "#111", borderRadius: 16, padding: 16, marginBottom: 20 },
  reminderText: { color: "#fff", fontSize: 14, lineHeight: 1.5, marginBottom: 12 },
  reminderActions: { display: "flex", gap: 8 },
  reminderBtn: { flex: 1, padding: "10px 0", border: "1px solid #fff3", borderRadius: 10, fontFamily: MONO, fontSize: 10.5, letterSpacing: 1, cursor: "pointer" },

  tabBar: { display: "flex", borderTop: "1px solid #ececec", background: "#faf9f6", position: "relative", zIndex: 2 },
  tabBtn: { flex: 1, padding: "14px 0 20px", background: "none", border: "none", borderTop: "1px solid transparent", fontFamily: MONO, fontSize: 8.5, letterSpacing: .5, cursor: "pointer" },

  overlay: { position: "fixed", inset: 0, background: "rgba(20,20,20,.45)", display: "flex", alignItems: "center", justifyContent: "center", padding: 24, zIndex: 100 },
  modal: { background: "#faf9f6", borderRadius: 24, padding: 26, width: "100%", maxWidth: 340, position: "relative", maxHeight: "86vh", overflowY: "auto" },
  closeBtn: { position: "absolute", top: 18, right: 18, background: "none", border: "none", fontSize: 16, color: "#999", cursor: "pointer" },
  modalTitle: { fontFamily: MONO, fontSize: 14, letterSpacing: 2, fontWeight: 700, color: "#111", marginBottom: 18 },
  filterRow: { display: "flex", flexWrap: "wrap", gap: 6 },
  chip: { fontFamily: MONO, fontSize: 9.5, letterSpacing: .8, padding: "6px 11px", borderRadius: 20, border: "1px solid", cursor: "pointer", whiteSpace: "nowrap" },
  input: { width: "100%", padding: "13px 14px", border: "1px solid #ddd", borderRadius: 12, fontSize: 16, background: "#fff", marginBottom: 14 },
  textarea: { width: "100%", minHeight: 150, padding: 14, border: "1px solid #ddd", borderRadius: 12, fontSize: 15, lineHeight: 1.6, resize: "vertical", background: "#fff", marginTop: 12, marginBottom: 4 },
  journalMood: { fontFamily: MONO, fontSize: 11, color: "#888", marginTop: 8 },
  saveBtn: { width: "100%", marginTop: 18, padding: 15, background: "#111", color: "#fff", border: "none", borderRadius: 14, fontFamily: MONO, fontSize: 12, letterSpacing: 1.5, cursor: "pointer" },
  deleteBtn: { width: "100%", marginTop: 10, padding: 13, background: "none", color: "#c0392b", border: "none", fontFamily: MONO, fontSize: 11, letterSpacing: 1, cursor: "pointer" },
  confirmBox: { marginTop: 14, padding: 14, background: "#fbeaea", border: "1px solid #f0cccc", borderRadius: 12 },
  confirmText: { fontSize: 13, color: "#a3342a", lineHeight: 1.5, marginBottom: 12 },
  confirmRow: { display: "flex", gap: 8 },
  confirmBtn: { flex: 1, padding: "10px 0", border: "1px solid #e0bcbc", borderRadius: 10, fontFamily: MONO, fontSize: 10.5, letterSpacing: 1, cursor: "pointer" },

  // lock screen
  // welcome / onboarding
  welcomeWrap: { width: 390, height: 800, background: "#faf9f6", borderRadius: 44, overflow: "hidden", position: "relative", boxShadow: "0 30px 80px rgba(0,0,0,.25)", border: "1px solid #ddd", display: "flex", alignItems: "center", justifyContent: "center" },
  welcomeGradient: { position: "absolute", top: 0, left: 0, right: 0, height: 280, filter: "blur(30px)", opacity: .9 },
  welcomeInner: { position: "relative", zIndex: 2, padding: "0 36px", width: "100%", display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" },
  welcomeBrand: { fontSize: 42, fontWeight: 800, letterSpacing: 4, color: "#111", marginBottom: 10 },
  welcomeTagline: { fontSize: 15, color: "#555", marginBottom: 54, lineHeight: 1.5 },
  welcomeQ: { fontFamily: MONO, fontSize: 11, letterSpacing: 1.5, color: "#999", marginBottom: 16 },
  welcomePrimary: { width: "100%", padding: 16, background: "#111", color: "#fff", border: "none", borderRadius: 14, fontFamily: MONO, fontSize: 12, letterSpacing: 1.5, cursor: "pointer", marginBottom: 10 },
  welcomeSecondary: { width: "100%", padding: 16, background: "transparent", color: "#111", border: "1px solid #ccc", borderRadius: 14, fontFamily: MONO, fontSize: 12, letterSpacing: 1.5, cursor: "pointer" },
  welcomeNote: { fontSize: 12, color: "#999", lineHeight: 1.5, marginTop: 22 },

  lockWrap: { width: 390, height: 800, background: "#faf9f6", borderRadius: 44, overflow: "hidden", position: "relative", boxShadow: "0 30px 80px rgba(0,0,0,.25)", border: "1px solid #ddd", display: "flex", alignItems: "center", justifyContent: "center" },
  lockGradient: { position: "absolute", inset: 0, filter: "blur(20px)" },
  lockInner: { position: "relative", zIndex: 2, display: "flex", flexDirection: "column", alignItems: "center", width: "100%", padding: "0 40px" },
  lockBrand: { fontSize: 30, fontWeight: 800, letterSpacing: 3, color: "#111", marginBottom: 40 },
  lockPrompt: { fontFamily: MONO, fontSize: 11, letterSpacing: 1, color: "#444", marginBottom: 22 },
  lockDots: { display: "flex", gap: 14, marginBottom: 44 },
  lockDot: { width: 14, height: 14, borderRadius: "50%", border: "1.5px solid", transition: "all .15s" },
  keypad: { display: "grid", gridTemplateColumns: "repeat(3, 70px)", gap: 16, justifyContent: "center" },
  key: { width: 70, height: 70, borderRadius: "50%", border: "1px solid #d8d6cf", background: "rgba(255,255,255,.6)", fontSize: 26, fontWeight: 500, color: "#111", cursor: "pointer", backdropFilter: "blur(4px)" },
  keyGhost: { border: "none", background: "transparent", fontSize: 16, fontFamily: MONO, letterSpacing: 1 },
  pinError: { fontFamily: MONO, fontSize: 10.5, color: "#c0392b", letterSpacing: .5, marginTop: -6, marginBottom: 8 },
  pinNote: { fontSize: 12, color: "#999", lineHeight: 1.5, marginBottom: 4 },
};
