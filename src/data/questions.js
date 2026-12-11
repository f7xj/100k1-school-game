export const QUESTIONS = [
  {
    id: "new-year-symbol",
    category: "Новый год",
    text: "Кто или что символизирует Новый год?",
    options: [
      { id: "ded-moroz", text: "Дед Мороз", aliases: ["Дедушка Мороз"] },
      { id: "fir-tree", text: "Ёлка", aliases: ["Ель", "Елка", "Ёлочка", "Елочка"] },
      { id: "mandarins", text: "Мандарины", aliases: ["Мандарин"] },
      { id: "olivier", text: "Оливье", aliases: ["Салат Оливье"] },
      { id: "champagne", text: "Шампанское", aliases: ["Шампанское вино"] },
    ],
  },
  {
    id: "new-year-smell",
    category: "Новый год",
    text: "Чем пахнет Новый год?",
    options: [
      { id: "mandarins", text: "Мандаринами", aliases: ["Мандарины", "Мандарин"] },
      { id: "fir-tree", text: "Ёлкой", aliases: ["Ёлка"] },
      { id: "celebration", text: "Праздником", aliases: ["Праздник"] },
      { id: "food", text: "Едой", aliases: ["Еда"] },
      { id: "snow", text: "Снегом", aliases: ["Снег"] },
    ],
  },
  {
    id: "new-year-costume",
    category: "Новый год",
    text: "Какой костюм самый популярный на Новый год?",
    options: [
      { id: "ded-moroz", text: "Дед Мороз", aliases: ["Дедушка Мороз"] },
      { id: "snowflake", text: "Снежинка" },
      { id: "snegurochka", text: "Снегурочка", aliases: ["Снегурка"] },
      { id: "princess", text: "Принцесса" },
      { id: "snowman", text: "Снеговик" },
    ],
  },
  {
    id: "before-new-year",
    category: "Новый год",
    text: "Что нужно сделать до Нового года?",
    options: [
      { id: "clean", text: "Убраться", aliases: ["Прибраться", "Уборка"] },
      { id: "cook", text: "Приготовить еду", aliases: ["Готовка"] },
      { id: "decorate-tree", text: "Нарядить ёлку", aliases: ["Украшение ёлки"] },
      { id: "make-wish", text: "Загадать желание", aliases: ["Желание", "Пожелание"] },
      { id: "buy-gifts", text: "Купить подарки", aliases: ["Подарки", "Покупка подарков"] },
    ],
  },
  {
    id: "why-not-celebrate",
    category: "Новый год",
    text: "Почему человек не отмечает Новый год?",
    options: [
      { id: "working", text: "Работает", aliases: ["Работа", "На работе"] },
      { id: "sick", text: "Болеет", aliases: ["Болезнь", "Болен"] },
      { id: "sleeping", text: "Спит", aliases: ["Сон", "Спать"] },
      { id: "does-not-want", text: "Не хочет", aliases: ["Лень", "Не хочется"] },
      { id: "no-one-to-celebrate-with", text: "Не с кем", aliases: ["Один", "Одиночество"] },
    ],
  },
  {
    id: "kids-new-year-parties",
    category: "Новый год",
    text: "Где проходят детские новогодние праздники?",
    options: [
      { id: "theater", text: "В театре", aliases: ["Театр"] },
      { id: "school", text: "В школе", aliases: ["Школа"] },
      { id: "kindergarten", text: "В садике", aliases: ["Садик", "Детский сад"] },
      { id: "kremlin", text: "В Кремле", aliases: ["Кремль"] },
      { id: "home", text: "Дома", aliases: ["Дом"] },
    ],
  },
  {
    id: "new-year-hopes",
    category: "Новый год",
    text: "Чего люди ждут в Новом году?",
    options: [
      { id: "changes", text: "Перемен", aliases: ["Перемены"] },
      { id: "money", text: "Денег", aliases: ["Деньги"] },
      { id: "miracle", text: "Чуда", aliases: ["Чудо"] },
      { id: "gifts", text: "Подарков", aliases: ["Подарки"] },
      { id: "happiness", text: "Счастья", aliases: ["Счастье"] },
    ],
  },
  {
    id: "singapore-new-year-missing",
    category: "Новый год",
    text: "Чего больше всего не хватает в Сингапуре на Новый год?",
    options: [
      {
        id: "family-friends",
        text: "Родных",
        aliases: ["Семья", "Родители", "Близкие", "Друзья", "Родные"],
      },
      { id: "snow", text: "Снега", aliases: ["Снег"] },
      { id: "cold", text: "Мороза", aliases: ["Холода", "Холод"] },
      { id: "new-year-mood", text: "Новогоднего настроения", aliases: ["Настроение"] },
      { id: "sparklers", text: "Бенгальских огней", aliases: ["Бенгальские огни"] },
    ],
  },
  {
    id: "singapore-russian-food",
    category: "Новый год",
    text: "Что русскоговорящий человек ищет в Сингапуре к Новому году?",
    options: [
      { id: "caviar", text: "Икра", aliases: ["Икорка"] },
      { id: "herring", text: "Селёдка", aliases: ["Селедка"] },
      { id: "sweets", text: "Конфеты", aliases: ["Сладости"] },
      { id: "black-bread", text: "Чёрный хлеб", aliases: ["Черный хлеб"] },
      {
        id: "sweet-gifts",
        text: "Сладкие подарки",
        aliases: ["Сладкие Подарки"],
      },
    ],
  },
  {
    id: "new-year-table",
    category: "Новый год",
    text: "Что обязательно должно быть на новогоднем столе?",
    options: [
      { id: "olivier", text: "Оливье", aliases: ["Салат Оливье"] },
      { id: "mandarins", text: "Мандарины", aliases: ["Мандарин"] },
      {
        id: "herring-under-fur-coat",
        text: "Селёдка под шубой",
        aliases: ["Селедка под шубой", "Шуба", "Селёдка", "Селедка"],
      },
      {
        id: "caviar-sandwiches",
        text: "Бутерброды с икрой",
        aliases: ["Бутерброд с икрой", "Икра", "Бутерброд", "Бутерброды"],
      },
      { id: "champagne", text: "Шампанское", aliases: ["Шампанское вино"] },
    ],
  },
  {
    id: "new-year-spoilers",
    category: "Новый год",
    text: "Что может испортить Новый год?",
    options: [
      { id: "quarrel", text: "Ссора", aliases: ["Конфликт", "Поссориться"] },
      {
        id: "no-gifts",
        text: "Отсутствие подарков",
        aliases: ["Нет подарков", "Нет подарка", "Без подарков"],
      },
      { id: "no-tree", text: "Нет ёлки", aliases: ["Нет елки"] },
      {
        id: "bad-mood",
        text: "Плохое настроение",
        aliases: ["Грусть", "Грустно", "Печально", "Печаль", "Плохое настроение"],
      },
      { id: "loneliness", text: "Одиночество", aliases: ["Один"] },
    ],
  },
  {
    id: "new-year-promises",
    category: "Новый год",
    text: "Что люди обещают себе с Нового года?",
    options: [
      {
        id: "lose-weight",
        text: "Похудеть",
        aliases: ["Сбросить вес", "Похудение"],
      },
      {
        id: "exercise",
        text: "Заняться спортом",
        aliases: ["Спорт", "Быть спортивным", "Тренировки", "Тренироваться"],
      },
      {
        id: "quit-smoking",
        text: "Бросить курить",
        aliases: ["Бросить вредные привычки", "Перестать курить"],
      },
      {
        id: "eat-healthy",
        text: "Начать правильно питаться",
        aliases: ["Хорошо кушать", "Правильное питание", "Здоровое питание", "Диета", "Здоровая еда"],
      },
      {
        id: "earn-more",
        text: "Больше зарабатывать",
        aliases: ["Зарплата", "Заработок", "Деньги", "Больше денег"],
      },
    ],
  },
  {
    id: "child-new-year-wishes",
    category: "Новый год",
    text: "Что ребёнок больше всего ждёт на Новый год?",
    options: [
      { id: "gifts", text: "Подарки", aliases: ["Подарок"] },
      { id: "ded-moroz", text: "Дед Мороз", aliases: ["Дедушка Мороз"] },
      { id: "sweets", text: "Сладости", aliases: ["Сладкое", "Конфеты"] },
      { id: "holidays", text: "Каникулы", aliases: ["Отпуск"] },
      { id: "fireworks", text: "Салюты", aliases: ["Фейерверки"] },
    ],
  },
  {
    id: "singapore-new-year-signs",
    category: "Новый год",
    text: "Что в Сингапуре напоминает о том, что скоро Новый год?",
    options: [
      {
        id: "orchard-road",
        text: "Украшенная Orchard Road",
        aliases: ["Orchard", "Орчард", "Орчард Роуд"],
      },
      {
        id: "shopping-centre-trees",
        text: "Ёлки в торговых центрах",
        aliases: ["Елки в торговых центрах", "Елка в торговом центре", "Ёлка в торговом центре"],
      },
      {
        id: "new-year-songs",
        text: "Новогодние песни в магазинах",
        aliases: ["Новогодние песни"],
      },
      { id: "buy-gifts", text: "Покупка подарков", aliases: ["Подарки", "Покупка подарка"] },
      {
        id: "uwc-russian-celebration",
        text: "Ёлка в UWC",
        aliases: [
          "Russian speaking New year celebration",
          "Russian-speaking New Year celebration",
          "Русский Новый год",
          "Русскоязычная новогодняя вечеринка",
        ],
      },
    ],
  },
];

export const QUESTION_CATEGORIES = [...new Set(QUESTIONS.map((question) => question.category))];

export function getQuestionById(questionId) {
  return QUESTIONS.find((question) => question.id === questionId) ?? null;
}

export function getQuestionsByCategory(category) {
  return QUESTIONS.filter((question) => question.category === category);
}
