'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { supabase, viewer } from '@/lib/supabase/server';
import { admin } from '@/lib/supabase/admin';
import { RESERVED, isActive } from '@/lib/data';
import { runTool } from '@/lib/assistant';
import { THEME_IDS } from '@/lib/themes';
import { cleanTelegram, cleanInstagram, TG_RE, IG_RE } from '@/lib/contacts';

const str = (fd, k, max = 3000) => String(fd.get(k) ?? '').trim().slice(0, max);
const int = (fd, k) => {
  const v = str(fd, k).replace(/\s/g, '');
  if (!v) return null;
  const n = Number(v);
  return Number.isInteger(n) && n >= 0 ? n : NaN;
};
const list = (fd, k) => [...new Set(str(fd, k).split(',').map(s => s.trim()).filter(Boolean))].slice(0, 20);
const fail = error => ({ error });

// ───────── accounts ─────────

export async function signUp(_, fd) {
  const role = str(fd, 'role') === 'dev' ? 'dev' : 'client';
  const name = str(fd, 'name', 80);
  const email = str(fd, 'email', 200).toLowerCase();
  const password = String(fd.get('password') ?? '');
  if (name.length < 2) return fail('Введите имя (минимум 2 символа).');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail('Проверьте адрес почты.');
  if (password.length < 8) return fail('Пароль должен быть не короче 8 символов.');

  // Created on the server with the address marked as confirmed, so registration does not wait for an e-mail.
  const { error } = await admin().auth.admin.createUser({
    email, password, email_confirm: true, user_metadata: { role, name },
  });
  if (error) {
    return fail(/already|exists|registered/i.test(error.message)
      ? 'Аккаунт с этой почтой уже есть. Войдите.'
      : 'Не удалось создать аккаунт. Попробуйте ещё раз.');
  }
  const db = await supabase();
  const { error: e2 } = await db.auth.signInWithPassword({ email, password });
  if (e2) return fail('Аккаунт создан, но войти не удалось. Попробуйте на странице входа.');
  redirect('/cabinet');
}

export async function signIn(_, fd) {
  const db = await supabase();
  const { error } = await db.auth.signInWithPassword({
    email: str(fd, 'email', 200).toLowerCase(),
    password: String(fd.get('password') ?? ''),
  });
  if (error) return fail('Неверная почта или пароль.');
  const next = str(fd, 'next', 200);
  redirect(next.startsWith('/') && !next.startsWith('//') ? next : '/cabinet');
}

export async function signOut() {
  const db = await supabase();
  await db.auth.signOut();
  redirect('/');
}

// ───────── images ─────────

const TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

// Uploads an image into the user's own folder of the public "media" bucket; returns its URL.
async function upload(uid, file, name) {
  if (!file || typeof file === 'string' || file.size === 0) return { url: null };
  const ext = TYPES[file.type];
  if (!ext) return { error: 'Картинка должна быть JPG, PNG или WEBP.' };
  if (file.size > 3 * 1024 * 1024) return { error: 'Картинка больше 3 МБ. Уменьшите её и попробуйте снова.' };
  const path = `${uid}/${name}-${Date.now()}.${ext}`;
  const store = admin().storage.from('media');
  const { error } = await store.upload(path, file, { contentType: file.type, upsert: false });
  if (error) return { error: 'Не удалось загрузить картинку.' };
  return { url: store.getPublicUrl(path).data.publicUrl };
}

// ───────── developer profile and works ─────────

export async function saveProfile(_, fd) {
  const { db, user, me } = await viewer();
  if (!user) redirect('/login');
  if (me.role !== 'dev') return fail('Профиль портфолио есть только у специалистов.');

  const slug = str(fd, 'slug', 31).toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]{2,30}$/.test(slug)) return fail('Адрес страницы: 3–31 символ, латинские буквы, цифры и дефис.');
  if (RESERVED.has(slug)) return fail('Этот адрес занят. Выберите другой.');
  const priceFrom = int(fd, 'price_from');
  const priceTo = int(fd, 'price_to');
  if (Number.isNaN(priceFrom) || Number.isNaN(priceTo)) return fail('Цена — целое число в сомах.');
  if (priceFrom != null && priceTo != null && priceTo < priceFrom) return fail('Цена «до» меньше цены «от».');
  const telegram = cleanTelegram(str(fd, 'telegram', 80));
  if (telegram && !TG_RE.test(telegram)) return fail('Telegram: имя пользователя без @, например nurelveb.');
  const instagram = cleanInstagram(str(fd, 'instagram', 80));
  if (instagram && !IG_RE.test(instagram)) return fail('Instagram: имя пользователя без @ — латинские буквы, цифры, точка и _.');

  const services = [1, 2, 3]
    .map(i => ({ title: str(fd, `svc${i}_title`, 80), text: str(fd, `svc${i}_text`, 300) }))
    .filter(s => s.title);

  const photo = await upload(user.id, fd.get('photo'), 'avatar');
  if (photo.error) return fail(photo.error);

  const row = {
    name: str(fd, 'name', 80),
    slug,
    title: str(fd, 'title', 80),
    about: str(fd, 'about', 1500),
    experience: str(fd, 'experience', 40),
    price_from: priceFrom,
    price_to: priceTo,
    remote: fd.get('remote') === 'on',
    languages: list(fd, 'languages'),
    skills: list(fd, 'skills'),
    services,
    telegram: telegram || null,
    instagram: instagram || null,
  };
  if (photo.url) row.photo_url = photo.url;
  if (row.name.length < 2 || row.title.length < 2) return fail('Заполните имя и специальность.');

  const { error } = await db.from('profiles').update(row).eq('id', user.id);
  if (error) return fail(error.code === '23505' ? 'Этот адрес страницы уже занят.' : 'Не удалось сохранить профиль.');
  revalidatePath('/', 'layout');
  return { ok: 'Профиль сохранён.' };
}

