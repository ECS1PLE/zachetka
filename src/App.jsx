import { useEffect, useRef, useState } from 'react';
import { Analytics } from '@vercel/analytics/react';
import { ParticipantForm } from './ParticipantForm.jsx';
import { Round } from './Round.jsx';
import { readScores, saveScores, scoreAnswer, startRound, words } from './vocabulary.js';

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

function createRound(mode, scores, options, focus = null) {
  const questions = startRound(mode, scores, options);
  return {
    questions,
    index: 0,
    correct: 0,
    selected: null,
    mistakes: [],
    finished: false,
    focus,
  };
}

function initialState() {
  const scores = readScores();
  return { mode: 'training', scores, round: createRound('training', scores) };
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
    <>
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
      </div>
      <Analytics />
    </>
  );
}

function Trainer({ participant }) {
  const [session, setSession] = useState(initialState);
  const [examCount, setExamCount] = useState(10);
  const { mode, scores, round } = session;
  const isExam = mode === 'exam';

  useEffect(() => {
    saveScores(scores);
  }, [scores]);

  function changeMode(nextMode) {
    setSession({
      mode: nextMode,
      scores,
      round: nextMode === 'exam' ? null : createRound(nextMode, scores),
    });
  }

  function startExam(count) {
    setExamCount(count);
    const options = { count, participantName: participant.name };
    setSession({ ...session, round: createRound('exam', scores, options, 'question') });
  }

  function answer(option) {
    setSession(current => {
      const currentRound = current.round;
      if (currentRound !== round || currentRound?.finished || currentRound?.selected !== null) return current;

      const { word } = currentRound.questions[currentRound.index];
      const hit = option.id === word.id;
      return {
        ...current,
        scores: current.mode === 'exam' ? current.scores : scoreAnswer(current.scores, word, hit),
        round: {
          ...currentRound,
          selected: option.id,
          correct: currentRound.correct + Number(hit),
          mistakes: hit ? currentRound.mistakes : [...currentRound.mistakes, word],
          focus: 'next',
        },
      };
    });
  }

  function nextQuestion() {
    setSession(current => {
      if (current.round !== round || round.selected === null || round.finished) return current;

      const index = round.index + 1;
      const finished = index === round.questions.length;
      return {
        ...current,
        round: { ...round, index, finished, selected: null, focus: finished ? 'summary' : 'question' },
      };
    });
  }

  function startAgain() {
    if (isExam) {
      changeMode('exam');
      return;
    }
    setSession({ ...session, round: createRound(mode, scores, {}, 'question') });
  }

  function retryMistakes() {
    const nextRound = createRound(mode, scores, { practice: round.mistakes }, 'question');
    setSession({ ...session, round: nextRound });
  }

  return (
    <div className="trainer">
      <nav className="mode-tabs" aria-label="Режимы тренажёра">
        {modes.map(([value, label]) => (
          <button key={value} aria-pressed={mode === value} onClick={() => changeMode(value)}>
            {label}
          </button>
        ))}
      </nav>
      <section className="board trainer-board" aria-labelledby="trainer-title">
        <h1 id="trainer-title">{isExam ? 'Зачет' : 'Тренировка'}</h1>
        {round ? (
          <Round
            round={round}
            examParticipant={isExam ? participant : null}
            mastered={words.filter(word => scores[word.id]?.streak >= 2).length}
            onAnswer={answer}
            onNext={nextQuestion}
            onAgain={startAgain}
            onRetry={retryMistakes}
          />
        ) : <ExamSetup count={examCount} onStart={startExam} />}
        {!isExam && (
          <p className="hint round-hint">Раунд — до 10 слов. Два верных ответа подряд засчитывают слово как выученное.</p>
        )}
      </section>
    </div>
  );
}
