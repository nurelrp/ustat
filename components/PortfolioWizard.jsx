'use client';

import { useEffect, useRef, useState } from 'react';
import { wizardSave } from '@/app/actions';
import { THEMES } from '@/lib/themes';

// A free, scripted portfolio helper: asks one question at a time in a chat and saves every answer at once.
// The first two answers (level and kind of work) decide which questions come next, which answers are
// offered as buttons and how the "about me" text is written. The person can edit that text before saving.

const LEVELS = [
  { id: 'new', label: 'Только начинаю — учусь, первые проекты' },
  { id: 'mid', label: 'Уже делаю сайты на заказ' },
  { id: 'pro', label: 'Опытный — много проектов за плечами' },
];
const DIRS = [
  { id: 'code', label: 'Пишу код: HTML, CSS, JavaScript, React…' },
  { id: 'nocode', label: 'Собираю сайты на Tilda, WordPress и других конструкторах' },
  { id: 'full', label: 'Делаю и сайт, и серверную часть (fullstack)' },
];
const TITLES = {
  code: ['Frontend-разработчик', 'Веб-разработчик', 'Верстальщик', 'React-разработчик'],
  nocode: ['Веб-разработчик', 'Tilda-разработчик', 'WordPress-разработчик', 'Веб-дизайнер'],
  full: ['Fullstack-разработчик', 'Веб-разработчик', 'Backend-разработчик'],
};
const EXPERIENCE = {
  new: ['Меньше полугода', 'Около полугода', 'Около года'],
  mid: ['1 год', '2 года', '3 года'],
  pro: ['3 года', '5 лет', '7+ лет'],
};
const SKILLS = {
  code: ['HTML', 'CSS', 'JavaScript', 'TypeScript', 'React', 'Next.js', 'Vue', 'Tailwind', 'SASS', 'Figma', 'Git', 'Адаптивная вёрстка'],
  nocode: ['Tilda', 'WordPress', 'Elementor', 'Wix', 'Webflow', 'Figma', 'HTML', 'CSS', 'SEO', 'Интеграция оплаты', 'Формы и заявки'],
  full: ['JavaScript', 'TypeScript', 'React', 'Next.js', 'Node.js', 'Express', 'PHP', 'Laravel', 'Python', 'PostgreSQL', 'MySQL', 'Supabase', 'Docker', 'REST API', 'Git'],
};
const SERVICES = {
  new: ['Сайт-визитка', 'Лендинг', 'Вёрстка по макету', 'Небольшие правки сайта'],
  mid: ['Лендинг', 'Сайт-визитка', 'Корпоративный сайт', 'Интернет-магазин', 'Доработка сайта'],
  pro: ['Интернет-магазин', 'Корпоративный сайт', 'Веб-приложение', 'Личный кабинет и CRM', 'Поддержка и развитие сайта'],
};
const CLIENTS = ['Кафе и рестораны', 'Салоны красоты', 'Магазины', 'Образование и курсы', 'Строительство и ремонт', 'Медицина', 'Туризм', 'IT-компании'];
const PRICE_HINT = {
  new: 'Начинающим обычно лучше ставить цены ниже рынка — так проще получить первые заказы и отзывы.',
  mid: 'Ориентируйтесь на свои прошлые заказы: сколько за них брали и сколько времени ушло.',
  pro: 'Укажите диапазон от самого простого проекта до крупного.',
};
const LANGS = ['Русский', 'Кыргызский', 'Английский', 'Казахский', 'Узбекский'];

const LAT = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', ң: 'n', о: 'o', ө: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ү: 'u', ф: 'f', х: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya' };
const toSlug = s => [...String(s).toLowerCase()].map(c => LAT[c] ?? c).join('').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 31);
const splitList = s => [...new Set(String(s).split(',').map(x => x.trim()).filter(Boolean))];
const sentence = s => { s = String(s || '').trim(); if (!s) return ''; s = s[0].toUpperCase() + s.slice(1); return /[.!?…]$/.test(s) ? s : s + '.'; };
// lower-case the first letter of an ordinary Russian word, but keep names like React or HTML as written
const lower = s => String(s || '').trim().replace(/^[А-ЯЁ](?=[а-яё])/, c => c.toLowerCase()).replace(/[.!?…]+$/, '');
const num = s => { const n = Number(String(s).replace(/\s/g, '')); return Number.isInteger(n) && n >= 0 ? n : null; };
const byLabel = (list, v) => list.find(x => x.label === v);

