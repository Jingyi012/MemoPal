import { useEffect, useMemo, useRef, useState } from "react";

type Screen =
  | "welcome"
  | "learner"
  | "goal"
  | "level"
  | "lesson-start"
  | "discover"
  | "listen"
  | "speak"
  | "spell"
  | "room-intro"
  | "room"
  | "recall"
  | "success"
  | "save"
  | "share"
  | "home"
  | "review"
  | "daily-review"
  | "learning-path"
  | "courses"
  | "course-detail"
  | "lesson-detail"
  | "lesson-complete"
  | "memory-academy"
  | "techniques"
  | "technique-detail"
  | "rooms"
  | "room-detail"
  | "room-creator"
  | "review-dashboard"
  | "weak-words"
  | "vocabulary"
  | "progress-dashboard"
  | "calendar"
  | "achievements"
  | "statistics"
  | "profile"
  | "edit-profile"
  | "preferences"
  | "notifications"
  | "settings"
  | "family"
  | "parent-dashboard"
  | "child-progress"
  | "word-lists"
  | "input-method"
  | "word-input"
  | "upload"
  | "word-edit"
  | "organize"
  | "choose-room"
  | "custom-ready";
type Learner = "Kid" | "Teen" | "Adult";
type Goal = "English" | "Chinese" | "Malay" | "Memory Skills";
type Level = "Just starting" | "Know a little" | "Pretty confident";
type Word = { en: string; zh: string; art: string; color: string };
type Placement = Record<string, number>;

const englishWords: Word[] = [
  { en: "Apple", zh: "苹果", art: "apple", color: "#F4A08B" },
  { en: "Cat", zh: "猫", art: "cat", color: "#F4C95D" },
  { en: "Dog", zh: "狗", art: "dog", color: "#D9A982" },
  { en: "Book", zh: "书", art: "book", color: "#86C8E8" },
  { en: "Chair", zh: "椅子", art: "chair", color: "#E6B985" },
  { en: "Door", zh: "门", art: "door", color: "#8BCBBE" },
  { en: "Flower", zh: "花", art: "flower", color: "#F2A7C2" },
  { en: "Sun", zh: "太阳", art: "sun", color: "#F4C95D" },
  { en: "Water", zh: "水", art: "water", color: "#7EC8EA" },
  { en: "Star", zh: "星星", art: "star", color: "#F4C95D" },
];

const lessonSets: Record<Goal, Word[]> = {
  English: englishWords,
  Chinese: [
    { en: "Hello", zh: "你好", art: "hello", color: "#F4A08B" },
    { en: "Thanks", zh: "谢谢", art: "thanks", color: "#F4C95D" },
    { en: "Friend", zh: "朋友", art: "friend", color: "#86C8E8" },
    { en: "Home", zh: "家", art: "home", color: "#E6B985" },
    { en: "Tea", zh: "茶", art: "tea", color: "#8BCBBE" },
    { en: "Rice", zh: "米饭", art: "rice", color: "#F2A7C2" },
    { en: "Good", zh: "好", art: "good", color: "#F4C95D" },
    { en: "Water", zh: "水", art: "water", color: "#7EC8EA" },
    { en: "Moon", zh: "月亮", art: "moon", color: "#A8B8E8" },
    { en: "Goodbye", zh: "再见", art: "bye", color: "#F4A08B" },
  ],
  Malay: [
    { en: "Hello", zh: "Helo", art: "hello", color: "#F4A08B" },
    { en: "Thanks", zh: "Terima kasih", art: "thanks", color: "#F4C95D" },
    { en: "Friend", zh: "Kawan", art: "friend", color: "#86C8E8" },
    { en: "Home", zh: "Rumah", art: "home", color: "#E6B985" },
    { en: "Book", zh: "Buku", art: "book", color: "#8BCBBE" },
    { en: "Flower", zh: "Bunga", art: "flower", color: "#F2A7C2" },
    { en: "Sun", zh: "Matahari", art: "sun", color: "#F4C95D" },
    { en: "Water", zh: "Air", art: "water", color: "#7EC8EA" },
    { en: "Star", zh: "Bintang", art: "star", color: "#A8B8E8" },
    { en: "Goodbye", zh: "Selamat tinggal", art: "bye", color: "#F4A08B" },
  ],
  "Memory Skills": [
    { en: "Notice", zh: "Look closely", art: "eye", color: "#F4A08B" },
    { en: "Picture", zh: "Make it vivid", art: "picture", color: "#F4C95D" },
    { en: "Place", zh: "Choose a spot", art: "place", color: "#86C8E8" },
    { en: "Connect", zh: "Link ideas", art: "connect", color: "#E6B985" },
    { en: "Imagine", zh: "Make it strange", art: "imagine", color: "#8BCBBE" },
    { en: "Explore", zh: "Walk the route", art: "explore", color: "#F2A7C2" },
    { en: "Pause", zh: "Give it space", art: "pause", color: "#F4C95D" },
    { en: "Recall", zh: "Find it again", art: "recall", color: "#7EC8EA" },
    { en: "Check", zh: "See what stuck", art: "check", color: "#A8B8E8" },
    { en: "Repeat", zh: "Strengthen it", art: "repeat", color: "#F4A08B" },
  ],
};

const locations = [
  { name: "Door", x: 11, y: 26 },
  { name: "Sofa", x: 43, y: 55 },
  { name: "Bookshelf", x: 83, y: 34 },
  { name: "Window", x: 47, y: 24 },
  { name: "Floor Lamp", x: 72, y: 41 },
  { name: "Table", x: 55, y: 70 },
  { name: "Rug", x: 44, y: 82 },
  { name: "Plant", x: 21, y: 56 },
  { name: "Clock", x: 68, y: 19 },
  { name: "Cabinet", x: 83, y: 66 },
];

const associations = [
  "A shiny {word} swings from the door!",
  "A giant {word} bounces on the sofa!",
  "{word} peeks between the books!",
  "A huge {word} taps on the window!",
  "The lamp shines a {word} spotlight!",
  "A tiny {word} dances on the table!",
  "The rug rolls around the {word}!",
  "A {word} grows from the plant!",
  "The clock chimes “{word}”!",
  "A cupboard full of {word} bursts open!",
];

const iconPaths: Record<string, React.ReactNode> = {
  back: <path d="M15 18l-6-6 6-6M9 12h11" />,
  volume: (
    <>
      <path d="M11 5L6 9H3v6h3l5 4V5z" />
      <path d="M15 9a4 4 0 010 6M18 6a8 8 0 010 12" />
    </>
  ),
  check: <path d="M5 12l4 4L19 7" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  mic: (
    <>
      <path d="M12 3a3 3 0 00-3 3v6a3 3 0 006 0V6a3 3 0 00-3-3z" />
      <path d="M5 11v1a7 7 0 0014 0v-1M12 19v3M8 22h8" />
    </>
  ),
  share: (
    <>
      <circle cx="18" cy="5" r="2" />
      <circle cx="6" cy="12" r="2" />
      <circle cx="18" cy="19" r="2" />
      <path d="M8 11l8-5M8 13l8 5" />
    </>
  ),
  home: (
    <>
      <path d="M3 11l9-8 9 8" />
      <path d="M5 10v10h14V10M9 20v-6h6v6" />
    </>
  ),
  room: (
    <>
      <rect x="3" y="5" width="18" height="15" rx="2" />
      <path d="M3 10h18M9 10v10" />
    </>
  ),
  chart: (
    <>
      <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0116 0" />
    </>
  ),
  review: (
    <>
      <path d="M20 7h-7a6 6 0 100 12h3" />
      <path d="M16 3l4 4-4 4M9 9l3 3-3 3" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="M16 16l5 5" />
    </>
  ),
  book: (
    <>
      <path d="M4 5a3 3 0 013-2h5v17H7a3 3 0 00-3 2zM20 5a3 3 0 00-3-2h-5v17h5a3 3 0 013 2z" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  upload: (
    <>
      <path d="M12 16V4M7 9l5-5 5 5M4 20h16" />
    </>
  ),
  bell: (
    <>
      <path d="M18 9a6 6 0 00-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19 12a7 7 0 00-.1-1l2-2-2-3-3 1a7 7 0 00-2-1l-1-3H9L8 6a7 7 0 00-2 1L3 6 1 9l2 2a7 7 0 000 2l-2 2 2 3 3-1a7 7 0 002 1l1 3h4l1-3a7 7 0 002-1l3 1 2-3-2-2a7 7 0 000-1z" />
    </>
  ),
  trophy: (
    <>
      <path d="M8 4h8v5a4 4 0 01-8 0zM12 13v5M8 21h8M9 18h6M8 6H4v2a4 4 0 004 4M16 6h4v2a4 4 0 01-4 4" />
    </>
  ),
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M7 3v4M17 3v4M3 10h18" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="10" width="14" height="11" rx="2" />
      <path d="M8 10V7a4 4 0 018 0v3" />
    </>
  ),
  star: <path d="M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" />,
  grid: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
    </>
  ),
  camera: (
    <>
      <path d="M4 7h4l2-3h4l2 3h4v13H4z" />
      <circle cx="12" cy="13" r="4" />
    </>
  ),
};

function Icon({ name, size = 24 }: { name: string; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {iconPaths[name]}
    </svg>
  );
}

function MemoFishMascot({
  mood = "happy",
  size = 150,
}: {
  mood?: "happy" | "curious" | "excited";
  size?: number;
}) {
  return (
    <div
      className={`memo-fish ${mood}`}
      style={{ width: size, height: size * 0.76 }}
      aria-label={`Memo the fish looks ${mood}`}
    >
      <svg viewBox="0 0 190 145" role="img">
        <defs>
          <linearGradient id="fishBody" x1="0" x2="1" y1="0" y2="1">
            <stop stopColor="#48D4C3" />
            <stop offset="1" stopColor="#159D93" />
          </linearGradient>
          <filter id="fishShadow">
            <feDropShadow dx="0" dy="8" stdDeviation="7" floodColor="#15877d" floodOpacity=".2" />
          </filter>
        </defs>
        <g filter="url(#fishShadow)">
          <path d="M45 74C18 50 7 51 10 82c2 27 16 31 39 10z" fill="#77DED0" />
          <path
            d="M50 42C70 13 108 7 144 25c38 20 43 65 7 92-36 27-87 15-104-17-9-17-8-40 3-58z"
            fill="url(#fishBody)"
          />
          <path d="M83 26c6-17 28-21 39-8-11 4-19 10-24 18z" fill="#20B8A7" />
          <path d="M88 117c9 18 31 18 40 3-13 0-22-4-28-11z" fill="#159D93" />
          <circle cx="125" cy="55" r="15" fill="#fff" />
          <circle cx="131" cy="58" r="6" fill="#263C45" />
          <circle cx="133" cy="55" r="2.2" fill="#fff" />
          <path
            d={mood === "curious" ? "M139 82c7-2 12 2 12 7" : "M131 82c8 10 21 8 26-2"}
            fill="none"
            stroke="#165F62"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <circle cx="116" cy="79" r="7" fill="#F6A99A" opacity=".55" />
          <path
            d="M72 68c-12-6-18 10-8 18 8 6 20 2 22-7"
            fill="#77DED0"
            stroke="#14988F"
            strokeWidth="2"
          />
        </g>
        {mood === "excited" && (
          <g fill="#F4C95D">
            <path d="M162 13l3 7 7 2-7 3-3 7-3-7-7-3 7-2z" />
            <circle cx="177" cy="50" r="4" />
          </g>
        )}
      </svg>
    </div>
  );
}

function PrimaryButton({
  children,
  onClick,
  disabled = false,
  className = "",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button className={`primary-btn ${className}`} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  );
}
function SecondaryButton({
  children,
  onClick,
  className = "",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  className?: string;
}) {
  return (
    <button className={`secondary-btn ${className}`} onClick={onClick}>
      {children}
    </button>
  );
}
function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <button className="icon-btn back-btn" onClick={onClick} aria-label="Go back">
      <Icon name="back" />
    </button>
  );
}

function OnboardingProgress({ step }: { step: number }) {
  return (
    <div className="onboard-progress">
      <span>{step} of 3</span>
      <div>
        {[1, 2, 3].map((i) => (
          <i key={i} className={i <= step ? "active" : ""} />
        ))}
      </div>
    </div>
  );
}
function LessonProgress({ value, label }: { value: number; label?: string }) {
  return (
    <div className="lesson-progress" aria-label={`${Math.round(value * 100)} percent complete`}>
      <div className="progress-track">
        <span style={{ width: `${Math.max(3, value * 100)}%` }} />
      </div>
      {label && <small>{label}</small>}
    </div>
  );
}

