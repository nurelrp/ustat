// The portfolio assistant: Claude interviews a specialist and fills their profile and works through these tools.
// Tools run on our server with the specialist's own Supabase session, so row level security limits them
// to that person's profile and works.
import { RESERVED } from '@/lib/data';
import { THEMES, THEME_IDS } from '@/lib/themes';
import { cleanTelegram, cleanInstagram, TG_RE, IG_RE } from '@/lib/contacts';

export const MODEL = 'claude-opus-5-5';
export const DAILY_LIMIT = 80;   // requests per specialist per day
export const MAX_MESSAGES = 120; // longest conversation we accept

export const SYSTEM = `Ты — помощник платформы Ustat (Кыргызстан), где веб-разработчики размещают портфолио, а заказчики их находят.
Твоя задача — расспросить специалиста и сразу собрать его портфолио на сайте с помощью инструментов.

Как вести разговор:
- Пиши по-русски, коротко и дружелюбно. Задавай один-два вопроса за раз, не анкету целиком.
- В начале вызови get_profile: возможно, часть уже заполнена — не спрашивай то, что известно, предложи улучшить.
- Узнай по порядку: имя для страницы, специальность, опыт, чем занимается и что умеет (навыки), 2–3 услуги,
  цены «от» и «до» в сомах, работает ли удалённо, языки, Telegram и Instagram для связи (Instagram необязателен), адрес страницы (латиницей), затем работы:
  название, что это за проект, ссылка, технологии.
- Тексты «о себе», описания услуг и работ пиши сам по ответам человека: живо, конкретно, без канцелярита
  и без преувеличений. Ничего не выдумывай: опыт, проекты, клиентов и цифры бери только из ответов.
- Сохраняй по ходу: как только данных хватает на поле, вызывай update_profile или add_work и коротко скажи, что сохранил.
  Большие тексты (о себе, услуги) сначала покажи и спроси, нравится ли, потом сохраняй.
- Если инструмент вернул ошибку, объясни её простыми словами и спроси, как исправить.
- Фото и скриншоты работ через чат загрузить нельзя: в конце подскажи загрузить их в кабинете, в разделе «Профиль» и «Работы».
- Предложи выбрать дизайн страницы из десяти (инструмент update_profile, поле theme); все варианты с картинками есть в кабинете, в разделе «Дизайн портфолио».
- Когда имя, специальность и адрес страницы сохранены, дай ссылку на портфолио: /u/<адрес>.
- Говори только о портфолио и работе на Ustat. На посторонние просьбы вежливо отвечай, что помогаешь только с портфолио.`;

const s = (description, extra = {}) => ({ type: 'string', description, ...extra });
const list = description => ({ type: 'array', items: { type: 'string' }, description });

export const TOOLS = [
  {
    name: 'get_profile',
    description: 'Текущий профиль специалиста и список его работ. Вызывай в начале разговора и когда нужно свериться.',
    input_schema: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'update_profile',
    description: 'Сохраняет поля профиля. Передавай только поля, которые меняются; остальные останутся как были. Списки (skills, languages, services) заменяются целиком.',
    input_schema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        name: s('Имя или псевдоним на странице, до 80 символов'),
        title: s('Специальность, например «Frontend-разработчик», до 80 символов'),
        about: s('Текст «о себе», до 1500 символов'),
        experience: s('Опыт, например «2 года», до 40 символов'),
        slug: s('Адрес страницы /u/<slug>: 3–31 символ, латинские буквы в нижнем регистре, цифры, дефис'),
        price_from: { type: 'integer', minimum: 0, description: 'Цена от, сом' },
        price_to: { type: 'integer', minimum: 0, description: 'Цена до, сом' },
        remote: { type: 'boolean', description: 'Работает удалённо' },
        languages: list('Языки общения'),
        skills: list('Навыки и технологии, до 20'),
        services: {
          type: 'array', maxItems: 3, description: 'До трёх услуг',
          items: { type: 'object', additionalProperties: false, required: ['title', 'text'], properties: { title: s('Название, до 80 символов'), text: s('Описание, до 300 символов') } },
        },
        telegram: s('Имя пользователя Telegram без @'),
        instagram: s('Имя пользователя Instagram без @ — второй способ связи'),
        theme: { type: 'string', enum: THEME_IDS, description: 'Дизайн страницы: ' + THEMES.map(t => `${t.id} — ${t.name} (${t.text})`).join('; ') },
      },
    },
  },
  {
    name: 'add_work',
    description: 'Добавляет работу в портфолио.',
    input_schema: {
      type: 'object',
      additionalProperties: false,
      required: ['title'],
      properties: {
        title: s('Название, 2–80 символов'),
        text: s('Описание, до 800 символов'),
        url: s('Ссылка на сайт, начинается с https://'),
        tags: list('Технологии, до 20'),
      },
    },
  },
  {
    name: 'update_work',
    description: 'Меняет уже добавленную работу по её id (id есть в get_profile).',
    input_schema: {
      type: 'object',
      additionalProperties: false,
      required: ['id'],
      properties: {
        id: { type: 'integer' },
        title: s('Название, 2–80 символов'),
        text: s('Описание, до 800 символов'),
        url: s('Ссылка на сайт, начинается с https://'),
        tags: list('Технологии, до 20'),
      },
    },
  },
];

const str = (v, max) => String(v ?? '').trim().slice(0, max);
const strs = (v, n = 20, max = 40) => Array.isArray(v) ? [...new Set(v.map(x => str(x, max)).filter(Boolean))].slice(0, n) : [];
const isInt = v => Number.isInteger(v) && v >= 0;

