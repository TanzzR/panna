# Panna (पन्ना)

**Understand what you're signing.**

## Overview

Panna is a voice-first agreement demystifier for everyday Indian users. It
extracts text from an uploaded agreement, highlights selected clause patterns,
and shows the supporting text and its location so users can review the wording
for themselves.

Panna is an informational prototype. Its rule-based findings and evidence
matching are not a substitute for reading the full agreement or getting
qualified legal advice.

## Problem and solution

Agreements often use dense legal language, and important conditions can be
spread across pages or paragraphs. Panna offers a simple way to inspect an
agreement: upload a PDF or DOCX, review rule-based indicators and source
locations, and ask a question by typing or speaking. When the current matching
rules do not find sufficiently relevant text, Panna says so instead of
inventing an answer.

## Current features

- Upload one PDF or DOCX file for text extraction and clause analysis.
- Detect and categorize selected patterns as payment obligations, deadlines,
  penalties, termination or renewal, and collateral or security.
- Show the matched source excerpt and a locator: PDF page, DOCX paragraph block,
  or DOCX table block, row, and cell. DOCX locator numbers are displayed from 1.
- Distinguish explicit from uncertain matches and complete from incomplete
  findings. Incomplete findings include the information the matched text does
  not specify.
- Generate two rule-based counter-questions from the findings, such as asking
  about missing details or uncertain wording.
- Ask questions about the analyzed agreement. The frontend conservatively
  matches the question against extracted text and relevant findings, then
  displays matching excerpts, explanations where available, and locators.
- Use a microphone to create an editable question transcription, submit it
  separately, and read the visible evidence response aloud when browser speech
  features are available. Typed questions remain available as a fallback.
- Choose English or Hindi for the interface. Finding explanations and
  counter-questions also have an English/Hindi language setting. Voice
  recognition and spoken playback request an English-India or Hindi-India
  locale based on the interface language.

Hindi support has limits: translated interface text and finding explanations do
not mean that Hindi agreements are comprehensively analyzed. Clause detection
uses a small set of rules, primarily for English wording, and Hindi/Hinglish
question matching uses a finite vocabulary rather than translation.

## Technology stack

- **Frontend:** React, Vite, JavaScript, and CSS.
- **Backend:** Python, FastAPI, and Uvicorn.
- **Document extraction:** `pypdf` for PDFs and `python-docx` for DOCX files.
- **Request handling:** `python-multipart` for file uploads.
- **Production web serving:** Nginx serves the built frontend and proxies API
  requests to FastAPI.
- **Packaging and startup:** Dockerfiles and Docker Compose.
- **Voice:** Browser Web Speech APIs (`SpeechRecognition` or
  `webkitSpeechRecognition`, where available) and `speechSynthesis`.

## Architecture

```mermaid
flowchart LR
    U[User] --> B[Browser: React application]
    B -->|POST /documents/analyze| N[Nginx frontend container]
    N -->|backend:8000| A[FastAPI backend]
    A --> X[PDF or DOCX text extraction]
    X --> R[Rule-based clause analysis]
    R -->|Extracted text, findings, counter-questions| N
    N --> B
    B --> Q[In-browser question and evidence matching]
    Q --> B
    B <--> S[Browser speech recognition and speech synthesis]
```

In the production Compose setup, Nginx serves the static React build and
forwards `/documents/` and `/health` requests to the `backend` service over the
Compose network. The question-and-evidence matching runs in the frontend using
the extraction result returned by the API; it does not call a separate Q&A
service or an external language model.

## Prerequisites

- Docker Engine or Docker Desktop with the `docker compose` plugin.
- A modern browser for the web interface. Voice features additionally depend on
  browser and operating-system support and microphone permission.

## Quick start with Docker Compose

Run these commands from the repository root:

```sh
docker compose up --build
```

