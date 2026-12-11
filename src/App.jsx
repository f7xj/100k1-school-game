import { useEffect, useMemo, useState } from "react";
import { Link, Navigate, Route, Routes, useSearchParams } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { getOrCreateAnonymousUser, isFirebaseConfigured } from "./firebase";
import {
  createPlayer,
  createRoom,
  endRoom,
  getPlayer,
  revealCurrentRound,
  revealRoomOtherAnswers,
  showRoomLeaderboard,
  startRound,
  submitAnswer,
  subscribeToRoom,
} from "./roomApi";
import { getQuestionById, getQuestionsByCategory, QUESTION_CATEGORIES, QUESTIONS } from "./data/questions";
import { formatVoteCount, MAX_ANSWER_COUNT, rankPlayers } from "./gameLogic";

const AVATARS = [
  "🦊", "🐸", "🦄", "🐙", "🦖",
  "🐻‍❄️", "🦁", "🐝", "🦩", "🐧",
  "🐭", "🦉", "🦆", "🦜", "🐶",
  "🐱", "🦔", "🐿️", "🐴", "🐠",
  "🐺", "🐵", "🐬", "🐻", "🐦",
];
const SNOWFLAKE_GLYPHS = ["❄", "❅", "❆"];

function Snowfall() {
  return (
    <div aria-hidden="true" className="snowfall">
      {Array.from({ length: 30 }, (_, index) => (
        <span
          key={index}
          className="snowflake"
          style={{
            left: `${(index * 37) % 100}%`,
            fontSize: `${12 + (index % 4) * 4}px`,
            opacity: 0.3 + (index % 5) * 0.12,
            animationDuration: `${18 + (index % 7) * 2}s`,
            animationDelay: `-${(index * 5) % 27}s`,
            "--snow-drift": `${((index * 19) % 120) - 60}px`,
          }}
        >
          {SNOWFLAKE_GLYPHS[index % SNOWFLAKE_GLYPHS.length]}
        </span>
      ))}
    </div>
  );
}

function PageFrame({ children, compact = false }) {
  return (
    <main className={`winter-page relative isolate min-h-screen bg-ink px-5 py-8 text-white sm:px-8 ${compact ? "flex items-center" : ""}`}>
      <Snowfall />
      <div className={`relative z-10 mx-auto w-full ${compact ? "max-w-xl" : "max-w-6xl"}`}>{children}</div>
    </main>
  );
}

