# ScriptAI

An AI that researches the web and writes short-form video scripts 🎬 ✍️

Give it a theme and a subject. It searches the web, reads and summarizes the sources, writes several drafts of each part of the script, then merges the best ideas into one final script for YouTube Shorts, TikTok or Reels.

#### Stack:

- Python, FastAPI and Uvicorn for the generation server
- Anthropic (Claude) for writing, Mistral for summarizing sources, Brave Search for web research
- Nginx (TLS reverse-proxy and static files) and Docker Compose
- Vanilla JS front-end with no framework

### Features:

- A 3-stage async pipeline: `Deep Search` → `Content Generation` → `Master Synthesis`, tracked by a `PipelineState` that checks the stages run in order and times each one
- A diverse query generator that builds core, perspective, evidence, contextual and keyword queries, then drops near-duplicates using a similarity threshold
- A research layer that fetches pages concurrently, filters banned websites, summarizes each source with an LLM and scores how reliable it is
- Block-based script architecture (`HOOK`, `INTRO`, `FACTS`, `CONCLUSION`...): each block is drafted in several variations before the synthesis step picks from them
- Configurable style, platform, audience and duration, with prompts in English and French
- A per-model rate limiter and LLM tiers (`BROKE`, `CHEAP`, `PREMIUM_PRO_PLUS_DELUXE_ULTIMATE_EDITION`)
- A small private server: PBKDF2-hashed credentials, session tokens, TLS only, and nginx exposing only the routes it needs

# Usage

Setup & usage:
```sh
git clone --recurse-submodules https://github.com/Anantiz/ScriptAIServer.git
cd ScriptAIServer
cp .env.example .env   # then fill in your keys
./build.sh             # generates self-signed certs if missing, then docker compose up
```

Then open `https://localhost` (accept the self-signed certificate). Stop everything with `./down.sh`.

On NixOS / with Nix flakes:
```sh
nix run "git+https://github.com/Anantiz/ScriptAIServer?submodules=1"   # API server only, reads ./.env
nix develop                             # python + deps, openssl, docker-compose; then ./build.sh for the full stack
```
`nix run` loads `.env` from the current directory (or `SCRIPTAI_ENV_FILE`) and keeps logs and sessions in `~/.local/state/scriptai` (or `SCRIPTAI_STATE_DIR`).

Here is what you need to configure:

1. Create a user. The app has no database: authorized users live in `AUTHORIZED_USERS` as `user_id:salt:hash`.
    - Generate an entry:
    ```sh
    python3 -c "import hashlib,secrets,getpass; s=secrets.token_hex(16); p=getpass.getpass(); print(f'alice:{s}:'+hashlib.pbkdf2_hmac('sha256',p.encode(),s.encode(),100000).hex())"
    ```
    - Separate several users with commas.

2. Use the API directly (all routes go through nginx):
    - `GET /health`
    - `POST /auth` with `{"user_id": "...", "password": "..."}`, which returns a `session_token`
    - `POST /generate` with `Authorization: Bearer <token>`:
    ```json
    {
      "general_theme": "Space",
      "subject": "Why Venus spins backwards",
      "keywords": ["retrograde", "planet"],
      "style_prompt": "ENTERTAINING",
      "style_platform": "YOUTUBE_SHORTS",
      "target_audience": "GENERAL",
      "target_duration": "MEDIUM",
      "architecture": ["HOOK", "FACTS", "CONCLUSION"]
    }
    ```
    - `POST /logout`

3. Run without the server, for debugging:
    - `cd content/script_ai && pip install -r requirements.txt && python3 app/main_dev.py`
    - Set `DEBUG_ENVIRONMENT=true` to dump search materials and drafts to `logs/dump/`

### Technical outline

```
Browser ──TLS──▶ nginx ──┬─▶ static/ (index.html, main.js, style.css)
                         └─▶ /health /auth /logout /generate ──▶ FastAPI (script_ai)
                                                                     │
          ┌──────────────────────────────────────────────────────────┘
          ▼
   1. Deep Search        diverse queries → Brave Search → fetch pages → LLM summaries → filter top materials
   2. Content Generation one LLM call per block → several variations per block
   3. Master Synthesis   a "picky editor" prompt merges the best variations into the final script
```

Core constraint: a short-form script must be short, factual and engaging all at once. A single prompt either makes facts up or reads like an encyclopedia. Splitting the job into research → drafts → editing gives each LLM call one narrow task.

The app (`content/script_ai`) is a git submodule, so it can be developed and deployed separately from the infrastructure.

### Skills & Lessons learned:

- LLM pipeline design: break one fuzzy task into stages with structured intermediate data (materials, blocks, variations) and parse JSON from LLM outputs defensively
- Async Python: concurrent fetching and LLM calls with `asyncio`, plus rate limiting per provider
- Infrastructure: Docker Compose networking, nginx TLS termination, reverse-proxying only an allowlist of routes, and long timeouts for slow endpoints
- Security basics: salted PBKDF2, constant-time comparison, session expiry, and keeping secrets out of the image and the repository

Practical insight: the quality of the final script depends far more on the quality of the research than on the writing prompt. Generating many diverse queries and aggressively filtering the sources (banned sites, reliability score, top-N materials) did more than any amount of prompt tuning on the synthesis step.

### Notes:

- The model tiers are named `BROKE`, `CHEAP` and `PREMIUM_PRO_PLUS_DELUXE_ULTIMATE_EDITION`. Most development ran on `CHEAP`, as the name suggests.
- There is no database on purpose: it is a private tool for a handful of users, so the env file plus a small session CSV were enough.