export async function addWork(_, fd) {
  const { db, user, me } = await viewer();
  if (!user) redirect('/login');
  if (me.role !== 'dev') return fail('Работы добавляют только специалисты.');
  const title = str(fd, 'title', 80);
  const url = str(fd, 'url', 300);
  if (title.length < 2) return fail('Введите название работы.');
  if (url && !/^https?:\/\/\S+$/.test(url)) return fail('Ссылка должна начинаться с https://');
  const image = await upload(user.id, fd.get('image'), 'work');
  if (image.error) return fail(image.error);
  const { error } = await db.from('works').insert({
    owner: user.id, title, text: str(fd, 'text', 800), url: url || null, image_url: image.url, tags: list(fd, 'tags'),
  });
  if (error) return fail('Не удалось добавить работу.');
  revalidatePath('/', 'layout');
  return { ok: 'Работа добавлена.', reset: Date.now() };
}

export async function deleteWork(fd) {
  const { db, user } = await viewer();
  if (!user) redirect('/login');
  await db.from('works').delete().eq('id', Number(fd.get('id'))).eq('owner', user.id);
  revalidatePath('/', 'layout');
}

export async function saveContact(_, fd) {
  const { db, user } = await viewer();
  if (!user) redirect('/login');
  const value = str(fd, 'contact', 120);
  if (value.length < 3) return fail('Укажите Telegram, Instagram или телефон.');
  const name = str(fd, 'name', 80);
  if (name.length >= 2) await db.from('profiles').update({ name }).eq('id', user.id);
  const { error } = await db.from('contacts').upsert({ user_id: user.id, value });
  if (error) return fail('Не удалось сохранить.');
  revalidatePath('/cabinet');
  return { ok: 'Сохранено. Контакт увидит только выбранный вами специалист.' };
}

// ───────── requests ─────────

export async function createRequest(_, fd) {
  const { db, user } = await viewer();
  if (!user) redirect('/login?next=/requests/new');
  const title = str(fd, 'title', 120);
  const description = str(fd, 'description', 3000);
  const budget = int(fd, 'budget');
  if (title.length < 5) return fail('Название — минимум 5 символов.');
  if (description.length < 20) return fail('Опишите задачу подробнее (минимум 20 символов).');
  if (Number.isNaN(budget)) return fail('Бюджет — целое число в сомах.');

  let target = null;
  const to = str(fd, 'to', 40);
  if (to) {
    const { data: dev } = await db.from('profiles').select('id, role, paid_until').eq('slug', to).maybeSingle();
    if (!dev || !isActive(dev)) return fail('Этот специалист сейчас не принимает запросы.');
    if (dev.id === user.id) return fail('Нельзя отправить запрос самому себе.');
    target = dev.id;
  }
  const contact = str(fd, 'contact', 120);
  if (contact.length >= 3) await db.from('contacts').upsert({ user_id: user.id, value: contact });
  else {
    const { data: c } = await db.from('contacts').select('value').eq('user_id', user.id).maybeSingle();
    if (!c) return fail('Укажите Telegram, Instagram или телефон, чтобы специалист мог связаться с вами.');
  }

  const { data, error } = await db.from('requests')
    .insert({ client: user.id, target, title, description, budget }).select('id').single();
  if (error) return fail('Не удалось отправить запрос.');
  revalidatePath('/requests');
  redirect(`/requests/${data.id}`);
}

export async function respond(_, fd) {
  const { db, user, me } = await viewer();
  if (!user) redirect('/login');
  if (!isActive(me)) return fail('Откликаться могут специалисты с активной подпиской.');
  const id = Number(fd.get('request'));
  const message = str(fd, 'message', 1500);
  const days = int(fd, 'days');
  if (message.length < 5) return fail('Напишите пару слов заказчику.');
  if (Number.isNaN(days)) return fail('Срок — целое число дней.');
  if (days !== null && (days < 1 || days > 365)) return fail('Срок — от 1 до 365 дней.');
  const { error } = await db.from('responses').insert({ request: id, dev: user.id, message, days });
  if (error) return fail(error.code === '23505' ? 'Вы уже откликнулись на этот запрос.' : 'Запрос уже закрыт или недоступен.');
  revalidatePath(`/requests/${id}`);
  return { ok: 'Отклик отправлен. Заказчик увидит его в своём кабинете.' };
}