function WordIllustration({
  word,
  size = "large",
}: {
  word: Word;
  size?: "small" | "medium" | "large";
}) {
  const a = word.art;
  return (
    <div
      className={`word-art ${size}`}
      style={{ "--art": word.color } as React.CSSProperties}
      aria-label={`${word.en} illustration`}
    >
      <svg viewBox="0 0 160 140">
        <ellipse cx="80" cy="122" rx="45" ry="8" fill="#263C45" opacity=".08" />
        {a === "apple" ? (
          <>
            <path
              d="M80 40c-26-18-49 3-45 37 5 42 31 53 45 42 14 11 41 0 45-42 4-34-20-55-45-37z"
              fill="#F16F61"
            />
            <path
              d="M80 43c0-18 10-24 18-27"
              stroke="#604A3D"
              strokeWidth="7"
              strokeLinecap="round"
            />
            <path d="M86 27c12-11 27-6 30 3-11 8-22 8-30-3z" fill="#56AD73" />
            <circle cx="61" cy="64" r="8" fill="#fff" opacity=".35" />
          </>
        ) : a === "cat" ? (
          <>
            <path
              d="M45 53l8-28 24 18h12l24-18 5 31c13 29-4 65-37 65-36 0-50-38-36-68z"
              fill="#F1B85B"
            />
            <path d="M61 72h1M100 72h1" stroke="#263C45" strokeWidth="8" strokeLinecap="round" />
            <path
              d="M72 88l8 5 8-5M80 93v6"
              stroke="#6C5542"
              strokeWidth="4"
              fill="none"
              strokeLinecap="round"
            />
            <path
              d="M51 88H25M53 96l-24 7M108 88h27M106 96l25 8"
              stroke="#6C5542"
              strokeWidth="3"
            />
          </>
        ) : a === "dog" ? (
          <>
            <path d="M52 42C63 25 98 27 109 46l-2 48c-10 32-48 32-58 0z" fill="#D89B6B" />
            <path d="M53 46C32 28 25 56 42 79l13-5M107 46c21-18 28 10 11 33l-13-5" fill="#A96F4A" />
            <circle cx="66" cy="69" r="5" fill="#263C45" />
            <circle cx="94" cy="69" r="5" fill="#263C45" />
            <path d="M70 87q10 10 20 0" fill="#604A3D" />
            <path d="M80 92v9" stroke="#604A3D" strokeWidth="3" />
          </>
        ) : a === "book" ? (
          <>
            <path d="M28 39q28-10 52 8v70q-25-18-52-7z" fill="#58A9D4" />
            <path d="M132 39q-28-10-52 8v70q25-18 52-7z" fill="#75C2E8" />
            <path d="M80 48v69" stroke="#367FA5" strokeWidth="4" />
            <path
              d="M42 57h25M42 69h25M94 57h25M94 69h25"
              stroke="#fff"
              strokeWidth="4"
              opacity=".7"
            />
          </>
        ) : a === "chair" ? (
          <>
            <path d="M47 28h66v57H47z" rx="8" fill="#D6A267" />
            <path d="M40 76h80v27H40z" fill="#E5B77F" />
            <path
              d="M50 99l-5 25M110 99l5 25"
              stroke="#9B6C43"
              strokeWidth="9"
              strokeLinecap="round"
            />
            <path d="M56 39h48v34H56z" fill="#F2CF9C" />
          </>
        ) : a === "door" ? (
          <>
            <path d="M43 16h76v108H43z" fill="#B77C52" />
            <path d="M53 27h56v97H53z" fill="#D09A66" />
            <rect x="61" y="36" width="40" height="31" rx="3" fill="#E6B985" />
            <rect x="61" y="76" width="40" height="34" rx="3" fill="#E6B985" />
            <circle cx="97" cy="73" r="5" fill="#F4C95D" />
          </>
        ) : a === "flower" ? (
          <>
            <path
              d="M80 73v50M80 94c-14-15-27-8-29 2 14 7 23 4 29-2zM80 105c14-15 27-8 29 2-14 7-23 4-29-2z"
              stroke="#4EA66B"
              strokeWidth="7"
              fill="#69BE7E"
            />
            <g fill="#F09AB8">
              <circle cx="80" cy="50" r="18" />
              <circle cx="59" cy="56" r="17" />
              <circle cx="101" cy="56" r="17" />
              <circle cx="66" cy="37" r="17" />
              <circle cx="94" cy="37" r="17" />
            </g>
            <circle cx="80" cy="51" r="15" fill="#F4C95D" />
          </>
        ) : a === "sun" ? (
          <>
            <g stroke="#F4C95D" strokeWidth="9" strokeLinecap="round">
              <path d="M80 12v18M80 110v18M20 70h19M121 70h19M37 27l14 14M109 99l14 14M123 27l-14 14M51 99l-14 14" />
            </g>
            <circle cx="80" cy="70" r="35" fill="#F4C95D" />
            <circle cx="67" cy="66" r="4" fill="#8B6A25" />
            <circle cx="94" cy="66" r="4" fill="#8B6A25" />
            <path d="M68 82q12 12 24 0" stroke="#8B6A25" strokeWidth="4" fill="none" />
          </>
        ) : a === "water" ? (
          <>
            <path d="M80 14c15 26 39 50 39 76a39 39 0 01-78 0c0-26 24-50 39-76z" fill="#65BFE7" />
            <path
              d="M56 88c2 18 16 26 28 26"
              stroke="#fff"
              strokeWidth="7"
              opacity=".55"
              fill="none"
              strokeLinecap="round"
            />
          </>
        ) : a === "star" ? (
          <>
            <path d="M80 12l17 35 39 6-28 27 7 39-35-18-35 18 7-39-28-27 39-6z" fill="#F4C95D" />
            <circle cx="66" cy="65" r="4" fill="#83691F" />
            <circle cx="94" cy="65" r="4" fill="#83691F" />
            <path d="M67 80q13 11 26 0" stroke="#83691F" strokeWidth="4" fill="none" />
          </>
        ) : (
          <>
            <circle cx="80" cy="65" r="47" fill="var(--art)" />
            <path
              d="M54 65l18 18 35-39"
              fill="none"
              stroke="#fff"
              strokeWidth="10"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle
              cx="80"
              cy="65"
              r="55"
              fill="none"
              stroke="var(--art)"
              strokeWidth="4"
              strokeDasharray="4 9"
            />
          </>
        )}
      </svg>
    </div>
  );
}

function AudioPlayButton({ word, compact = false }: { word: Word; compact?: boolean }) {
  const speak = () => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(word.en);
      utter.lang = "en-US";
      utter.rate = 0.82;
      window.speechSynthesis.speak(utter);
    }
  };
  return (
    <button
      className={`audio-btn ${compact ? "compact" : ""}`}
      onClick={speak}
      aria-label={`Hear ${word.en}`}
    >
      <Icon name="volume" size={compact ? 20 : 25} />
      {!compact && <span>Listen</span>}
    </button>
  );
}

function VocabularyCard({ word }: { word: Word }) {
  return (
    <div className="vocab-card">
      <div className="vocab-art-wrap">
        <WordIllustration word={word} />
      </div>
      <div className="word-row">
        <div>
          <h2>{word.en.toUpperCase()}</h2>
          <p>{word.zh}</p>
        </div>
        <AudioPlayButton word={word} compact />
      </div>
    </div>
  );
}

function QuestionOptionCard({
  title,
  subtitle,
  art,
  onClick,
}: {
  title: string;
  subtitle: string;
  art: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button className="question-card" onClick={onClick}>
      <span className="question-art">{art}</span>
      <span>
        <strong>{title}</strong>
        <small>{subtitle}</small>
      </span>
      <b>›</b>
    </button>
  );
}

function AnswerChoice({
  word,
  onClick,
  state = "idle",
}: {
  word: Word;
  onClick: () => void;
  state?: "idle" | "correct" | "wrong";
}) {
  return (
    <button className={`answer-choice ${state}`} onClick={onClick} disabled={state !== "idle"}>
      <WordIllustration word={word} size="small" />
      <strong>{word.en}</strong>
      {state === "correct" && (
        <span className="answer-mark">
          <Icon name="check" size={16} />
        </span>
      )}
    </button>
  );
}

function LetterTile({
  letter,
  onClick,
  used = false,
}: {
  letter: string;
  onClick: () => void;
  used?: boolean;
}) {
  return (
    <button className={`letter-tile ${used ? "used" : ""}`} onClick={onClick} disabled={used}>
      {letter}
    </button>
  );
}

function MicrophoneButton({ active, onClick }: { active: boolean; onClick: () => void }) {
  return (
    <button
      className={`mic-btn ${active ? "active" : ""}`}
      onClick={onClick}
      aria-label={active ? "Stop listening" : "Start speaking"}
    >
      <Icon name="mic" size={32} />
      {active && <span className="pulse-ring" />}
    </button>
  );
}

function AchievementBadge({ small = false }: { small?: boolean }) {
  return (
    <div className={`achievement-badge ${small ? "small" : ""}`}>
      <svg viewBox="0 0 120 130">
        <path d="M34 91l-9 32 35-13 35 13-9-32" fill="#E8A93F" />
        <circle cx="60" cy="58" r="48" fill="#F4C95D" stroke="#fff" strokeWidth="7" />
        <path d="M60 27l9 18 20 3-15 14 4 20-18-10-18 10 4-20-15-14 20-3z" fill="#fff" />
        <path
          d="M52 62l6 6 13-14"
          stroke="#20B8A7"
          strokeWidth="5"
          fill="none"
          strokeLinecap="round"
        />
      </svg>
      <span>Room One</span>
    </div>
  );
}

function XPReward({ xp }: { xp: number }) {
  return (
    <div className="xp-reward">
      <span>+</span>
      {xp}
      <small>XP</small>
    </div>
  );
}

function MemoryRoom({
  placements,
  activeLocation,
  onHotspot,
  testMode = false,
}: {
  placements: Placement;
  activeLocation?: number;
  onHotspot?: (i: number) => void;
  testMode?: boolean;
}) {
  return (
    <div className={`memory-room ${testMode ? "test-mode" : ""}`}>
      <svg
        viewBox="0 0 390 430"
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label="A cozy illustrated living room"
      >
        <defs>
          <linearGradient id="wall" x1="0" y1="0" x2="1" y2="1">
            <stop stopColor="#FFF7E8" />
            <stop offset="1" stopColor="#F4E5CC" />
          </linearGradient>
          <linearGradient id="floor" x1="0" x2="0" y1="0" y2="1">
            <stop stopColor="#DFBC8D" />
            <stop offset="1" stopColor="#C99462" />
          </linearGradient>
        </defs>
        <path d="M18 52L194 8l177 44v232L194 418 18 284z" fill="url(#wall)" />
        <path d="M18 284l176-61 177 61-177 134z" fill="url(#floor)" />
        <path d="M18 52l176 48v123L18 284z" fill="#FFF4E4" />
        <path d="M194 100l177-48v232l-177-61z" fill="#F5E5CD" />
        <g id="window">
          <path d="M129 90l95 13v82l-95-4z" fill="#8CCBE5" stroke="#fff" strokeWidth="8" />
          <path d="M176 97v85M129 135l95 3" stroke="#fff" strokeWidth="5" />
          <circle cx="151" cy="116" r="13" fill="#F7DB75" opacity=".85" />
        </g>
        <g id="door">
          <path d="M27 117l64 9v143l-64 16z" fill="#B97B55" />
          <path d="M37 129l44 5v124l-44 10z" fill="#D59A68" />
          <circle cx="71" cy="199" r="5" fill="#F4C95D" />
        </g>
        <g id="clock">
          <circle cx="270" cy="87" r="24" fill="#fff" stroke="#6CA99E" strokeWidth="6" />
          <path
            d="M270 87l-1-14M270 87l12 6"
            stroke="#38545C"
            strokeWidth="4"
            strokeLinecap="round"
          />
        </g>
        <g id="bookshelf">
          <path d="M319 102l44-13v137l-44 16z" fill="#9B6749" />
          <path
            d="M326 112l30-8v26l-30 8zM326 146l30-8v28l-30 8zM326 182l30-8v32l-30 9z"
            fill="#F6D7A7"
          />
          <path
            d="M330 107v26M339 105v26M348 103v26M330 141v28M343 138v27"
            stroke="#E87F6C"
            strokeWidth="6"
          />
        </g>
        <g id="sofa">
          <path d="M100 216q0-34 28-35l97 8q28 3 24 38l-4 65-143-13z" fill="#65C4B6" />
          <path
            d="M86 235q0-17 17-13l13 4v44l119 12 4-44 13 1q14 3 10 20l-8 50-161-17z"
            fill="#37AFA2"
          />
          <path d="M120 198l45 4-3 45-45-4zM169 203l48 4-3 45-48-5z" fill="#94DBD0" />
        </g>
        <g id="lamp">
          <path d="M278 154l-17 42h36z" fill="#F4C95D" />
          <path d="M279 194v88M262 283h34" stroke="#5C6B66" strokeWidth="6" strokeLinecap="round" />
        </g>
        <g id="plant">
          <path d="M53 224c-19-28 4-39 15-15-1-34 25-35 24-4 17-22 35-4 14 19" fill="#60B879" />
          <path d="M59 230l10 53h31l10-53z" fill="#E9946F" />
        </g>
        <g id="cabinet">
          <path d="M305 257l59-22v68l-59 29z" fill="#E0A56D" />
          <path d="M334 247v70M308 286l55-24" stroke="#B7794E" strokeWidth="3" />
          <circle cx="326" cy="276" r="3" fill="#F4C95D" />
          <circle cx="342" cy="271" r="3" fill="#F4C95D" />
        </g>
        <g id="rug">
          <path d="M83 313l104-54 116 50-110 78z" fill="#F3D7A0" />
          <path d="M115 313l73-37 81 35-77 55z" fill="none" stroke="#E99C83" strokeWidth="8" />
        </g>
        <g id="table">
          <ellipse cx="221" cy="299" rx="55" ry="25" fill="#B97B55" />
          <path d="M217 302l-4 62M190 292l-18 51M248 293l20 51" stroke="#8F5E41" strokeWidth="7" />
        </g>
      </svg>
      {locations.map((loc, i) => {
        const wordIndex = Number(Object.keys(placements).find((k) => placements[k] === i));
        const hasWord = Number.isFinite(wordIndex);
        return (
          <button
            key={loc.name}
            className={`hotspot ${activeLocation === i ? "active" : ""} ${hasWord && !testMode ? "filled" : ""}`}
            style={{ left: `${loc.x}%`, top: `${loc.y}%` }}
            onClick={() => onHotspot?.(i)}
            aria-label={`${loc.name}${hasWord ? ", word placed" : ""}`}
          >
            <span className="hotspot-dot">
              {activeLocation === i ? (
                "?"
              ) : hasWord && !testMode ? (
                <Icon name="check" size={14} />
              ) : (
                "+"
              )}
            </span>
            {!testMode && <small>{loc.name}</small>}
          </button>
        );
      })}
    </div>
  );
}

function PlacementToken({ word }: { word: Word }) {
  return (
    <div className="placement-token">
      <WordIllustration word={word} size="small" />
      <span>
        <small>Find a home for</small>
        <strong>{word.en}</strong>
      </span>
    </div>
  );
}

