<p align="center">
  <img src=".github/assets/logos/logo.png" width="520" alt="LinkedIn Automation Logo">
</p>

<p align="center">
  <strong>Autonomous AI-powered LinkedIn content pipeline. Discover trending tech news with Tavily, analyze and draft posts with Claude, and publish on schedule via GitHub Actions.</strong>
</p>

<p align="center">
  <a href="https://github.com/byfarukabdulla/Linkedin-Automation"><img src="https://img.shields.io/github/stars/byfarukabdulla/Linkedin-Automation?style=for-the-badge&logo=github&label=GitHub%20Stars&color=ffe600&labelColor=000000" alt="GitHub Stars"></a>
  <a href="https://github.com/byfarukabdulla/Linkedin-Automation"><img src="https://img.shields.io/badge/Release-v--2.0.1-a6ff00?style=for-the-badge&logo=github&labelColor=000000" alt="Version"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-00d2ff?style=for-the-badge&labelColor=000000" alt="License"></a>
  <a href="https://github.com/byfarukabdulla/Linkedin-Automation/actions"><img src="https://img.shields.io/badge/GitHub%20Actions-Automated-ffe600?style=for-the-badge&logo=githubactions&logoColor=black&labelColor=000000" alt="Actions"></a>
  <a href="https://www.anthropic.com"><img src="https://img.shields.io/badge/AI%20Model-Claude-c084fc?style=for-the-badge&logo=anthropic&labelColor=000000" alt="Claude"></a>
</p>

<p align="center">
  <strong>Last Updated: 12-12-2026</strong>
</p>

---

## Free Buffer Alternative — Simple Backend & One API

Looking for a **100% free Buffer alternative** that makes publishing effortless?

- **Everything Free Publishing**: Zero monthly fees or paid seats — self-hosted and free on GitHub Actions.
- **Easy Like Buffer**: Set your topic and schedule once, and let the pipeline discover, write, and publish automatically.
- **Simple Backend, One Unified API**: One lightweight backend manages schedules, 24-hour deduplication, and credentials so you can automate every platform at once from a single workflow.
- **1,000+ Star Goal**: Help us reach **1,000 GitHub stars** by starring the repo!

---

## How It Works

```text
┌────────────────┐     ┌────────────────┐     ┌────────────────┐     ┌────────────────┐
│    DISCOVER    │ ──> │    ANALYZE     │ ──> │    COMPOSE     │ ──> │    PUBLISH     │
│  Tavily Search │     │  Claude Chooser│     │ Custom Skills  │     │  LinkedIn API  │
└────────────────┘     └────────────────┘     └────────────────┘     └────────────────┘
```

1. **Discover**: Queries the Tavily Search API using `SEARCH_QUERY` (with optional `INCLUDE_DOMAINS`, `EXCLUDE_DOMAINS`, `SEARCH_DAYS`, `SEARCH_MAX_RESULTS`, and `SEARCH_TOPIC`).
2. **Deduplicate**: Filters out any article URL already posted in the last 24 hours (`code/data/history.json`, persisted across GitHub Actions runs with `actions/cache`).
3. **Analyze**: Claude evaluates the remaining articles and picks the highest-signal story.
4. **Compose**: Claude drafts a plain-text LinkedIn post shaped by any guidelines placed in `skills/`.
5. **Publish**: Posts directly to LinkedIn via `/v2/ugcPosts` using `LINKEDIN_ACCESS_TOKEN`.

---

## Project Structure

```text
Linkedin-Automation/
├── .github/
│   ├── assets/      # Logos and favicons
│   ├── pages/       # Documentation website (GitHub Pages)
│   └── workflows/   # cron.yml (scheduled posting) & pages.yml (site deploy)
├── code/
│   ├── src/
│   │   ├── lib/     # claude.ts, linkedin.ts, tavily.ts, utils.ts
│   │   └── scripts/ # cron.ts (pipeline entrypoint)
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
└── skills/          # Drop custom .txt, .md, or .json writing guidelines here
```

---

## Quick Start (Local)

### 1. Clone & Install

```bash
git clone https://github.com/byfarukabdulla/Linkedin-automation.git
cd Linkedin-automation/code
npm install
```

### 2. Configure `code/.env.local`

Copy `code/.env.example` to `code/.env.local` and fill in your credentials:

```env
ANTHROPIC_API_KEY=your_anthropic_api_key
ANTHROPIC_MODEL=claude-fable-5-1
TAVILY_API_KEY=your_tavily_api_key
SEARCH_QUERY="Artificial Intelligence OR Machine Learning"

LINKEDIN_ACCESS_TOKEN=your_linkedin_access_token
LINKEDIN_ORGANIZATION_ID=your_company_page_id
```

> `cron.ts` automatically loads `code/.env.local` (or `.env`) when running locally.
> To post to a personal profile instead of a Company Page, set `LINKEDIN_PERSON_ID` or `LINKEDIN_AUTHOR_URN` in place of `LINKEDIN_ORGANIZATION_ID`.

### 3. Run Locally

```bash
npm run typecheck
npm run start
```

---

## GitHub Actions Automation

In your repository, go to **Settings > Secrets and variables > Actions** and add:

| Name | Description | Required |
| :--- | :--- | :--- |
| `ANTHROPIC_API_KEY` | Anthropic Claude API key | Yes |
| `TAVILY_API_KEY` | Tavily Search API key | Yes |
| `LINKEDIN_ACCESS_TOKEN` | LinkedIn OAuth access token (`w_member_social` / `w_organization_social`) | Yes |
| `LINKEDIN_ORGANIZATION_ID` | LinkedIn Company Page numeric ID (or set `LINKEDIN_PERSON_ID` / `LINKEDIN_AUTHOR_URN`) | Yes |
| `SEARCH_QUERY` | Search query for Tavily (e.g. `"Artificial Intelligence OR LLMs"`) | Yes |
| `ANTHROPIC_MODEL` | Override default Claude model | Optional |
| `INCLUDE_DOMAINS` | Comma-separated domains to include | Optional |
| `EXCLUDE_DOMAINS` | Comma-separated domains to exclude | Optional |
| `SEARCH_DAYS` | Lookback window in days (default: `1`) | Optional |
| `SEARCH_MAX_RESULTS` | Max Tavily results per run (default: `30`) | Optional |
| `SEARCH_TOPIC` | Tavily topic (default: `news`) | Optional |

### Scheduled Windows (`.github/workflows/cron.yml`)
- `08:50 UTC` — 4:50 AM ET
- `16:59 UTC` — 12:59 PM ET
- `20:45 UTC` — 4:45 PM ET
- `23:45 UTC` — 7:45 PM ET
- `01:07 UTC` — 9:07 PM ET

You can also trigger a run manually anytime via **Actions > LinkedIn Auto Poster Cron > Run workflow**.

---

## Custom Skills (`skills/`)

Drop `.txt`, `.md`, or `.json` files into `skills/` with your tone of voice, target audience, formatting rules, or topic focus. Every file in `skills/` is automatically loaded and passed to Claude during both article selection and post drafting.

---

## License

Distributed under the **MIT License**. See [LICENSE](LICENSE) for details.
