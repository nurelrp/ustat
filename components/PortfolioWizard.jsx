'use client';

import { useEffect, useRef, useState } from 'react';
import { wizardSave } from '@/app/actions';
import { THEMES } from '@/lib/themes';

// A free, scripted portfolio helper: asks one question at a time in a chat and saves every answer at once.
// The "about me" text is put together from the answers by a template, and the person can edit it.

const TITLES = ['Веб-разработчик', 'Frontend-разработчик', 'Fullstack-разработчик', 'Верстальщик', 'WordPress-разработчик', 'Веб-дизайнер'];
const EXPERIENCE = ['Меньше года', '1 год', '2 года', '3 года', '5+ лет'];
const SKILLS = ['HTML', 'CSS', 'JavaScript', 'React', 'Next.js', 'Vue', 'TypeScript', 'Node.js', 'PHP', 'WordPress', 'Tilda', 'Figma', 'Tailwind', 'Git'];
const LANGS = ['Русский', 'Кыргызский', 'Английский', 'Казахский', 'Узбекский'];
const SERVICES = ['Лендинг', 'Сайт-визитка', 'Интернет-магазин', 'Корпоративный сайт', 'Доработка сайта'];

const LAT = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', ң: 'n', о: 'o', ө: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ү: 'u', ф: 'f', х: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya' };
const toSlug = s => [...String(s).toLowerCase()].map(c => LAT[c] ?? c).join('').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 31);
const splitList = s => [...new Set(String(s).split(',').map(x => x.trim()).filter(Boolean))];
const sentence = s => { s = String(s || '').trim(); if (!s) return ''; s = s[0].toUpperCase() + s.slice(1); return /[.!?…]$/.test(s) ? s : s + '.'; };
const num = s => { const n = Number(String(s).replace(/\s/g, '')); return Number.isInteger(n) && n >= 0 ? n : null; };

function aboutText(d) {
  const parts = [sentence(d.what), sentence(d.why)];
  if (d.experience) parts.push(`Опыт в веб-разработке — ${d.experience.toLowerCase()}.`);
  if (d.skills?.length) parts.push(`Работаю с ${d.skills.slice(0, 6).join(', ')}.`);
  return parts.filter(Boolean).join(' ').slice(0, 1500);
}

