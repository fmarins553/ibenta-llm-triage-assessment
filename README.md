## Inbenta – Backend LLM Integration Tech Assessment (OpenAI + Fastify)

This service exposes one endpoint to triage support tickets using an LLM and returns structured JSON including token usage and USD cost.

This implementation follows the requirements from the assessment spec.

### Stack

- Runtime: Node.js (ESM)
- Language: TypeScript
- HTTP: Fastify
- Validation: Zod
- LLM: OpenAI (`openai` SDK)

### Provider + model choice

- Provider: OpenAI (stable API, returns token usage metadata needed for cost calculation).
- Default model: `gpt-4o-mini` (low cost, fast, and sufficient quality for triage/classification). You can switch to `gpt-4o` via `OPENAI_MODEL` for higher quality at higher cost.

### API

#### `POST /triage-ticket`

Request body:

```json
{ "subject": "...", "body": "..." }
```

Response body (example):

```json
{
  "category": "billing",
  "priority": "urgent",
  "flags": {
    "requires_human": true,
    "is_abusive": false,
    "missing_info": false
  },
  "usage": {
    "inputTokens": 245,
    "outputTokens": 18,
    "costUSD": 0.00132
  },
  "provider": "openai",
  "model": "gpt-4o-mini",
  "requestId": "..."
}
```

#### Errors

- `400`: invalid request body
- `502`: provider failure (OpenAI API/network/invalid model output)

In non-production mode (`NODE_ENV!=production`) error responses include a `details` field to aid debugging.

### Run

1. Install deps

- `npm ci`

2. Configure environment

Copy `env.example` to `.env` and fill in `OPENAI_API_KEY`.

Supported env vars:

- `OPENAI_API_KEY` (required)
- `OPENAI_MODEL` (optional, default `gpt-4o-mini`)
- `HOST` (optional, default `0.0.0.0`)
- `PORT` (optional, default `3000`)
- `LOG_LEVEL` (optional, default `info`)

3. Start

- Dev: `npm run dev`
- Build: `npm run build`
- Start: `npm start`

Server defaults:

- `HOST=0.0.0.0`
- `PORT=3000`

### Example curl

```bash
curl -s -X POST 'http://localhost:3000/triage-ticket' \
  -H 'content-type: application/json' \
  -d '{"subject":"Charged twice","body":"I was charged twice for invoice 8842"}' | jq
```

### Assumptions

- Categories are limited to: `billing | technical | account | sales | other`.
- Priority is one of: `low | normal | high | urgent`.
- Flags:
  - `requires_human`: refunds/cancellations/legal threats/complex unclear issues
  - `is_abusive`: insults/threats/hate speech
  - `missing_info`: missing essential identifiers/details
  - `is_vip_customer`: only true if explicitly stated; otherwise omitted

### LLM call details

- The endpoint calls OpenAI Chat Completions with `temperature=0`.
- We request JSON output (`response_format: { type: "json_object" }`) and validate it with Zod.

### Token usage + cost calculation

We use the OpenAI response `usage` metadata:

- `inputTokens` = `prompt_tokens`
- `outputTokens` = `completion_tokens`

Cost formula (USD):

- `costUSD = (inputTokens / 1_000_000) * inputUSDPer1M + (outputTokens / 1_000_000) * outputUSDPer1M`

Pricing table is implemented in `src/cost/pricing.ts` and should match the official OpenAI pricing.

- Pricing source: `https://openai.com/pricing`

Defaults (as configured in `src/cost/pricing.ts`):

- `gpt-4o-mini`: $0.15 / 1M input tokens, $0.60 / 1M output tokens
- `gpt-4o`: $5.00 / 1M input tokens, $15.00 / 1M output tokens

### Tests

- Run: `npm test`
- Tests use Fastify injection and stub the triage service (no external OpenAI calls).

### Future improvements

- Use strict structured outputs (JSON schema / tool calling) and a bounded retry on parse/validation failures.
- Add multi-provider fallback behind a shared provider interface.
- Add metrics/tracing, rate limiting, and request logging redaction policies.
