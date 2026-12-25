<p align="center"><img src="logo.svg" width="110" alt="Intervue AI logo"></p>

# Intervue AI — Live AI Interviewer

A voice-first AI interviewer that takes a live interview with you: it reads
your resume, asks deep follow-up questions based on what you actually say,
responds in milliseconds, and finishes with an honest, infographic-style
report.

Built for the **WorkMate Shield Round 2 assignment** ("Build an AI
Interviewer"), where the AI interviewer itself is judged on lag, response
speed, relevance, and depth of follow-ups — with bonus points for
resume-based opening questions and a correct infographic report.

## Features, mapped to the assignment criteria

- **No lag / fast responses** — Groq streaming (SSE): tokens render the
  moment they arrive, and Aria **starts speaking the first complete
  sentence while the rest of the reply is still generating**
  (sentence-by-sentence streaming TTS), so perceived latency is close to
  zero. A live **latency badge** (first-token ms, time-to-first-speech ms
  + total ms) is shown on every interviewer turn. GPT-OSS 20B is available for
  maximum speed (~1000 tok/s); GPT-OSS 120B (default, ~500 tok/s) gives the
  deepest follow-ups. Both run with `reasoning_effort: "low"` so the first
  token arrives fast and no reasoning leaks into the spoken reply.
- **Relevant responses** — every turn opens with a one-line reaction that
  references the candidate's specific words and claims before the next
  question, so it is obvious the interviewer is listening.
- **Deep follow-ups** — the system prompt forces why / how / what-if /
  trade-off probing on the candidate's own answers instead of a fixed
  question list. Vague answers get pushed for a concrete example; wrong
  answers get gently corrected. Questions never repeat, and each carries a
  topic tag.
- **Bonus: resume-aware** — upload a resume PDF (parsed locally in the
  browser with pdf.js) or paste the text. The **first two questions are
  explicitly about named projects/skills from the resume**.
- **Fully hands-free voice** — no buttons to tap during the interview.
  Aria speaks the question, the mic then turns on by itself ("Listening —
  speak now", green orb, live interim transcript), and your answer sends
  itself after a 2-second pause. Aria thinks (amber orb), asks the next
  question, and the loop continues. If you stay silent, she repeats the
  question once, then moves on. A small Interrupt button appears while she
  is speaking if you want to answer early, and typing always works as a
  fallback. You can also **choose the interviewer's
  voice** from the setup card (your browser's English and Hindi voices,
  with a Preview button); the choice is saved on your device. Pressing
  **Interrupt** while Aria is speaking clears her speech queue, aborts the
  still-streaming reply, and turns your mic on immediately.
- **English / Hinglish / Hindi interviews** — pick the interview language
  in the setup card. In **Hinglish** mode Aria asks in Roman-script Hindi
  mixed with English technical terms ("Toh, aapne payment flow kaise handle
  kiya tha?"); in **Hindi** mode she asks in Devanagari Hindi. You may
  answer in Hindi, Hinglish or English in any mode — recognition switches
  to `hi-IN` for Hindi/Hinglish, and a Hindi text-to-speech voice is
  preferred automatically when your device has one. The final report is
  always written in English. Your language choice is saved on your device.
- **Correct infographic report** — the full transcript is scored by the
  model into strict JSON (with retry), instructed to score *only* what was
  actually said and to cite evidence. Rendered as an animated score ring,
  category bars (technical depth, communication, problem solving,
  confidence, relevance), strengths, improvements, and a per-question
  breakdown. Printable / saveable as PDF.
- **Configurable** — role (MERN / Full-Stack, Frontend, Backend, DSA, HR),
  difficulty (Easy / Medium / Hard), question count (6 / 8 / 10), interview
  language (English / Hinglish / Hindi), model, and interviewer voice.
- **Two ways to start** — "Start live interview" from the setup card, or
  "Start interview with my resume" from the resume card (separated by an OR
  divider); both start the same interview with the chosen settings.
- **Responsive + animated** — comfortable on phones (360px), tablets,
  laptops and large screens; smooth transform/opacity animations that
  respect `prefers-reduced-motion`.
- **Downloadable user guide** — [`Intervue-AI-Guide.pdf`](Intervue-AI-Guide.pdf),
  an easy English + हिंदी (Devanagari) guide to the whole platform, linked
  from the site header and footer ("Download Guide (PDF)").
- **Demo mode** — a scripted 3-question interview with a sample report, so
  the full flow can be seen even without the backend.

## Mobile support

Intervue AI works on phones — no app install, just open the deployed link.

- **Android Chrome (best on mobile)** — full hands-free voice: Aria speaks,
  the mic turns on by itself, and your answer auto-sends after a 2-second
  pause. Allow microphone permission when asked.
- **iPhone Safari / Chrome (supported, with notes)** — both use Apple's
  WebKit engine. The layout is phone-first (dynamic viewport height,
  safe-area insets, large tap targets), Aria's voice is unlocked from the
  Start tap, voices load into the picker as iOS provides them, and
  recognition runs in short auto-restarting sessions because continuous
  mode is unreliable on mobile. iOS sometimes refuses to auto-start the
  mic without a tap: if that happens, a **"Tap karke bolo"** button appears
  for that answer — one tap and you can speak. Allow the mic in
  Settings → Safari/Chrome → Microphone if it was blocked earlier.
- **Text fallback (never a dead end)** — if the browser has no speech
  recognition or mic permission is denied, a clear English + Hinglish
  notice appears, Aria keeps speaking the questions, and you type your
  answers instead. The interview and the report work exactly the same.
- The screen is kept awake during the interview where the browser
  supports the Wake Lock API, and resume PDF upload (or paste-text) works
  from the phone's Files picker.

## Tech stack

- **Frontend:** single-file HTML/CSS/JS (`index.html`) — no build step.
- **AI model:** Groq OpenAI-compatible chat API with streaming
  (`openai/gpt-oss-120b` default, `openai/gpt-oss-20b` fastest).
- **Backend:** one Vercel serverless function (`api/chat.js`, Node runtime)
  that proxies to Groq so the API key stays server-side.
- **Voice:** Web Speech API — `SpeechRecognition` for input,
  `speechSynthesis` for the interviewer's voice. (Browser-native voice was
  chosen over ElevenLabs so the app runs with zero extra keys or cost,
  while Groq streaming keeps the response latency very low.)
- **Resume parsing:** pdf.js, entirely in the browser.

## Run locally

The live interview needs the `/api/chat` backend (the Groq key is
server-side only — there is no key field in the UI), so opening
`index.html` as a plain file will not run a real interview. Use the
deployed site, or run the whole project locally with the Vercel CLI:

```bash
npm i -g vercel
vercel dev        # serves index.html + api/chat.js together
```

Put your key in a local `.env` file first (`GROQ_API_KEY=...`, see
`.env.example`), then open the local URL in **Chrome** (best
voice-recognition support):

1. (Bonus) Drop your **resume PDF** — the first two questions will be based
   on it.
2. Pick role, difficulty, and question count → **Start live interview**.
3. Answer by voice, hands-free: the mic turns on by itself after each
   question and your answer auto-sends when you pause — or
   type. You can barge in while the interviewer is speaking.
4. After the last question (or **End interview**), the infographic report
   is generated.

Just want a look? **Try the demo interview (mock)** runs a scripted
interview with a sample report, no backend needed.

## Deploy on Vercel (recommended for sharing)

Visitors need **no API key of their own** — there is no key field in the
UI at all. The key lives in a server environment variable and the
frontend talks to `/api/chat`.

1. Push this repository to GitHub.
2. On [vercel.com](https://vercel.com), **Add New → Project** and import
   the repository. No framework preset or build command is needed (static
   site + `api/` serverless function are detected automatically).
3. In **Project → Settings → Environment Variables**, add:
   - **Name:** `GROQ_API_KEY`
   - **Value:** your Groq API key (from
     [console.groq.com/keys](https://console.groq.com/keys))
4. **Deploy.** Open the deployment URL in Chrome, upload a resume, and
   start the interview — nothing else to configure.

How it works: the browser always calls the same-origin `/api/chat`
endpoint, which forwards requests to Groq with the server-side
`GROQ_API_KEY` and streams the reply straight back.

## Project structure

```
.
├── index.html       # Entire frontend: setup, voice interview, report
├── Intervue-AI-Guide.pdf  # User guide (English + हिंदी), downloadable from the site
├── logo.svg         # Logo + favicon
├── api/
│   └── chat.js      # Vercel serverless proxy → Groq (key from env var)
├── vercel.json      # Function config (60s max duration for streaming)
├── .env.example     # Variable name only — never put a real key here
└── README.md
```

## Security notes

- The Groq API key is **never committed** to this repository and never
  shipped to the browser in the Vercel deployment — it exists only as the
  `GROQ_API_KEY` environment variable.
- `api/chat.js` only allows the two models the UI offers, validates the
  message array, and caps `max_tokens`, so the endpoint can't be abused as
  a general-purpose Groq proxy.

## Limitations

- Voice recognition uses the Web Speech API: best in desktop Chrome/Edge
  and Android Chrome; supported on iPhone Safari/Chrome with the notes
  above (occasionally one tap to start the mic). Typing always works in
  any modern browser, so the interview can always be completed.
- Text-to-speech voice quality depends on the OS/browser voices available.
- Report quality depends on the chosen model; GPT-OSS 120B is recommended.

## Author

**Pratham Kumar** — B.Tech CSE (final year), Invertis University, Bareilly.
Full-stack developer (MERN) and Founder & CEO of BilloraX.
GitHub: [rajpratham1](https://github.com/rajpratham1) ·
LinkedIn: [pratham-kumar](https://www.linkedin.com/in/pratham-kumar-2a4b151a7)
