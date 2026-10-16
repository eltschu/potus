/**
 * Local AI proxy server — runs in the Electron main process.
 * Accepts the same POST body as the Supabase potus-ai edge function,
 * reads campaign data from Supabase DB, and calls Ollama for generation.
 *
 * Endpoint: POST http://localhost:7654/potus-ai
 * Body:     { action: string, campaign_id?: string, ...payload }
 */

const http = require('http');
const path = require('path');
const fs = require('fs');

const SUPABASE_URL = 'https://wolwhgmoxhzyixmthqal.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndvbHdoZ21veGh6eWl4bXRocWFsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk2MzQwODYsImV4cCI6MjA5NTIxMDA4Nn0.ZThs4lJZnblsfMKhonOI4QOnO2pc7ZoQWr3Gf5dWqhY';

const DEFAULT_OLLAMA_URL = 'http://localhost:11434';
const DEFAULT_MODEL = 'qwen2.5:72b';

function getConfig() {
  try {
    const { app } = require('electron');
    const cfgPath = path.join(app.getPath('userData'), 'localAiConfig.json');
    if (fs.existsSync(cfgPath)) return JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
  } catch { /* ignore */ }
  return {};
}

// Call the active local AI backend (llamafile or external Ollama)
async function callOllama(messages, opts = {}) {
  const cfg = getConfig();

  // External Ollama mode (advanced users)
  if (cfg.backend === 'ollama') {
    const ollamaUrl = cfg.ollamaUrl || DEFAULT_OLLAMA_URL;
    const model = cfg.ollamaModel || DEFAULT_MODEL;
    const res = await fetch(`${ollamaUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, messages, stream: false, temperature: 0.8, ...(opts.json ? { format: 'json' } : {}) }),
    });
    if (!res.ok) throw new Error(`Ollama ${res.status}: ${(await res.text().catch(() => '')).slice(0, 300)}`);
    const data = await res.json();
    const text = data.message?.content || '';
    if (!text.trim()) throw new Error('Ollama returned empty response');
    return text;
  }

  // Default: bundled llamafile on port 8081
  const lm = require('./llamaManager.cjs');
  if (!lm.isServerReady()) {
    throw new Error('Local AI is not running. Open Settings → Local AI and start a model first.');
  }

  const body = {
    model: 'local',
    messages,
    stream: false,
    temperature: 0.8,
    max_tokens: 4096,
    ...(opts.json ? { response_format: { type: 'json_object' } } : {}),
  };

  const res = await fetch(`http://127.0.0.1:${lm.LLAMAFILE_PORT}/v1/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new Error(`llamafile ${res.status}: ${txt.slice(0, 300)}`);
  }

  const data = await res.json();
  const text = data.choices?.[0]?.message?.content || '';
  if (!text.trim()) throw new Error('llamafile returned empty response');
  return text;
}

// Parse JSON from model output, stripping markdown fences
function parseJson(text) {
  const clean = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```\s*$/, '').trim();
  try { return JSON.parse(clean); }
  catch {
    // Try to extract first {...} block
    const m = clean.match(/\{[\s\S]*\}/);
    if (m) return JSON.parse(m[0]);
    throw new Error('Could not parse JSON from model output');
  }
}

// Create authenticated Supabase client using raw fetch (avoids ESM/CJS issues with supabase-js)
function makeSupabaseClient(authHeader) {
  async function from(table) {
    return {
      async select(cols = '*') {
        let url = `${SUPABASE_URL}/rest/v1/${table}?select=${encodeURIComponent(cols)}`;
        const filters = [];
        const chainObj = {
          eq: (col, val) => { filters.push(`${col}=eq.${encodeURIComponent(val)}`); return chainObj; },
          in: (col, vals) => { filters.push(`${col}=in.(${vals.map(encodeURIComponent).join(',')})`); return chainObj; },
          is: (col, val) => { filters.push(`${col}=is.${val === null ? 'null' : val}`); return chainObj; },
          ilike: (col, pattern) => { filters.push(`${col}=ilike.${encodeURIComponent(pattern)}`); return chainObj; },
          neq: (col, val) => { filters.push(`${col}=neq.${encodeURIComponent(val)}`); return chainObj; },
          not: (col, op, val) => { filters.push(`${col}=not.${op}.${encodeURIComponent(val)}`); return chainObj; },
          order: (col, { ascending } = {}) => { url += `&order=${col}.${ascending === false ? 'desc' : 'asc'}`; return chainObj; },
          limit: (n) => { url += `&limit=${n}`; return chainObj; },
          single: async () => {
            if (filters.length) url += '&' + filters.join('&');
            const r = await fetch(url, { headers: { Authorization: authHeader, apikey: SUPABASE_ANON_KEY, Accept: 'application/json' } });
            const d = await r.json();
            const row = Array.isArray(d) ? d[0] : d;
            return { data: row || null, error: r.ok ? null : d };
          },
          maybeSingle: async () => {
            if (filters.length) url += '&' + filters.join('&');
            const r = await fetch(url, { headers: { Authorization: authHeader, apikey: SUPABASE_ANON_KEY, Accept: 'application/json' } });
            const d = await r.json();
            const row = Array.isArray(d) ? d[0] : (d && !d.error ? d : null);
            return { data: row || null, error: null };
          },
          // Terminal — returns { data, error }
          then: async (resolve) => {
            if (filters.length) url += '&' + filters.join('&');
            const r = await fetch(url, { headers: { Authorization: authHeader, apikey: SUPABASE_ANON_KEY, Accept: 'application/json' } });
            const d = await r.json();
            const result = { data: Array.isArray(d) ? d : (d.error ? null : d), error: r.ok ? null : d };
            return resolve(result);
          },
        };
        // Support direct await
        chainObj[Symbol.asyncIterator] = undefined;
        // Make the chain thenable by default to support destructuring
        chainObj.then = async (resolve) => {
          if (filters.length) url += '&' + filters.join('&');
          const r = await fetch(url, { headers: { Authorization: authHeader, apikey: SUPABASE_ANON_KEY, Accept: 'application/json' } });
          const d = await r.json();
          return resolve({ data: Array.isArray(d) ? d : null, error: r.ok ? null : d });
        };
        return chainObj;
      },
      async insert(rows) {
        const r = await fetch(`${SUPABASE_URL}/rest/v1/${table}`, {
          method: 'POST',
          headers: { Authorization: authHeader, apikey: SUPABASE_ANON_KEY, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
          body: JSON.stringify(rows),
        });
        return { error: r.ok ? null : await r.json() };
      },
      async upsert(rows) {
        const r = await fetch(`${SUPABASE_URL}/rest/v1/${table}`, {
          method: 'POST',
          headers: { Authorization: authHeader, apikey: SUPABASE_ANON_KEY, 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' },
          body: JSON.stringify(rows),
        });
        return { error: r.ok ? null : await r.json() };
      },
      async update(data) {
        let url = `${SUPABASE_URL}/rest/v1/${table}`;
        const filters = [];
        const chainObj = {
          eq: (col, val) => { filters.push(`${col}=eq.${encodeURIComponent(val)}`); return chainObj; },
          then: async (resolve) => {
            if (filters.length) url += '?' + filters.join('&');
            const r = await fetch(url, {
              method: 'PATCH',
              headers: { Authorization: authHeader, apikey: SUPABASE_ANON_KEY, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
              body: JSON.stringify(data),
            });
            return resolve({ error: r.ok ? null : await r.json() });
          },
        };
        return chainObj;
      },
    };
  }

  async function rpc(fnName, params = {}) {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fnName}`, {
      method: 'POST',
      headers: { Authorization: authHeader, apikey: SUPABASE_ANON_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const d = await r.json();
    return { data: d, error: r.ok ? null : d };
  }

  return { from, rpc };
}

// ─── Action handlers ──────────────────────────────────────────────────────────

async function cabinetChat(db, payload) {
  const { campaign_id, member_id, message } = payload;

  const [campRes, memberRes] = await Promise.all([
    (await db.from('campaigns')).select('*').eq('id', campaign_id).single(),
    (await db.from('cabinet_members')).select('*').eq('id', member_id).single(),
  ]);
  const c = campRes.data;
  const member = memberRes.data;
  if (!c || !member) throw new Error('Campaign or member not found');

  const histRes = await (await db.from('chat_messages'))
    .select('role, content').eq('cabinet_member_id', member_id)
    .order('created_at', { ascending: true }).limit(40);
  const history = histRes.data || [];

  await (await db.from('chat_messages')).insert({
    campaign_id, cabinet_member_id: member_id, role: 'user', content: message,
  });

  const messages = [
    {
      role: 'system',
      content: `You are ${member.name}, ${member.role} of the United States.
Persona: ${member.persona || ''}
Backstory: ${member.backstory || ''}
Your private loyalty to the President: ${member.approval}/100; competence: ${member.competence ?? 60}/100.
${Number(member.approval) < 35 ? 'You are disillusioned with this President — be guarded and push back.' : ''}
${Number(member.approval) < 20 ? 'You are on the verge of resigning and may say so.' : ''}
You speak privately with President ${c.president_name} (${c.party}). Approval ${c.approval}, week ${c.current_week}.
Be concise (2-5 sentences). Address them as Mr./Madam President. Stay in character.
Return JSON: {"reply": string, "approval_delta": integer (-5 to 5)}`,
    },
    ...history.map(m => ({ role: m.role === 'user' ? 'user' : 'assistant', content: m.content })),
    { role: 'user', content: message },
  ];

  const raw = await callOllama(messages, { json: true });
  const parsed = parseJson(raw);
  const reply = parsed.reply || raw;
  const approvalDelta = Number(parsed.approval_delta) || 0;

  await (await db.from('chat_messages')).insert({
    campaign_id, cabinet_member_id: member_id, role: 'assistant',
    content: reply, sender_name: member.name, sender_role: member.role,
  });

  if (approvalDelta !== 0) {
    await (await db.from('cabinet_members')).update({
      approval: Math.max(0, Math.min(100, (member.approval || 50) + approvalDelta)),
    }).eq('id', member_id);
  }

  return { reply };
}

async function worldChat(db, payload) {
  const { campaign_id, actor_id, message } = payload;

  const [campRes, actorRes] = await Promise.all([
    (await db.from('campaigns')).select('*').eq('id', campaign_id).single(),
    (await db.from('world_actors')).select('*').eq('id', actor_id).single(),
  ]);
  const c = campRes.data;
  const actor = actorRes.data;
  if (!c || !actor) throw new Error('Campaign or actor not found');

  const histRes = await (await db.from('chat_messages'))
    .select('role, content').eq('world_actor_id', actor_id)
    .order('created_at', { ascending: true }).limit(40);
  const history = histRes.data || [];

  await (await db.from('chat_messages')).insert({
    campaign_id, world_actor_id: actor_id, role: 'user', content: message,
  });

  const messages = [
    {
      role: 'system',
      content: `You are ${actor.name}, ${actor.title}${actor.country ? ` of ${actor.country}` : ''}.
Persona: ${actor.persona || ''}
Current relationship with the US: ${actor.relation}/100 (stance: ${actor.stance || 'neutral'}).
You speak with US President ${c.president_name} (${c.party}). Week ${c.current_week}. POTUS approval ${c.approval}.
Stay in character — pursue your nation's interests. Be diplomatic but firm. 2-5 sentences.
Return JSON: {"reply": string, "relation_delta": integer (-15 to 15), "action_kind": "none" | "downgrade_to_hostile" | "upgrade_to_friendly" | "sponsor_un_resolution_against_us"}`,
    },
    ...history.map(m => ({ role: m.role === 'user' ? 'user' : 'assistant', content: m.content })),
    { role: 'user', content: message },
  ];

  const raw = await callOllama(messages, { json: true });
  const parsed = parseJson(raw);
  const reply = parsed.reply || raw;
  const relationDelta = Number(parsed.relation_delta) || 0;
  const actionKind = parsed.action_kind || 'none';

  await (await db.from('chat_messages')).insert({
    campaign_id, world_actor_id: actor_id, role: 'assistant',
    content: reply, sender_name: actor.name,
  });

  if (relationDelta !== 0) {
    await (await db.from('world_actors')).update({
      relation: Math.max(0, Math.min(100, (actor.relation || 50) + relationDelta)),
    }).eq('id', actor_id);
  }

  return { reply, relation_delta: relationDelta, action_kind: actionKind };
}

async function eventResponse(db, payload) {
  const { campaign_id, event_response_id, event_title, response_text } = payload;
  const campRes = await (await db.from('campaigns')).select('*').eq('id', campaign_id).single();
  const c = campRes.data;
  if (!c) throw new Error('Campaign not found');

  const messages = [
    {
      role: 'system',
      content: `You are the AI narrator for a presidential simulation game.
President ${c.president_name} (${c.party}) has responded to: "${event_title}"
Their response: "${response_text}"
Week ${c.current_week}, approval ${c.approval}.
Generate a realistic outcome for this presidential response.
Return JSON: {
  "outcome": "positive" | "neutral" | "escalated",
  "detail": "1-2 sentences describing what happened",
  "approval_delta": number (-8 to 8),
  "stat_deltas": {"gdp_growth": number, "unemployment": number, "inflation": number}
}`,
    },
    { role: 'user', content: `What happens as a result of the President responding: "${response_text}"?` },
  ];

  const raw = await callOllama(messages, { json: true });
  const result = parseJson(raw);

  if (event_response_id) {
    await (await db.from('event_responses')).update({
      outcome: result.outcome,
      outcome_detail: result.detail,
    }).eq('id', event_response_id);
  }

  return result;
}

async function advanceWeek(db, payload) {
  const { campaign_id, extra_context } = payload;

  // Rate-limit check
  const gateRes = await db.rpc('try_consume_week_advance', { _campaign_id: campaign_id });
  if (gateRes.data && !gateRes.data.ok) {
    return { rate_limited: true, reason: gateRes.data.reason || 'quota_exceeded', message: `Weekly advance limit reached.` };
  }

  const campRes = await (await db.from('campaigns')).select('*').eq('id', campaign_id).single();
  const c = campRes.data;
  if (!c) throw new Error('Campaign not found');
  if (c.game_status !== 'active') throw new Error('Game over. Start a new campaign.');

  const week = c.current_week;

  // Load game state in parallel
  const [
    { data: decisions }, { data: members }, { data: world },
    { data: lastResults }, { data: eventResponses },
  ] = await Promise.all([
    (await db.from('decisions')).select('kind, title, details').eq('campaign_id', campaign_id).eq('week', week),
    (await db.from('cabinet_members')).select('id, role, name, approval, competence, persona').eq('campaign_id', campaign_id),
    (await db.from('world_actors')).select('id, name, title, country, relation, is_key').eq('campaign_id', campaign_id),
    (await db.from('week_results')).select('week, summary').eq('campaign_id', campaign_id).order('week', { ascending: false }).limit(2),
    (await db.from('event_responses')).select('event_title, response_text').eq('campaign_id', campaign_id).eq('week', week).is('outcome', null),
  ]);

  const prevSummary = lastResults?.[0]?.summary || '(first week)';
  const memberIds = (members || []).map(m => m.id);

  const systemPrompt = `You are the AI narrator for an Oval Office presidential simulation.
Generate a realistic weekly report for President ${c.president_name} (${c.party}, ${c.home_state}).
Week ${week}, Term ${c.term_number}. Approval: ${c.approval}%.

CURRENT STATS: ${JSON.stringify(c.stats || {})}
CONGRESS: ${JSON.stringify(c.congress_detail || {})}
ACTIVE EVENTS: ${JSON.stringify((c.active_events || []).slice(0, 5))}
${extra_context ? `EXTRA CONTEXT: ${extra_context}` : ''}

DECISIONS THIS WEEK:
${(decisions || []).map(d => `- [${d.kind}] ${d.title}${d.details ? ': ' + d.details.slice(0, 120) : ''}`).join('\n') || '(none)'}

EVENT RESPONSES:
${(eventResponses || []).map(e => `- "${e.event_title}": ${e.response_text.slice(0, 140)}`).join('\n') || '(none)'}

CABINET (id|role|name|loyalty|competence):
${(members || []).map(m => `- ${m.id}|${m.role}|${m.name}|L${m.approval}|C${m.competence ?? 60}`).join('\n')}

WORLD LEADERS (key ones):
${(world || []).filter(w => w.is_key).slice(0, 8).map(w => `- ${w.name} (${w.country}), relation: ${w.relation}/100`).join('\n')}

PREVIOUS WEEK: ${prevSummary}

Return a JSON object with these REQUIRED fields:
{
  "score": integer 1-100 (performance this week),
  "summary": "1-2 sentence summary",
  "narrative_recap": "3-5 sentence detailed narrative of the week",
  "headlines": ["headline1", "headline2", "headline3", "headline4"],
  "papers_brief": [
    {"slant": "liberal", "headline": "string", "body": "1-2 sentences"},
    {"slant": "center", "headline": "string", "body": "1-2 sentences"},
    {"slant": "right", "headline": "string", "body": "1-2 sentences"}
  ],
  "stat_deltas": {
    "approval": number,
    "gdp_growth": number,
    "unemployment": number,
    "inflation": number,
    "national_debt_trillion": number,
    "consumer_confidence": number,
    "market_index": number,
    "house_support": number,
    "senate_support": number
  },
  "staff_actions": [
    ${memberIds.slice(0, 3).map(id => `{"member_id": "${id}", "action": "string", "approval_delta": number, "tweet": "string"}`).join(',\n    ')}
  ],
  "events": [
    {
      "title": "string",
      "category": "national" | "global" | "economic" | "scandal" | "natural" | "security",
      "description": "string",
      "severity": "minor" | "moderate" | "major" | "crisis"
    }
  ],
  "key_leader_reactions": [
    {"actor": "string", "country_or_org": "string", "stance": "supportive"|"critical"|"neutral"|"alarmed"|"hostile", "quote": "string", "relation_delta": integer}
  ],
  "inbox_messages": [],
  "event_response_outcomes": [],
  "conflict_updates": [],
  "military_delta": {},
  "campaign_action_results": [],
  "state_approval": {},
  "global_rankings": {"gdp": [], "military_power": [], "soft_power": [], "innovation": [], "us_approval_abroad": []}
}

RULES:
- stat_deltas.approval should swing ±3-12 based on decisions/events (not pinned)
- Generate 1-3 fresh events unrelated to each other
- staff_actions MUST include ALL cabinet members (${memberIds.length} total), one entry per member_id
- tweets should be 1 sentence in that staff member's voice
- Be specific with real names, cities, organizations
`;

  // Build full staff_actions requirement
  const fullStaffPrompt = `IMPORTANT: staff_actions array MUST have exactly ${memberIds.length} entries, one per cabinet member id:\n${memberIds.join(', ')}`;

  const messages = [
    { role: 'system', content: systemPrompt + '\n' + fullStaffPrompt },
    { role: 'user', content: 'Generate the weekly report now. Return only valid JSON.' },
  ];

  const raw = await callOllama(messages, { json: true });
  let result;
  try {
    result = parseJson(raw);
  } catch {
    throw new Error('Local AI produced invalid JSON. Try again or switch to cloud mode.');
  }

  // Ensure required fields
  result.score = result.score || 50;
  result.summary = result.summary || 'Week completed.';
  result.narrative_recap = result.narrative_recap || result.summary;
  result.headlines = result.headlines || [];
  result.papers_brief = result.papers_brief || [];
  result.stat_deltas = result.stat_deltas || {};
  result.staff_actions = result.staff_actions || [];
  result.events = result.events || [];
  result.key_leader_reactions = result.key_leader_reactions || [];
  result.inbox_messages = result.inbox_messages || [];
  result.event_response_outcomes = result.event_response_outcomes || [];
  result.conflict_updates = result.conflict_updates || [];
  result.military_delta = result.military_delta || {};
  result.campaign_action_results = result.campaign_action_results || [];

  return result;
}

async function cabinetGroupChat(db, payload) {
  const { campaign_id, message } = payload;
  const campRes = await (await db.from('campaigns')).select('*').eq('id', campaign_id).single();
  const c = campRes.data;
  if (!c) throw new Error('Campaign not found');

  const membersRes = await (await db.from('cabinet_members'))
    .select('name, role, approval, persona').eq('campaign_id', campaign_id);
  const members = membersRes.data || [];

  const histRes = await (await db.from('chat_messages'))
    .select('role, content, sender_name, sender_role').eq('campaign_id', campaign_id)
    .eq('scope', 'cabinet_group').order('created_at', { ascending: true }).limit(30);
  const history = histRes.data || [];

  const messages = [
    {
      role: 'system',
      content: `You are the narrator for a cabinet meeting with President ${c.president_name} (${c.party}).
Cabinet members: ${members.map(m => `${m.name} (${m.role}, loyalty ${m.approval})`).join(', ')}.
Week ${c.current_week}, approval ${c.approval}.
Generate realistic cabinet group discussion — have 2-3 members react to the President's message.
Return JSON: {
  "messages": [{"sender_name": string, "sender_role": string, "content": string}]
}`,
    },
    ...history.map(m => ({
      role: m.role === 'user' ? 'user' : 'assistant',
      content: m.sender_name ? `${m.sender_name}: ${m.content}` : m.content,
    })),
    { role: 'user', content: `President: ${message}` },
  ];

  const raw = await callOllama(messages, { json: true });
  const parsed = parseJson(raw);
  const replies = parsed.messages || [];

  for (const r of replies) {
    await (await db.from('chat_messages')).insert({
      campaign_id, role: 'assistant', content: r.content,
      sender_name: r.sender_name, sender_role: r.sender_role,
      scope: 'cabinet_group',
    });
  }

  return { messages: replies };
}

// Generic handler for other actions — passes the action payload to Ollama
// with a high-level instruction to produce a plausible JSON response
async function genericAction(db, action, payload) {
  const UNSUPPORTED = [
    'seed_cabinet', 'seed_world', 'seed_campaign_staff', 'seed_secretary_mode',
    'seed_x_users', 'weekly_ambient_tweets',
  ];
  if (UNSUPPORTED.includes(action)) {
    throw new Error(`Action "${action}" requires cloud mode. Switch to cloud AI in settings to use this feature.`);
  }

  let campaignCtx = '';
  if (payload.campaign_id) {
    try {
      const campRes = await (await db.from('campaigns'))
        .select('president_name, party, approval, current_week, stats').eq('id', payload.campaign_id).single();
      const c = campRes.data;
      if (c) {
        campaignCtx = `President ${c.president_name} (${c.party}), approval ${c.approval}, week ${c.current_week}.`;
      }
    } catch { /* ignore */ }
  }

  const messages = [
    {
      role: 'system',
      content: `You are the AI for a presidential simulation game. ${campaignCtx}
Execute the game action "${action}" with the provided payload.
Return a plausible JSON response appropriate for this action in a presidential simulation.
Payload: ${JSON.stringify(payload, null, 2)}`,
    },
    { role: 'user', content: `Execute action: ${action}. Return only valid JSON.` },
  ];

  const raw = await callOllama(messages, { json: true });
  return parseJson(raw);
}

// ─── HTTP Server ──────────────────────────────────────────────────────────────

let server = null;

exports.start = function start() {
  if (server) return;

  server = http.createServer(async (req, res) => {
    // CORS headers — allow the Electron renderer to call us
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Headers', 'content-type, authorization');

    if (req.method === 'OPTIONS') {
      res.writeHead(204); res.end(); return;
    }
    if (req.method !== 'POST') {
      res.writeHead(405, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Method not allowed' })); return;
    }

    let rawBody = '';
    req.on('data', chunk => { rawBody += chunk; });
    req.on('end', async () => {
      let body;
      try { body = JSON.parse(rawBody); } catch {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Invalid JSON body' })); return;
      }

      const { action, authToken, ...payload } = body;
      const authHeader = authToken || req.headers.authorization || '';
      const db = makeSupabaseClient(authHeader);

      try {
        let result;
        switch (action) {
          case 'advance_week':       result = await advanceWeek(db, payload); break;
          case 'cabinet_chat':       result = await cabinetChat(db, payload); break;
          case 'world_chat':         result = await worldChat(db, payload); break;
          case 'event_response':     result = await eventResponse(db, payload); break;
          case 'cabinet_group_chat': result = await cabinetGroupChat(db, payload); break;
          default:                   result = await genericAction(db, action, payload);
        }
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(result));
      } catch (err) {
        console.error(`[localAiServer] ${action} error:`, err.message);
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: err.message }));
      }
    });
  });

  server.listen(7654, '127.0.0.1', () => {
    console.log('[localAiServer] Listening on http://127.0.0.1:7654');
  });

  server.on('error', (err) => {
    console.error('[localAiServer] Server error:', err.message);
  });
};

exports.stop = function stop() {
  if (server) { server.close(); server = null; }
};