function Brand({ subtitle }) {
  return (
    <header className="mb-10">
      <Link to="/" className="text-sm font-bold uppercase tracking-[0.3em] text-accent">100 к 1</Link>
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

function QuestionPicker({
  category,
  questionId,
  reverseScoring,
  playedQuestions,
  onCategoryChange,
  onQuestionChange,
  onReverseChange,
}) {
  const questions = getQuestionsByCategory(category);

  return (
    <div className="mt-6 space-y-4 rounded-2xl bg-black/20 p-5">
      <label className="block text-sm font-semibold" htmlFor="question-category">Категория</label>
      <select
        id="question-category"
        value={category}
        onChange={(event) => onCategoryChange(event.target.value)}
        className="w-full rounded-xl border border-white/10 bg-ink px-4 py-3 outline-none focus:border-accent"
      >
        {QUESTION_CATEGORIES.map((item) => <option key={item}>{item}</option>)}
      </select>
      <label className="block text-sm font-semibold" htmlFor="question-select">Вопрос</label>
      <select
        id="question-select"
        value={questionId}
        onChange={(event) => onQuestionChange(event.target.value)}
        className="w-full rounded-xl border border-white/10 bg-ink px-4 py-3 outline-none focus:border-accent"
      >
        {questions.map((question) => (
          <option key={question.id} value={question.id}>
            {playedQuestions?.[question.id] ? `✓ ${question.text}` : question.text}
          </option>
        ))}
      </select>
      <p className="-mt-2 text-xs text-muted">✓ — вопрос уже сыгран</p>
      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-white/10 p-4">
        <input
          type="checkbox"
          checked={reverseScoring}
          onChange={(event) => onReverseChange(event.target.checked)}
          className="mt-1 accent-accent"
        />
        <span>
          <span className="block font-semibold">Игра наоборот</span>
          <span className="mt-1 block text-sm text-muted">Менее популярный ответ принесёт больше очков.</span>
        </span>
      </label>
    </div>
  );
}

function RoundSummary({ question, room, selectedAnswerId, busy = false, onRevealOtherAnswers }) {
  if (!question) return null;
  const counts = room.roundResults?.answerCounts ?? {};
  const points = room.roundResults?.pointsByAnswer ?? {};
  const playerResults = room.roundResults?.playerResults ?? {};
  const otherAnswers = Object.values(room.roundResults?.otherAnswers ?? {});
  const otherAnswersRevealed = room.roundResults?.otherAnswersRevealed ?? false;

  return (
    <section className="mt-8">
      <h2 className="text-2xl font-black">Ответы и очки</h2>
      <p className="mt-2 text-muted">От самого популярного ответа к наименее популярному</p>
      <ol className="mt-5 space-y-3">
        {question.options.slice(0, MAX_ANSWER_COUNT).map((option, index) => {
          const matchingPlayers = Object.entries(room.players ?? {})
            .filter(([uid]) => playerResults[uid]?.matchedAnswerId === option.id);

          return (
            <li key={option.id} className={`flex items-center gap-4 rounded-2xl p-4 ${option.id === selectedAnswerId ? "bg-accent/15 ring-1 ring-accent" : "bg-black/20"}`}>
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/10 font-bold">{index + 1}</span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{option.text}</p>
                {matchingPlayers.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {matchingPlayers.map(([uid, player]) => (
                      <span
                        key={uid}
                        role="img"
                        aria-label={player.nickname}
                        title={player.nickname}
                        className="text-xl"
                      >
                        {player.avatar}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <span className="shrink-0 text-right text-sm text-muted">{formatVoteCount(counts[option.id] ?? 0)}</span>
              <span className="w-16 shrink-0 text-right font-black text-accent">{points[option.id] ?? 0} очк.</span>
            </li>
          );
        })}
      </ol>
      {otherAnswers.length > 0 && (
        <section className="mt-7 rounded-2xl border border-white/10 bg-black/20 p-4 sm:p-5">
          <h3 className="text-lg font-bold">Другие ответы · +1 очко за ответ</h3>
          {otherAnswersRevealed ? (
            <ul className="mt-4 space-y-3">
              {otherAnswers.map((answer, index) => (
                <li key={`${answer.text}-${index}`} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white/5 px-4 py-3">
                  <span className="min-w-0 flex-1 break-words font-semibold">{answer.text}</span>
                  <div className="flex flex-wrap gap-1">
                    {Object.keys(answer.playerUids ?? {}).map((uid) => {
                      const player = room.players?.[uid];
                      if (!player) return null;
                      return (
                        <span
                          key={uid}
                          role="img"
                          aria-label={player.nickname}
                          title={player.nickname}
                          className="text-xl"
                        >
                          {player.avatar}
                        </span>
                      );
                    })}
                  </div>
                </li>
              ))}
            </ul>
          ) : onRevealOtherAnswers ? (
            <div className="mt-3">
              <p className="text-sm text-muted">Покажите этот список, когда будете готовы обсудить ответы с игроками.</p>
              <button
                type="button"
                disabled={busy}
                onClick={onRevealOtherAnswers}
                className="mt-3 rounded-xl border border-accent/40 px-4 py-2 font-semibold text-accent transition hover:bg-accent/10 disabled:opacity-50"
              >
                Показать другие ответы
              </button>
            </div>
          ) : (
            <p className="mt-3 text-sm text-muted">Ведущий решит, показывать ли эти ответы.</p>
          )}
        </section>
      )}
    </section>
  );
}

function Leaderboard({ players }) {
  const rankedPlayers = rankPlayers(players);

  return (
    <section className="mt-8">
      <h2 className="text-2xl font-black">Таблица лидеров</h2>
      {rankedPlayers.length ? (
        <ol className="mt-5 space-y-2">
          {rankedPlayers.map((player, index) => (
            <li key={player.uid} className="flex items-center gap-4 rounded-2xl bg-black/20 px-4 py-3">
              <span className="w-8 text-lg font-black text-accent">{index + 1}</span>
              <span className="text-2xl" aria-hidden="true">{player.avatar}</span>
              <span className="min-w-0 flex-1 truncate font-semibold">{player.nickname}</span>
              <span className="font-black">{player.score ?? 0}</span>
            </li>
          ))}
        </ol>
      ) : <p className="mt-4 text-muted">Пока нет игроков.</p>}
    </section>
  );
}

function HostPage() {
  const [user, setUser] = useState(null);
  const [pin, setPin] = useState("");
  const [room, setRoom] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [selectedCategory, setSelectedCategory] = useState(QUESTION_CATEGORIES[0]);
  const [selectedQuestionId, setSelectedQuestionId] = useState(QUESTIONS[0].id);
  const [reverseScoring, setReverseScoring] = useState(false);

  useEffect(() => {
    if (!isFirebaseConfigured) return undefined;
    let active = true;
    getOrCreateAnonymousUser()
      .then((signedInUser) => {
        if (active) setUser(signedInUser);
      })
      .catch((cause) => {
        console.error("Не удалось войти ведущим.", cause);
        if (active) setError("Не удалось подключиться к игре. Проверьте интернет и обновите страницу.");
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!user) return;
    setPin(window.localStorage.getItem(`host-room-${user.uid}`) ?? "");
  }, [user]);

  useEffect(() => {
    if (!pin || !user) return undefined;
    return subscribeToRoom(pin, (nextRoom) => {
      if (nextRoom && nextRoom.ownerUid !== user.uid) {
        setError("Эта комната создана другим ведущим.");
        setRoom(null);
        return;
      }
      setRoom(nextRoom);
    }, (cause) => {
      console.error("Не удалось загрузить комнату ведущего.", cause);
      setError("Не удалось загрузить комнату. Проверьте подключение.");
    });
  }, [pin, user]);

  async function handleCreateRoom() {
    if (!user || busy) return;
    setBusy(true);
    setError("");
    try {
      const newPin = await createRoom(user.uid);
      window.localStorage.setItem(`host-room-${user.uid}`, newPin);
      setPin(newPin);
    } catch (cause) {
      console.error("Не удалось создать комнату.", cause);
      setError("Не удалось создать комнату. Проверьте подключение и попробуйте ещё раз.");
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateNewRoom() {
    if (!user || !room || busy) return;
    const archiveCurrentRoom = room.status !== "ENDED";
    if (
      archiveCurrentRoom
      && !window.confirm("Текущая игра будет завершена и сохранена. Создать новую комнату?")
    ) {
      return;
    }

    setBusy(true);
    setError("");
    try {
      if (archiveCurrentRoom) await endRoom(pin);
      const newPin = await createRoom(user.uid);
      window.localStorage.setItem(`host-room-${user.uid}`, newPin);
      setRoom(null);
      setPin(newPin);
    } catch (cause) {
      console.error("Не удалось создать новую комнату.", cause);
      setError("Не удалось создать новую комнату. Проверьте подключение и попробуйте ещё раз.");
    } finally {
      setBusy(false);
    }
  }

  function handleEndGame() {
    if (!pin || !room || busy || room.status === "ENDED") return;
    if (!window.confirm("Завершить игру? Результаты сохранятся.")) return;
    runHostAction(() => endRoom(pin));
  }

  async function runHostAction(action) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (cause) {
      console.error("Не удалось выполнить действие ведущего.", cause);
      setError("Не удалось обновить игру. Проверьте подключение и попробуйте ещё раз.");
    } finally {
      setBusy(false);
    }
  }

  function changeCategory(category) {
    setSelectedCategory(category);
    setSelectedQuestionId(getQuestionsByCategory(category)[0]?.id ?? "");
  }

  const selectedQuestion = getQuestionById(selectedQuestionId);
  const currentQuestion = getQuestionById(room?.round?.questionId);
  const players = Object.values(room?.players ?? {});
  const currentAnswerCount = Object.keys(room?.answers?.[room?.round?.id] ?? {}).length;
  const joinUrl = pin ? `${window.location.origin}${window.location.pathname}#/play?pin=${pin}` : "";
  const manualJoinUrl = `${window.location.origin}${window.location.pathname}`.replace(/\/$/, "");

  return (
    <PageFrame>
      <Brand subtitle="Экран ведущего · выведите его на проектор" />
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(19rem,0.7fr)]">
        <section className={`rounded-3xl border border-white/10 bg-panel p-6 sm:p-9 ${pin && room ? "order-2 lg:order-1" : "order-1"}`}>
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-accent">Игровая комната</p>
          {!pin ? (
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
          ) : !room ? (
            <p role="status" className="mt-5 text-muted">Подключаемся к комнате {pin}…</p>
          ) : (
            <>
              {room?.status === "LOBBY" && (
                <section className="mt-9 border-t border-white/10 pt-6">
                  <h1 className="text-2xl font-black sm:text-3xl">Выберите первый вопрос</h1>
                  <QuestionPicker
                    category={selectedCategory}
                    questionId={selectedQuestionId}
                    reverseScoring={reverseScoring}
                    playedQuestions={room?.playedQuestions}
                    onCategoryChange={changeCategory}
                    onQuestionChange={setSelectedQuestionId}
                    onReverseChange={setReverseScoring}
                  />
                  <button
                    type="button"
                    disabled={busy || !selectedQuestion}
                    onClick={() => runHostAction(() => startRound(pin, selectedQuestion, reverseScoring))}
                    className="mt-5 w-full rounded-xl bg-accent px-6 py-4 font-bold text-ink transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {busy ? "Запускаем…" : "Начать раунд"}
                  </button>
                </section>
              )}

              {room?.status === "QUESTION" && currentQuestion && (
                <section className="mt-9 border-t border-white/10 pt-7">
                  <p className="text-sm font-bold uppercase tracking-[0.2em] text-accent">
                    {currentQuestion.category}{room.round.reverseScoring ? " · Игра наоборот" : ""}
                  </p>
                  <h1 className="mt-4 text-3xl font-black leading-tight sm:text-5xl">{currentQuestion.text}</h1>
                  <p className="mt-5 text-lg text-muted">Ответили: {currentAnswerCount} из {players.length}</p>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => runHostAction(() => revealCurrentRound(pin, currentQuestion))}
                    className="mt-7 rounded-xl bg-accent px-6 py-4 font-bold text-ink transition hover:bg-white disabled:opacity-50"
                  >
                    {busy ? "Считаем очки…" : "Показать ответы и очки"}
                  </button>
                </section>
              )}

              {room?.status === "REVEAL" && (
                <section className="mt-9 border-t border-white/10 pt-7">
                  <p className="text-sm font-bold uppercase tracking-[0.2em] text-accent">Итоги раунда</p>
                  <h1 className="mt-3 text-3xl font-black">{currentQuestion?.text}</h1>
                  <RoundSummary
                    question={currentQuestion}
                    room={room}
                    busy={busy}
                    onRevealOtherAnswers={() => runHostAction(() => revealRoomOtherAnswers(pin))}
                  />
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => runHostAction(() => showRoomLeaderboard(pin))}
                    className="mt-7 rounded-xl bg-accent px-6 py-4 font-bold text-ink transition hover:bg-white disabled:opacity-50"
                  >
                    К таблице лидеров
                  </button>
                </section>
              )}

              {room?.status === "LEADERBOARD" && (
                <section className="mt-9 border-t border-white/10 pt-7">
                  <h1 className="text-3xl font-black">Результаты раунда</h1>
                  <Leaderboard players={room.players} />
                  <div className="mt-8 border-t border-white/10 pt-6">
                    <h2 className="text-xl font-bold">Следующий раунд</h2>
                    <QuestionPicker
                      category={selectedCategory}
                      questionId={selectedQuestionId}
                      reverseScoring={reverseScoring}
                      playedQuestions={room?.playedQuestions}
                      onCategoryChange={changeCategory}
                      onQuestionChange={setSelectedQuestionId}
                      onReverseChange={setReverseScoring}
                    />
                    <button
                      type="button"
                      disabled={busy || !selectedQuestion}
                      onClick={() => runHostAction(() => startRound(pin, selectedQuestion, reverseScoring))}
                      className="mt-5 w-full rounded-xl bg-accent px-6 py-4 font-bold text-ink transition hover:bg-white disabled:opacity-50"
                    >
                      {busy ? "Запускаем…" : "Начать следующий раунд"}
                    </button>
                  </div>
                </section>
              )}

              {room?.status === "ENDED" && (
                <section className="mt-9 border-t border-white/10 pt-7">
                  <p className="text-sm font-bold uppercase tracking-[0.2em] text-accent">Игра завершена</p>
                  <h1 className="mt-3 text-4xl font-black">Поздравляем победителей!</h1>
                  <Leaderboard players={room.players} />
                </section>
              )}
            </>
          )}
          <ErrorNotice>{error}</ErrorNotice>
        </section>
        <aside className={`h-fit space-y-6 ${pin && room ? "order-1 lg:order-2" : "order-2"}`}>
          {pin && room && (
            <>
              <section className="rounded-3xl border border-white/10 bg-panel p-6 sm:p-8">
                <p className="text-xs font-bold uppercase tracking-[0.25em] text-accent">Код комнаты</p>
                <div className="mt-4 flex items-center justify-between gap-4">
                  <p className="font-mono text-4xl font-black tracking-[0.14em] text-accent sm:text-5xl">{pin}</p>
                  <div className="shrink-0 rounded-2xl bg-white p-2.5">
                    <QRCodeSVG value={joinUrl} size={96} title="QR-код для входа в комнату" />
                  </div>
                </div>
                <p className="mt-4 text-sm text-muted">Если QR-код не сканируется, откройте:</p>
                <p className="mt-1 break-all font-mono text-sm text-white">{manualJoinUrl}</p>
                <p className="mt-1 text-sm text-muted">Нажмите «Войти по коду» и введите код комнаты.</p>
              </section>

              <section className="rounded-3xl border border-white/10 bg-panel p-6 sm:p-8">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-lg font-bold">Игроки в комнате</h2>
                  <span className="rounded-full bg-white/10 px-3 py-1 text-sm font-bold">{players.length}</span>
                </div>
                {players.length ? (
                  <ul className="mt-4 max-h-80 space-y-2 overflow-y-auto pr-1">
                    {players.map((player) => (
                      <li key={player.uid} className="flex items-center gap-3 rounded-xl bg-black/20 px-4 py-3">
                        <span className="text-2xl" aria-hidden="true">{player.avatar}</span>
                        <span className="min-w-0 flex-1 truncate font-semibold">{player.nickname}</span>
                        <span className="text-sm text-muted">{player.score ?? 0} очк.</span>
                      </li>
                    ))}
                  </ul>
                ) : <p className="mt-3 text-sm text-muted">Пока никто не подключился. Покажите QR-код игрокам…</p>}
              </section>
            </>
          )}

          {(!pin || room?.status === "LOBBY") && (
            <section className="rounded-3xl border border-white/10 bg-panel p-6 sm:p-8">
              <h2 className="text-xl font-bold">Как начать</h2>
              <ol className="mt-5 space-y-4 text-sm leading-6 text-muted">
                <li><span className="mr-3 font-black text-accent">01</span>Покажите игрокам код или QR-код.</li>
                <li><span className="mr-3 font-black text-accent">02</span>Выберите вопрос и запустите раунд.</li>
                <li><span className="mr-3 font-black text-accent">03</span>Откройте ответы, очки и таблицу лидеров.</li>
              </ol>
            </section>
          )}

          {pin && room && (
            <section className="rounded-3xl border border-white/10 bg-panel p-6 sm:p-8">
              <button
                type="button"
                disabled={busy}
                onClick={room.status === "ENDED" ? handleCreateNewRoom : handleEndGame}
                className="w-full rounded-xl border border-festive/40 px-5 py-3 font-semibold text-festive transition hover:bg-festive/10 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {room.status === "ENDED" ? "Создать новую комнату" : "Завершить игру"}
              </button>
              <p className="mt-2 text-xs leading-5 text-muted">
                {room.status === "ENDED"
                  ? "Завершённая игра сохранена."
                  : "Результаты сохранятся, а новую комнату можно будет создать позже."}
              </p>
            </section>
          )}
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
  const [answerBusy, setAnswerBusy] = useState(false);
  const [pendingAnswer, setPendingAnswer] = useState("");
  const [answerDraft, setAnswerDraft] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isFirebaseConfigured) return undefined;
    let active = true;
    getOrCreateAnonymousUser()
      .then((signedInUser) => {
        if (active) setUser(signedInUser);
      })
      .catch((cause) => {
        console.error("Не удалось войти игроку.", cause);
        if (active) setError("Не удалось подключиться к игре. Проверь интернет и обнови страницу.");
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
        console.error("Не удалось восстановить профиль игрока.", cause);
        if (active) setError("Не удалось проверить профиль игрока. Проверь подключение и попробуй ещё раз.");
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

  useEffect(() => {
    setPendingAnswer("");
    setAnswerDraft("");
  }, [room?.round?.id]);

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

  async function handleAnswer(event) {
    event.preventDefault();
    const answerText = answerDraft.trim();
    if (!user || !room?.round || answerBusy || pendingAnswer || !answerText) return;
    setAnswerBusy(true);
    setError("");
    setPendingAnswer(answerText);
    try {
      await submitAnswer(pin, room.round.id, user.uid, answerText);
    } catch (cause) {
      console.error("Не удалось отправить ответ.", cause);
      setPendingAnswer("");
      setError("Не удалось отправить ответ. Проверь подключение и попробуй ещё раз.");
    } finally {
      setAnswerBusy(false);
    }
  }

  const existingAnswer = room?.answers?.[room?.round?.id]?.[user?.uid];
  const submittedAnswer = existingAnswer ?? pendingAnswer;
  const currentQuestion = getQuestionById(room?.round?.questionId);
  const playerRoundResult = room?.roundResults?.playerResults?.[user?.uid];
  const matchedAnswer = currentQuestion?.options.find(
    (option) => option.id === playerRoundResult?.matchedAnswerId,
  );
  const currentPlayer = player ? room?.players?.[player.uid] ?? player : null;

  return (
    <PageFrame compact>
      <section className="w-full">
        <Brand subtitle="Экран игрока · играй с телефона" />
        {!player ? (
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
              placeholder="Русское или английское имя"
              className="mt-2 w-full rounded-xl border border-white/10 bg-ink px-4 py-3 text-base outline-none focus:border-accent sm:text-lg"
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
        ) : !room ? (
          <div role="status" className="rounded-3xl border border-white/10 bg-panel p-8 text-center">
            <p className="text-lg font-bold">Подключаемся к комнате {pin}…</p>
            <ErrorNotice>{error}</ErrorNotice>
          </div>
        ) : (
          <div className="rounded-3xl border border-white/10 bg-panel p-6 sm:p-9">
            <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-5">
              <div className="flex min-w-0 items-center gap-3">
                <span className="text-4xl" aria-hidden="true">{currentPlayer?.avatar}</span>
                <div className="min-w-0">
                  <p className="truncate text-xl font-black">{currentPlayer?.nickname}</p>
                  <p className="text-sm text-muted">Комната {pin}</p>
                </div>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-xs text-muted">Твой счёт</p>
                <p className="text-2xl font-black text-accent">{currentPlayer?.score ?? 0}</p>
              </div>
            </div>

            {room.status === "LOBBY" && (
              <div className="py-12 text-center">
                <p className="text-sm font-bold uppercase tracking-[0.2em] text-accent">Ты в игре!</p>
                <h1 className="mt-3 text-3xl font-black">Ждём начала раунда</h1>
                <p className="mt-3 text-muted">Следи за большим экраном.</p>
              </div>
            )}

            {room.status === "QUESTION" && currentQuestion && (
              <section className="pt-7">
                <p className="text-sm font-bold uppercase tracking-[0.2em] text-accent">
                  {currentQuestion.category}{room.round.reverseScoring ? " · Игра наоборот" : ""}
                </p>
                <h1 className="mt-3 text-3xl font-black leading-tight">{currentQuestion.text}</h1>
                {submittedAnswer ? (
                  <div className="mt-7 rounded-2xl border border-accent/40 bg-accent/10 p-5">
                    <p className="font-bold text-accent">{answerBusy ? "Отправляем ответ…" : "Ответ принят!"}</p>
                    <p className="mt-2 text-lg font-semibold">{submittedAnswer}</p>
                    <p className="mt-2 text-sm text-muted">Ответ нельзя изменить. Ждём результаты.</p>
                  </div>
                ) : (
                  <form onSubmit={handleAnswer} className="mt-7 space-y-3">
                    <label htmlFor="player-answer" className="block text-sm font-semibold">Твой ответ</label>
                    <input
                      id="player-answer"
                      type="text"
                      maxLength={64}
                      required
                      value={answerDraft}
                      onChange={(event) => setAnswerDraft(event.target.value)}
                      placeholder="Напиши свой вариант"
                      disabled={answerBusy}
                      className="w-full rounded-xl border border-white/10 bg-ink px-4 py-3 text-lg outline-none focus:border-accent disabled:opacity-60"
                    />
                    <button
                      type="submit"
                      disabled={answerBusy || !answerDraft.trim()}
                      className="w-full rounded-xl bg-accent px-5 py-3 font-bold text-ink transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {answerBusy ? "Отправляем…" : "Отправить ответ"}
                    </button>
                  </form>
                )}
              </section>
            )}

            {room.status === "REVEAL" && (
              <>
                <div className="pt-7">
                  <p className="text-sm font-bold uppercase tracking-[0.2em] text-accent">Раунд завершён</p>
                  <h1 className="mt-2 text-3xl font-black">
                  {submittedAnswer
                    ? `Ты заработал(а) ${playerRoundResult?.points ?? 0} очк.`
                      : "В этом раунде ты не отвечал(а)"}
                  </h1>
                  {submittedAnswer && (
                  <p className="mt-2 text-muted">
                    {matchedAnswer
                      ? `Твой ответ «${submittedAnswer}» засчитан как «${matchedAnswer.text}».`
                      : `Ответ «${submittedAnswer}» не попал в топ-5, за него начислено 1 очко.`}
                  </p>
                  )}
                </div>
                <RoundSummary
                  question={currentQuestion}
                  room={room}
                  selectedAnswerId={playerRoundResult?.matchedAnswerId}
                />
              </>
            )}

            {room.status === "LEADERBOARD" && (
              <>
                <p className="pt-7 text-sm font-bold uppercase tracking-[0.2em] text-accent">Промежуточный результат</p>
                <Leaderboard players={room.players} />
                <p className="mt-6 text-center text-muted">Следующий вопрос скоро появится на экране.</p>
              </>
            )}

            {room.status === "ENDED" && (
              <>
                <p className="pt-7 text-sm font-bold uppercase tracking-[0.2em] text-accent">Игра завершена</p>
                <Leaderboard players={room.players} />
              </>
            )}
            <ErrorNotice>{error}</ErrorNotice>
          </div>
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