function RecallQuestion({
  location,
  options,
  answer,
  onAnswer,
  result,
}: {
  location: string;
  options: Word[];
  answer: Word;
  onAnswer: (w: Word) => void;
  result: "idle" | "correct" | "wrong";
}) {
  return (
    <div className="recall-question">
      <p>
        What did you place at the <strong>{location}</strong>?
      </p>
      <div className="recall-options">
        {options.map((w) => (
          <button
            key={w.en}
            onClick={() => onAnswer(w)}
            disabled={result !== "idle"}
            className={result !== "idle" && w.en === answer.en ? "correct" : ""}
          >
            {w.en}
            {result !== "idle" && w.en === answer.en && <Icon name="check" size={16} />}
          </button>
        ))}
      </div>
    </div>
  );
}

function ShareResultCard({ score, xp, total = 5 }: { score: number; xp: number; total?: number }) {
  return (
    <div className="share-card" id="share-card">
      <div className="share-brand">
        <Logo compact />
        <MemoFishMascot size={70} mood="excited" />
      </div>
      <div className="mini-room">
        <MemoryRoom placements={{}} testMode />
      </div>
      <h2>I explored {total} words!</h2>
      <div className="share-stats">
        <span>
          <strong>
            {score}/{Math.min(5, total)}
          </strong>{" "}
          recalled
        </span>
        <span>
          <strong>{xp}</strong> XP
        </span>
      </div>
      <AchievementBadge small />
      <p>My first Memory Room</p>
    </div>
  );
}

function HomeLessonCard({
  title,
  subtitle,
  cta,
  tone,
  onClick,
}: {
  title: string;
  subtitle: string;
  cta: string;
  tone: string;
  onClick: () => void;
}) {
  return (
    <div className={`home-card ${tone}`}>
      <div>
        <small>{subtitle}</small>
        <h3>{title}</h3>
      </div>
      <button onClick={onClick}>
        {cta}
        <span>›</span>
      </button>
    </div>
  );
}

function BottomNavigation({
  current = "Learn",
  onNavigate,
}: {
  current?: string;
  onNavigate: (x: string) => void;
}) {
  return (
    <nav className="bottom-nav">
      {[
        ["Learn", "home"],
        ["Memory", "room"],
        ["Review", "review"],
        ["Progress", "chart"],
        ["Profile", "user"],
      ].map(([label, icon]) => (
        <button
          key={label}
          className={current === label ? "active" : ""}
          onClick={() => onNavigate(label)}
        >
          <Icon name={icon} size={22} />
          <span>{label}</span>
        </button>
      ))}
    </nav>
  );
}

function AppPage({
  title,
  eyebrow,
  onBack,
  current,
  onNavigate,
  children,
}: {
  title: string;
  eyebrow?: string;
  onBack?: () => void;
  current?: string;
  onNavigate?: (tab: string) => void;
  children: React.ReactNode;
}) {
  return (
    <section className="screen app-page">
      <header className="app-page-header">
        {onBack ? <BackButton onClick={onBack} /> : <Logo compact />}
        <div>
          {eyebrow && <small>{eyebrow}</small>}
          <h1>{title}</h1>
        </div>
      </header>
      <div className="app-page-content">{children}</div>
      {onNavigate && <BottomNavigation current={current} onNavigate={onNavigate} />}
    </section>
  );
}

function MenuRow({
  icon,
  title,
  subtitle,
  onClick,
  tone = "mint",
  trailing,
}: {
  icon: string;
  title: string;
  subtitle: string;
  onClick: () => void;
  tone?: string;
  trailing?: React.ReactNode;
}) {
  return (
    <button className="menu-row" onClick={onClick}>
      <span className={`menu-icon ${tone}`}>
        <Icon name={icon} size={22} />
      </span>
      <span className="menu-copy">
        <strong>{title}</strong>
        <small>{subtitle}</small>
      </span>
      {trailing || <b>›</b>}
    </button>
  );
}

function StatCard({
  value,
  label,
  tone = "mint",
}: {
  value: string;
  label: string;
  tone?: string;
}) {
  return (
    <div className={`stat-card ${tone}`}>
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  );
}

const customPalette = ["#F4A08B", "#F4C95D", "#86C8E8", "#8BCBBE", "#F2A7C2"];

function parseWordText(text: string): Word[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, index) => {
      const parts = line.includes("\t") ? line.split("\t") : line.split(",");
      const en = parts[0]?.trim();
      const zh = parts.slice(1).join(",").trim();
      return en
        ? {
            en,
            zh: zh || "Add a meaning",
            art: "custom",
            color: customPalette[index % customPalette.length],
          }
        : null;
    })
    .filter((word): word is Word => Boolean(word))
    .filter(
      (word, index, all) =>
        all.findIndex((candidate) => candidate.en.toLowerCase() === word.en.toLowerCase()) ===
        index,
    );
}

function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`logo ${compact ? "compact" : ""}`}>
      <span>
        <i />
      </span>
      <strong>MemoPal</strong>
    </div>
  );
}

const shuffle = <T,>(arr: T[]) => [...arr].sort(() => Math.random() - 0.5);

