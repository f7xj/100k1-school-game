import { useEffect, useMemo, useState } from "react";
import { Link, Navigate, Route, Routes, useSearchParams } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { getOrCreateAnonymousUser, isFirebaseConfigured } from "./firebase";
import { createPlayer, createRoom, getPlayer, subscribeToRoom } from "./roomApi";

const AVATARS = ["🦊", "🐸", "🦄", "🐙", "🦖", "🐼", "🦥", "🐝", "🦩", "🐧"];

function PageFrame({ children, compact = false }) {
  return (
    <main className={`min-h-screen bg-ink px-5 py-8 text-white sm:px-8 ${compact ? "flex items-center" : ""}`}>
      <div className={`mx-auto w-full ${compact ? "max-w-xl" : "max-w-6xl"}`}>{children}</div>
    </main>
  );
}

function Brand({ subtitle }) {
  return (
    <header className="mb-10">
      <Link to="/" className="text-sm font-bold uppercase tracking-[0.3em] text-accent">Игра для всех</Link>
      {subtitle && <p className="mt-2 text-sm text-muted">{subtitle}</p>}
    </header>
  );
}

function SetupNotice() {
  return (
    <div role="status" className="mt-8 rounded-2xl border border-amber-300/30 bg-amber-300/10 p-5 text-amber-100">
      <h2 className="font-bold">Нужно настроить Firebase</h2>
      <p className="mt-2 text-sm leading-6 text-amber-100/80">
        Скопируйте <code className="rounded bg-black/30 px-1.5 py-0.5">.env.example</code> в <code className="rounded bg-black/30 px-1.5 py-0.5">.env.local</code>,
        добавьте настройки веб-приложения Firebase и перезапустите сервер разработки.
      </p>
    </div>
  );
}

function ErrorNotice({ children }) {
  return children ? (
    <p role="alert" className="mt-4 rounded-xl border border-rose-300/30 bg-rose-300/10 px-4 py-3 text-sm text-rose-100">
      {children}
    </p>
  ) : null;
}

function HomePage() {
  return (
    <PageFrame compact>
      <section className="w-full">
        <Brand subtitle="Живая игра на большом экране и телефонах." />
        <div className="max-w-3xl">
          <p className="mb-4 text-xs font-bold uppercase tracking-[0.25em] text-accent">Играем вместе</p>
          <h1 className="font-display text-5xl font-black leading-[1.05] sm:text-7xl">
            Весёлые вопросы.<br />Яркие эмоции!
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-8 text-muted">
            Ведущий показывает игру на экране, а остальные подключаются с телефонов.
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link to="/host" className="rounded-xl bg-accent px-6 py-3.5 font-bold text-ink transition hover:bg-white">Создать комнату</Link>
            <Link to="/play" className="rounded-xl border border-white/15 px-6 py-3.5 font-bold transition hover:border-accent hover:text-accent">Войти по коду</Link>
          </div>
          {!isFirebaseConfigured && <SetupNotice />}
        </div>
      </section>
    </PageFrame>
  );
}

