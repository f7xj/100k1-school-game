export const ANSWER_POINTS = Object.freeze([25, 20, 15, 10, 5]);
export const MAX_ANSWER_COUNT = ANSWER_POINTS.length;
export const OTHER_ANSWER_POINTS = 1;

export function formatVoteCount(count) {
  const safeCount = Math.abs(Math.trunc(Number(count) || 0));
  const lastTwoDigits = safeCount % 100;
  const lastDigit = safeCount % 10;
  const noun = lastTwoDigits >= 11 && lastTwoDigits <= 14
    ? "голосов"
    : lastDigit === 1
      ? "голос"
      : lastDigit >= 2 && lastDigit <= 4
        ? "голоса"
        : "голосов";

  return `${safeCount} ${noun}`;
}

export function normalizeAnswer(answer) {
  if (typeof answer !== "string") return "";
  return answer
    .normalize("NFKC")
    .toLocaleLowerCase("ru-RU")
    .replace(/ё/g, "е")
    .replace(/[^\p{L}\p{N}]/gu, "");
}

function getEditDistance(left, right) {
  const leftChars = Array.from(left);
  const rightChars = Array.from(right);
  const distances = Array.from(
    { length: leftChars.length + 1 },
    () => Array(rightChars.length + 1).fill(0),
  );

  for (let row = 0; row <= leftChars.length; row += 1) distances[row][0] = row;
  for (let column = 0; column <= rightChars.length; column += 1) distances[0][column] = column;

  for (let row = 1; row <= leftChars.length; row += 1) {
    for (let column = 1; column <= rightChars.length; column += 1) {
      const substitutionCost = leftChars[row - 1] === rightChars[column - 1] ? 0 : 1;
      distances[row][column] = Math.min(
        distances[row - 1][column] + 1,
        distances[row][column - 1] + 1,
        distances[row - 1][column - 1] + substitutionCost,
      );

      if (
        row > 1
        && column > 1
        && leftChars[row - 1] === rightChars[column - 2]
        && leftChars[row - 2] === rightChars[column - 1]
      ) {
        distances[row][column] = Math.min(
          distances[row][column],
          distances[row - 2][column - 2] + 1,
        );
      }
    }
  }

  return distances[leftChars.length][rightChars.length];
}

function getAllowedTypos(answerLength) {
  if (answerLength < 4) return 0;
  return answerLength < 9 ? 1 : 2;
}

export function matchAnswerId(question, answer) {
  const normalizedAnswer = normalizeAnswer(answer);
  if (!normalizedAnswer) return null;

  const candidates = question.options.slice(0, MAX_ANSWER_COUNT).map((option) => ({
    id: option.id,
    answers: [option.text, ...(option.aliases ?? [])]
      .map(normalizeAnswer)
      .filter(Boolean),
  }));
  const exactMatches = new Set(
    candidates
      .filter((candidate) => candidate.answers.includes(normalizedAnswer))
      .map((candidate) => candidate.id),
  );

  if (exactMatches.size === 1) return [...exactMatches][0];
  if (exactMatches.size > 1) return null;

  let bestDistance = Infinity;
  const bestMatches = new Set();
  for (const candidate of candidates) {
    for (const candidateAnswer of candidate.answers) {
      const maxDistance = getAllowedTypos(candidateAnswer.length);
      if (!maxDistance) continue;

      const distance = getEditDistance(normalizedAnswer, candidateAnswer);
      if (distance > maxDistance) continue;

      if (distance < bestDistance) {
        bestDistance = distance;
        bestMatches.clear();
      }
      if (distance === bestDistance) bestMatches.add(candidate.id);
    }
  }

  return bestMatches.size === 1 ? [...bestMatches][0] : null;
}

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
  const playerResults = {};
  const otherAnswers = {};
  const otherAnswerGroups = new Map();

  for (const [uid, submittedAnswer] of Object.entries(answers)) {
    if (!players[uid]) continue;
    const answerId = matchAnswerId(question, submittedAnswer);
    const hasAnswer = typeof submittedAnswer === "string" && submittedAnswer.trim().length > 0;
    const points = answerId
      ? pointsByAnswer[answerId]
      : hasAnswer
        ? OTHER_ANSWER_POINTS
        : 0;
    playerResults[uid] = { matchedAnswerId: answerId, points };
    if (!answerId) {
      if (hasAnswer) {
        const normalizedAnswer = normalizeAnswer(submittedAnswer);
        const groupKey = normalizedAnswer || submittedAnswer.trim()
          .normalize("NFKC")
          .toLocaleLowerCase("ru-RU");
        let group = otherAnswerGroups.get(groupKey);
        if (!group) {
          group = { text: submittedAnswer.trim(), playerUids: {} };
          otherAnswerGroups.set(groupKey, group);
          otherAnswers[String(Object.keys(otherAnswers).length)] = group;
        }
        group.playerUids[uid] = true;
      }
      if (points > 0) {
        players[uid] = {
          ...players[uid],
          score: (Number(players[uid].score) || 0) + points,
        };
      }
      continue;
    }

    answerCounts[answerId] += 1;
    players[uid] = {
      ...players[uid],
      score: (Number(players[uid].score) || 0) + points,
    };
  }

  return {
    ...room,
    status: "REVEAL",
    players,
    playedQuestions: { ...(room.playedQuestions ?? {}), [question.id]: true },
    round: {
      ...room.round,
      awarded: true,
    },
    roundResults: {
      roundId: room.round.id,
      answerCounts,
      pointsByAnswer,
      playerResults,
      otherAnswers,
      otherAnswersRevealed: false,
    },
  };
}

export function revealOtherAnswers(room) {
  if (
    !room
    || room.status !== "REVEAL"
    || !room.roundResults
    || room.roundResults.otherAnswersRevealed
    || !Object.keys(room.roundResults.otherAnswers ?? {}).length
  ) {
    return null;
  }

  return {
    ...room,
    roundResults: {
      ...room.roundResults,
      otherAnswersRevealed: true,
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