// "About me", written differently for each level from the person's own answers (nothing is made up)
function aboutText(d) {
  const title = d.title || 'Веб-разработчик';
  const skills = d.skills?.length ? `Работаю с ${d.skills.slice(0, 6).join(', ')}.` : '';
  let parts;
  if (d.level === 'new') parts = [
    `${title}, только начинаю свой путь в веб-разработке${d.experience ? ` — учусь ${lower(d.experience)}` : ''}.`,
    d.projects && `Уже есть проекты: ${lower(d.projects)}.`,
    d.learn && `Сейчас изучаю ${lower(d.learn)}.`,
    sentence(d.why),
    skills,
  ];
  else if (d.level === 'mid') parts = [
    `${title}.${d.experience ? ` Делаю сайты на заказ ${lower(d.experience)}.` : ''}`,
    d.count && `За плечами — ${d.count} сайтов для заказчиков${d.clients?.length ? `: ${d.clients.join(', ').toLowerCase()}` : ''}.`,
    sentence(d.why),
    skills,
  ];
  else parts = [
    `${title}${d.experience ? `, ${lower(d.experience)} в веб-разработке` : ''}${d.count ? `, больше ${d.count} проектов` : ''}.`,
    d.niche && `Специализация: ${lower(d.niche)}.`,
    d.best && `Проект, которым горжусь: ${lower(d.best)}.`,
    d.team && (d.team === 'team' ? 'Работаю с командой: дизайн, тексты и разработка — под ключ.' : 'Веду проекты сам — от обсуждения до запуска и поддержки.'),
    skills,
  ];
  return parts.filter(Boolean).join(' ').replace(/\s+/g, ' ').trim().slice(0, 1500);
}

// after the shared start, each level gets its own short block of questions, then the common part
const afterSkills = d => ({ new: 'nProjects', mid: 'mCount', pro: 'pNiche' }[d.level]);

