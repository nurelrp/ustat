/* Specialist profiles. For now they live here; once Supabase is connected they move to the database
   and every specialist edits their own profile from their account. */
export const PROFILES = [
  {
    slug: 'nurelveb',
    theme: 'noir', // one of lib/themes.js
    name: 'Nurelveb',
    title: 'Веб-разработчик',
    photo: '/img/nurelveb.jpg',
    remote: true,
    experience: '1 год',
    languages: ['Русский'],
    about:
      'Создаю сайты под задачи заказчика: от простой страницы-визитки до сайта с несколькими разделами и данными из внешних сервисов. Сайт будет удобно смотреть и на компьютере, и на телефоне. Публикую его в интернете и вношу правки после запуска.',
    price: { from: 1000, to: 15000, currency: 'сом', note: 'Итоговая цена зависит от сложности сайта. Обсуждаем задачу, и я называю точную стоимость до начала работы.' },
    services: [
      { icon: '🪪', title: 'Сайт-визитка или лендинг', text: 'Одна страница о вас или вашем бизнесе: услуги, цены, фото, контакты и кнопка связи.' },
      { icon: '🗂', title: 'Многостраничный сайт', text: 'Несколько разделов с меню, адаптация под телефоны, понятная структура для посетителей.' },
      { icon: '📡', title: 'Сайт с данными', text: 'Подключение внешних данных через API и автоматическое обновление, как в проекте «Гол-Таблица».' },
    ],
    priceFactors: ['Количество страниц и разделов', 'Сложность дизайна и анимаций', 'Подключение данных, форм, регистрации', 'Сроки'],
    skills: ['HTML', 'CSS', 'JavaScript', 'React', 'Next.js', 'Работа с API', 'Git и GitHub', 'Vercel'],
    works: [
      {
        title: 'Гол-Таблица',
        kind: 'Футбольный сайт',
        text: 'Новости, результаты матчей и турнирные таблицы топ-5 лиг Европы и Лиги чемпионов с настоящими данными и эмблемами клубов. У каждого матча своя страница со счётом, формой команд и личными встречами. Фон — анимированный ночной стадион.',
        images: ['/img/work-gol-tablica.jpg', '/img/work-gol-tablica-match.jpg'],
        url: 'https://football-app-blush-eight.vercel.app',
        tags: ['Next.js', 'React', 'API', 'Canvas-анимация', 'Vercel'],
      },
      {
        title: 'Ustat',
        kind: 'Платформа с аккаунтами',
        text: 'Площадка, где веб-разработчики размещают портфолио, а заказчики их находят. Регистрация заказчиков и специалистов, личный кабинет, каталог с поиском и фильтрами, заявки с откликами и перепиской, отзывы с рейтингом, подписка. ИИ-помощник расспрашивает специалиста и сам собирает его портфолио.',
        images: ['/img/work-ustat.jpg', '/img/work-ustat-portfolio.jpg'],
        url: 'https://ustat-eight.vercel.app',
        tags: ['Next.js', 'React', 'Supabase', 'База данных', 'Claude API', 'Vercel'],
      },
      {
        title: 'Сумма',
        kind: 'Браузерная игра-головоломка',
        text: 'Головоломка с цифрами: проводишь пальцем по соседним плиткам, чтобы цепочка дала ровно нужное число. 6 глав и 60 уровней со своими механиками — лёд, камни, кристаллы, бомбы, сумма, произведение и кратность. Сложность каждого уровня подобрана ботом, который сыграл его много раз. Работает на телефоне и компьютере, прогресс сохраняется.',
        images: ['/img/work-summa.jpg', '/img/work-summa-map.jpg'],
        url: 'https://summa-ten.vercel.app',
        tags: ['JavaScript', 'HTML', 'CSS', 'Анимации', 'Web Audio', 'Vercel'],
      },
    ],
    steps: [
      { title: 'Обсуждаем задачу', text: 'Пишете в Telegram или Instagram, что нужно. Уточняю детали и называю цену и сроки.' },
      { title: 'Делаю сайт', text: 'Показываю промежуточный результат, чтобы вы видели, как идёт работа.' },
      { title: 'Публикую', text: 'Выкладываю сайт в интернет и даю ссылку, которую можно отправлять клиентам.' },
      { title: 'Вношу правки', text: 'Дорабатываю мелочи после запуска, чтобы всё было как вы хотели.' },
    ],
    contacts: {
      telegram: 'nurelveb', // usernames without @
      instagram: 'nurelveb_',
    },
  },
];

export const getProfile = slug => PROFILES.find(p => p.slug === slug) || null;
export const fmtMoney = n => n.toLocaleString('ru-RU').replace(/ /g, ' ');
