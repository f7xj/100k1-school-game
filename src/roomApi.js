import { get, onValue, ref, runTransaction } from "firebase/database";
import { database } from "./firebase";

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
