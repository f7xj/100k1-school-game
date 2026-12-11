import test from "node:test";
import assert from "node:assert/strict";
import {
  ANSWER_POINTS,
  beginRound,
  endGame,
  formatVoteCount,
  getPointsByAnswer,
  matchAnswerId,
  rankPlayers,
  revealOtherAnswers,
  revealRound,
  showLeaderboard,
} from "./gameLogic.js";
import { QUESTIONS } from "./data/questions.js";

const question = {
  id: "sample",
  options: [
    { id: "popular", text: "Популярный" },
    { id: "middle", text: "Средний" },
    { id: "rare", text: "Редкий" },
  ],
};

test("all questions use the shared rank points and reverse scoring flips them", () => {
  assert.deepEqual(getPointsByAnswer(question), {
    popular: 25,
    middle: 20,
    rare: 15,
  });
  assert.deepEqual(getPointsByAnswer(question, true), {
    popular: 15,
    middle: 20,
    rare: 25,
  });
});

test("only the top five answers match the ranked list and other answers earn one point", () => {
  const longQuestion = {
    id: "long-list",
    options: Array.from({ length: 6 }, (_, index) => ({
      id: `answer-${index + 1}`,
      text: `Answer ${index + 1}`,
    })),
  };
  const pointsByAnswer = getPointsByAnswer(longQuestion);

  assert.deepEqual(Object.values(pointsByAnswer), ANSWER_POINTS);
  assert.equal(Object.hasOwn(pointsByAnswer, "answer-6"), false);

  const revealed = revealRound({
    status: "QUESTION",
    players: { player: { uid: "player", nickname: "Игрок", score: 0 } },
    round: { id: "1", questionId: longQuestion.id, reverseScoring: false, awarded: false },
    answers: { 1: { player: "answer-6" } },
  }, longQuestion);

  assert.equal(revealed.players.player.score, 1);
  assert.equal(Object.hasOwn(revealed.roundResults.answerCounts, "answer-6"), false);
  assert.deepEqual(revealed.roundResults.otherAnswers, {
    0: { text: "answer-6", playerUids: { player: true } },
  });
});

test("unmatched answers earn one point and are grouped by normalized text", () => {
  const revealed = revealRound({
    status: "QUESTION",
    players: {
      a: { uid: "a", nickname: "Аня", score: 2 },
      b: { uid: "b", nickname: "Борис", score: 0 },
      c: { uid: "c", nickname: "Саша", score: 0 },
    },
    round: { id: "1", questionId: question.id, reverseScoring: false, awarded: false },
    answers: {
      1: {
        a: "Снегопад",
        b: " СНЕГОПАД! ",
        c: "   ",
      },
    },
  }, question);

  assert.equal(revealed.players.a.score, 3);
  assert.equal(revealed.players.b.score, 1);
  assert.equal(revealed.players.c.score, 0);
  assert.deepEqual(revealed.roundResults.playerResults, {
    a: { matchedAnswerId: null, points: 1 },
    b: { matchedAnswerId: null, points: 1 },
    c: { matchedAnswerId: null, points: 0 },
  });
  assert.deepEqual(revealed.roundResults.otherAnswers, {
    0: { text: "Снегопад", playerUids: { a: true, b: true } },
  });
  assert.equal(revealed.roundResults.otherAnswersRevealed, false);
});

test("other answers are revealed only during the reveal phase", () => {
  const room = {
    status: "REVEAL",
    roundResults: {
      otherAnswers: { 0: { text: "Ответ", playerUids: { a: true } } },
      otherAnswersRevealed: false,
    },
  };

  assert.equal(revealOtherAnswers({ ...room, status: "QUESTION" }), null);
  assert.equal(revealOtherAnswers({ ...room, roundResults: { otherAnswers: {} } }), null);
  const revealed = revealOtherAnswers(room);
  assert.equal(revealed.roundResults.otherAnswersRevealed, true);
  assert.equal(revealOtherAnswers(revealed), null);
});

test("vote counts use the correct Russian plural forms", () => {
  assert.equal(formatVoteCount(0), "0 голосов");
  assert.equal(formatVoteCount(1), "1 голос");
  assert.equal(formatVoteCount(2), "2 голоса");
  assert.equal(formatVoteCount(4), "4 голоса");
  assert.equal(formatVoteCount(5), "5 голосов");
  assert.equal(formatVoteCount(11), "11 голосов");
  assert.equal(formatVoteCount(14), "14 голосов");
  assert.equal(formatVoteCount(21), "21 голос");
  assert.equal(formatVoteCount(22), "22 голоса");
});

test("free-text matching ignores formatting and accepts small typos", () => {
  const matchingQuestion = {
    options: [
      { id: "tree", text: "Ёлка" },
      { id: "santa", text: "Дед Мороз" },
      { id: "party", text: "Праздником" },
    ],
  };

  assert.equal(matchAnswerId(matchingQuestion, "  ЕЛКА. "), "tree");
  assert.equal(matchAnswerId(matchingQuestion, "ДЕД   МОРОЗ!"), "santa");
  assert.equal(matchAnswerId(matchingQuestion, "Дед Мароз"), "santa");
  assert.equal(matchAnswerId(matchingQuestion, "Праздникомм"), "party");
});

test("free-text matching rejects ambiguous guesses and typos in short answers", () => {
  const ambiguousQuestion = {
    options: [
      { id: "papa", text: "Папа" },
      { id: "lapa", text: "Лапа" },
      { id: "home", text: "Дом" },
    ],
  };

  assert.equal(matchAnswerId(ambiguousQuestion, "Рапа"), null);
  assert.equal(matchAnswerId(ambiguousQuestion, "Дон"), null);
});

