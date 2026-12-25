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
  moment they arrive, and a live **latency badge** (first-token ms + total
  ms) is shown on every interviewer turn. Llama 3.1 8B Instant is available
  for maximum speed; Llama 3.3 70B (default) gives the deepest follow-ups.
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
- **Real voice** — spoken questions (text-to-speech), live interim
  transcript while you speak, auto-send when you pause, and barge-in: tap
  the mic while the interviewer is talking and it stops to listen. Typing
  always works as a fallback.
- **Correct infographic report** — the full transcript is scored by the
  model into strict JSON (with retry), instructed to score *only* what was
  actually said and to cite evidence. Rendered as an animated score ring,
  category bars (technical depth, communication, problem solving,
  confidence, relevance), strengths, improvements, and a per-question
  breakdown. Printable / saveable as PDF.
- **Configurable** — role (MERN / Full-Stack, Frontend, Backend, DSA, HR),
  difficulty (Easy / Medium / Hard), and question count (6 / 8 / 10).
- **Demo mode** — a scripted 3-question interview with a sample report, so
  the full flow can be seen without any API key.

## Tech stack

- **Frontend:** single-file HTML/CSS/JS (`index.html`) — no build step.
- **AI model:** Groq OpenAI-compatible chat API with streaming
  (`llama-3.3-70b-versatile`, `llama-3.1-8b-instant`).
- **Backend:** one Vercel serverless function (`api/chat.js`, Node runtime)
  that proxies to Groq so the API key stays server-side.
- **Voice:** Web Speech API — `SpeechRecognition` for input,
  `speechSynthesis` for the interviewer's voice. (Browser-native voice was
  chosen over ElevenLabs so the app runs with zero extra keys or cost,
  while Groq streaming keeps the response latency very low.)
- **Resume parsing:** pdf.js, entirely in the browser.

## Run locally

Open `index.html` in **Chrome** (best voice-recognition support) — that's
it, no server or build step.

1. Paste a free **Groq API key** from
   [console.groq.com/keys](https://console.groq.com/keys) on the setup
   screen. It is stored only in your browser's localStorage and sent only
   to Groq.
2. (Bonus) Drop your **resume PDF** — the first two questions will be based
   on it.
3. Pick role, difficulty, and question count → **Start live interview**.
4. Answer by voice (tap the mic; it auto-sends when you stop speaking) or
   type. You can barge in while the interviewer is speaking.
5. After the last question (or **End interview**), the infographic report
   is generated.

No key handy? **Try demo (mock)** runs a scripted interview with a sample
report.

## Deploy on Vercel (recommended for sharing)

Deployed this way, visitors need **no API key of their own** — the key
lives in a server environment variable and the frontend talks to
`/api/chat`.

1. Push this repository to GitHub.
2. On [vercel.com](https://vercel.com), **Add New → Project** and import
   the repository. No framework preset or build command is needed (static
   site + `api/` serverless function are detected automatically).
3. In **Project → Settings → Environment Variables**, add:
   - **Name:** `GROQ_API_KEY`
   - **Value:** your Groq API key (from
     [console.groq.com/keys](https://console.groq.com/keys))
4. **Deploy.** Open the deployment URL in Chrome, leave the API key field
   blank, upload a resume, and start the interview.

How the key routing works: if a key is pasted on the setup screen, the
browser calls Groq directly (local-file use). If the field is left blank,
requests go to the same-origin `/api/chat` endpoint, which forwards them
to Groq with the server-side `GROQ_API_KEY`. Streaming works on both paths.

## Project structure

```
.
├── index.html       # Entire frontend: setup, voice interview, report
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
- A key pasted on the setup screen (local use) is stored only in that
  browser's localStorage.

## Limitations

- Voice recognition needs Chrome/Edge (Web Speech API); typing always
  works in any modern browser.
- Text-to-speech voice quality depends on the OS/browser voices available.
- Report quality depends on the chosen model; Llama 3.3 70B is recommended.

## Author

**Pratham Kumar** — B.Tech CSE (final year), Invertis University, Bareilly.
Full-stack developer (MERN) and Founder & CEO of BilloraX.
GitHub: [rajpratham1](https://github.com/rajpratham1) ·
LinkedIn: [pratham-kumar](https://www.linkedin.com/in/pratham-kumar-2a4b151a7)