// Each step: the question, the kind of answer, and what to do with it.
// save() returns { profile } or { work } to store on the server, plus the next step.
const STEPS = {
  level: { ask: () => 'Для начала: какой у вас уровень? От этого зависят следующие вопросы.', type: 'pick', options: LEVELS.map(x => x.label), only: true,
    save: v => { const l = byLabel(LEVELS, v); return l ? { data: { level: l.id }, next: 'dir' } : { error: 'Выберите вариант кнопкой.' }; } },
  dir: { ask: () => 'А как вы делаете сайты?', type: 'pick', options: DIRS.map(x => x.label), only: true,
    save: v => { const x = byLabel(DIRS, v); return x ? { data: { dir: x.id }, next: 'name' } : { error: 'Выберите вариант кнопкой.' }; } },
  name: { ask: () => 'Как вас подписать на странице? Можно имя или псевдоним.', type: 'text', def: p => p.name,
    save: v => v.length < 2 ? { error: 'Имя слишком короткое.' } : { data: { name: v }, profile: { name: v }, next: 'title' } },
  title: { ask: () => 'Ваша специальность? Выберите или напишите свою.', type: 'pick', options: d => TITLES[d.dir], def: p => p.title,
    save: v => v.length < 2 ? { error: 'Напишите специальность.' } : { data: { title: v.slice(0, 80) }, profile: { title: v }, next: 'experience' } },
  experience: { ask: d => d.level === 'new' ? 'Сколько вы уже изучаете веб-разработку?' : 'Сколько лет вы делаете сайты?', type: 'pick', options: d => EXPERIENCE[d.level], def: p => p.experience,
    save: v => ({ data: { experience: v.slice(0, 40) }, profile: { experience: v.slice(0, 40) }, next: 'skills' }) },
  skills: { ask: d => d.level === 'new' ? 'Что вы уже умеете? Нажмите на всё, с чем работали хотя бы в учебных проектах.' : 'Какими технологиями владеете? Нажмите на подходящие или впишите через запятую.',
    type: 'multi', options: d => SKILLS[d.dir], def: p => (p.skills || []).join(', '),
    save: (v, d) => { const skills = splitList(v); return skills.length ? { data: { skills }, profile: { skills }, next: afterSkills(d) } : { error: 'Назовите хотя бы один навык.' }; } },

  // beginners: what they have built, what they are learning, why give them a chance
  nProjects: { ask: () => 'Какие проекты вы уже сделали — учебные, для себя или для знакомых? Перечислите коротко. Например: «лендинг кофейни на курсе, сайт-визитка для друга».', type: 'long',
    save: v => v.length < 5 ? { error: 'Напишите хотя бы один проект.' } : { data: { projects: v }, next: 'nLearn' } },
  nLearn: { ask: () => 'Что сейчас изучаете или хотите освоить дальше?', type: 'text', skip: true,
    save: v => ({ data: { learn: v }, next: 'why' }) },

  // working developers: how many sites, for whom
  mCount: { ask: () => 'Сколько примерно сайтов вы сделали для заказчиков?', type: 'pick', options: ['1–3', '4–10', '10–20', 'больше 20'],
    save: v => ({ data: { count: v }, next: 'mClients' }) },
  mClients: { ask: () => 'Для кого делали сайты? Выберите подходящее или впишите своё.', type: 'multi', options: CLIENTS, skip: true,
    save: v => ({ data: { clients: splitList(v) }, next: 'why' }) },

  // experienced developers: niche, best project, size, team
  pNiche: { ask: () => 'В чём вы сильнее всего? Например: «интернет-магазины с оплатой и доставкой» или «сложные сервисы с личным кабинетом».', type: 'long',
    save: v => v.length < 5 ? { error: 'Напишите чуть подробнее.' } : { data: { niche: v }, next: 'pCount' } },
  pCount: { ask: () => 'Сколько проектов вы сделали?', type: 'pick', options: ['10', '30', '50', '100'],
    save: v => ({ data: { count: v }, next: 'pBest' }) },
  pBest: { ask: () => 'Каким проектом гордитесь больше всего и почему? Одной-двумя фразами.', type: 'long', skip: true,
    save: v => ({ data: { best: v }, next: 'pTeam' }) },
  pTeam: { ask: () => 'Вы работаете один или с командой (дизайнер, копирайтер)?', type: 'confirm', yes: 'С командой', no: 'Один',
    save: ok => ({ data: { team: ok ? 'team' : 'solo' }, next: 'about' }) },

  why: { ask: d => d.level === 'new'
      ? 'Почему заказчику стоит дать вам шанс? Например: «внимательно отношусь к деталям, всегда на связи, сделаю аккуратно и вовремя».'
      : 'Почему с вами удобно работать? Например: «всегда на связи, объясняю без сложных слов, показываю результат по ходу работы».',
    type: 'long', skip: true, save: v => ({ data: { why: v }, next: 'about' }) },
  about: { ask: d => `Вот текст «о себе», который получился:\n\n«${aboutText(d)}»\n\nСохранить его так или хотите поправить?`, type: 'confirm',
    yes: 'Сохранить', no: 'Поправить',
    save: (ok, d) => ok ? { profile: { about: aboutText(d) }, next: 'svcTitle' } : { next: 'aboutEdit' } },
  aboutEdit: { ask: () => 'Поправьте текст и отправьте.', type: 'long', def: (p, d) => aboutText(d),
    save: v => v.length < 10 ? { error: 'Текст слишком короткий.' } : { profile: { about: v.slice(0, 1500) }, next: 'svcTitle' } },
  svcTitle: { ask: d => d.services?.length ? 'Как называется следующая услуга?' : 'Теперь услуги, до трёх. Как называется первая?', type: 'pick', options: d => SERVICES[d.level],
    save: v => v.length < 2 ? { error: 'Напишите название услуги.' } : { data: { svc: v.slice(0, 80) }, next: 'svcText' } },
  svcText: { ask: d => `Что входит в «${d.svc}»? Коротко, одной-двумя фразами.`, type: 'long',
    save: (v, d) => { const services = [...(d.services || []), { title: d.svc, text: sentence(v).slice(0, 300) }];
      return { data: { services }, profile: { services }, next: services.length < 3 ? 'svcMore' : 'price' }; } },
  svcMore: { ask: () => 'Добавим ещё одну услугу?', type: 'confirm', yes: 'Да', no: 'Нет, дальше',
    save: ok => ({ next: ok ? 'svcTitle' : 'price' }) },
  price: { ask: d => `Сколько стоят ваши сайты? Укажите цену «от» и «до» в сомах. ${PRICE_HINT[d.level]} Точную цену вы обсудите с заказчиком в Telegram.`, type: 'price',
    save: ([a, b]) => { const from = num(a), to = num(b);
      if (from === null || to === null) return { error: 'Укажите обе цены целыми числами.' };
      if (to < from) return { error: 'Цена «до» меньше цены «от».' };
      return { profile: { price_from: from, price_to: to }, next: 'remote' }; } },
  remote: { ask: () => 'Работаете удалённо?', type: 'confirm', yes: 'Да, удалённо', no: 'Нет, только на месте',
    save: ok => ({ profile: { remote: ok }, next: 'langs' }) },
  langs: { ask: () => 'На каких языках общаетесь с заказчиками?', type: 'multi', options: LANGS, def: p => (p.languages || []).join(', '),
    save: v => { const languages = splitList(v); return languages.length ? { profile: { languages }, next: 'telegram' } : { error: 'Выберите хотя бы один язык.' }; } },
  telegram: { ask: () => 'Ваш Telegram для связи с заказчиками? Напишите имя пользователя, например nurelveb.', type: 'text', def: p => p.telegram, skip: true,
    save: v => v ? { profile: { telegram: v }, next: 'instagram' } : { next: 'instagram' } },
  instagram: { ask: () => 'А Instagram? Это второй способ связи — заказчик выберет, где ему удобнее. Напишите имя пользователя без @ или нажмите «Пропустить».', type: 'text', def: p => p.instagram, skip: true,
    save: v => v ? { profile: { instagram: v }, next: 'slug' } : { next: 'slug' } },
  slug: { ask: () => 'Последнее про страницу: её адрес. Латинские буквы, цифры и дефис — например, aibek-dev.', type: 'text', def: (p, d) => p.slug || toSlug(d.name || p.name),
    save: v => ({ profile: { slug: v.toLowerCase() }, next: 'theme' }) },
  theme: { ask: () => 'Выберите дизайн страницы. Картинки всех десяти вариантов есть в кабинете, в разделе «Дизайн портфолио», — там же его можно поменять в любой момент.', type: 'pick', options: THEMES.map(t => t.name), only: true,
    save: v => { const t = THEMES.find(x => x.name.toLowerCase() === v.toLowerCase()); return t ? { profile: { theme: t.id }, next: 'workAsk' } : { error: 'Выберите один из вариантов кнопкой.' }; } },
  workAsk: { ask: d => d.works ? 'Добавим ещё одну работу?'
      : d.level === 'new' ? 'Страница готова! Добавим ваши проекты? Учебные тоже подойдут — заказчику важно видеть, что вы умеете.'
      : 'Страница готова! Добавим работы? Заказчики смотрят их в первую очередь.',
    type: 'confirm', yes: 'Добавить работу', no: d => d.works ? 'Хватит' : 'Позже',
    save: (ok, d) => ({ next: ok ? (d.level === 'new' ? 'workKind' : 'workTitle') : 'done' }) },
  workKind: { ask: () => 'Что это за проект?', type: 'pick', options: ['Учебный проект', 'Для себя', 'Для знакомых', 'Для заказчика'], only: true,
    save: v => ({ data: { work: { kind: v } }, next: 'workTitle' }) },
  workTitle: { ask: () => 'Как называется проект?', type: 'text',
    save: (v, d) => v.length < 2 ? { error: 'Название слишком короткое.' } : { data: { work: { ...(d.level === 'new' ? d.work : {}), title: v.slice(0, 80) } }, next: 'workText' } },
  workText: { ask: d => d.level === 'pro' ? `Что это за проект «${d.work.title}», какая была задача и что вы сделали?` : `Что это за проект «${d.work.title}» и что вы в нём сделали?`, type: 'long',
    save: (v, d) => ({ data: { work: { ...d.work, text: sentence(v) } }, next: d.level === 'new' ? 'workUrl' : 'workResult' }) },
  workResult: { ask: () => 'Что получил заказчик в итоге? Например: «стали приходить заявки с сайта», «запустили онлайн-продажи».', type: 'long', skip: true,
    save: (v, d) => ({ data: { work: { ...d.work, text: [d.work.text, v && `Результат: ${lower(v)}.`].filter(Boolean).join(' ') } }, next: 'workUrl' }) },
  workUrl: { ask: () => 'Есть ссылка на сайт? Начинается с https://', type: 'text', skip: true,
    save: (v, d) => v && !/^https?:\/\/\S+$/.test(v) ? { error: 'Ссылка должна начинаться с https://' } : { data: { work: { ...d.work, url: v } }, next: 'workTags' } },
  workTags: { ask: () => 'Какие технологии использовали?', type: 'multi', options: d => SKILLS[d.dir], skip: true, def: (p, d) => (d.skills || []).slice(0, 3).join(', '),
    save: (v, d) => ({
      work: { title: d.work.title, url: d.work.url, tags: splitList(v), text: [d.work.kind && d.work.kind !== 'Для заказчика' && `${d.work.kind}.`, d.work.text].filter(Boolean).join(' ').slice(0, 800) },
      data: { works: (d.works || 0) + 1 }, next: 'workAsk' }) },
  done: { ask: () => 'Готово! Портфолио собрано. Загрузите фото и скриншоты работ в кабинете — с ними страница выглядит намного лучше.', type: 'end' },
};

