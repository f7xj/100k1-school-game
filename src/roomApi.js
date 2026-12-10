import { get, onValue, ref, runTransaction } from "firebase/database";
import { database } from "./firebase";
import {
  beginRound,
  endGame,
  revealOtherAnswers,
  revealRound,
  showLeaderboard,
} from "./gameLogic";

function requireDatabase() {
  if (!database) {
    throw new Error("Firebase is not configured. Add your Firebase web app settings to .env.local.");
  }
  return database;
}

function makePin() {
  return String(Math.floor(1000 + Math.random() * 9000));
}

export async function createRoom(ownerUid) {
  const db = requireDatabase();

  for (let attempt = 0; attempt < 8; attempt += 1) {
    const pin = makePin();
    const roomRef = ref(db, `rooms/${pin}`);
    const result = await runTransaction(
      roomRef,
      (currentRoom) => currentRoom === null
        ? {
            ownerUid,
            status: "LOBBY",
            createdAt: Date.now(),
            players: {},
            answers: {},
            playedQuestions: {},
          }
        : undefined,
      { applyLocally: false },
    );

    if (result.committed) return pin;
  }

  throw new Error("Could not reserve a room PIN. Please try again.");
}

export function subscribeToRoom(pin, onRoom, onError) {
  return onValue(ref(requireDatabase(), `rooms/${pin}`), (snapshot) => {
    onRoom(snapshot.exists() ? snapshot.val() : null);
  }, onError);
}

export async function getPlayer(pin, uid) {
  const snapshot = await get(ref(requireDatabase(), `rooms/${pin}/players/${uid}`));
  return snapshot.exists() ? snapshot.val() : null;
}

export async function createPlayer(pin, uid, profile) {
  const db = requireDatabase();
  const playerRef = ref(db, `rooms/${pin}/players/${uid}`);
  const result = await runTransaction(
    playerRef,
    (currentPlayer) => currentPlayer === null
      ? {
          uid,
          nickname: profile.nickname,
          avatar: profile.avatar,
          score: 0,
          joinedAt: Date.now(),
        }
      : undefined,
    { applyLocally: false },
  );

  if (!result.committed) return result.snapshot.val();
  return result.snapshot.val();
}

async function updateRoom(pin, update) {
  const db = requireDatabase();
  const roomRef = ref(db, `rooms/${pin}`);
  const result = await runTransaction(roomRef, (currentRoom) => (
    currentRoom ? update(currentRoom) : undefined
  ), { applyLocally: false });

  if (!result.snapshot.exists()) throw new Error("Комната больше не существует.");
  return result.snapshot.val();
}

export function startRound(pin, question, reverseScoring) {
  return updateRoom(pin, (room) => beginRound(room, question, reverseScoring));
}

export function revealCurrentRound(pin, question) {
  return updateRoom(pin, (room) => revealRound(room, question));
}

export function revealRoomOtherAnswers(pin) {
  return updateRoom(pin, revealOtherAnswers);
}

export function showRoomLeaderboard(pin) {
  return updateRoom(pin, showLeaderboard);
}

export function endRoom(pin) {
  return updateRoom(pin, endGame);
}

export async function submitAnswer(pin, roundId, uid, answerText) {
  const db = requireDatabase();
  const answerRef = ref(db, `rooms/${pin}/answers/${roundId}/${uid}`);
  const result = await runTransaction(
    answerRef,
    (currentAnswer) => currentAnswer === null ? answerText : undefined,
    { applyLocally: false },
  );

  if (!result.committed && result.snapshot.val() !== answerText) {
    throw new Error("Ответ уже отправлен и заблокирован.");
  }
  return result.snapshot.val();
}