export default function App() {
  const [screen, setScreen] = useState<Screen>("welcome");
  const [learner, setLearner] = useState<Learner>("Adult");
  const [goal, setGoal] = useState<Goal>("English");
  const [level, setLevel] = useState<Level>("Just starting");
  const [wordIndex, setWordIndex] = useState(0);
  const [listenIndex, setListenIndex] = useState(0);
  const [listenResult, setListenResult] = useState<"idle" | "correct" | "wrong">("idle");
  const [listenScore, setListenScore] = useState(0);
  const [speakIndex, setSpeakIndex] = useState(0);
  const [speaking, setSpeaking] = useState(false);
  const [speechMessage, setSpeechMessage] = useState("");
  const [spellIndex, setSpellIndex] = useState(0);
  const [built, setBuilt] = useState<number[]>([]);
  const [spellResult, setSpellResult] = useState<"idle" | "correct" | "wrong">("idle");
  const [placements, setPlacements] = useState<Placement>({});
  const [placementIndex, setPlacementIndex] = useState(0);
  const [association, setAssociation] = useState("");
  const [recallIndex, setRecallIndex] = useState(0);
  const [recallLimit, setRecallLimit] = useState(5);
  const [recallScore, setRecallScore] = useState(0);
  const [recallResult, setRecallResult] = useState<"idle" | "correct" | "wrong">("idle");
  const [saved, setSaved] = useState(false);
  const [reviewIndex, setReviewIndex] = useState(0);
  const [reviewScore, setReviewScore] = useState(0);
  const [reviewResult, setReviewResult] = useState<"idle" | "correct" | "wrong">("idle");
  const [toast, setToast] = useState("");
  const [profileName, setProfileName] = useState("Alex");
  const [draftName, setDraftName] = useState("Alex");
  const [wordListTitle, setWordListTitle] = useState("My first word list");
  const [draftText, setDraftText] = useState("apple, 苹果\ncat, 猫\ndog, 狗");
  const [customWords, setCustomWords] = useState<Word[]>([]);
  const [activeCustomLesson, setActiveCustomLesson] = useState(false);
  const [lessonContext, setLessonContext] = useState<"onboarding" | "course" | "custom">(
    "onboarding",
  );
  const [uploadName, setUploadName] = useState("");
  const [dailyTarget, setDailyTarget] = useState("10 minutes");
  const [soundOn, setSoundOn] = useState(true);
  const [remindersOn, setRemindersOn] = useState(false);
  const history = useRef<Screen[]>([]);
  const words =
    activeCustomLesson && customWords.length ? customWords.slice(0, 10) : lessonSets[goal];
  const lessonSize = words.length;
  const xp =
    40 + listenScore * 6 + spellIndex * 5 + recallScore * 8 + Object.keys(placements).length * 2;

  useEffect(() => {
    const raw = localStorage.getItem("memopal-progress");
    if (raw)
      try {
        const data = JSON.parse(raw);
        if (data.saved) {
          setSaved(true);
          if (data.learner) setLearner(data.learner);
          if (data.goal) setGoal(data.goal);
        }
        if (data.profileName) {
          setProfileName(data.profileName);
          setDraftName(data.profileName);
        }
        if (Array.isArray(data.customWords)) setCustomWords(data.customWords);
        if (data.wordListTitle) setWordListTitle(data.wordListTitle);
      } catch {
        /* local prototype: ignore invalid storage */
      }
  }, []);

  const go = (next: Screen) => {
    history.current.push(screen);
    setScreen(next);
    window.scrollTo(0, 0);
  };
  const back = () => {
    const previous = history.current.pop();
    if (previous) setScreen(previous);
  };
  const resetLesson = () => {
    setWordIndex(0);
    setListenIndex(0);
    setListenScore(0);
    setSpeakIndex(0);
    setSpellIndex(0);
    setBuilt([]);
    setPlacements({});
    setPlacementIndex(0);
    setRecallIndex(0);
    setRecallScore(0);
  };
  const startLesson = (custom = false) => {
    setActiveCustomLesson(custom);
    setLessonContext(custom ? "custom" : "course");
    resetLesson();
    go("discover");
  };
  const persistProfile = (updates: Record<string, unknown> = {}) => {
    const previous = JSON.parse(localStorage.getItem("memopal-progress") || "{}");
    localStorage.setItem(
      "memopal-progress",
      JSON.stringify({
        ...previous,
        saved: true,
        learner,
        goal,
        level,
        profileName,
        customWords,
        wordListTitle,
        ...updates,
      }),
    );
  };
  const notify = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2200);
  };
  const say = (word: Word) => {
    if ("speechSynthesis" in window) {
      const u = new SpeechSynthesisUtterance(word.en);
      u.lang = "en-US";
      u.rate = 0.82;
      speechSynthesis.cancel();
      speechSynthesis.speak(u);
    }
  };

  const listenQuestions = useMemo(
    () => Array.from({ length: Math.min(5, lessonSize) }, (_, i) => (i * 3) % lessonSize),
    [lessonSize],
  );
  const listenTarget = words[listenQuestions[listenIndex] ?? 0];
  const listenOptions = useMemo(() => {
    const targetIdx = listenQuestions[listenIndex] ?? 0;
    const optionCount = learner === "Kid" || level === "Just starting" ? 3 : 4;
    const picks = [
      targetIdx,
      ...Array.from({ length: lessonSize }, (_, i) => i)
        .filter((i) => i !== targetIdx)
        .slice(listenIndex, listenIndex + optionCount - 1),
    ].map((i) => words[i % words.length]);
    return shuffle(picks.filter(Boolean));
  }, [learner, level, listenIndex, words, listenQuestions, lessonSize]);

  const currentRecallLocation = Number(placements[recallIndex] ?? recallIndex);
  const recallOptions = useMemo(
    () =>
      shuffle([
        words[recallIndex],
        ...words
          .filter((_, i) => i !== recallIndex)
          .slice((recallIndex + 2) % 6, ((recallIndex + 2) % 6) + 3),
      ]).slice(0, 4),
    [recallIndex, words],
  );

  const startSpeech = () => {
    const Recognition =
      (
        window as unknown as {
          SpeechRecognition?: new () => any;
          webkitSpeechRecognition?: new () => any;
        }
      ).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => any }).webkitSpeechRecognition;
    if (!Recognition) {
      setSpeechMessage("Listen, repeat, then tap “I said it” below.");
      say(words[speakIndex]);
      return;
    }
    try {
      const recognition = new Recognition();
      recognition.lang = "en-US";
      recognition.interimResults = false;
      recognition.onstart = () => {
        setSpeaking(true);
        setSpeechMessage("I’m listening…");
      };
      recognition.onresult = (event: any) => {
        const heard = event.results[0][0].transcript.toLowerCase();
        const matched = heard.includes(words[speakIndex].en.toLowerCase());
        setSpeechMessage(
          matched
            ? `Nice! I heard “${words[speakIndex].en}”.`
            : `I heard “${heard}”. Try once more?`,
        );
      };
      recognition.onerror = () =>
        setSpeechMessage("I couldn’t hear that. You can try again or skip.");
      recognition.onend = () => setSpeaking(false);
      recognition.start();
    } catch {
      setSpeechMessage("Microphone isn’t available. Listen and repeat instead.");
    }
  };

  const saveProgress = () => {
    localStorage.setItem(
      "memopal-progress",
      JSON.stringify({
        saved: true,
        learner,
        goal,
        level,
        xp,
        recallScore,
        placements,
        profileName,
        customWords,
        wordListTitle,
        nextReview: Date.now() + 86400000,
      }),
    );
    setSaved(true);
    notify("Progress saved on this device");
    setTimeout(() => go("home"), 450);
  };

  const shareResult = async () => {
    const text = `I explored ${lessonSize} words with MemoPal and recalled ${recallScore}/${Math.min(5, recallLimit)}. I earned ${xp} XP!`;
    if (navigator.share) {
      try {
        await navigator.share({ title: "My MemoPal result", text });
      } catch {
        /* cancelled */
      }
    } else {
      await navigator.clipboard?.writeText(text);
      notify("Result copied to clipboard");
    }
  };

  const saveImage = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1350;
    const c = canvas.getContext("2d");
    if (!c) return;
    c.fillStyle = "#F8F7F2";
    c.fillRect(0, 0, 1080, 1350);
    c.fillStyle = "#20B8A7";
    c.fillRect(0, 0, 1080, 170);
    c.fillStyle = "#fff";
    c.font = "700 58px Nunito, sans-serif";
    c.fillText("MemoPal", 70, 105);
    c.fillStyle = "#263C45";
    c.font = "800 72px Nunito, sans-serif";
    c.textAlign = "center";
    c.fillText("I explored 10 words!", 540, 420);
    c.fillStyle = "#E8F7F4";
    c.beginPath();
    c.roundRect(115, 520, 850, 280, 45);
    c.fill();
    c.fillStyle = "#20B8A7";
    c.font = "900 100px Nunito, sans-serif";
    c.fillText(`${recallScore}/5`, 350, 680);
    c.fillText(`${xp}`, 750, 680);
    c.fillStyle = "#263C45";
    c.font = "600 35px Nunito, sans-serif";
    c.fillText("WORDS RECALLED", 350, 742);
    c.fillText("XP EARNED", 750, 742);
    c.fillStyle = "#F4C95D";
    c.beginPath();
    c.arc(540, 970, 105, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#fff";
    c.font = "900 95px sans-serif";
    c.fillText("★", 540, 1002);
    c.fillStyle = "#263C45";
    c.font = "700 39px Nunito, sans-serif";
    c.fillText("First Memory Room unlocked", 540, 1150);
    const link = document.createElement("a");
    link.download = "memopal-result.png";
    link.href = canvas.toDataURL("image/png");
    link.click();
    notify("Achievement image saved");
  };

  const topBar = (progress?: number, label?: string) => (
    <div className="lesson-top">
      <BackButton onClick={back} />
      {progress !== undefined && <LessonProgress value={progress} label={label} />}
      <div className="top-xp">XP {xp}</div>
    </div>
  );

  const navigateTab = (tab: string) => {
    const destinations: Record<string, Screen> = {
      Learn: "home",
      Memory: "memory-academy",
      Review: "review-dashboard",
      Progress: "progress-dashboard",
      Profile: "profile",
    };
    go(destinations[tab]);
  };

  const renderProductScreen = () => {
    const page = (
      title: string,
      eyebrow: string,
      content: React.ReactNode,
      current?: string,
      root = false,
    ) => (
      <AppPage
        title={title}
        eyebrow={eyebrow}
        onBack={root ? undefined : back}
        current={current}
        onNavigate={current ? navigateTab : undefined}
      >
        {content}
      </AppPage>
    );
    const beginReview = () => {
      setReviewIndex(0);
      setReviewScore(0);
      setReviewResult("idle");
      go("daily-review");
    };

    switch (screen) {
      case "learning-path":
        return page(
          "Your Learning Path",
          "EVERYDAY ENGLISH",
          <div className="path-map">
            {["Everyday Words", "At Home", "Food & Drinks", "Around Town", "Tell a Story"].map(
              (title, i) => (
                <button
                  key={title}
                  className={`path-node ${i === 0 ? "done" : i === 1 ? "active" : "locked"}`}
                  onClick={() =>
                    i < 2 ? go("lesson-detail") : notify("Finish the next lesson first")
                  }
                >
                  <span>
                    {i < 1 ? <Icon name="check" /> : i === 1 ? i + 1 : <Icon name="lock" />}
                  </span>
                  <div>
                    <small>LESSON {i + 1}</small>
                    <strong>{title}</strong>
                    <em>{i === 0 ? "10/10 words" : i === 1 ? "Ready to learn" : "Locked"}</em>
                  </div>
                </button>
              ),
            )}
          </div>,
        );
      case "courses":
        return page(
          "Explore Courses",
          "FIND YOUR NEXT ADVENTURE",
          <>
            <label className="search-field">
              <Icon name="search" size={19} />
              <input aria-label="Search courses" placeholder="Search courses" />
            </label>
            <div className="filter-chips">
              {["All", "English", "Chinese", "Malay", "Memory", "School"].map((item, i) => (
                <button className={i === 0 ? "active" : ""} key={item}>
                  {item}
                </button>
              ))}
            </div>
            <div className="feature-course">
              <div className="course-art">
                <Icon name="book" size={34} />
              </div>
              <small>BEGINNER · 8 UNITS</small>
              <h2>Everyday English</h2>
              <p>Useful words for home, school and daily life.</p>
              <LessonProgress value={0.18} label="18%" />
              <PrimaryButton onClick={() => go("course-detail")}>View Course</PrimaryButton>
            </div>
            <div className="course-grid">
              {[
                ["Chinese Essentials", "40 words", "peach"],
                ["Bahasa Basics", "50 words", "blue"],
                ["Memory Foundations", "7 techniques", "lavender"],
                ["School Science", "Sample content", "gold"],
              ].map(([title, sub, tone]) => (
                <button
                  className={`mini-course ${tone}`}
                  key={title}
                  onClick={() => go("course-detail")}
                >
                  <Icon name="book" />
                  <strong>{title}</strong>
                  <small>{sub}</small>
                </button>
              ))}
            </div>
          </>,
        );
      case "course-detail":
        return page(
          "Everyday English",
          "COURSE OVERVIEW",
          <>
            <div className="course-hero">
              <div>
                <span className="game-tag">BEGINNER</span>
                <h2>Words for real life</h2>
                <p>Build confidence with short lessons and memorable places.</p>
              </div>
              <MemoFishMascot size={92} mood="happy" />
            </div>
            <div className="stat-grid three">
              <StatCard value="8" label="Units" />
              <StatCard value="80" label="Words" tone="gold" />
              <StatCard value="18%" label="Progress" tone="blue" />
            </div>
            <div className="section-title">
              <div>
                <small>COURSE MAP</small>
                <h2>Units</h2>
              </div>
            </div>
            <MenuRow
              icon="check"
              title="Unit 1 · First Words"
              subtitle="Complete · 10 words"
              tone="mint"
              onClick={() => go("lesson-detail")}
            />
            <MenuRow
              icon="book"
              title="Unit 2 · At Home"
              subtitle="2 lessons · 20 words"
              tone="gold"
              onClick={() => go("learning-path")}
            />
            <MenuRow
              icon="lock"
              title="Unit 3 · Food & Drinks"
              subtitle="Complete Unit 2 to unlock"
              tone="blue"
              onClick={() => notify("This unit unlocks next")}
            />
            <div className="page-cta">
              <PrimaryButton onClick={() => go("lesson-detail")}>Continue Learning</PrimaryButton>
            </div>
          </>,
        );
      case "lesson-detail":
        return page(
          "At Home",
          "LESSON 2",
          <>
            <div className="lesson-detail-visual">
              {words.slice(0, 5).map((word) => (
                <WordIllustration key={word.en} word={word} size="small" />
              ))}
            </div>
            <h2 className="page-title">Ten useful words</h2>
            <p className="page-subtitle">
              Discover, listen, speak, spell, then place each word in your room.
            </p>
            <div className="detail-list">
              <span>
                <Icon name="review" /> 5 playful activities
              </span>
              <span>
                <Icon name="calendar" /> About 7 minutes
              </span>
              <span>
                <Icon name="room" /> Cozy Living Room
              </span>
            </div>
            <div className="page-cta">
              <PrimaryButton onClick={() => startLesson(false)}>Start Lesson</PrimaryButton>
              <SecondaryButton onClick={beginReview}>Practice Again</SecondaryButton>
            </div>
          </>,
        );
      case "lesson-complete":
        return page(
          "Lesson Complete",
          "EVERYDAY ENGLISH",
          <>
            <div className="ready-hero">
              <MemoFishMascot size={130} mood="excited" />
              <span className="ready-check">
                <Icon name="check" />
              </span>
            </div>
            <div className="completion-copy">
              <h2>At Home explored!</h2>
              <p>You practiced {lessonSize} words and built real room associations.</p>
            </div>
            <div className="stat-grid three">
              <StatCard value={`${lessonSize}`} label="Words" />
              <StatCard value={`${recallScore}/${recallLimit}`} label="Recall" tone="gold" />
              <StatCard value={`+${xp}`} label="XP" tone="blue" />
            </div>
            <div className="capacity-note">
              <Icon name="room" /> Cozy Living Room updated with your lesson.
            </div>
            <div className="page-cta">
              <PrimaryButton onClick={() => go("learning-path")}>
                See Recommended Next Lesson
              </PrimaryButton>
              <SecondaryButton onClick={() => go("home")}>Back to Home</SecondaryButton>
            </div>
          </>,
        );
      case "memory-academy":
        return page(
          "Memory Academy",
          "MAKE IDEAS STICK",
          <>
            <div className="academy-hero">
              <div>
                <span>MEMORY WORLD</span>
                <h2>Turn ideas into places</h2>
                <p>Explore rooms, learn techniques and practice recall.</p>
              </div>
              <MemoFishMascot size={90} mood="curious" />
            </div>
            <div className="hub-grid">
              <button className="hub-tile teal" onClick={() => go("rooms")}>
                <Icon name="room" />
                <strong>My Rooms</strong>
                <small>1 room · 10 words</small>
              </button>
              <button className="hub-tile gold" onClick={() => go("techniques")}>
                <Icon name="book" />
                <strong>Techniques</strong>
                <small>7 ways to remember</small>
              </button>
              <button className="hub-tile blue" onClick={beginReview}>
                <Icon name="review" />
                <strong>Challenge</strong>
                <small>5 memories due</small>
              </button>
              <button className="hub-tile peach" onClick={() => go("room-creator")}>
                <Icon name="plus" />
                <strong>Create Room</strong>
                <small>Choose a template</small>
              </button>
            </div>
            <div className="section-title">
              <div>
                <small>RECENT</small>
                <h2>Cozy Living Room</h2>
              </div>
              <button onClick={() => go("room-detail")}>Open</button>
            </div>
            <button className="room-showcase" onClick={() => go("room-detail")}>
              <MemoryRoom placements={{}} testMode />
              <span>10 landmarks · Review ready</span>
            </button>
          </>,
          "Memory",
          true,
        );
      case "techniques":
        return page(
          "Memory Techniques",
          "A TOOL FOR EVERY IDEA",
          <div className="technique-list">
            {[
              ["Memory Palace", "Attach ideas to familiar places", "room", "mint"],
              ["Visual Association", "Make a picture vivid and surprising", "star", "gold"],
              ["Story Linking", "Connect ideas into a tiny story", "book", "peach"],
              ["Number Shapes", "Turn numbers into memorable objects", "chart", "blue"],
              ["Chunking", "Group details into useful sets", "grid", "lavender"],
              ["Active Recall", "Practice finding an answer", "review", "mint"],
              ["Spaced Repetition", "Return just before you forget", "calendar", "gold"],
            ].map(([title, subtitle, icon, tone]) => (
              <MenuRow
                key={title}
                title={title}
                subtitle={subtitle}
                icon={icon}
                tone={tone}
                onClick={() => go("technique-detail")}
              />
            ))}
          </div>,
        );
      case "technique-detail":
        return page(
          "Memory Palace",
          "3-MINUTE TUTORIAL",
          <>
            <div className="tutorial-visual">
              <MemoryRoom placements={{}} testMode />
              <MemoFishMascot size={62} mood="curious" />
            </div>
            <div className="steps">
              {[
                ["1", "Choose a familiar place", "A room you can picture clearly."],
                ["2", "Pick a clear route", "Move from one landmark to the next."],
                ["3", "Make surprising links", "Bigger, stranger pictures are easier to find."],
              ].map(([n, title, sub]) => (
                <div key={n}>
                  <b>{n}</b>
                  <span>
                    <strong>{title}</strong>
                    <small>{sub}</small>
                  </span>
                </div>
              ))}
            </div>
            <PrimaryButton onClick={() => go("room-detail")}>Try It in My Room</PrimaryButton>
          </>,
        );
      case "rooms":
        return page(
          "Memory Rooms",
          "YOUR PLACES",
          <>
            <div className="room-gallery">
              {["Living Room", "Bedroom", "Kitchen", "Garden", "Classroom", "Office", "Castle"].map(
                (name, i) => (
                  <button
                    className={`gallery-card ${i > 2 ? "locked" : ""}`}
                    key={name}
                    onClick={() =>
                      i === 0
                        ? go("room-detail")
                        : i < 3
                          ? notify(`${name} is ready to use`)
                          : notify("Keep learning to unlock this room")
                    }
                  >
                    <div className={`room-placeholder r${i}`}>
                      {i > 2 ? <Icon name="lock" /> : <Icon name="room" size={32} />}
                    </div>
                    <strong>{name}</strong>
                    <small>
                      {i === 0
                        ? "10/10 spots · Review due"
                        : i < 3
                          ? "10 spots available"
                          : "Locked"}
                    </small>
                  </button>
                ),
              )}
            </div>
            <PrimaryButton onClick={() => go("room-creator")}>
              <Icon name="plus" /> Create a Room
            </PrimaryButton>
          </>,
        );
      case "room-detail":
        return page(
          "Cozy Living Room",
          "10 WORDS · 10 LANDMARKS",
          <>
            <div className="detail-room">
              <MemoryRoom placements={placements} />
            </div>
            <div className="room-word-strip">
              {words.slice(0, 5).map((word, i) => (
                <span key={word.en}>
                  <WordIllustration word={word} size="small" />
                  <small>{locations[placements[i] ?? i].name}</small>
                </span>
              ))}
            </div>
            <div className="page-cta">
              <PrimaryButton
                onClick={() => {
                  setRecallIndex(0);
                  setRecallLimit(Math.min(5, lessonSize));
                  go("recall");
                }}
              >
                Practice Recall
              </PrimaryButton>
              <SecondaryButton
                onClick={() => notify("Walkthrough highlights each association in order")}
              >
                Walk Through
              </SecondaryButton>
              <button className="text-btn" onClick={() => go("room")}>
                Edit Associations
              </button>
            </div>
          </>,
        );
      case "room-creator":
        return page(
          "Create a Room",
          "STEP 1 OF 4",
          <>
            <h2 className="page-title">Choose a template</h2>
            <p className="page-subtitle">
              Templates use real, consistent landmarks for reliable recall.
            </p>
            <div className="template-grid">
              {["Living Room", "Bedroom", "Kitchen", "Garden"].map((name, i) => (
                <button
                  key={name}
                  className={i === 0 ? "selected" : ""}
                  onClick={() => notify(`${name} selected`)}
                >
                  <span>
                    <Icon name="room" size={30} />
                  </span>
                  <strong>{name}</strong>
                  <small>10 landmarks</small>
                </button>
              ))}
            </div>
            <label className="field-label">
              Room name
              <input defaultValue="My Cozy Room" />
            </label>
            <div className="capacity-note">
              <Icon name="check" /> 10 clear landmarks selected
            </div>
            <PrimaryButton
              onClick={() => {
                notify("Room saved");
                setTimeout(() => go("rooms"), 450);
              }}
            >
              Preview & Save
            </PrimaryButton>
          </>,
        );
      case "review-dashboard":
        return page(
          "Review",
          "KEEP MEMORIES FRESH",
          <>
            <div className="review-hero">
              <div>
                <strong>5</strong>
                <span>words due today</span>
                <p>About 3 minutes</p>
              </div>
              <MemoFishMascot size={86} mood="happy" />
            </div>
            <PrimaryButton onClick={beginReview}>Start Review</PrimaryButton>
            <div className="stat-grid">
              <StatCard value="5" label="Due Today" tone="gold" />
              <StatCard value="10" label="Upcoming" tone="blue" />
              <StatCard value="3" label="Needs Practice" tone="peach" />
              <StatCard value="8" label="Recently Recalled" />
            </div>
            <MenuRow
              icon="review"
              title="Weak Words"
              subtitle="Target the 3 words that need help"
              tone="peach"
              onClick={() => go("weak-words")}
            />
            <MenuRow
              icon="book"
              title="My Vocabulary"
              subtitle={`${lessonSize + customWords.length} learned words`}
              tone="blue"
              onClick={() => go("vocabulary")}
            />
          </>,
          "Review",
          true,
        );
      case "weak-words":
        return page(
          "Weak Words",
          "FOCUSED PRACTICE",
          <>
            <div className="insight-card">
              <Icon name="review" size={30} />
              <div>
                <strong>Three words need a boost</strong>
                <p>We’ll mix pictures, meanings and room locations.</p>
              </div>
            </div>
            {words.slice(0, 3).map((word, i) => (
              <div className="word-list-row" key={word.en}>
                <WordIllustration word={word} size="small" />
                <span>
                  <strong>{word.en}</strong>
                  <small>
                    {word.zh} · {58 + i * 7}% accuracy
                  </small>
                </span>
                <AudioPlayButton word={word} compact />
              </div>
            ))}
            <PrimaryButton onClick={beginReview}>Practice These Words</PrimaryButton>
          </>,
        );
      case "vocabulary":
        return page(
          "My Vocabulary",
          `${lessonSize + customWords.length} WORDS EXPLORED`,
          <>
            <label className="search-field">
              <Icon name="search" />
              <input placeholder="Search your words" />
            </label>
            <div className="filter-chips">
              <button className="active">All</button>
              <button>Learning</button>
              <button>Strong</button>
              <button>Favorites</button>
            </div>
            <div className="vocabulary-list">
              {[...words, ...customWords]
                .filter((w, i, a) => a.findIndex((x) => x.en === w.en) === i)
                .map((word, i) => (
                  <div className="word-list-row" key={`${word.en}-${i}`}>
                    <WordIllustration word={word} size="small" />
                    <span>
                      <strong>{word.en}</strong>
                      <small>{word.zh} · Living Room</small>
                    </span>
                    <AudioPlayButton word={word} compact />
                    <button aria-label={`Favorite ${word.en}`} className="favorite">
                      ☆
                    </button>
                  </div>
                ))}
            </div>
          </>,
        );
      case "progress-dashboard":
        return page(
          "Your Progress",
          "A LITTLE STRONGER EACH DAY",
          <>
            <div className="progress-hero">
              <div>
                <small>TOTAL XP</small>
                <strong>{xp}</strong>
                <span>Level 2 · Memory Maker</span>
              </div>
              <AchievementBadge small />
            </div>
            <div className="stat-grid">
              <StatCard value="1" label="Lessons" />
              <StatCard value={`${lessonSize}`} label="Words" tone="gold" />
              <StatCard
                value={`${Math.round((recallScore / Math.max(1, recallLimit)) * 100)}%`}
                label="Recall"
                tone="blue"
              />
              <StatCard value="1" label="Rooms" tone="peach" />
            </div>
            <MenuRow
              icon="calendar"
              title="Learning Calendar"
              subtitle="See lessons and review activity"
              tone="blue"
              onClick={() => go("calendar")}
            />
            <MenuRow
              icon="trophy"
              title="Achievements"
              subtitle="2 earned · 6 to discover"
              tone="gold"
              onClick={() => go("achievements")}
            />
            <MenuRow
              icon="chart"
              title="Detailed Statistics"
              subtitle="Recognition, spelling and recall"
              tone="mint"
              onClick={() => go("statistics")}
            />
          </>,
          "Progress",
          true,
        );
      case "calendar":
        return page(
          "Learning Calendar",
          "MAY 2025",
          <>
            <div className="calendar-card">
              <div className="calendar-week">
                {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
                  <b key={`${d}${i}`}>{d}</b>
                ))}
              </div>
              <div className="calendar-days">
                {Array.from({ length: 35 }, (_, i) => (
                  <button
                    className={[8, 11, 12, 18, 22].includes(i) ? "active" : ""}
                    key={i}
                    onClick={() =>
                      notify(i === 18 ? "1 lesson · 1 review" : "No activity saved for this date")
                    }
                  >
                    {i < 3 || i > 33 ? "" : i - 2}
                  </button>
                ))}
              </div>
            </div>
            <div className="calendar-summary">
              <span>
                <i className="lesson-dot" /> Lessons
              </span>
              <span>
                <i className="review-dot" /> Reviews
              </span>
            </div>
            <div className="kind-card">
              <MemoFishMascot size={55} mood="happy" />
              <p>Every return counts. Rest days are part of learning too.</p>
            </div>
          </>,
        );
      case "achievements":
        return page(
          "Achievements",
          "YOUR MEMORY MILESTONES",
          <div className="badge-grid">
            {[
              "First 10 Words",
              "First Room",
              "Memory Explorer",
              "100 Words",
              "Review Champion",
              "Word Collector",
              "Room Designer",
              "Seven-Day Rhythm",
            ].map((name, i) => (
              <button
                key={name}
                className={i > 1 ? "locked" : ""}
                onClick={() =>
                  notify(i > 1 ? "Keep learning to unlock this badge" : `${name} earned`)
                }
              >
                <AchievementBadge small />
                <strong>{name}</strong>
                <small>{i > 1 ? "Locked" : "Earned today"}</small>
              </button>
            ))}
          </div>,
        );
      case "statistics":
        return page(
          "Detailed Statistics",
          "YOUR LEARNING SIGNALS",
          <>
            <div className="chart-card">
              <div>
                <strong>Practice mix</strong>
                <small>Based on completed activities</small>
              </div>
              {[
                ["Recognition", 82],
                ["Spelling", 74],
                ["Speaking practice", 60],
                ["Room recall", Math.round((recallScore / Math.max(1, recallLimit)) * 100)],
              ].map(([label, value]) => (
                <div className="bar-row" key={label}>
                  <span>{label}</span>
                  <i>
                    <b style={{ width: `${value}%` }} />
                  </i>
                  <em>{value}%</em>
                </div>
              ))}
            </div>
            <div className="chart-card">
              <strong>Review history</strong>
              <div className="mini-bars">
                {[35, 62, 45, 80, 56, 88, 72].map((v, i) => (
                  <i key={i} style={{ height: `${v}%` }}>
                    <span>{["M", "T", "W", "T", "F", "S", "S"][i]}</span>
                  </i>
                ))}
              </div>
            </div>
            <p className="data-note">
              Statistics describe activity in this prototype, not intelligence or cognitive ability.
            </p>
          </>,
        );
      case "profile":
        return page(
          "My Profile",
          "LEARNER SPACE",
          <>
            <div className="profile-card">
              <div className="avatar">{profileName.slice(0, 1).toUpperCase()}</div>
              <div>
                <h2>{profileName}</h2>
                <p>
                  {learner} learner · {goal}
                </p>
                <span>{xp} XP · 2 badges</span>
              </div>
            </div>
            <MenuRow
              icon="user"
              title="Edit Profile"
              subtitle="Name, avatar and learner mode"
              onClick={() => go("edit-profile")}
            />
            <MenuRow
              icon="settings"
              title="Learning Preferences"
              subtitle={`${goal} · ${level}`}
              tone="gold"
              onClick={() => go("preferences")}
            />
            <MenuRow
              icon="bell"
              title="Notifications"
              subtitle={remindersOn ? "Review reminders on" : "Reminders off"}
              tone="blue"
              onClick={() => go("notifications")}
            />
            <MenuRow
              icon="user"
              title="Family Profiles"
              subtitle="Manage child learning spaces"
              tone="peach"
              onClick={() => go("family")}
            />
            <MenuRow
              icon="settings"
              title="Settings"
              subtitle="Privacy, accessibility and help"
              onClick={() => go("settings")}
            />
          </>,
          "Profile",
          true,
        );
      case "edit-profile":
        return page(
          "Edit Profile",
          "MAKE IT YOURS",
          <>
            <div className="avatar-picker">
              <div className="avatar large">{draftName.slice(0, 1).toUpperCase()}</div>
              <button onClick={() => notify("Four friendly avatar colors available")}>
                Change avatar
              </button>
            </div>
            <label className="field-label">
              Display name
              <input
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                maxLength={24}
              />
            </label>
            <label className="field-label">
              Learner mode
              <select value={learner} onChange={(e) => setLearner(e.target.value as Learner)}>
                <option>Kid</option>
                <option>Teen</option>
                <option>Adult</option>
              </select>
            </label>
            <PrimaryButton
              disabled={!draftName.trim()}
              onClick={() => {
                setProfileName(draftName.trim());
                persistProfile({ profileName: draftName.trim() });
                notify("Profile saved");
              }}
            >
              Save Changes
            </PrimaryButton>
          </>,
        );
      case "preferences":
        return page(
          "Learning Preferences",
          "YOUR WAY TO LEARN",
          <>
            <label className="field-label">
              Learning subject
              <select value={goal} onChange={(e) => setGoal(e.target.value as Goal)}>
                {Object.keys(lessonSets).map((g) => (
                  <option key={g}>{g}</option>
                ))}
              </select>
            </label>
            <label className="field-label">
              Difficulty
              <select value={level} onChange={(e) => setLevel(e.target.value as Level)}>
                <option>Just starting</option>
                <option>Know a little</option>
                <option>Pretty confident</option>
              </select>
            </label>
            <label className="field-label">
              Daily target
              <select value={dailyTarget} onChange={(e) => setDailyTarget(e.target.value)}>
                <option>5 minutes</option>
                <option>10 minutes</option>
                <option>15 minutes</option>
              </select>
            </label>
            <label className="toggle-row">
              <span>
                <strong>Sounds and speech</strong>
                <small>Pronunciation and feedback sounds</small>
              </span>
              <input
                type="checkbox"
                checked={soundOn}
                onChange={(e) => setSoundOn(e.target.checked)}
              />
            </label>
            <label className="toggle-row">
              <span>
                <strong>Reduced visual motion</strong>
                <small>Also follows your device setting</small>
              </span>
              <input type="checkbox" />
            </label>
            <PrimaryButton
              onClick={() => {
                persistProfile({ dailyTarget, soundOn });
                notify("Preferences saved");
              }}
            >
              Save Preferences
            </PrimaryButton>
          </>,
        );
      case "notifications":
        return page(
          "Notifications",
          "GENTLE REMINDERS",
          <>
            <div className="prototype-note">
              <Icon name="bell" />
              <p>
                These preferences are saved locally. This prototype does not schedule real push
                notifications.
              </p>
            </div>
            <label className="toggle-row">
              <span>
                <strong>Review reminders</strong>
                <small>Remember when words are due</small>
              </span>
              <input
                type="checkbox"
                checked={remindersOn}
                onChange={(e) => setRemindersOn(e.target.checked)}
              />
            </label>
            <label className="field-label">
              Preferred time
              <input type="time" defaultValue="18:00" disabled={!remindersOn} />
            </label>
            <label className="toggle-row">
              <span>
                <strong>Learning encouragement</strong>
                <small>Optional supportive messages</small>
              </span>
              <input type="checkbox" />
            </label>
            <PrimaryButton
              onClick={() => {
                persistProfile({ remindersOn });
                notify("Reminder preference saved");
              }}
            >
              Save Preferences
            </PrimaryButton>
          </>,
        );
      case "settings":
        return page(
          "Settings",
          "MEMOPAL",
          <>
            <MenuRow
              icon="lock"
              title="Privacy"
              subtitle="Local guest data and sharing"
              onClick={() => notify("Guest progress stays on this device")}
            />
            <MenuRow
              icon="user"
              title="Account"
              subtitle="Guest mode"
              tone="blue"
              onClick={() => notify("Account sync is not connected in this prototype")}
            />
            <MenuRow
              icon="settings"
              title="Accessibility"
              subtitle="Motion, sound and text support"
              tone="gold"
              onClick={() => go("preferences")}
            />
            <MenuRow
              icon="book"
              title="Help & About"
              subtitle="MemoPal prototype · Version 1.0"
              tone="peach"
              onClick={() => notify("Learn it. Picture it. Remember it.")}
            />
            <button
              className="danger-btn"
              onClick={() => {
                if (
                  window.confirm("Clear locally saved MemoPal progress? This cannot be undone.")
                ) {
                  localStorage.removeItem("memopal-progress");
                  setSaved(false);
                  notify("Local progress cleared");
                }
              }}
            >
              Clear local progress
            </button>
          </>,
        );
      case "family":
        return page(
          "Child Profiles",
          "FAMILY LEARNING",
          <>
            <div className="family-note">
              <Icon name="lock" />
              <p>
                Profiles use a nickname and learner settings only. No public leaderboards or child
                contact details.
              </p>
            </div>
            <button className="child-card" onClick={() => go("child-progress")}>
              <span className="avatar">M</span>
              <div>
                <strong>Mia</strong>
                <small>Kid · English · 120 XP</small>
              </div>
              <b>›</b>
            </button>
            <button
              className="add-card"
              onClick={() => notify("A new local child profile can be added here")}
            >
              <Icon name="plus" />
              <strong>Add child profile</strong>
            </button>
            <MenuRow
              icon="chart"
              title="Parent Dashboard"
              subtitle="A calm overview of family learning"
              tone="gold"
              onClick={() => go("parent-dashboard")}
            />
          </>,
        );
      case "parent-dashboard":
        return page(
          "Parent Dashboard",
          "FAMILY OVERVIEW",
          <>
            <div className="profile-card compact">
              <div className="avatar">M</div>
              <div>
                <h2>Mia</h2>
                <p>This week · 3 short sessions</p>
              </div>
              <button onClick={() => go("child-progress")}>View</button>
            </div>
            <div className="stat-grid">
              <StatCard value="3" label="Lessons" />
              <StatCard value="28" label="Words explored" tone="gold" />
              <StatCard value="4" label="Reviews" tone="blue" />
              <StatCard value="2" label="Achievements" tone="peach" />
            </div>
            <div className="insight-card">
              <MemoFishMascot size={55} mood="happy" />
              <div>
                <strong>Supportive next step</strong>
                <p>Three words are ready for a quick review. No streak pressure.</p>
              </div>
            </div>
            <PrimaryButton onClick={() => go("child-progress")}>View Mia’s Progress</PrimaryButton>
          </>,
        );
      case "child-progress":
        return page(
          "Mia’s Progress",
          "CHILD LEARNING SPACE",
          <>
            <div className="course-hero child">
              <div>
                <span className="game-tag">ENGLISH</span>
                <h2>Everyday Words</h2>
                <p>Unit 2 · Learning words for home</p>
              </div>
              <div className="avatar large">M</div>
            </div>
            <div className="stat-grid three">
              <StatCard value="28" label="Words" />
              <StatCard value="76%" label="Recall" tone="gold" />
              <StatCard value="120" label="XP" tone="blue" />
            </div>
            <h2 className="subheading">Needs practice</h2>
            {words.slice(0, 3).map((w) => (
              <div className="word-list-row" key={w.en}>
                <WordIllustration word={w} size="small" />
                <span>
                  <strong>{w.en}</strong>
                  <small>{w.zh}</small>
                </span>
              </div>
            ))}
            <p className="data-note">
              Progress is private to this family profile and uses no public comparisons.
            </p>
          </>,
        );
      case "word-lists":
        return page(
          "My Word Lists",
          "YOUR WORDS, YOUR LESSONS",
          <>
            <label className="search-field">
              <Icon name="search" />
              <input placeholder="Search word lists" />
            </label>
            {customWords.length ? (
              <button className="word-list-card" onClick={() => go("custom-ready")}>
                <span className="list-stack">
                  <Icon name="book" />
                </span>
                <div>
                  <strong>{wordListTitle}</strong>
                  <small>
                    {customWords.length} words · {Math.ceil(customWords.length / 10)} lesson
                    {customWords.length > 10 ? "s" : ""}
                  </small>
                  <em>Last activity today</em>
                </div>
                <b>›</b>
              </button>
            ) : (
              <div className="empty-state">
                <MemoFishMascot size={100} mood="curious" />
                <h2>Your words can live here</h2>
                <p>Type, paste or upload a list to make your own mini-lessons.</p>
              </div>
            )}
            <div className="sample-list">
              <span>SAMPLE</span>
              <strong>Travel essentials</strong>
              <small>8 words · Preview only</small>
            </div>
            <div className="page-cta">
              <PrimaryButton onClick={() => go("input-method")}>
                <Icon name="plus" /> Add Words
              </PrimaryButton>
            </div>
          </>,
        );
      case "input-method":
        return page(
          "How would you like to add words?",
          "MY OWN WORDS",
          <div className="input-methods">
            <MenuRow
              icon="plus"
              title="Type Words"
              subtitle="Add a word and translation per line"
              onClick={() => go("word-input")}
            />
            <MenuRow
              icon="book"
              title="Paste a List"
              subtitle="Comma, tab and newline friendly"
              tone="gold"
              onClick={() => go("word-input")}
            />
            <MenuRow
              icon="upload"
              title="Upload a File"
              subtitle="CSV and TXT are supported"
              tone="blue"
              onClick={() => go("upload")}
            />
            <MenuRow
              icon="camera"
              title="Take a Photo"
              subtitle="OCR integration required"
              tone="peach"
              onClick={() => notify("Photo text recognition needs an OCR integration")}
              trailing={<span className="integration-tag">INTEGRATION</span>}
            />
          </div>,
        );
      case "word-input":
        return page(
          "Type or Paste Words",
          "ONE PAIR PER LINE",
          <>
            <label className="field-label">
              List title
              <input value={wordListTitle} onChange={(e) => setWordListTitle(e.target.value)} />
            </label>
            <label className="field-label">
              Words and translations
              <textarea
                value={draftText}
                onChange={(e) => setDraftText(e.target.value)}
                rows={10}
                placeholder={"apple, 苹果\ncat, 猫\ndog, 狗"}
              />
            </label>
            <div className="parse-help">
              Use a comma or tab between each word and its meaning. Blank lines are ignored.
            </div>
            <PrimaryButton
              disabled={!parseWordText(draftText).length}
              onClick={() => {
                setCustomWords(parseWordText(draftText));
                go("word-edit");
              }}
            >
              Preview {parseWordText(draftText).length || ""} Words
            </PrimaryButton>
          </>,
        );
      case "upload":
        return page(
          "Upload a File",
          "CSV & TXT",
          <>
            <label className="upload-drop">
              <input
                type="file"
                accept=".csv,.txt,text/csv,text/plain"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  if (!/\.(csv|txt)$/i.test(file.name)) {
                    notify("Only CSV and TXT can be parsed in this prototype");
                    return;
                  }
                  try {
                    const text = await file.text();
                    const parsed = parseWordText(text);
                    setUploadName(file.name);
                    setDraftText(text);
                    setCustomWords(parsed);
                    notify(`${parsed.length} words found`);
                  } catch {
                    notify("That file could not be read");
                  }
                }}
              />
              <span>
                <Icon name="upload" size={34} />
              </span>
              <strong>{uploadName || "Choose a CSV or TXT file"}</strong>
              <small>
                {uploadName ? `${customWords.length} valid rows found` : "Tap to browse files"}
              </small>
            </label>
            <div className="format-status">
              <strong>Works now</strong>
              <span>CSV, TXT</span>
            </div>
            <div className="format-status muted">
              <strong>Needs integration</strong>
              <span>PDF, XLSX, images and OCR</span>
            </div>
            {uploadName && customWords.length > 0 && (
              <div className="import-preview">
                {customWords.slice(0, 3).map((w) => (
                  <span key={w.en}>
                    <b>{w.en}</b>
                    <em>{w.zh}</em>
                  </span>
                ))}
              </div>
            )}
            <PrimaryButton disabled={!customWords.length} onClick={() => go("word-edit")}>
              Review Extracted Words
            </PrimaryButton>
          </>,
        );
      case "word-edit":
        return page(
          "Review Your Words",
          `${customWords.length} UNIQUE WORD${customWords.length === 1 ? "" : "S"}`,
          <>
            <p className="page-subtitle left">
              Check every word before MemoPal creates lessons. Changes here are saved to this list
              only.
            </p>
            <div className="edit-word-list">
              {customWords.map((word, i) => (
                <div className="edit-word-row" key={`${word.en}-${i}`}>
                  <span>{i + 1}</span>
                  <input
                    aria-label={`Word ${i + 1}`}
                    value={word.en}
                    onChange={(e) =>
                      setCustomWords((ws) =>
                        ws.map((w, j) => (j === i ? { ...w, en: e.target.value } : w)),
                      )
                    }
                  />
                  <input
                    aria-label={`Meaning ${i + 1}`}
                    value={word.zh}
                    onChange={(e) =>
                      setCustomWords((ws) =>
                        ws.map((w, j) => (j === i ? { ...w, zh: e.target.value } : w)),
                      )
                    }
                  />
                  <button
                    aria-label={`Delete ${word.en}`}
                    onClick={() => setCustomWords((ws) => ws.filter((_, j) => j !== i))}
                  >
                    <Icon name="close" size={17} />
                  </button>
                </div>
              ))}
            </div>
            <button
              className="add-line"
              onClick={() =>
                setCustomWords((ws) => [
                  ...ws,
                  {
                    en: "",
                    zh: "",
                    art: "custom",
                    color: customPalette[ws.length % customPalette.length],
                  },
                ])
              }
            >
              <Icon name="plus" /> Add another word
            </button>
            <PrimaryButton
              disabled={
                !customWords.length || customWords.some((w) => !w.en.trim() || !w.zh.trim())
              }
              onClick={() => go("organize")}
            >
              Create My Lessons
            </PrimaryButton>
          </>,
        );
      case "organize":
        return page(
          "Organize Mini-Lessons",
          `${customWords.length} WORDS · ${Math.ceil(customWords.length / 10)} LESSON${customWords.length > 10 ? "S" : ""}`,
          <>
            <p className="page-subtitle left">
              Every word is included. Lessons stay short with up to 10 words each.
            </p>
            <div className="lesson-groups">
              {Array.from({ length: Math.ceil(customWords.length / 10) }, (_, group) => (
                <div key={group}>
                  <span>
                    <b>Lesson {group + 1}</b>
                    <em>{customWords.slice(group * 10, group * 10 + 10).length} words</em>
                  </span>
                  <p>
                    {customWords
                      .slice(group * 10, group * 10 + 10)
                      .map((w) => w.en)
                      .join(" · ")}
                  </p>
                </div>
              ))}
            </div>
            <div className="organize-note">
              <Icon name="check" /> No remaining words are discarded.
            </div>
            <PrimaryButton onClick={() => go("choose-room")}>Continue to Memory Room</PrimaryButton>
          </>,
        );
      case "choose-room":
        return page(
          "Choose a Memory Room",
          "A PLACE FOR YOUR WORDS",
          <>
            <button
              className="select-room-card selected"
              onClick={() => notify("Cozy Living Room selected")}
            >
              <div>
                <MemoryRoom placements={{}} testMode />
              </div>
              <span>
                <strong>Cozy Living Room</strong>
                <small>
                  {placements && Object.keys(placements).length
                    ? "Existing associations will be kept"
                    : "10 available landmarks"}
                </small>
                <em>SELECTED</em>
              </span>
            </button>
            <button className="select-room-card" onClick={() => go("room-creator")}>
              <span className="new-room">
                <Icon name="plus" />
              </span>
              <span>
                <strong>Create a new room</strong>
                <small>Choose from available templates</small>
              </span>
            </button>
            <div className="capacity-note">
              <Icon name="check" /> Lesson 1 uses up to {Math.min(10, customWords.length)} open
              landmarks
            </div>
            <PrimaryButton
              onClick={() => {
                persistProfile({ customWords, wordListTitle });
                go("custom-ready");
              }}
            >
              Continue
            </PrimaryButton>
          </>,
        );
      case "custom-ready":
        return page(
          "Your words are ready to learn!",
          "CUSTOM LESSON READY",
          <>
            <div className="ready-hero">
              <MemoFishMascot size={130} mood="excited" />
              <span className="ready-check">
                <Icon name="check" />
              </span>
            </div>
            <div className="ready-summary">
              <h2>{wordListTitle}</h2>
              <div>
                <StatCard value={`${customWords.length}`} label="Words" />
                <StatCard
                  value={`${Math.ceil(customWords.length / 10)}`}
                  label="Lessons"
                  tone="gold"
                />
                <StatCard value="Living" label="Room" tone="blue" />
              </div>
            </div>
            <div className="page-cta">
              <PrimaryButton disabled={!customWords.length} onClick={() => startLesson(true)}>
                Start Learning
              </PrimaryButton>
              <SecondaryButton onClick={() => go("word-lists")}>View My Word List</SecondaryButton>
            </div>
          </>,
        );
      default:
        return null;
    }
  };

  const screenContent = (() => {
    switch (screen) {
      case "welcome":
        return (
          <section className="screen welcome-screen">
            <div className="welcome-top">
              <Logo />
            </div>
            <div className="welcome-hero">
              <div className="mascot-stage">
                <span className="bubble b1" />
                <span className="bubble b2" />
                <MemoFishMascot size={190} mood="happy" />
              </div>
              <h1>
                Learn it. Picture it.
                <br />
                <em>Remember it.</em>
              </h1>
              <p>Learn 10 words through fun little games.</p>
            </div>
            <div className="sticky-actions">
              <PrimaryButton onClick={() => go("learner")}>
                Let’s Start <span>›</span>
              </PrimaryButton>
              <button
                className="text-btn"
                onClick={() => {
                  setSaved(true);
                  go("home");
                }}
              >
                I already have an account
              </button>
            </div>
          </section>
        );
      case "learner":
        return (
          <section className="screen question-screen">
            <BackButton onClick={back} />
            <OnboardingProgress step={1} />
            <div className="question-heading">
              <MemoFishMascot size={76} mood="curious" />
              <div>
                <small>Hi there!</small>
                <h1>Who’s learning today?</h1>
              </div>
            </div>
            <div className="question-list">
              <QuestionOptionCard
                title="Kid"
                subtitle="Big pictures, simple play"
                art={<LearnerArt type="kid" />}
                onClick={() => {
                  setLearner("Kid");
                  setTimeout(() => go("goal"), 120);
                }}
              />
              <QuestionOptionCard
                title="Teen"
                subtitle="Quick games, real progress"
                art={<LearnerArt type="teen" />}
                onClick={() => {
                  setLearner("Teen");
                  setTimeout(() => go("goal"), 120);
                }}
              />
              <QuestionOptionCard
                title="Adult"
                subtitle="Clear, focused and playful"
                art={<LearnerArt type="adult" />}
                onClick={() => {
                  setLearner("Adult");
                  setTimeout(() => go("goal"), 120);
                }}
              />
            </div>
          </section>
        );
      case "goal":
        return (
          <section className="screen question-screen">
            <BackButton onClick={back} />
            <OnboardingProgress step={2} />
            <div className="question-heading compact-head">
              <MemoFishMascot size={72} mood="curious" />
              <div>
                <small>Pick a path</small>
                <h1>What would you like to learn?</h1>
              </div>
            </div>
            <div className="goal-grid">
              {(["English", "Chinese", "Malay", "Memory Skills"] as Goal[]).map((g, i) => (
                <button
                  className={`goal-card goal-${i}`}
                  key={g}
                  onClick={() => {
                    setGoal(g);
                    setTimeout(() => go("level"), 120);
                  }}
                >
                  <GoalArt index={i} />
                  <strong>{g}</strong>
                  <small>
                    {["Everyday words", "日常中文", "Bahasa harian", "Remember anything"][i]}
                  </small>
                </button>
              ))}
            </div>
          </section>
        );
      case "level":
        return (
          <section className="screen question-screen">
            <BackButton onClick={back} />
            <OnboardingProgress step={3} />
            <div className="question-heading">
              <MemoFishMascot size={76} mood="curious" />
              <div>
                <small>Almost ready</small>
                <h1>How much do you already know?</h1>
              </div>
            </div>
            <div className="level-list">
              {(["Just starting", "Know a little", "Pretty confident"] as Level[]).map((l, i) => (
                <button
                  key={l}
                  onClick={() => {
                    setLevel(l);
                    setLessonContext("onboarding");
                    setActiveCustomLesson(false);
                    resetLesson();
                    setTimeout(() => go("lesson-start"), 150);
                  }}
                >
                  <span className={`level-icon l${i}`}>
                    <i />
                    <i />
                    <i />
                  </span>
                  <span>
                    <strong>{l}</strong>
                    <small>
                      {
                        [
                          "We’ll take it step by step",
                          "A gentle, playful challenge",
                          "Let’s pick up the pace",
                        ][i]
                      }
                    </small>
                  </span>
                  <b>›</b>
                </button>
              ))}
            </div>
            <p className="kind-note">There’s no wrong answer. You can change this later.</p>
          </section>
        );
      case "lesson-start":
        return (
          <section className="screen lesson-start-screen">
            <div className="simple-top">
              <BackButton onClick={back} />
              <span>Lesson 1 · {goal === "English" ? "Everyday Words" : goal}</span>
            </div>
            <div className="object-cluster">
              {words.map((w, i) => (
                <div key={w.en} className={`cluster-word cw${i}`}>
                  <WordIllustration word={w} size="small" />
                </div>
              ))}
              <div className="cluster-memo">
                <MemoFishMascot size={86} mood="excited" />
              </div>
            </div>
            <div className="lesson-start-copy">
              <small>YOUR FIRST ADVENTURE</small>
              <h1>Your first 10 words!</h1>
              <p>Let’s learn together.</p>
            </div>
            <div className="sticky-actions">
              <PrimaryButton
                onClick={() => {
                  setWordIndex(0);
                  go("discover");
                }}
              >
                Let’s Play! <span>›</span>
              </PrimaryButton>
              <button className="text-btn" onClick={() => go("input-method")}>
                I have my own words
              </button>
              <span className="time-note">About 7 minutes</span>
            </div>
          </section>
        );
      case "discover":
        return (
          <section className="screen learning-screen">
            {topBar((wordIndex + 1) / lessonSize, `${wordIndex + 1} of ${lessonSize}`)}
            <div className="eyebrow">DISCOVER THE WORD</div>
            <VocabularyCard word={words[wordIndex]} />
            <div className="swipe-hint">
              <span>‹</span> Tap the arrows to explore <span>›</span>
            </div>
            <div className="sticky-actions nav-actions">
              <SecondaryButton
                className="square"
                onClick={() => setWordIndex(Math.max(0, wordIndex - 1))}
              >
                &larr;
              </SecondaryButton>
              <PrimaryButton
                onClick={() => {
                  if (wordIndex < lessonSize - 1) setWordIndex(wordIndex + 1);
                  else {
                    setListenIndex(0);
                    go("listen");
                  }
                }}
              >
                {wordIndex < lessonSize - 1 ? "Next Word" : "Start a Game"} <span>›</span>
              </PrimaryButton>
            </div>
          </section>
        );
      case "listen":
        return (
          <section className="screen learning-screen listen-screen">
            {topBar(
              (listenIndex + 1) / listenQuestions.length,
              `${listenIndex + 1} of ${listenQuestions.length}`,
            )}
            <div className="center-heading">
              <span className="game-tag">LISTEN</span>
              <h1>Listen and find the word!</h1>
              <p>Tap Memo to hear it again.</p>
            </div>
            <button className="listen-orb" onClick={() => say(listenTarget)}>
              <MemoFishMascot size={88} mood="happy" />
              <span>
                <Icon name="volume" size={22} />
              </span>
            </button>
            <div className="answer-grid">
              {listenOptions.map((w) => (
                <AnswerChoice
                  key={w.en}
                  word={w}
                  state={
                    listenResult === "idle"
                      ? "idle"
                      : w.en === listenTarget.en
                        ? "correct"
                        : listenResult === "wrong"
                          ? "wrong"
                          : "idle"
                  }
                  onClick={() => {
                    if (w.en === listenTarget.en) {
                      setListenResult("correct");
                      setListenScore((s) => s + 1);
                    } else setListenResult("wrong");
                  }}
                />
              ))}
            </div>
            {listenResult !== "idle" && (
              <Feedback
                type={listenResult}
                onClick={() => {
                  if (listenResult === "wrong") {
                    setListenResult("idle");
                    say(listenTarget);
                    return;
                  }
                  setListenResult("idle");
                  if (listenIndex < listenQuestions.length - 1) setListenIndex((i) => i + 1);
                  else {
                    setSpeakIndex(0);
                    go("speak");
                  }
                }}
                label={
                  listenResult === "wrong"
                    ? "Try again"
                    : listenIndex < listenQuestions.length - 1
                      ? "Next"
                      : "Speaking game"
                }
              />
            )}
          </section>
        );
      case "speak":
        return (
          <section className="screen learning-screen speak-screen">
            {topBar(
              (speakIndex + 1) / Math.min(3, lessonSize),
              `${speakIndex + 1} of ${Math.min(3, lessonSize)}`,
            )}
            <div className="speech-bubble">
              <MemoFishMascot size={72} mood="curious" />
              <span>
                Your turn! Say <strong>{words[speakIndex].en}!</strong>
              </span>
            </div>
            <div className="speak-art">
              <WordIllustration word={words[speakIndex]} />
              <h1>{words[speakIndex].en}</h1>
              <AudioPlayButton word={words[speakIndex]} />
            </div>
            <div className={`waveform ${speaking ? "active" : ""}`}>
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
                <i key={i} />
              ))}
            </div>
            <div className="mic-zone">
              <MicrophoneButton active={speaking} onClick={startSpeech} />
              <p>{speechMessage || "Tap the microphone and speak"}</p>
            </div>
            <div className="sticky-actions split-actions">
              <button className="text-btn" onClick={() => say(words[speakIndex])}>
                Listen again
              </button>
              <PrimaryButton
                onClick={() => {
                  setSpeechMessage("");
                  if (speakIndex < Math.min(3, lessonSize) - 1) setSpeakIndex((i) => i + 1);
                  else {
                    setSpellIndex(0);
                    go("spell");
                  }
                }}
              >
                {speechMessage.includes("heard") ? "Continue" : "I said it"} <span>›</span>
              </PrimaryButton>
              <button
                className="skip-link"
                onClick={() =>
                  speakIndex < Math.min(3, lessonSize) - 1
                    ? setSpeakIndex((i) => i + 1)
                    : go("spell")
                }
              >
                Skip speaking
              </button>
            </div>
          </section>
        );
      case "spell": {
        const spellWords = [
          words[0],
          words[6 % lessonSize],
          words[3 % lessonSize],
          words[9 % lessonSize],
        ];
        const target = spellWords[spellIndex];
        const letters = target.en.toUpperCase().replace(/\s/g, "").split("");
        const arranged = built.map((i) => letters[i]).join("");
        return (
          <section className="screen learning-screen spell-screen">
            {topBar((spellIndex + 1) / 4, `${spellIndex + 1} of 4`)}
            <div className="center-heading">
              <span className="game-tag peach">WORD PLAY</span>
              <h1>
                {spellIndex === 0
                  ? "Build the word"
                  : spellIndex === 1
                    ? "Fill the missing letters"
                    : spellIndex === 2
                      ? "Match the picture"
                      : "Choose the meaning"}
              </h1>
              <p>{spellIndex < 2 ? "Tap the letters in order." : "Choose the best answer."}</p>
            </div>
            <div className="spell-visual">
              <WordIllustration word={target} size="medium" />
            </div>
            {spellIndex < 2 ? (
              <>
                <div className="letter-slots">
                  {letters.map((_, i) => (
                    <span key={i} className={built[i] !== undefined ? "filled" : ""}>
                      {built[i] !== undefined ? letters[built[i]] : ""}
                    </span>
                  ))}
                </div>
                <div className="letter-bank">
                  {shuffle(letters.map((letter, i) => ({ letter, i }))).map(({ letter, i }) => (
                    <LetterTile
                      key={i}
                      letter={letter}
                      used={built.includes(i)}
                      onClick={() => setBuilt([...built, i])}
                    />
                  ))}
                </div>
                <button className="undo-btn" onClick={() => setBuilt(built.slice(0, -1))}>
                  Undo last letter
                </button>
              </>
            ) : (
              <div className="meaning-options">
                {(spellIndex === 2
                  ? shuffle([target, words[1 % lessonSize], words[5 % lessonSize]])
                  : shuffle([target, words[2 % lessonSize], words[7 % lessonSize]])
                )
                  .filter((w, i, a) => a.findIndex((x) => x.en === w.en) === i)
                  .map((w) => (
                    <button
                      key={w.en}
                      onClick={() => setSpellResult(w.en === target.en ? "correct" : "wrong")}
                      className={spellResult !== "idle" && w.en === target.en ? "correct" : ""}
                    >
                      {spellIndex === 2 ? w.en : w.zh}
                    </button>
                  ))}
              </div>
            )}
            {spellResult === "idle" && spellIndex < 2 && (
              <div className="sticky-actions">
                <PrimaryButton
                  disabled={built.length !== letters.length}
                  onClick={() =>
                    setSpellResult(
                      arranged === target.en.toUpperCase().replace(/\s/g, "") ? "correct" : "wrong",
                    )
                  }
                >
                  Check My Word
                </PrimaryButton>
              </div>
            )}
            {spellResult !== "idle" && (
              <Feedback
                type={spellResult}
                onClick={() => {
                  if (spellResult === "wrong") {
                    setBuilt([]);
                    setSpellResult("idle");
                  } else if (spellIndex < 3) {
                    setSpellIndex((i) => i + 1);
                    setBuilt([]);
                    setSpellResult("idle");
                  } else go("room-intro");
                }}
                label={
                  spellResult === "wrong"
                    ? "Try again"
                    : spellIndex < 3
                      ? "Next game"
                      : "Meet your room"
                }
              />
            )}
          </section>
        );
      }
      case "room-intro":
        return (
          <section className="screen room-intro-screen">
            <div className="simple-top">
              <BackButton onClick={back} />
              <span>A new way to remember</span>
            </div>
            <div className="room-preview">
              <MemoryRoom placements={{}} />
              <div className="room-fish">
                <MemoFishMascot size={100} mood="excited" />
              </div>
            </div>
            <div className="room-intro-copy">
              <h1>
                Let’s give your words
                <br />a place to live!
              </h1>
              <p>A place can help you remember a word.</p>
            </div>
            <div className="sticky-actions">
              <PrimaryButton
                onClick={() => {
                  setPlacementIndex(0);
                  setPlacements({});
                  go("room");
                }}
              >
                Enter My Room <span>›</span>
              </PrimaryButton>
            </div>
          </section>
        );
      case "room": {
        const usedLocations = Object.values(placements);
        return (
          <section className="screen room-screen">
            {topBar(
              Object.keys(placements).length / lessonSize,
              `${Object.keys(placements).length} of ${lessonSize} words placed`,
            )}
            <div className="room-instruction">
              <strong>
                {placementIndex < lessonSize ? "Choose a memorable place" : "Your room is ready!"}
              </strong>
              <small>
                {placementIndex < lessonSize ? "Tap any glowing spot." : "Every word has a home."}
              </small>
            </div>
            <MemoryRoom
              placements={placements}
              onHotspot={(i) => {
                if (association) return;
                if (placementIndex >= lessonSize || usedLocations.includes(i)) {
                  notify(
                    usedLocations.includes(i)
                      ? "That spot already has a word"
                      : "Your room is complete",
                  );
                  return;
                }
                setPlacements((p) => ({ ...p, [placementIndex]: i }));
                setAssociation(associations[i].replace("{word}", words[placementIndex].en));
                setTimeout(() => {
                  setAssociation("");
                  setPlacementIndex((x) => x + 1);
                }, 1250);
              }}
            />
            {association && (
              <div className="association-pop">
                <MemoFishMascot size={56} mood="excited" />
                <span>{association}</span>
              </div>
            )}
            <div className="room-bottom">
              {placementIndex < lessonSize ? (
                <PlacementToken word={words[placementIndex]} />
              ) : (
                <PrimaryButton
                  onClick={() => {
                    setRecallIndex(0);
                    setRecallScore(0);
                    setRecallLimit(Math.min(5, lessonSize));
                    go("recall");
                  }}
                >
                  Test My Memory <span>›</span>
                </PrimaryButton>
              )}
            </div>
          </section>
        );
      }
      case "recall": {
        const answer = words[recallIndex];
        const loc = locations[currentRecallLocation];
        return (
          <section className="screen recall-screen learning-screen">
            {topBar((recallIndex + 1) / recallLimit, `${recallIndex + 1} of ${recallLimit}`)}
            <div className="recall-head">
              <span className="game-tag">MEMORY CHECK</span>
              <h1>Look around your room</h1>
            </div>
            <MemoryRoom placements={placements} activeLocation={currentRecallLocation} testMode />
            <RecallQuestion
              location={loc?.name ?? "room"}
              options={recallOptions}
              answer={answer}
              result={recallResult}
              onAnswer={(w) => {
                if (w.en === answer.en) {
                  setRecallResult("correct");
                  setRecallScore((s) => s + 1);
                } else setRecallResult("wrong");
              }}
            />
            {recallResult !== "idle" && (
              <Feedback
                type={recallResult}
                hint={
                  recallResult === "wrong"
                    ? associations[currentRecallLocation]?.replace("{word}", answer.en)
                    : undefined
                }
                onClick={() => {
                  setRecallResult("idle");
                  if (recallIndex + 1 < recallLimit) setRecallIndex((i) => i + 1);
                  else go(lessonContext === "course" ? "lesson-complete" : "success");
                }}
                label={recallIndex + 1 < recallLimit ? "Next place" : "See my result"}
              />
            )}
          </section>
        );
      }
      case "success":
        return (
          <section className="screen success-screen">
            <div className="confetti">
              {Array.from({ length: 16 }).map((_, i) => (
                <i key={i} style={{ "--i": i } as React.CSSProperties} />
              ))}
            </div>
            <div className="success-mascot">
              <MemoFishMascot size={150} mood="excited" />
            </div>
            <span className="success-kicker">LESSON COMPLETE</span>
            <h1>You Did It!</h1>
            <div className="success-stats">
              <div>
                <strong>{lessonSize}</strong>
                <span>
                  Words
                  <br />
                  Explored
                </span>
              </div>
              <i />
              <div>
                <strong>
                  {recallScore}/{recallLimit}
                </strong>
                <span>
                  Words
                  <br />
                  Recalled
                </span>
              </div>
              <i />
              <div>
                <XPReward xp={xp} />
              </div>
            </div>
            <div className="badge-unlock">
              <AchievementBadge />
              <div>
                <small>NEW BADGE</small>
                <strong>
                  First Memory Room
                  <br />
                  Unlocked!
                </strong>
              </div>
            </div>
            <div className="sticky-actions success-actions">
              <PrimaryButton onClick={() => go("save")}>Save My Progress</PrimaryButton>
              <SecondaryButton onClick={() => go("share")}>
                <Icon name="share" size={20} /> Share My Result
              </SecondaryButton>
              <button className="text-btn" onClick={() => go("home")}>
                Keep Learning
              </button>
              {recallLimit === 5 && (
                <button
                  className="text-btn subtle"
                  onClick={() => {
                    setRecallLimit(10);
                    setRecallIndex(5);
                    go("recall");
                  }}
                >
                  Try all 10 words
                </button>
              )}
            </div>
          </section>
        );
      case "save":
        return (
          <section className="screen save-screen">
            <BackButton onClick={back} />
            <div className="save-visual">
              <span className="shield">
                <Icon name="check" size={30} />
              </span>
              <MemoFishMascot size={150} mood="happy" />
            </div>
            <h1>Keep your memories safe!</h1>
            <p>Pick up right where you left off.</p>
            <div className="save-options">
              <button onClick={() => notify("Account creation is not connected in this prototype")}>
                <span className="save-icon">M</span>
                <span>
                  <strong>Create Free Account</strong>
                  <small>Sync across your devices</small>
                </span>
                <b>›</b>
              </button>
              <button onClick={saveProgress}>
                <span className="save-icon guest">
                  <Icon name="user" size={22} />
                </span>
                <span>
                  <strong>Continue as Guest</strong>
                  <small>Save progress on this device</small>
                </span>
                <b>›</b>
              </button>
            </div>
            {learner === "Kid" && (
              <div className="guardian-note">
                <strong>For grown-ups</strong>
                <p>Guest mode collects no child details. A guardian can create an account later.</p>
              </div>
            )}
            <button className="text-btn bottom-text" onClick={() => go("home")}>
              Maybe later
            </button>
          </section>
        );
      case "share":
        return (
          <section className="screen share-screen">
            <div className="simple-top">
              <BackButton onClick={back} />
              <span>Share achievement</span>
            </div>
            <ShareResultCard score={recallScore} xp={xp} total={lessonSize} />
            <p className="privacy-note">Your card never includes personal information.</p>
            <div className="sticky-actions share-actions">
              <PrimaryButton onClick={shareResult}>
                <Icon name="share" size={20} /> Share
              </PrimaryButton>
              <SecondaryButton onClick={saveImage}>Save Image</SecondaryButton>
              <button className="text-btn" onClick={() => go("home")}>
                Continue
              </button>
            </div>
          </section>
        );
      case "home":
        return (
          <section className="screen home-screen">
            <header className="home-header">
              <div>
                <small>{saved ? "WELCOME BACK" : "YOUR LEARNING SPACE"}</small>
                <h1>{saved ? "Welcome back!" : "Nice work today!"}</h1>
              </div>
              <div className="home-memo">
                <MemoFishMascot size={70} mood="happy" />
              </div>
            </header>
            <div className="xp-strip">
              <span className="xp-star">
                <svg viewBox="0 0 24 24" aria-hidden>
                  <path
                    d="M12 2l2.7 6.3L21 11l-6.3 2.7L12 20l-2.7-6.3L3 11l6.3-2.7z"
                    fill="currentColor"
                  />
                </svg>
              </span>
              <div>
                <strong>{xp} XP</strong>
                <small>Great start to your journey</small>
              </div>
              <div className="xp-mini-track">
                <i style={{ width: `${Math.min(100, xp / 1.5)}%` }} />
              </div>
            </div>
            <main className="home-content">
              <HomeLessonCard
                title="At Home · Lesson 2"
                subtitle="CONTINUE LEARNING"
                cta="Continue"
                tone="teal"
                onClick={() => go("lesson-detail")}
              />
              <div className="section-title choose-title">
                <div>
                  <small>TWO WAYS TO LEARN</small>
                  <h2>Choose How to Learn</h2>
                </div>
              </div>
              <div className="learn-choice-grid">
                <button className="learn-choice explore" onClick={() => go("courses")}>
                  <span>
                    <Icon name="book" size={26} />
                  </span>
                  <strong>Explore Courses</strong>
                  <small>Learn with guided lessons</small>
                  <b>›</b>
                </button>
                <button className="learn-choice own" onClick={() => go("word-lists")}>
                  <span>
                    <Icon name="upload" size={26} />
                  </span>
                  <strong>My Own Words</strong>
                  <small>Upload, paste or type your words</small>
                  <b>›</b>
                </button>
              </div>
              <div className="quick-links">
                <button onClick={() => go("learning-path")}>
                  <Icon name="chart" />
                  <span>
                    <strong>Learning Path</strong>
                    <small>View your journey</small>
                  </span>
                </button>
                <button onClick={() => go("review-dashboard")}>
                  <Icon name="review" />
                  <span>
                    <strong>Review Due Today</strong>
                    <small>5 quick memories</small>
                  </span>
                </button>
              </div>
              <div className="section-title">
                <div>
                  <small>YOUR COLLECTION</small>
                  <h2>My Memory Rooms</h2>
                </div>
                <button onClick={() => go("rooms")}>See all</button>
              </div>
              <button
                className="room-library-card"
                onClick={() => {
                  go("room-detail");
                }}
              >
                <div className="room-thumb">
                  <MemoryRoom placements={{}} testMode />
                </div>
                <div>
                  <strong>Cozy Living Room</strong>
                  <span>Room 1 · 10 words</span>
                </div>
                <b>›</b>
              </button>
              {customWords.length > 0 && (
                <button className="recent-list" onClick={() => go("word-lists")}>
                  <span>
                    <Icon name="book" />
                  </span>
                  <div>
                    <small>RECENT WORD LIST</small>
                    <strong>{wordListTitle}</strong>
                    <p>{customWords.length} words · Ready to learn</p>
                  </div>
                  <b>›</b>
                </button>
              )}
              <div className="review-due">
                <span className="calendar-icon">
                  <strong>1</strong>
                  <small>DAY</small>
                </span>
                <div>
                  <strong>Next review tomorrow</strong>
                  <p>Short reviews help your memories stay fresh.</p>
                </div>
              </div>
            </main>
            <BottomNavigation onNavigate={navigateTab} />
          </section>
        );
      case "daily-review":
      case "review": {
        const target = words[reviewIndex];
        const locIndex = Number(placements[reviewIndex] ?? reviewIndex);
        const options = shuffle([target, ...words.filter((_, i) => i !== reviewIndex).slice(0, 3)]);
        if (reviewIndex >= Math.min(5, lessonSize))
          return (
            <section className="screen review-complete">
              <div className="review-ring">
                <MemoFishMascot size={128} mood="excited" />
              </div>
              <span className="success-kicker">REVIEW COMPLETE</span>
              <h1>Great review!</h1>
              <p>
                You found{" "}
                <strong>
                  {reviewScore} of {Math.min(5, lessonSize)}
                </strong>{" "}
                memories.
              </p>
              <div className="schedule-row">
                {[1, 3, 7, 14, 30].map((n, i) => (
                  <span className={i === 0 ? "done" : ""} key={n}>
                    <b>{n}</b>
                    <small>day{i > 0 ? "s" : ""}</small>
                  </span>
                ))}
              </div>
              <div className="review-note">
                Missed words will appear a little sooner for extra practice.
              </div>
              <div className="sticky-actions">
                <PrimaryButton onClick={() => go("home")}>Back to Home</PrimaryButton>
              </div>
            </section>
          );
        return (
          <section className="screen learning-screen review-screen">
            <div className="lesson-top">
              <BackButton onClick={() => go("home")} />
              <LessonProgress
                value={(reviewIndex + 1) / Math.min(5, lessonSize)}
                label={`${reviewIndex + 1} of ${Math.min(5, lessonSize)}`}
              />
              <span className="streak">Review</span>
            </div>
            <div className="recall-head">
              <span className="game-tag gold">DAILY REVIEW</span>
              <h1>What lives here?</h1>
              <p>Find the word before revealing it.</p>
            </div>
            <MemoryRoom placements={placements} activeLocation={locIndex} testMode />
            <div className="review-answers">
              {options.map((w) => (
                <button
                  key={w.en}
                  disabled={reviewResult !== "idle"}
                  className={reviewResult !== "idle" && w.en === target.en ? "correct" : ""}
                  onClick={() => {
                    if (w.en === target.en) {
                      setReviewResult("correct");
                      setReviewScore((s) => s + 1);
                    } else setReviewResult("wrong");
                  }}
                >
                  {w.en}
                </button>
              ))}
            </div>
            {reviewResult !== "idle" && (
              <Feedback
                type={reviewResult}
                hint={
                  reviewResult === "wrong"
                    ? `Picture ${associations[locIndex]?.replace("{word}", target.en)}`
                    : undefined
                }
                label="Next memory"
                onClick={() => {
                  setReviewResult("idle");
                  setReviewIndex((i) => i + 1);
                }}
              />
            )}
          </section>
        );
      }
      default:
        return renderProductScreen();
    }
  })();

  return (
    <main className="app-shell">
      <div className="phone-frame">
        {screenContent}
        {toast && (
          <div className="toast">
            <Icon name="check" size={18} />
            {toast}
          </div>
        )}
      </div>
    </main>
  );
}

