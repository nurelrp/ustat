// The ten portfolio designs a specialist can choose from. The look itself lives in globals.css (.pf.t-<id>).
export const THEMES = [
  { id: 'noir', name: 'Ночь', text: 'Тёмный журнальный стиль, салатовый и розовый' },
  { id: 'paper', name: 'Газета', text: 'Светлая бумага, строгий шрифт с засечками, красный акцент' },
  { id: 'neon', name: 'Неон', text: 'Ночной синий, светящиеся бирюзовый и розовый' },
  { id: 'sunset', name: 'Закат', text: 'Тёплый градиент неба, круглое фото' },
  { id: 'mint', name: 'Мята', text: 'Свежий белый с зелёным, дружелюбный и простой' },
  { id: 'swiss', name: 'Минимал', text: 'Белый, чёрные линии, заглавные буквы, без лишнего' },
  { id: 'ocean', name: 'Океан', text: 'Глубокий синий, бирюза и песок' },
  { id: 'candy', name: 'Конфета', text: 'Пастельный сиреневый и розовый, мягкие формы' },
  { id: 'forest', name: 'Лес', text: 'Тёмно-зелёный с золотом, классический шрифт' },
  { id: 'terminal', name: 'Терминал', text: 'Чёрная консоль и зелёный моноширинный шрифт' },
];

export const THEME_IDS = THEMES.map(t => t.id);
export const themeOf = id => (THEME_IDS.includes(id) ? id : 'noir');