// The client picks one of the responses and the request goes to work. The price is agreed in Telegram, not on the site.
export async function choose(fd) {
  const { db, user } = await viewer();
  if (!user) redirect('/login');
  const id = Number(fd.get('request'));
  const { data: r } = await db.from('responses').select('dev, request').eq('id', Number(fd.get('response'))).single();
  if (r && r.request === id) {
    await db.from('requests').update({ status: 'in_work', taken_by: r.dev })
      .eq('id', id).eq('client', user.id).eq('status', 'open');
  }
  revalidatePath(`/requests/${id}`);
}

export async function setStatus(fd) {
  const { db, user } = await viewer();
  if (!user) redirect('/login');
  const id = Number(fd.get('request'));
  const status = String(fd.get('status'));
  const from = { done: ['in_work'], cancelled: ['open', 'in_work'] }[status];
  if (from) await db.from('requests').update({ status }).eq('id', id).eq('client', user.id).in('status', from);
  revalidatePath(`/requests/${id}`);
}

// ───────── admin: confirm a subscription payment ─────────

export async function extend(fd) {
  const { user, me } = await viewer();
  if (!user || !me?.is_admin) redirect('/');
  const dev = String(fd.get('dev'));
  const months = Math.min(12, Math.max(1, Number(fd.get('months')) || 1));
  const a = admin();
  const { data: p } = await a.from('profiles').select('paid_until, role').eq('id', dev).single();
  if (!p || p.role !== 'dev') return;
  const start = p.paid_until && new Date(p.paid_until) > new Date() ? new Date(p.paid_until) : new Date();
  start.setDate(start.getDate() + 30 * months);
  await a.from('profiles').update({ paid_until: start.toISOString() }).eq('id', dev);
  await a.from('payments').insert({ dev, amount: 500 * months, months, note: 'Подтверждено администратором' });
  revalidatePath('/admin');
}

// ───────── reviews and messages ─────────

export async function addReview(_, fd) {
  const { db, user } = await viewer();
  if (!user) redirect('/login');
  const id = Number(fd.get('request'));
  const rating = Number(fd.get('rating'));
  if (!(rating >= 1 && rating <= 5)) return fail('Поставьте оценку от 1 до 5 звёзд.');
  const { data: r } = await db.from('requests').select('taken_by, status').eq('id', id).eq('client', user.id).single();
  if (!r || r.status !== 'done' || !r.taken_by) return fail('Отзыв можно оставить после завершения заказа.');
  const { error } = await db.from('reviews').insert({ request: id, dev: r.taken_by, client: user.id, rating, text: str(fd, 'text', 1000) });
  if (error) return fail(error.code === '23505' ? 'Вы уже оставили отзыв.' : 'Не удалось сохранить отзыв.');
  revalidatePath('/', 'layout');
  return { ok: 'Спасибо за отзыв!' };
}

export async function sendMessage(_, fd) {
  const { db, user } = await viewer();
  if (!user) redirect('/login');
  const id = Number(fd.get('request'));
  const body = str(fd, 'body', 2000);
  if (!body) return fail('Напишите сообщение.');
  const { error } = await db.from('messages').insert({ request: id, dev: String(fd.get('dev')), author: user.id, body });
  if (error) return fail('Не удалось отправить сообщение.');
  revalidatePath(`/requests/${id}`);
  return { ok: 'Отправлено.' };
}

// ───────── step-by-step portfolio helper (no AI): saves each answer as it is given ─────────

export async function wizardSave(kind, patch) {
  const { db, user, me } = await viewer();
  if (!user) return fail('Войдите в аккаунт.');
  if (me?.role !== 'dev') return fail('Помощник доступен только специалистам.');
  if (!isActive(me)) return fail('Помощник входит в подписку. Продлите её в кабинете.');
  if (typeof patch !== 'object' || patch === null) return fail('Неверные данные.');
  const r = await runTool(db, user.id, kind === 'work' ? 'add_work' : 'update_profile', patch);
  if (r.isError) return fail(r.content);
  revalidatePath('/', 'layout');
  const { data } = await db.from('profiles').select('slug').eq('id', user.id).single();
  return { ok: true, slug: data?.slug || null };
}

export async function setTheme(_, fd) {
  const { db, user, me } = await viewer();
  if (!user) redirect('/login');
  if (me.role !== 'dev') return fail('Дизайн выбирают только специалисты.');
  const theme = str(fd, 'theme', 20);
  if (!THEME_IDS.includes(theme)) return fail('Выберите один из дизайнов.');
  const { error } = await db.from('profiles').update({ theme }).eq('id', user.id);
  if (error) return fail('Не удалось сохранить дизайн.');
  revalidatePath('/', 'layout');
  return { ok: 'Дизайн сохранён. Откройте портфолио, чтобы посмотреть.' };
}