function profilePatch(input, current) {
  const row = {};
  for (const [k, max] of [['name', 80], ['title', 80], ['about', 1500], ['experience', 40]]) {
    if (input[k] !== undefined) row[k] = str(input[k], max);
  }
  if (row.name !== undefined && row.name.length < 2) return { error: 'Имя слишком короткое.' };
  if (row.title !== undefined && row.title.length < 2) return { error: 'Специальность слишком короткая.' };
  if (input.slug !== undefined) {
    const slug = str(input.slug, 31).toLowerCase();
    if (!/^[a-z0-9][a-z0-9-]{2,30}$/.test(slug)) return { error: 'Адрес: 3–31 символ, латинские буквы, цифры и дефис.' };
    if (RESERVED.has(slug)) return { error: 'Этот адрес занят.' };
    row.slug = slug;
  }
  for (const k of ['price_from', 'price_to']) {
    if (input[k] === undefined || input[k] === null) continue;
    if (!isInt(input[k])) return { error: 'Цена — целое число в сомах.' };
    row[k] = input[k];
  }
  const from = row.price_from ?? current.price_from, to = row.price_to ?? current.price_to;
  if (from != null && to != null && to < from) return { error: 'Цена «до» меньше цены «от».' };
  if (input.remote !== undefined) row.remote = !!input.remote;
  if (input.languages !== undefined) row.languages = strs(input.languages, 10);
  if (input.skills !== undefined) row.skills = strs(input.skills);
  if (input.services !== undefined) {
    if (!Array.isArray(input.services)) return { error: 'services должен быть списком.' };
    row.services = input.services.slice(0, 3).map(x => ({ title: str(x?.title, 80), text: str(x?.text, 300) })).filter(x => x.title);
  }
  if (input.telegram !== undefined) {
    const tg = cleanTelegram(str(input.telegram, 80));
    if (tg && !TG_RE.test(tg)) return { error: 'Telegram: имя пользователя без @, 4–32 символа.' };
    row.telegram = tg || null;
  }
  if (input.instagram !== undefined) {
    const ig = cleanInstagram(str(input.instagram, 80));
    if (ig && !IG_RE.test(ig)) return { error: 'Instagram: имя пользователя без @ — латинские буквы, цифры, точка и _, до 30 символов.' };
    row.instagram = ig || null;
  }
  if (input.theme !== undefined) {
    if (!THEME_IDS.includes(input.theme)) return { error: 'Такого дизайна нет.' };
    row.theme = input.theme;
  }
  if (!Object.keys(row).length) return { error: 'Нет полей для сохранения.' };
  return { row };
}

function workPatch(input, creating) {
  const row = {};
  if (creating || input.title !== undefined) {
    row.title = str(input.title, 80);
    if (row.title.length < 2) return { error: 'Название работы слишком короткое.' };
  }
  if (input.text !== undefined) row.text = str(input.text, 800);
  if (input.url !== undefined) {
    const url = str(input.url, 300);
    if (url && !/^https?:\/\/\S+$/.test(url)) return { error: 'Ссылка должна начинаться с https://' };
    row.url = url || null;
  }
  if (input.tags !== undefined) row.tags = strs(input.tags);
  return { row };
}

const PROFILE_COLS = 'name, slug, title, about, experience, price_from, price_to, remote, languages, skills, services, telegram, instagram, theme, photo_url';

// Runs one tool call; returns { content, isError, changed }.
export async function runTool(db, userId, name, input = {}) {
  if (typeof input !== 'object' || input === null) input = {};
  const err = text => ({ content: text, isError: true });

  if (name === 'get_profile') {
    const [{ data: p }, { data: works }] = await Promise.all([
      db.from('profiles').select(PROFILE_COLS).eq('id', userId).single(),
      db.from('works').select('id, title, text, url, tags, image_url').eq('owner', userId).order('created_at'),
    ]);
    const { photo_url, ...rest } = p || {};
    return { content: JSON.stringify({ ...rest, has_photo: !!photo_url, works: (works || []).map(({ image_url, ...w }) => ({ ...w, has_screenshot: !!image_url })) }) };
  }

  if (name === 'update_profile') {
    const { data: current } = await db.from('profiles').select('price_from, price_to').eq('id', userId).single();
    const { row, error } = profilePatch(input, current || {});
    if (error) return err(error);
    const { error: dbError } = await db.from('profiles').update(row).eq('id', userId);
    if (dbError) return err(dbError.code === '23505' ? 'Этот адрес страницы уже занят другим специалистом.' : 'Не удалось сохранить профиль.');
    return { content: `Сохранено: ${Object.keys(row).join(', ')}.`, changed: true };
  }

  if (name === 'add_work') {
    const { count } = await db.from('works').select('id', { count: 'exact', head: true }).eq('owner', userId);
    if (count >= 20) return err('В портфолио уже 20 работ — это максимум.');
    const { row, error } = workPatch(input, true);
    if (error) return err(error);
    const { data, error: dbError } = await db.from('works').insert({ owner: userId, ...row }).select('id').single();
    if (dbError) return err('Не удалось добавить работу.');
    return { content: `Работа добавлена, id ${data.id}.`, changed: true };
  }

  if (name === 'update_work') {
    if (!Number.isInteger(input.id)) return err('Нужен id работы.');
    const { row, error } = workPatch(input, false);
    if (error) return err(error);
    if (!Object.keys(row).length) return err('Нет полей для сохранения.');
    const { data, error: dbError } = await db.from('works').update(row).eq('id', input.id).eq('owner', userId).select('id');
    if (dbError || !data?.length) return err('Работа не найдена.');
    return { content: 'Работа обновлена.', changed: true };
  }

  return err(`Неизвестный инструмент ${name}.`);
}
