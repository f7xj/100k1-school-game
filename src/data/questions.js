export const QUESTIONS = [
  {
    id: "new-year-symbol",
    category: "Новый год",
    text: "Кто или что символизирует Новый год?",
    options: [
      { id: "ded-moroz", text: "Дед Мороз" },
      { id: "fir-tree", text: "Ёлка" },
      { id: "mandarins", text: "Мандарины" },
      { id: "olivier", text: "Оливье" },
      { id: "champagne", text: "Шампанское" },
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
      { id: "ded-moroz", text: "Дед Мороз" },
      { id: "snowflake", text: "Снежинка" },
      { id: "snegurochka", text: "Снегурочка" },
      { id: "princess", text: "Принцесса" },
      { id: "snowman", text: "Снеговик" },
    ],
  },
  {
    id: "before-new-year",
    category: "Новый год",
    text: "Что нужно сделать до Нового года?",
    options: [
      { id: "clean", text: "Убраться" },
      { id: "cook", text: "Приготовить еду" },
      { id: "decorate-tree", text: "Нарядить ёлку" },
      { id: "make-wish", text: "Загадать желание" },
      { id: "buy-gifts", text: "Купить подарки" },
    ],
  },
  {
    id: "why-not-celebrate",
    category: "Новый год",
    text: "Почему человек не отмечает Новый год?",
    options: [
      { id: "working", text: "Работает" },
      { id: "sick", text: "Болеет" },
      { id: "sleeping", text: "Спит" },
      { id: "does-not-want", text: "Не хочет" },
      { id: "no-one-to-celebrate-with", text: "Не с кем" },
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
];

export const QUESTION_CATEGORIES = [...new Set(QUESTIONS.map((question) => question.category))];

export function getQuestionById(questionId) {
  return QUESTIONS.find((question) => question.id === questionId) ?? null;
}

export function getQuestionsByCategory(category) {
  return QUESTIONS.filter((question) => question.category === category);
}
