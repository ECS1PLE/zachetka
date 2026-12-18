import { lazy, Suspense, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Analytics } from '@vercel/analytics/react';
import { ParticipantForm } from './ParticipantForm.jsx';
import { Round } from './Round.jsx';
import { createProgressStore } from './participantProgress.js';
import { createPass, scoreAnswer, words } from './vocabulary.js';

const PersonalStats = lazy(() => import('./PersonalStats.jsx'));

const modes = [
  ['training', 'Тренировка'],
  ['exam', 'Зачет'],
];

const participantKey = 'vocabulary-sprint-participant';

function readParticipant() {
  try {
    const participant = JSON.parse(sessionStorage.getItem(participantKey));
    if (participant?.name?.trim() && participant?.group?.trim()) return participant;
  } catch {
    // The form is also available when browser storage is disabled.
  }
  return null;
}

function ExamSetup({ count, onStart }) {
  const countInput = useRef(null);

  useEffect(() => {
    countInput.current.focus({ preventScroll: true });
  }, []);

  function submit(event) {
    event.preventDefault();
    const count = countInput.current.valueAsNumber;
    if (Number.isInteger(count) && count >= 1 && count <= words.length) onStart(count);
  }

  return (
    <form className="setup-form exam-setup" onSubmit={submit}>
      <p>За каждый верный ответ — 1 балл.</p>
      <label htmlFor="exam-count">Количество слов</label>
      <input
        id="exam-count"
        ref={countInput}
        type="number"
        min={1}
        max={words.length}
        step={1}
        required
        defaultValue={count}
        aria-describedby="exam-count-range"
      />
      <p id="exam-count-range" className="hint">От 1 до {words.length}.</p>
      <button className="primary arrow-button" type="submit">Начать зачёт <span aria-hidden="true">→</span></button>
    </form>
  );
}

export default function App() {
  const [participant, setParticipant] = useState(readParticipant);

  function changeParticipant(nextParticipant) {
    setParticipant(nextParticipant);
    try {
      if (nextParticipant) sessionStorage.setItem(participantKey, JSON.stringify(nextParticipant));
      else sessionStorage.removeItem(participantKey);
    } catch {
      // The participant remains available in memory when storage is disabled.
    }
  }

  return (
    <div className="shell">
      <header className="site-header">
        <div className="wordmark" role="img" aria-label="Histeria x ETU" lang="en">
          <span className="wordmark-service">
            <span className="brand-mark" aria-hidden="true"><i /><i /></span>
            <span>Histeria</span>
          </span>
          <span className="wordmark-cross" aria-hidden="true">×</span>
          <span className="wordmark-partner">
            <span aria-hidden="true">[</span>ETU<span aria-hidden="true">]</span>
          </span>
        </div>
        {participant ? (
          <div className="participant">
            <p>{participant.name} <span>Группа {participant.group}</span></p>
            <button type="button" onClick={() => changeParticipant(null)}>Сменить участника</button>
          </div>
        ) : <span className="header-caption">Тренажёр английского</span>}
      </header>
      <main>
        {participant ? <Trainer participant={participant} /> : (
          <div className="welcome">
            <section className="welcome-intro" aria-labelledby="welcome-title">
              <div className="welcome-copy">
                <h1 id="welcome-title">Словарный<br /><span>спринт</span></h1>
                <p>{words.length} слов и выражений для тренировки и зачёта.</p>
              </div>
              <div className="welcome-art" aria-hidden="true" />
            </section>
            <ParticipantForm onEnter={changeParticipant} />
          </div>
        )}
      </main>
      <Analytics />
    </div>
  );
}

function Trainer({ participant }) {
  const [mode, setMode] = useState('training');
  const [exam, setExam] = useState(null);
  const [examCount, setExamCount] = useState(10);
  const [store] = useState(() => createProgressStore(participant));
  const progress = useSyncExternalStore(store.subscribe, store.getSnapshot);
  const isExam = mode === 'exam';
  const showStats = mode === 'statistics';
  const round = isExam ? exam : progress.training;

  function startExam(count) {
    setExamCount(count);
    const id = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;
    const options = { count, participantName: participant.name, focus: 'question' };
    setExam({ ...createPass('exam', {}, options), id });
  }

  function answer(optionId) {
    if (round.finished || round.selected !== null) return;

    const { wordId } = round.questions[round.index];
    const hit = optionId === wordId;
    const correct = round.correct + Number(hit);
    const last = round.index + 1 === round.questions.length;
    const updated = { ...round, selected: optionId, correct, focus: 'next' };

    if (isExam) {
      setExam(current => current === round ? updated : current);
      if (last) {
        const result = { id: round.id, correct, total: round.questions.length, date: Date.now() };
        store.update(current => current.exams.some(attempt => attempt.id === result.id)
          ? current
          : { ...current, exams: [...current.exams, result] });
      }
      return;
    }

    store.update(current => {
      if (current.training !== round) return current;
      return {
        ...current,
        training: updated,
        scores: scoreAnswer(current.scores, wordId, hit),
        totals: {
          correct: current.totals.correct + Number(hit),
          incorrect: current.totals.incorrect + Number(!hit),
          completed: current.totals.completed + Number(last),
        },
      };
    });
  }

  function updateRound(update) {
    if (isExam) {
      setExam(current => current === round ? update(current) : current);
    } else {
      store.update(current => current.training === round
        ? { ...current, training: update(current.training) }
        : current);
    }
  }

  function nextQuestion() {
    if (round.selected === null || round.finished) return;
    const index = round.index + 1;
    const finished = index === round.questions.length;
    updateRound(current => ({
      ...current, index, finished, selected: null, focus: finished ? 'summary' : 'question',
    }));
  }

  function startAgain() {
    if (isExam) {
      setExam(null);
      return;
    }
    store.update(current => current.training === round
      ? { ...current, training: createPass('training', current.scores, { focus: 'question' }) }
      : current);
  }

  return (
    <div className="trainer">
      <div className="trainer-toolbar">
        <nav className="mode-tabs" aria-label="Режимы тренажёра">
          {modes.map(([value, label]) => (
            <button key={value} aria-pressed={mode === value} onClick={() => setMode(value)}>
              {label}
            </button>
          ))}
        </nav>
        <button className="stats-button" aria-pressed={showStats} onClick={() => setMode('statistics')}>
          Статистика
        </button>
      </div>
      <section className="board trainer-board" aria-labelledby="trainer-title">
        <h1 id="trainer-title">{showStats ? 'Статистика' : isExam ? 'Зачет' : 'Тренировка'}</h1>
        {showStats ? (
          <Suspense fallback={<p role="status">Загружаем статистику…</p>}>
            <PersonalStats progress={progress} />
          </Suspense>
        ) : (
          <>
            {round ? (
              <Round
                round={round}
                examParticipant={isExam ? participant : null}
                mastered={words.filter(word => progress.scores[word.id]?.streak >= 2).length}
                onAnswer={answer}
                onNext={nextQuestion}
                onAgain={startAgain}
              />
            ) : <ExamSetup count={examCount} onStart={startExam} />}
          </>
        )}
      </section>
    </div>
  );
}
