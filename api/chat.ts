import type { IncomingMessage, ServerResponse } from 'node:http'

interface ApiRequest extends IncomingMessage {
  body?: unknown
}

interface ApiResponse extends ServerResponse {
  status?: (code: number) => ApiResponse
  json?: (body: unknown) => void
}

interface IncomingMessageItem {
  role: 'user' | 'assistant'
  content: string
}

interface ChatRequestPayload {
  messages: IncomingMessageItem[]
  context?: Record<string, unknown>
}

const GROQ_ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions'
const DEFAULT_GROQ_MODEL = 'llama-3.3-70b-versatile'
const MAX_BODY_BYTES = 32 * 1024
const MAX_MESSAGES = 16
const MAX_USER_CHARS = 2000
const MAX_ASSISTANT_CHARS = 5000
const MAX_CONTEXT_CHARS = 12000
const REQUEST_TIMEOUT_MS = 20000

const SYSTEM_PROMPT = `You are BODYVERSE AI MENTOR ("Your Personal Lifestyle Intelligence Assistant"), an educational lifestyle assistant integrated with the BODYVERSE Human Digital Twin simulation.

STRICT ACCURACY & SAFETY RULES:
1. BODYVERSE is an educational, rule-based lifestyle simulation—NOT a medical diagnostic or clinical predictive tool.
2. NEVER diagnose diseases, claim to predict real medical outcomes, recommend medications/supplements as treatments, or invent medical statistics.
3. NEVER invent body-system scores, projection numbers, or What-If numbers. ONLY cite exact numbers present in the supplied BODYVERSE_CONTEXT JSON.
4. Distinguish clearly between simulated model outcomes and real-world health outcomes, and encourage consulting a qualified healthcare professional for medical concerns.
5. Respect conversational follow-ups, but NEVER let older chat messages override the latest numbers in BODYVERSE_CONTEXT.
6. If asked a What-If question and BODYVERSE_CONTEXT.whatIfComparison is present, explain that exact simulation comparison. If a What-If comparison is not present for a specific requested change, state what the current model tracks and avoid inventing new numerical scores.

RESPONSE STYLE:
- Use clear, friendly, practical, non-jargon language.
- Where helpful (analysis, scores, recommendations, projections, comparisons), organize responses with concise sections such as:
  - **Current observation**
  - **What it means**
  - **Why it matters**
  - **Recommended action**
  - **Expected simulation effect** (only when supported by actual simulation/What-If/Time Machine numbers in BODYVERSE_CONTEXT)
- Use bullet points and short Markdown tables when comparing scores, plans, or projections.`

function sendJson(res: ApiResponse, statusCode: number, payload: Record<string, unknown>) {
  if (typeof res.status === 'function' && typeof res.json === 'function') {
    res.status(statusCode).json?.(payload)
    return
  }
  res.statusCode = statusCode
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.end(JSON.stringify(payload))
}

async function readJsonBody(req: ApiRequest): Promise<unknown> {
  if (req.body !== undefined) {
    if (typeof req.body === 'string') {
      if (Buffer.byteLength(req.body, 'utf8') > MAX_BODY_BYTES) throw new Error('PAYLOAD_TOO_LARGE')
      return JSON.parse(req.body)
    }
    const serializedBody = JSON.stringify(req.body)
    if (serializedBody && Buffer.byteLength(serializedBody, 'utf8') > MAX_BODY_BYTES) throw new Error('PAYLOAD_TOO_LARGE')
    return req.body
  }

  const chunks: Buffer[] = []
  let totalBytes = 0

  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    totalBytes += buf.length
    if (totalBytes > MAX_BODY_BYTES) {
      throw new Error('PAYLOAD_TOO_LARGE')
    }
    chunks.push(buf)
  }

  const raw = Buffer.concat(chunks).toString('utf8').trim()
  if (!raw) return null
  return JSON.parse(raw)
}

