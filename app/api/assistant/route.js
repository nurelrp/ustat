import Anthropic from '@anthropic-ai/sdk';
import { revalidatePath } from 'next/cache';
import { viewer } from '@/lib/supabase/server';
import { admin } from '@/lib/supabase/admin';
import { isActive } from '@/lib/data';
import { MODEL, SYSTEM, TOOLS, DAILY_LIMIT, MAX_MESSAGES, runTool } from '@/lib/assistant';

export const maxDuration = 120;

const fail = (status, error) => Response.json({ error }, { status });
const MAX_STEPS = 8; // tool rounds within one reply

// One turn of the portfolio interview. The browser keeps the conversation (including Claude's tool calls
// and thinking blocks, which must be sent back unchanged) and posts it with the new message appended.
export async function POST(request) {
  const { db, user, me } = await viewer();
  if (!user) return fail(401, 'Войдите в аккаунт.');
  if (me?.role !== 'dev') return fail(403, 'Помощник доступен только специалистам.');
  if (!isActive(me)) return fail(402, 'Помощник входит в подписку. Продлите её в кабинете.');
  if (!process.env.ANTHROPIC_API_KEY) return fail(503, 'Помощник ещё не подключён. Попробуйте позже.');

  let messages;
  try { ({ messages } = await request.json()); } catch { return fail(400, 'Неверный запрос.'); }
  const last = Array.isArray(messages) ? messages.at(-1) : null;
  if (!last || last.role !== 'user' || typeof last.content !== 'string') return fail(400, 'Неверный запрос.');
  if (!last.content.trim() || last.content.length > 2000) return fail(400, 'Сообщение пустое или длиннее 2000 символов.');
  if (messages.length > MAX_MESSAGES) return fail(400, 'Разговор получился очень длинным. Начните новый — всё сохранённое останется в профиле.');
  if (messages.some(m => m?.role !== 'user' && m?.role !== 'assistant')) return fail(400, 'Неверный запрос.');

  const { data: turns, error: usageError } = await admin().rpc('ai_bump', { uid: user.id });
  if (usageError) return fail(500, 'Не удалось проверить лимит. Попробуйте позже.');
  if (turns > DAILY_LIMIT) return fail(429, 'На сегодня лимит сообщений помощнику исчерпан. Продолжим завтра.');

  const client = new Anthropic();
  const added = [];
  let changed = false;
  try {
    for (let step = 0; step < MAX_STEPS; step++) {
      const response = await client.beta.messages.create({
        model: MODEL,
        max_tokens: 8000,
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default', // if Claude declines, the API retries the same request on a fallback model
        output_config: { effort: 'low' },
        cache_control: { type: 'ephemeral' },
        system: SYSTEM,
        tools: TOOLS,
        messages: [...messages, ...added],
      });
      added.push({ role: 'assistant', content: response.content });
      if (response.stop_reason === 'refusal') break;
      if (response.stop_reason !== 'tool_use') break;

      const results = [];
      for (const block of response.content) {
        if (block.type !== 'tool_use') continue;
        const r = await runTool(db, user.id, block.name, block.input);
        if (r.changed) changed = true;
        results.push({ type: 'tool_result', tool_use_id: block.id, content: r.content, ...(r.isError && { is_error: true }) });
      }
      added.push({ role: 'user', content: results });
      if (step === MAX_STEPS - 1) added.push({ role: 'assistant', content: [{ type: 'text', text: 'Сохранил изменения. Продолжим?' }] });
    }
  } catch (e) {
    if (changed) revalidatePath('/', 'layout');
    if (e instanceof Anthropic.RateLimitError) return fail(429, 'Помощник сейчас перегружен. Попробуйте через минуту.');
    if (e instanceof Anthropic.BadRequestError) return fail(400, 'Разговор не удалось продолжить. Нажмите «Начать заново» — сохранённое останется в профиле.');
    if (e instanceof Anthropic.APIError) return fail(502, 'Помощник временно недоступен. Попробуйте позже.');
    throw e;
  }

  let slug;
  if (changed) {
    revalidatePath('/', 'layout');
    ({ data: { slug } = {} } = await db.from('profiles').select('slug').eq('id', user.id).single());
  }
  return Response.json({ added, changed, slug });
}