// Each step: the question, the kind of answer, and what to do with it.
// save() returns { profile } or { work } to store on the server, plus the next step.
const STEPS = {
  name: { ask: () => 'Как вас подписать на странице? Можно имя или псевдоним.', type: 'text', def: p => p.name,
    save: v => v.length < 2 ? { error: 'Имя слишком короткое.' } : { data: { name: v }, profile: { name: v }, next: 'title' } },
  title: { ask: () => 'Ваша специальность? Выберите или напишите свою.', type: 'pick', options: TITLES, def: p => p.title,
    save: v => v.length < 2 ? { error: 'Напишите специальность.' } : { profile: { title: v }, next: 'experience' } },
  experience: { ask: () => 'Сколько у вас опыта в веб-разработке?', type: 'pick', options: EXPERIENCE, def: p => p.experience,
    save: v => ({ data: { experience: v }, profile: { experience: v.slice(0, 40) }, next: 'skills' } ) },
  skills: { ask: () => 'Какими технологиями владеете? Нажмите на подходящие или впишите через запятую.', type: 'multi', options: SKILLS, def: p => (p.skills || []).join(', '),
    save: v => { const skills = splitList(v); return skills.length ? { data: { skills }, profile: { skills }, next: 'what' } : { error: 'Назовите хотя бы один навык.' }; } },
  what: { ask: () => 'Какие сайты вы делаете и для кого? Ответьте одним-двумя предложениями. Например: «делаю лендинги и сайты-визитки для кафе, салонов и небольших магазинов».', type: 'long',
    save: v => v.length < 10 ? { error: 'Напишите чуть подробнее, хотя бы одно предложение.' } : { data: { what: v }, next: 'why' } },
  why: { ask: () => 'Почему заказчику удобно работать с вами? Например: «всегда на связи, объясняю без сложных слов, показываю результат по ходу работы».', type: 'long', skip: true,
    save: v => ({ data: { why: v }, next: 'about' }) },
  about: { ask: d => `Вот текст «о себе», который получился:\n\n«${aboutText(d)}»\n\nСохранить его так или хотите поправить?`, type: 'confirm',
    yes: 'Сохранить', no: 'Поправить',
    save: (ok, d) => ok ? { profile: { about: aboutText(d) }, next: 'svcTitle' } : { next: 'aboutEdit' } },
  aboutEdit: { ask: () => 'Поправьте текст и отправьте.', type: 'long', def: (p, d) => aboutText(d),
    save: v => v.length < 10 ? { error: 'Текст слишком короткий.' } : { profile: { about: v.slice(0, 1500) }, next: 'svcTitle' } },
  svcTitle: { ask: d => d.services?.length ? 'Как называется следующая услуга?' : 'Теперь услуги, до трёх. Как называется первая?', type: 'pick', options: SERVICES,
    save: v => v.length < 2 ? { error: 'Напишите название услуги.' } : { data: { svc: v.slice(0, 80) }, next: 'svcText' } },
  svcText: { ask: d => `Что входит в «${d.svc}»? Коротко, одной-двумя фразами.`, type: 'long',
    save: (v, d) => { const services = [...(d.services || []), { title: d.svc, text: sentence(v).slice(0, 300) }];
      return { data: { services }, profile: { services }, next: services.length < 3 ? 'svcMore' : 'price' }; } },
  svcMore: { ask: () => 'Добавим ещё одну услугу?', type: 'confirm', yes: 'Да', no: 'Нет, дальше',
    save: ok => ({ next: ok ? 'svcTitle' : 'price' }) },
  price: { ask: () => 'Сколько стоят ваши сайты? Укажите цену «от» и «до» в сомах. Это ориентир, точную цену вы обсудите с заказчиком в Telegram.', type: 'price',
    save: ([a, b]) => { const from = num(a), to = num(b);
      if (from === null || to === null) return { error: 'Укажите обе цены целыми числами.' };
      if (to < from) return { error: 'Цена «до» меньше цены «от».' };
      return { profile: { price_from: from, price_to: to }, next: 'remote' }; } },
  remote: { ask: () => 'Работаете удалённо?', type: 'confirm', yes: 'Да, удалённо', no: 'Нет, только на месте',
    save: ok => ({ profile: { remote: ok }, next: 'langs' }) },
  langs: { ask: () => 'На каких языках общаетесь с заказчиками?', type: 'multi', options: LANGS, def: p => (p.languages || []).join(', '),
    save: v => { const languages = splitList(v); return languages.length ? { profile: { languages }, next: 'telegram' } : { error: 'Выберите хотя бы один язык.' }; } },
  telegram: { ask: () => 'Ваш Telegram для связи с заказчиками? Напишите имя пользователя, например nurelveb.', type: 'text', def: p => p.telegram, skip: true,
    save: v => v ? { profile: { telegram: v }, next: 'slug' } : { next: 'slug' } },
  slug: { ask: () => 'Последнее про страницу: её адрес. Латинские буквы, цифры и дефис — например, aibek-dev.', type: 'text', def: (p, d) => p.slug || toSlug(d.name || p.name),
    save: v => ({ profile: { slug: v.toLowerCase() }, next: 'theme' }) },
  theme: { ask: () => 'Выберите дизайн страницы. Картинки всех десяти вариантов есть в кабинете, в разделе «Дизайн портфолио», — там же его можно поменять в любой момент.', type: 'pick', options: THEMES.map(t => t.name), only: true,
    save: v => { const t = THEMES.find(x => x.name.toLowerCase() === v.toLowerCase()); return t ? { profile: { theme: t.id }, next: 'workAsk' } : { error: 'Выберите один из вариантов кнопкой.' }; } },
  workAsk: { ask: d => d.works ? 'Добавим ещё одну работу?' : 'Страница готова! Добавим работы? Заказчики смотрят их в первую очередь.', type: 'confirm', yes: 'Добавить работу', no: d => d.works ? 'Хватит' : 'Позже',
    save: ok => ({ next: ok ? 'workTitle' : 'done' }) },
  workTitle: { ask: () => 'Как называется проект?', type: 'text',
    save: v => v.length < 2 ? { error: 'Название слишком короткое.' } : { data: { work: { title: v.slice(0, 80) } }, next: 'workText' } },
  workText: { ask: d => `Что это за проект «${d.work.title}» и что вы в нём сделали?`, type: 'long',
    save: (v, d) => ({ data: { work: { ...d.work, text: sentence(v).slice(0, 800) } }, next: 'workUrl' }) },
  workUrl: { ask: () => 'Есть ссылка на сайт? Начинается с https://', type: 'text', skip: true,
    save: (v, d) => v && !/^https?:\/\/\S+$/.test(v) ? { error: 'Ссылка должна начинаться с https://' } : { data: { work: { ...d.work, url: v } }, next: 'workTags' } },
  workTags: { ask: () => 'Какие технологии использовали?', type: 'multi', options: SKILLS, skip: true, def: (p, d) => (d.skills || []).slice(0, 3).join(', '),
    save: (v, d) => ({ work: { ...d.work, tags: splitList(v) }, data: { works: (d.works || 0) + 1 }, next: 'workAsk' }) },
  done: { ask: () => 'Готово! Портфолио собрано. Загрузите фото и скриншоты работ в кабинете — с ними страница выглядит намного лучше.', type: 'end' },
};

export default function PortfolioWizard({ userId, profile }) {
  const key = `ustat-wizard-${userId}`;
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
  const start = () => go('name', {}, []);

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
          {step.options && (
            <div className="chips">
              {step.options.map(o => <button type="button" key={o} className={'chip' + (chosen.includes(o) ? ' on' : '')} onClick={() => pick(o)}>{o}</button>)}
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
                : <input value={value} onChange={e => setValue(e.target.value)} maxLength={120} aria-label="Ваш ответ" placeholder={step.options ? 'Или напишите своё…' : 'Ваш ответ…'} />}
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