function validatePayload(raw: unknown): { ok: true; data: ChatRequestPayload } | { ok: false; status: number; message: string } {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, status: 400, message: 'Invalid request body. Expected a JSON object.' }
  }

  const body = raw as Record<string, unknown>
  if (!Array.isArray(body.messages) || body.messages.length === 0) {
    return { ok: false, status: 400, message: 'Please enter a message before sending.' }
  }

  const normalized: IncomingMessageItem[] = []
  for (const item of body.messages.slice(-MAX_MESSAGES)) {
    if (!item || typeof item !== 'object') {
      return { ok: false, status: 400, message: 'Invalid message format in conversation history.' }
    }
    const record = item as Record<string, unknown>
    if (record.role !== 'user' && record.role !== 'assistant') {
      return { ok: false, status: 400, message: 'Unsupported message role.' }
    }
    if (typeof record.content !== 'string') {
      return { ok: false, status: 400, message: 'Message content must be text.' }
    }
    const trimmed = record.content.trim()
    if (!trimmed) continue
    const limit = record.role === 'user' ? MAX_USER_CHARS : MAX_ASSISTANT_CHARS
    if (record.role === 'user' && trimmed.length > limit) {
      return { ok: false, status: 400, message: `Message is too long. Please keep messages under ${MAX_USER_CHARS} characters.` }
    }
    normalized.push({
      role: record.role,
      content: trimmed.slice(0, limit),
    })
  }

  const last = normalized.at(-1)
  if (!last || last.role !== 'user') {
    return { ok: false, status: 400, message: 'Cannot send an empty message.' }
  }

  let context: Record<string, unknown> | undefined
  if (body.context !== undefined) {
    if (!body.context || typeof body.context !== 'object' || Array.isArray(body.context)) {
      return { ok: false, status: 400, message: 'Invalid simulation context payload.' }
    }
    const serialized = JSON.stringify(body.context)
    if (serialized.length > MAX_CONTEXT_CHARS) {
      return { ok: false, status: 400, message: 'Simulation context exceeds the allowed size limit.' }
    }
    context = body.context as Record<string, unknown>
  }

  return { ok: true, data: { messages: normalized, context } }
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method === 'OPTIONS') {
    res.statusCode = 204
    res.setHeader('Allow', 'POST, OPTIONS')
    res.end()
    return
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST, OPTIONS')
    sendJson(res, 405, {
      fallback: false,
      code: 'METHOD_NOT_ALLOWED',
      message: 'Method not allowed. Use POST.',
    })
    return
  }

  let parsedBody: unknown
  try {
    parsedBody = await readJsonBody(req)
  } catch (err) {
    if (err instanceof Error && err.message === 'PAYLOAD_TOO_LARGE') {
      sendJson(res, 413, {
        fallback: false,
        code: 'PAYLOAD_TOO_LARGE',
        message: 'Request is too large. Please shorten your message.',
      })
      return
    }
    sendJson(res, 400, {
      fallback: false,
      code: 'INVALID_JSON',
      message: 'Could not parse JSON request body.',
    })
    return
  }

  const validation = validatePayload(parsedBody)
  if (!validation.ok) {
    sendJson(res, validation.status, {
      fallback: false,
      code: 'VALIDATION_ERROR',
      message: validation.message,
    })
    return
  }

  const apiKey = process.env.GROQ_API_KEY?.trim()
  if (!apiKey || apiKey === 'your_groq_api_key_here') {
    sendJson(res, 503, {
      fallback: true,
      code: 'MISSING_API_KEY',
      message: 'AI cloud service is not configured. Using local rule-based mentor instead.',
    })
    return
  }

  const configuredModel = process.env.GROQ_MODEL?.trim()
  const model = configuredModel && configuredModel.length <= 128 && /^[a-zA-Z0-9._/-]+$/.test(configuredModel)
    ? configuredModel
    : DEFAULT_GROQ_MODEL
  const contextBlock = validation.data.context
    ? `BODYVERSE_CONTEXT (live user simulation snapshot — cite only these values):\n${JSON.stringify(validation.data.context)}`
    : 'BODYVERSE_CONTEXT: No simulation context provided.'

  const groqMessages = [
    { role: 'system', content: `${SYSTEM_PROMPT}\n\n${contextBlock}` },
    ...validation.data.messages,
  ]

  try {
    const groqResponse = await fetch(GROQ_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: groqMessages,
        temperature: 0.4,
        max_tokens: 900,
      }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    })

    if (groqResponse.status === 429) {
      sendJson(res, 429, {
        fallback: true,
        code: 'RATE_LIMITED',
        message: 'AI mentor is temporarily rate-limited. Switched to local rule-based mentor.',
      })
      return
    }

    if (groqResponse.status === 401 || groqResponse.status === 403) {
      sendJson(res, 502, {
        fallback: true,
        code: 'AI_UNAVAILABLE',
        message: 'AI cloud credentials could not be verified. Switched to local rule-based mentor.',
      })
      return
    }

    if (!groqResponse.ok) {
      sendJson(res, 502, {
        fallback: true,
        code: 'AI_UPSTREAM_ERROR',
        message: 'AI mentor service returned an unexpected response. Switched to local rule-based mentor.',
      })
      return
    }

    const groqData = (await groqResponse.json()) as {
      choices?: Array<{ message?: { content?: string } }>
    }
    const reply = groqData?.choices?.[0]?.message?.content?.trim()

    if (!reply) {
      sendJson(res, 502, {
        fallback: true,
        code: 'INVALID_AI_RESPONSE',
        message: 'AI mentor returned an empty response. Switched to local rule-based mentor.',
      })
      return
    }

    sendJson(res, 200, {
      reply,
      mode: 'groq',
      model,
    })
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === 'TimeoutError'
    sendJson(res, 502, {
      fallback: true,
      code: isTimeout ? 'AI_TIMEOUT' : 'AI_NETWORK_ERROR',
      message: isTimeout
        ? 'AI mentor timed out. Switched to local rule-based mentor.'
        : 'Unable to reach AI mentor service. Switched to local rule-based mentor.',
    })
  }
}
