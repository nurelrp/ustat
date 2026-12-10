import 'server-only';
import { PROFILES } from './profiles';

// Slugs that registered developers cannot take: built-in portfolios and site sections.
export const RESERVED = new Set([...PROFILES.map(p => p.slug), 'admin', 'cabinet', 'login', 'signup', 'requests', 'ustat', 'api']);

export const STATUS = {
  open: 'Открыта',
  in_work: 'В работе',
  done: 'Завершена',
  cancelled: 'Отменена',
};

export const isActive = p => p?.role === 'dev' && p.paid_until && new Date(p.paid_until) > new Date();

export const fmtDate = d =>
  new Date(d).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', timeZone: 'Asia/Bishkek' });

export const daysLeft = d => Math.max(0, Math.round((new Date(d) - Date.now()) / 86400000));

// A database profile in the same shape the portfolio page uses for the built-in ones.
export function toPortfolio(p, works = []) {
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    title: p.title || 'Веб-разработчик',
    photo: p.photo_url,
    remote: p.remote,
    experience: p.experience,
    languages: p.languages,
    about: p.about,
    price: p.price_from != null ? { from: p.price_from, to: p.price_to ?? p.price_from, currency: 'сом', note: '' } : null,
    services: (p.services || []).map(s => ({ icon: '✦', title: s.title, text: s.text })),
    priceFactors: [],
    skills: p.skills,
    works: works.map(w => ({
      id: w.id, title: w.title, kind: '', text: w.text, url: w.url,
      images: w.image_url ? [w.image_url] : [], tags: w.tags,
    })),
    steps: [],
    contacts: { telegram: p.telegram },
  };
}

// A developer appears in the catalog once the profile is filled in and the trial or subscription runs.
export const isListed = p => isActive(p) && p.slug && p.name && p.title;

export async function catalog(db) {
  const { data } = await db
    .from('profiles')
    .select('*')
    .eq('role', 'dev')
    .gt('paid_until', new Date().toISOString())
    .not('slug', 'is', null)
    .order('created_at');
  const fromDb = (data || []).filter(isListed).map(p => toPortfolio(p));
  const taken = new Set(fromDb.map(p => p.slug));
  return [...PROFILES.filter(p => !taken.has(p.slug)), ...fromDb];
}

export async function portfolio(db, slug) {
  const { data: p } = await db.from('profiles').select('*').eq('slug', slug).eq('role', 'dev').maybeSingle();
  if (p && isActive(p)) {
    const { data: works } = await db.from('works').select('*').eq('owner', p.id).order('created_at');
    return toPortfolio(p, works || []);
  }
  return PROFILES.find(x => x.slug === slug) || null;
}