test("all configured answers match their own question option", () => {
  for (const configuredQuestion of QUESTIONS) {
    for (const option of configuredQuestion.options) {
      for (const acceptedAnswer of [option.text, ...(option.aliases ?? [])]) {
        assert.equal(
          matchAnswerId(configuredQuestion, acceptedAnswer),
          option.id,
          `${configuredQuestion.id}: ${acceptedAnswer}`,
        );
      }
    }
  }
});

test("configured answer aliases accept short concepts and related words", () => {
  const promisesQuestion = QUESTIONS.find(
    (configuredQuestion) => configuredQuestion.id === "new-year-promises",
  );

  assert.equal(matchAnswerId(promisesQuestion, "спорт"), "exercise");
  assert.equal(matchAnswerId(promisesQuestion, "тренировки"), "exercise");
  assert.equal(matchAnswerId(promisesQuestion, "перестать курить"), "quit-smoking");
  assert.equal(matchAnswerId(promisesQuestion, "курить"), null);
  assert.equal(matchAnswerId(promisesQuestion, "правильное питание"), "eat-healthy");
  assert.equal(matchAnswerId(promisesQuestion, "зарплата"), "earn-more");
  assert.equal(matchAnswerId(promisesQuestion, "сигареты"), null);
  assert.equal(matchAnswerId(promisesQuestion, "деньги"), "earn-more");

  const symbolQuestion = QUESTIONS.find(
    (configuredQuestion) => configuredQuestion.id === "new-year-symbol",
  );
  assert.equal(matchAnswerId(symbolQuestion, "елка"), "fir-tree");
  assert.equal(matchAnswerId(symbolQuestion, "салат"), null);

  const tableQuestion = QUESTIONS.find(
    (configuredQuestion) => configuredQuestion.id === "new-year-table",
  );
  assert.equal(matchAnswerId(tableQuestion, "салат"), null);

  const beforeQuestion = QUESTIONS.find(
    (configuredQuestion) => configuredQuestion.id === "before-new-year",
  );
  assert.equal(matchAnswerId(beforeQuestion, "уборка"), "clean");
  assert.equal(matchAnswerId(beforeQuestion, "подарки"), "buy-gifts");
  assert.equal(matchAnswerId(beforeQuestion, "готовить"), null);
  assert.equal(matchAnswerId(beforeQuestion, "еда"), null);

  const spoilersQuestion = QUESTIONS.find(
    (configuredQuestion) => configuredQuestion.id === "new-year-spoilers",
  );
  assert.equal(matchAnswerId(spoilersQuestion, "конфликт"), "quarrel");
  assert.equal(matchAnswerId(spoilersQuestion, "один"), "loneliness");
  assert.equal(matchAnswerId(spoilersQuestion, "подарки"), null);
  assert.equal(matchAnswerId(spoilersQuestion, "ёлка"), null);
  assert.equal(matchAnswerId(spoilersQuestion, "настроение"), null);
});

test("round reveal awards each valid answer once and records room distribution", () => {
  const room = {
    status: "QUESTION",
    players: {
      a: { uid: "a", nickname: "Аня", score: 2 },
      b: { uid: "b", nickname: "Борис", score: 0 },
    },
    round: { id: "1", questionId: "sample", reverseScoring: true, awarded: false },
    answers: {
      1: {
        a: "  ПОПУЛЯРНЫЙ!!! ",
        b: "Редкии",
        unknown: "Средний",
        a2: "invalid",
      },
    },
  };

  const revealed = revealRound(room, question);
  assert.equal(revealed.status, "REVEAL");
  assert.deepEqual(revealed.roundResults.answerCounts, {
    popular: 1,
    middle: 0,
    rare: 1,
  });
  assert.equal(revealed.players.a.score, 17);
  assert.equal(revealed.players.b.score, 25);
  assert.deepEqual(revealed.roundResults.playerResults, {
    a: { matchedAnswerId: "popular", points: 15 },
    b: { matchedAnswerId: "rare", points: 25 },
  });
  assert.equal(revealed.playedQuestions.sample, true);
  assert.equal(revealRound(revealed, question), null);
});

test("game transitions reject invalid states and rank by score", () => {
  assert.equal(beginRound({ status: "QUESTION" }, question), null);
  assert.equal(showLeaderboard({ status: "QUESTION" }), null);
  assert.equal(endGame({ status: "ENDED" }), null);
  assert.deepEqual(rankPlayers({
    b: { uid: "b", nickname: "Борис", score: 8 },
    a: { uid: "a", nickname: "Аня", score: 8 },
    c: { uid: "c", nickname: "Саша", score: 2 },
  }).map((player) => player.uid), ["a", "b", "c"]);
});

test("valid room transitions preserve round order and finish the game", () => {
  const firstRound = beginRound({ status: "LOBBY" }, question, false);
  assert.equal(firstRound.status, "QUESTION");
  assert.equal(firstRound.round.id, "1");
  assert.equal(firstRound.round.awarded, false);

  const revealed = revealRound({
    ...firstRound,
    players: {},
    answers: {},
  }, question);
  const leaderboard = showLeaderboard(revealed);
  const secondRound = beginRound(leaderboard, question, true);

  assert.equal(leaderboard.status, "LEADERBOARD");
  assert.equal(secondRound.round.id, "2");
  assert.equal(secondRound.round.reverseScoring, true);
  assert.equal(endGame(secondRound).status, "ENDED");
});