function Feedback({
  type,
  onClick,
  label,
  hint,
}: {
  type: "correct" | "wrong";
  onClick: () => void;
  label: string;
  hint?: string;
}) {
  return (
    <div className={`feedback ${type}`}>
      <div className="feedback-copy">
        <span>{type === "correct" ? <Icon name="check" /> : <Icon name="close" />}</span>
        <div>
          <strong>{type === "correct" ? "You got it!" : "Nice try!"}</strong>
          <small>
            {hint ||
              (type === "correct" ? "That’s the one." : "Have another look, then try again.")}
          </small>
        </div>
      </div>
      <PrimaryButton onClick={onClick}>{label}</PrimaryButton>
    </div>
  );
}

function LearnerArt({ type }: { type: string }) {
  return (
    <svg viewBox="0 0 80 80">
      <circle
        cx="40"
        cy="40"
        r="36"
        fill={type === "kid" ? "#E6F5F2" : type === "teen" ? "#FFF0E8" : "#EAF2FA"}
      />
      <circle cx="40" cy="30" r="13" fill="#F1BE92" />
      <path
        d={
          type === "adult"
            ? "M28 29q12-19 25 0v-8q-13-12-25 0z"
            : "M27 27q13-18 27 1-1-18-14-18S27 19 27 27z"
        }
        fill="#3B5961"
      />
      <path
        d="M18 72q3-26 22-26t22 26"
        fill={type === "kid" ? "#F4C95D" : type === "teen" ? "#F29D82" : "#68BFB3"}
      />
      {type === "teen" && <path d="M26 29h12M42 29h12M38 29h4" stroke="#263C45" strokeWidth="2" />}
    </svg>
  );
}
function GoalArt({ index }: { index: number }) {
  return (
    <svg viewBox="0 0 110 80">
      <ellipse cx="55" cy="69" rx="33" ry="6" fill="#263C45" opacity=".08" />
      {index === 0 ? (
        <>
          <path d="M20 20h68v43H20z" rx="7" fill="#fff" />
          <path
            d="M29 30h49M29 40h37M29 50h43"
            stroke="#20B8A7"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <circle cx="86" cy="19" r="15" fill="#F4C95D" />
          <path d="M81 19h10M86 14v10" stroke="#fff" strokeWidth="3" />
        </>
      ) : index === 1 ? (
        <>
          <circle cx="55" cy="38" r="30" fill="#F4A08B" />
          <path d="M37 27h36M55 19v37M38 47h35" stroke="#fff" strokeWidth="4" />
          <path d="M43 19q2 34 24 39M67 19Q65 53 43 58" stroke="#fff" strokeWidth="3" fill="none" />
        </>
      ) : index === 2 ? (
        <>
          <path d="M22 16h66v48H22z" fill="#fff" rx="8" />
          <path
            d="M30 28h50M30 39h38M30 50h45"
            stroke="#56B9A9"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path d="M73 12l7 6 9-12" stroke="#F4C95D" strokeWidth="5" fill="none" />
        </>
      ) : (
        <>
          <path
            d="M27 57q-9-33 15-43 13-5 24 4 17-5 22 11 14 11 1 27-9 12-28 7-22 10-34-6z"
            fill="#A9D9F0"
          />
          <path
            d="M39 25q12 9 4 28M57 19q-6 12 4 19t-1 23M74 22q-9 10 2 18t-3 20"
            stroke="#fff"
            strokeWidth="4"
            fill="none"
          />
        </>
      )}
    </svg>
  );
}
