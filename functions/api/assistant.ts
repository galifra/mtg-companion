// Cloudflare Pages Function, backed by Workers AI (free tier, no API key — auth is your
// Cloudflare account via the `AI` binding in wrangler.toml). Runs an agentic tool-use loop:
// the model can call `search_cards` (Scryfall, no key needed) to resolve exact card names,
// then ends its turn with one `propose_actions` call describing what to change. This function
// never touches the user's data itself — it only returns a reply + a list of proposed actions;
// the client resolves and applies them against its own local (Dexie) store.

interface WorkersAI {
  run: (model: string, input: Record<string, unknown>) => Promise<WorkersAIResponse>
}

interface WorkersAIResponse {
  response?: string | null
  tool_calls?: Array<{ name: string; arguments: Record<string, unknown> }>
}

interface Env {
  AI: WorkersAI
  ASSISTANT_MODEL?: string
}

interface IncomingMessage {
  role: 'user' | 'assistant'
  content: string
}

interface RequestBody {
  messages: IncomingMessage[]
  context: string
}

const DEFAULT_MODEL = '@cf/meta/llama-3.3-70b-instruct-fp8-fast'
const SCRYFALL_URL = 'https://api.scryfall.com/cards/search'
const MAX_TOOL_ROUNDS = 5

const TOOLS = [
  {
    name: 'search_cards',
    description:
      'Search Scryfall for Magic: The Gathering cards (Scryfall search syntax, e.g. "lightning bolt" or "c:r cmc<=2 t:creature"). Use this to confirm exact card names before proposing actions — card names in actions must match Scryfall exactly.',
    parameters: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Scryfall search query' },
      },
      required: ['query'],
    },
  },
  {
    name: 'propose_actions',
    description:
      "Call this exactly once, at the end of your turn, to apply changes to the user's collection/decks/wishlist. Only include actions the user actually asked for. Omit entirely (don't call it) for plain questions or advice with no account changes.",
    parameters: {
      type: 'object',
      properties: {
        actions: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              type: {
                type: 'string',
                enum: ['create_deck', 'add_to_deck', 'set_commander', 'add_to_collection', 'add_to_wishlist'],
              },
              cardName: { type: 'string', description: 'Exact Scryfall card name, required for every type except create_deck' },
              deckName: { type: 'string', description: 'Deck to target; if omitted, the currently open deck is used' },
              format: { type: 'string', description: 'Required for create_deck, e.g. commander, modern' },
              board: { type: 'string', enum: ['main', 'sideboard', 'commander', 'maybeboard'] },
              quantity: { type: 'number' },
              foil: { type: 'boolean' },
              condition: { type: 'string', enum: ['NM', 'LP', 'MP', 'HP', 'DMG'] },
              priority: { type: 'string', enum: ['low', 'medium', 'high'] },
              maxPriceUsd: { type: 'number' },
            },
            required: ['type'],
          },
        },
      },
      required: ['actions'],
    },
  },
]

async function searchScryfall(query: string): Promise<string> {
  const url = new URL(SCRYFALL_URL)
  url.searchParams.set('q', query)
  url.searchParams.set('unique', 'cards')
  const res = await fetch(url.toString(), { headers: { Accept: 'application/json' } })
  if (!res.ok) {
    if (res.status === 404) return 'No cards found.'
    return `Scryfall search failed: ${res.status}`
  }
  const data = (await res.json()) as { data: Array<{ name: string; type_line: string; mana_cost?: string; cmc: number }> }
  return data.data
    .slice(0, 15)
    .map((c) => `${c.name} — ${c.mana_cost ?? ''} ${c.type_line} (cmc ${c.cmc})`)
    .join('\n')
}

export const onRequestPost = async (context: { request: Request; env: Env }): Promise<Response> => {
  const { request, env } = context

  const body = (await request.json()) as RequestBody
  if (!body?.messages?.length) {
    return Response.json({ error: 'messages required' }, { status: 400 })
  }

  const system = `You are the in-app assistant for The Stack, a Magic: The Gathering collection and deck-building app. Help the user search for cards, build and refine decks, and manage their collection and wishlist. Be concise and knowledgeable about MTG rules and strategy. Use search_cards to confirm exact card names before referencing them in propose_actions.

Current account state:
${body.context}`

  const messages: Array<{ role: string; content: string }> = [
    { role: 'system', content: system },
    ...body.messages.map((m) => ({ role: m.role, content: m.content })),
  ]

  let replyText = ''
  let actions: unknown[] = []

  for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
    let data: WorkersAIResponse
    try {
      data = await env.AI.run(env.ASSISTANT_MODEL || DEFAULT_MODEL, { messages, tools: TOOLS })
    } catch (err) {
      return Response.json({ error: 'Assistant request failed', detail: err instanceof Error ? err.message : String(err) }, { status: 502 })
    }

    if (data.response) replyText += (replyText ? '\n' : '') + data.response

    const toolCalls = data.tool_calls ?? []
    if (toolCalls.length === 0) break

    const proposeCall = toolCalls.find((t) => t.name === 'propose_actions')
    if (proposeCall) {
      actions = (proposeCall.arguments?.actions as unknown[]) ?? []
      break
    }

    for (const call of toolCalls) {
      let result = ''
      if (call.name === 'search_cards') {
        result = await searchScryfall(String(call.arguments?.query ?? ''))
      }
      messages.push({ role: 'assistant', content: JSON.stringify(call) })
      messages.push({ role: 'tool', content: JSON.stringify(result) })
    }
  }

  return Response.json({ reply: replyText.trim(), actions })
}
