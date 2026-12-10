export const ANSWER_POINTS = Object.freeze([25, 20, 15, 10, 5]);
export const MAX_ANSWER_COUNT = ANSWER_POINTS.length;

export function getPointsByAnswer(question, reverseScoring = false) {
  const options = question.options.slice(0, MAX_ANSWER_COUNT);
  const points = ANSWER_POINTS.slice(0, options.length);

  return Object.fromEntries(
    options.map((option, index) => {
      const pointsIndex = reverseScoring ? options.length - index - 1 : index;
      return [option.id, points[pointsIndex]];
    }),
  );
}

export function beginRound(room, question, reverseScoring = false) {
  if (!room || !["LOBBY", "LEADERBOARD"].includes(room.status)) return null;

  const nextRoundId = String((Number(room.round?.id) || 0) + 1);
  return {
    ...room,
    status: "QUESTION",
    round: {
      id: nextRoundId,
      questionId: question.id,
      reverseScoring,
      awarded: false,
      startedAt: Date.now(),
    },
  };
}

export function revealRound(room, question) {
  if (
    !room
    || room.status !== "QUESTION"
    || !room.round
    || room.round.awarded
    || room.round.questionId !== question.id
  ) {
    return null;
  }

  const pointsByAnswer = getPointsByAnswer(question, room.round.reverseScoring);
  const options = question.options.slice(0, MAX_ANSWER_COUNT);
  const answers = room.answers?.[room.round.id] ?? {};
  const answerCounts = Object.fromEntries(options.map((option) => [option.id, 0]));
  const players = { ...(room.players ?? {}) };

  for (const [uid, answerId] of Object.entries(answers)) {
    if (!players[uid] || !Object.hasOwn(pointsByAnswer, answerId)) continue;
    answerCounts[answerId] += 1;
    players[uid] = {
      ...players[uid],
      score: (Number(players[uid].score) || 0) + pointsByAnswer[answerId],
    };
  }

  return {
    ...room,
    status: "REVEAL",
    players,
    round: {
      ...room.round,
      awarded: true,
    },
    roundResults: {
      roundId: room.round.id,
      answerCounts,
      pointsByAnswer,
    },
  };
}

export function showLeaderboard(room) {
  if (!room || room.status !== "REVEAL") return null;
  return { ...room, status: "LEADERBOARD" };
}

export function endGame(room) {
  if (!room || room.status === "ENDED") return null;
  return { ...room, status: "ENDED", endedAt: Date.now() };
}

export function rankPlayers(players) {
  return Object.values(players ?? {}).sort((left, right) => (
    (Number(right.score) || 0) - (Number(left.score) || 0)
    || String(left.nickname).localeCompare(String(right.nickname), "ru")
  ));
}