function HostPage() {
  const [user, setUser] = useState(null);
  const [pin, setPin] = useState("");
  const [room, setRoom] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isFirebaseConfigured) return undefined;
    let active = true;
    getOrCreateAnonymousUser()
      .then((signedInUser) => {
        if (active) setUser(signedInUser);
      })
      .catch((cause) => {
        if (active) {
          console.error("Не удалось войти ведущим.", cause);
          setError("Не удалось подключиться к игре. Проверьте интернет и обновите страницу.");
        }
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!pin) return undefined;
    return subscribeToRoom(pin, setRoom, (cause) => {
      console.error("Не удалось загрузить комнату ведущего.", cause);
      setError("Не удалось загрузить комнату. Проверьте подключение.");
    });
  }, [pin]);

  async function handleCreateRoom() {
    if (!user || busy) return;
    setBusy(true);
    setError("");
    try {
      const newPin = await createRoom(user.uid);
      setPin(newPin);
    } catch (cause) {
      console.error("Не удалось создать комнату.", cause);
      setError("Не удалось создать комнату. Проверьте подключение и попробуйте ещё раз.");
    } finally {
      setBusy(false);
    }
  }

  const joinUrl = pin
    ? `${window.location.origin}${window.location.pathname}#/play?pin=${pin}`
    : "";
  const players = Object.values(room?.players ?? {});

  return (
    <PageFrame>
      <Brand subtitle="Экран ведущего · выведите его на проектор" />
      <div className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
        <section className="rounded-3xl border border-white/10 bg-panel p-6 sm:p-9">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-accent">Лобби ведущего</p>
          {pin ? (
            <>
              <h1 className="mt-5 text-3xl font-black sm:text-5xl">Комната готова</h1>
              <div className="my-8 flex flex-wrap items-center gap-6">
                <div>
                  <p className="text-sm text-muted">Код комнаты</p>
                  <p className="mt-1 font-mono text-6xl font-black tracking-[0.16em] text-accent">{pin}</p>
                </div>
                <div className="rounded-2xl bg-white p-3">
                  <QRCodeSVG value={joinUrl} size={120} title="QR-код для входа в комнату" />
                </div>
              </div>
              <p className="break-all text-sm text-muted">{joinUrl}</p>
              <div className="mt-9 border-t border-white/10 pt-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold">Игроки в комнате</h2>
                  <span className="rounded-full bg-white/10 px-3 py-1 text-sm font-bold">{players.length}</span>
                </div>
                {players.length ? (
                  <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                    {players.map((player) => (
                      <li key={player.uid} className="flex items-center gap-3 rounded-xl bg-black/20 px-4 py-3">
                        <span className="text-2xl" aria-hidden="true">{player.avatar}</span>
                        <span className="font-semibold">{player.nickname}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-4 text-sm text-muted">Пока никто не подключился. Покажите QR-код игрокам…</p>
                )}
              </div>
            </>
          ) : (
            <>
              <h1 className="mt-5 max-w-xl text-3xl font-black sm:text-5xl">Создайте комнату и пригласите всех играть.</h1>
              <p className="mt-4 max-w-lg leading-7 text-muted">Покажите QR-код, чтобы гости могли подключиться с телефонов.</p>
              <button
                type="button"
                onClick={handleCreateRoom}
                disabled={!user || busy || !isFirebaseConfigured}
                className="mt-8 rounded-xl bg-accent px-6 py-3.5 font-bold text-ink transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busy ? "Создаём комнату…" : "Создать комнату"}
              </button>
              {!isFirebaseConfigured && <SetupNotice />}
            </>
          )}
          <ErrorNotice>{error}</ErrorNotice>
        </section>
        <aside className="rounded-3xl border border-white/10 bg-panel p-6 sm:p-8">
          <h2 className="text-xl font-bold">Как начать</h2>
          <ol className="mt-5 space-y-4 text-sm leading-6 text-muted">
            <li><span className="mr-3 font-black text-accent">01</span>Создайте игровую комнату.</li>
            <li><span className="mr-3 font-black text-accent">02</span>Покажите код и QR-код на экране.</li>
            <li><span className="mr-3 font-black text-accent">03</span>Игроки подключатся с телефонов.</li>
          </ol>
          <Link to="/play" className="mt-8 inline-block text-sm font-bold text-accent hover:text-white">Уже есть код? Подключиться →</Link>
        </aside>
      </div>
    </PageFrame>
  );
}

function PlayerPage() {
  const [searchParams] = useSearchParams();
  const [pinInput, setPinInput] = useState(searchParams.get("pin") ?? "");
  const pin = useMemo(() => pinInput.trim(), [pinInput]);
  const [user, setUser] = useState(null);
  const [player, setPlayer] = useState(null);
  const [room, setRoom] = useState(null);
  const [nickname, setNickname] = useState("");
  const [avatar, setAvatar] = useState(AVATARS[0]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isFirebaseConfigured) return undefined;
    let active = true;
    getOrCreateAnonymousUser()
      .then((signedInUser) => {
        if (active) setUser(signedInUser);
      })
      .catch((cause) => {
        if (active) {
          console.error("Не удалось войти игроку.", cause);
          setError("Не удалось подключиться к игре. Проверь интернет и обнови страницу.");
        }
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    setPlayer(null);
    setRoom(null);
    setError("");
    if (!user || !/^\d{4}$/.test(pin)) return undefined;
    getPlayer(pin, user.uid)
      .then((existingPlayer) => {
        if (active && existingPlayer) {
          setPlayer(existingPlayer);
          setNickname(existingPlayer.nickname);
          setAvatar(existingPlayer.avatar);
        }
      })
      .catch((cause) => {
        if (active) {
          console.error("Не удалось восстановить профиль игрока.", cause);
          setError("Не удалось проверить профиль игрока. Проверь подключение и попробуй ещё раз.");
        }
      });
    return () => { active = false; };
  }, [pin, user]);

  useEffect(() => {
    if (!player || !pin) return undefined;
    return subscribeToRoom(pin, setRoom, (cause) => {
      console.error("Не удалось загрузить комнату игрока.", cause);
      setError("Не удалось загрузить комнату. Проверь подключение и код комнаты.");
    });
  }, [pin, player]);

  async function handleJoin(event) {
    event.preventDefault();
    if (!user || busy || !nickname.trim()) return;
    setBusy(true);
    setError("");
    try {
      const joinedPlayer = await createPlayer(pin, user.uid, {
        nickname: nickname.trim(),
        avatar,
      });
      setPlayer(joinedPlayer);
    } catch (cause) {
      console.error("Не удалось подключить игрока к комнате.", cause);
      const permissionDenied = cause?.code === "PERMISSION_DENIED"
        || cause?.message?.includes("PERMISSION_DENIED");
      setError(permissionDenied
        ? "Не удалось войти в комнату. Проверь код и попробуй ещё раз."
        : "Не удалось подключиться. Проверь интернет и попробуй ещё раз.");
    } finally {
      setBusy(false);
    }
  }

  const roomExists = Boolean(room);

  return (
    <PageFrame compact>
      <section className="w-full">
        <Brand subtitle="Экран игрока · играй с телефона" />
        {player && roomExists ? (
          <div className="rounded-3xl border border-white/10 bg-panel p-7 text-center sm:p-10">
            <div className="text-6xl" aria-hidden="true">{player.avatar}</div>
            <p className="mt-4 text-xs font-bold uppercase tracking-[0.25em] text-accent">Ты в игре!</p>
            <h1 className="mt-2 text-4xl font-black">{player.nickname}</h1>
            <p className="mt-4 text-muted">Комната {pin} · ждём начала игры</p>
            <div className="mt-8 inline-flex rounded-full bg-black/20 px-5 py-2 text-sm text-muted">
              Твой счёт <strong className="ml-2 text-white">{player.score ?? 0}</strong>
            </div>
          </div>
        ) : (
          <form onSubmit={handleJoin} className="rounded-3xl border border-white/10 bg-panel p-6 sm:p-9">
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-accent">Подключиться к игре</p>
            <h1 className="mt-4 text-3xl font-black sm:text-4xl">Как тебя называть?</h1>
            <label htmlFor="room-pin" className="mt-7 block text-sm font-semibold">Код комнаты</label>
            <input
              id="room-pin"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={4}
              pattern="[0-9]{4}"
              required
              value={pinInput}
              onChange={(event) => setPinInput(event.target.value.replace(/\D/g, "").slice(0, 4))}
              placeholder="4 цифры"
              className="mt-2 w-full rounded-xl border border-white/10 bg-ink px-4 py-3 text-lg tracking-[0.15em] outline-none focus:border-accent"
            />
            <label htmlFor="player-name" className="mt-5 block text-sm font-semibold">Твоё имя</label>
            <input
              id="player-name"
              autoComplete="nickname"
              maxLength={24}
              required
              value={nickname}
              onChange={(event) => setNickname(event.target.value)}
              placeholder="Можно на русском или английском"
              className="mt-2 w-full rounded-xl border border-white/10 bg-ink px-4 py-3 text-lg outline-none focus:border-accent"
            />
            <fieldset className="mt-6">
              <legend className="text-sm font-semibold">Выбери аватар</legend>
              <div className="mt-3 grid grid-cols-5 gap-2">
                {AVATARS.map((option) => (
                  <button
                    key={option}
                    type="button"
                    aria-label={`Выбрать аватар ${option}`}
                    aria-pressed={avatar === option}
                    onClick={() => setAvatar(option)}
                    className={`rounded-xl p-2 text-3xl transition ${avatar === option ? "bg-accent/20 ring-2 ring-accent" : "bg-ink hover:bg-white/10"}`}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </fieldset>
            <button
              type="submit"
              disabled={!user || busy || !isFirebaseConfigured || !/^\d{4}$/.test(pin)}
              className="mt-7 w-full rounded-xl bg-accent px-6 py-3.5 font-bold text-ink transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy ? "Подключаемся…" : "Войти в игру"}
            </button>
            {!isFirebaseConfigured && <SetupNotice />}
            <ErrorNotice>{error}</ErrorNotice>
          </form>
        )}
      </section>
    </PageFrame>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/host" element={<HostPage />} />
      <Route path="/play" element={<PlayerPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
