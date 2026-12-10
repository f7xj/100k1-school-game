import test from "node:test";
import assert from "node:assert/strict";
import {
  ANSWER_POINTS,
  beginRound,
  endGame,
  getPointsByAnswer,
  rankPlayers,
  revealRound,
  showLeaderboard,
} from "./gameLogic.js";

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

test("only the top five answers are scored and shown in round results", () => {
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

  assert.equal(revealed.players.player.score, 0);
  assert.equal(Object.hasOwn(revealed.roundResults.answerCounts, "answer-6"), false);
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
      1: { a: "popular", b: "rare", unknown: "middle", a2: "invalid" },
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