export default function PortfolioWizard({ userId, profile }) {
  const key = `ustat-wizard2-${userId}`; // v2: questions depend on the level
  const [state, setState] = useState(null); // { step, data, log }
  const [value, setValue] = useState('');
  const [pair, setPair] = useState(['', '']);
  const [busy, setBusy] = useState(false);
  const [slug, setSlug] = useState(profile.slug);
  const bottom = useRef(null);

  useEffect(() => {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(key)); } catch { /* start fresh */ }
    setState(saved?.step ? saved : { step: null, data: {}, log: [] });
  }, [key]);
  // a new question: prefill the answer with what the profile already has
  useEffect(() => {
    if (!state) return;
    const s = STEPS[state.step];
    setValue(s?.def ? s.def(profile, state.data) || '' : '');
    if (state.step === 'price') setPair([profile.price_from ?? '', profile.price_to ?? ''].map(String));
  }, [state?.step]); // eslint-disable-line react-hooks/exhaustive-deps
  // every new line: remember progress on this device and scroll down
  useEffect(() => {
    if (!state) return;
    if (state.step) localStorage.setItem(key, JSON.stringify(state));
    bottom.current?.scrollIntoView({ block: 'end', behavior: 'smooth' });
  }, [state, busy, key]);

  if (!state) return <div className="chat card"><div className="chat-log" /></div>;
  const step = STEPS[state.step];

  const go = (next, data, log) => {
    const d = { ...state.data, ...data };
    setState({ step: next, data: d, log: [...log, { who: 'ai', text: STEPS[next].ask(d) }] });
  };
  const start = () => go('level', {}, []);

  async function answer(raw, shown) {
    if (busy || !step) return;
    const v = typeof raw === 'string' ? raw.trim() : raw;
    const log = [...state.log, { who: 'me', text: shown ?? (v === '' ? 'Пропустить' : String(v)) }];
    const r = step.save(v, state.data);
    if (r.error) { setState({ ...state, log: [...log, { who: 'ai', text: r.error }] }); return; }
    if (r.profile || r.work) {
      setBusy(true);
      const res = await wizardSave(r.work ? 'work' : 'profile', r.work || r.profile).catch(() => ({ error: 'Нет связи с сервером. Попробуйте ещё раз.' }));
      setBusy(false);
      if (res.error) { setState({ ...state, log: [...log, { who: 'ai', text: res.error }] }); return; }
      if (res.slug) setSlug(res.slug);
      log.push({ who: 'ai', text: r.work ? 'Работа добавлена ✓' : 'Сохранено ✓', small: true });
    }
    go(r.next, r.data, log);
  }

  function restart() {
    if (!confirm('Пройти вопросы заново? Всё, что уже сохранено в профиле, останется.')) return;
    localStorage.removeItem(key); setState({ step: null, data: {}, log: [] });
  }

  const pick = opt => {
    if (step.type === 'multi') {
      const items = splitList(value);
      setValue((items.includes(opt) ? items.filter(x => x !== opt) : [...items, opt]).join(', '));
    } else answer(opt);
  };
  const chosen = step?.type === 'multi' ? splitList(value) : [];
  const options = typeof step?.options === 'function' ? step.options(state.data) : step?.options;

  return (
    <div className="chat card">
      <div className="chat-log" aria-live="polite">
        <div className="bubble ai">
          Привет! Я помогу собрать портфолио: задам несколько простых вопросов и сразу сохраню ответы на вашу страницу. Займёт минут десять.
        </div>
        {state.log.map((m, i) => <div key={i} className={'bubble ' + m.who + (m.small ? ' note' : '')}>{m.text}</div>)}
        {busy && <div className="bubble ai typing" aria-label="Сохраняю"><i /><i /><i /></div>}
        <div ref={bottom} />
      </div>

      {!state.step && <button className="btn big" type="button" onClick={start}>Начать</button>}

      {step && step.type !== 'end' && !busy && (
        <div className="answer">
          {options && (
            <div className="chips">
              {options.map(o => <button type="button" key={o} className={'chip' + (chosen.includes(o) ? ' on' : '')} onClick={() => pick(o)}>{o}</button>)}
            </div>
          )}
          {step.type === 'confirm' ? (
            <div className="cta">
              <button className="btn" type="button" onClick={() => answer(true, step.yes)}>{step.yes}</button>
              <button className="btn ghost" type="button" onClick={() => answer(false, typeof step.no === 'function' ? step.no(state.data) : step.no)}>{typeof step.no === 'function' ? step.no(state.data) : step.no}</button>
            </div>
          ) : step.only ? null : step.type === 'price' ? (
            <form className="chat-form price-form" onSubmit={e => { e.preventDefault(); answer(pair, `${pair[0]} — ${pair[1]} сом`); }}>
              <input inputMode="numeric" placeholder="от, сом" aria-label="Цена от" value={pair[0]} onChange={e => setPair([e.target.value, pair[1]])} />
              <input inputMode="numeric" placeholder="до, сом" aria-label="Цена до" value={pair[1]} onChange={e => setPair([pair[0], e.target.value])} />
              <button className="btn" type="submit">Ответить</button>
            </form>
          ) : (
            <form className="chat-form" onSubmit={e => { e.preventDefault(); if (value.trim()) answer(value); }}>
              {step.type === 'long'
                ? <textarea rows={3} value={value} onChange={e => setValue(e.target.value)} maxLength={1500} aria-label="Ваш ответ" placeholder="Ваш ответ…" />
                : <input value={value} onChange={e => setValue(e.target.value)} maxLength={120} aria-label="Ваш ответ" placeholder={options ? 'Или напишите своё…' : 'Ваш ответ…'} />}
              <button className="btn" type="submit" disabled={!value.trim()}>Ответить</button>
            </form>
          )}
          {step.skip && <button type="button" className="linkish skip" onClick={() => answer('')}>Пропустить</button>}
        </div>
      )}

      <div className="chat-foot">
        {slug && <a href={`/u/${slug}`} target="_blank" rel="noopener noreferrer">Посмотреть портфолио ↗</a>}
        {state.step && <button type="button" className="linkish" onClick={restart}>Начать заново</button>}
      </div>
    </div>
  );
}
