// Contact links a developer can show: Telegram and Instagram usernames.

// Accepts "@name", "name" or a full profile link and returns the bare username.
export const cleanTelegram = v => String(v || '').trim().replace(/^@/, '').replace(/^(https?:\/\/)?(www\.)?t\.me\//i, '').replace(/\/+$/, '');
export const cleanInstagram = v => String(v || '').trim().replace(/^@/, '').replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, '').replace(/[/?].*$/, '');

export const TG_RE = /^[A-Za-z0-9_]{4,32}$/;
export const IG_RE = /^[A-Za-z0-9._]{1,30}$/;

export const tgUrl = name => `https://t.me/${name}`;
export const igUrl = name => `https://instagram.com/${name}`;