Open [http://localhost:8080](http://localhost:8080). Compose builds the backend
and frontend images, exposes the frontend on port `8080`, and waits for the
backend health check before starting the frontend service.

To stop the application, press `Ctrl+C` in the terminal running Compose, then
run:

```sh
docker compose down
```

## Configuration and environment variables

The Compose setup does not require a `.env` file, API keys, or third-party AI
credentials. No external LLM service is configured. The backend accepts
`explanation_language` values `en` or `hi`; the frontend submits this setting
with the document analysis request.

## Browser voice support

Voice input is optional. Panna feature-detects
`SpeechRecognition`/`webkitSpeechRecognition`; availability and language
support vary by browser, operating system, and browser speech provider. The
browser may process speech audio through that provider. Panna does not claim
that recognition is offline or fully local.

The microphone control is used only after the user activates it. The recognized
text is shown in an editable field and must be submitted separately. If voice
recognition is unsupported, permission is denied, a microphone is unavailable,
or recognition fails, Panna reports the issue and the user can type instead.
Responses remain visible if speech synthesis is unavailable; replay and stop
controls are provided when it is available.

Microphone and speech features generally require a secure browser context. Use
`localhost` for local testing or serve the application over HTTPS when deployed
on a remote host. Browser behavior can differ, so verify voice support in the
target browser.

## Current limitations

- Clause analysis is rule-based and covers selected patterns, not every clause
  or legal issue. It can miss relevant wording or produce an uncertain match.
- Hindi explanations and limited Hindi/Hinglish question aliases are available,
  but comprehensive Hindi or multilingual agreement analysis is not.
- Scanned PDFs without selectable text are not supported; OCR is not
  implemented.
- Uploads are limited to 10 MiB. PDF extraction is limited to 500 pages, and
  extracted text is limited to 5,000,000 characters.
- Analysis is performed per extracted PDF page or DOCX paragraph/table cell;
  clauses spanning separate source units are not joined for detection.
- Question matching is conservative and local to the extracted text and
  findings. It may return no sufficiently relevant evidence even when a human
  reader can identify an answer.
- Voice features depend on browser support, permissions, available speech
  services, and language availability.
- The Compose configuration is a local HTTP setup. It does not configure
  authentication or HTTPS for a public deployment.

## Privacy and data handling

The browser sends the selected document to the FastAPI backend for extraction
and analysis. The API response includes extracted text and analysis results,
which the frontend uses for display and question matching. The frontend keeps
the selected file and extraction result in React state while the page is open;
it does not write document content to local storage. The backend does not
configure a database or application-level document-retention service. This does
not guarantee how a particular host, proxy, container runtime, or browser
handles temporary data or logs; deployment operators should review their own
access, network, and retention controls.

The interface stores the selected interface and explanation languages in
browser local storage. Browser speech recognition may process audio through the
browser provider, as noted beside the microphone control.

## Disclaimer

Panna is an informational prototype intended to help users inspect agreement
wording. It is not a lawyer, does not provide legal advice, and cannot determine
the legal effect, enforceability, or completeness of an agreement. Consult a
qualified legal professional for advice about a specific document.

## Project structure

```text
.
├── backend/
│   ├── clause_analysis.py
│   ├── main.py
│   ├── requirements.txt
│   ├── Dockerfile
│   ├── .dockerignore
│   └── tests/
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   └── App.css
│   ├── package.json
│   ├── package-lock.json
│   ├── vite.config.js
│   ├── nginx.conf
│   ├── Dockerfile
│   └── .dockerignore
├── docker-compose.yml
└── README.md
```

## Future roadmap

The following are possible future improvements, not implemented features:

- Broaden Hindi and other Indian-language clause detection and validate it
  against representative agreements.
- Explore OCR for scanned documents, with clear accuracy and review
  expectations.
- Expand the rule set and evidence-matching tests while preserving source
  excerpts and locators.
- Add deployment controls such as authentication, HTTPS configuration, and
  explicit document-retention policies before offering a hosted service.
