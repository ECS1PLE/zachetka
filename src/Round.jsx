import { useEffect, useRef } from 'react';
import { say, words } from './vocabulary.js';

export function Round({ round, examParticipant, mastered, onAnswer, onNext, onAgain }) {
  const { questions, index, correct, selected, finished, focus } = round;
  const firstOption = useRef(null);
  const nextButton = useRef(null);
  const summaryHeading = useRef(null);

  const total = questions.length;
  const isExam = examParticipant !== null;
  const question = questions[index];
  const word = words[question?.wordId];
  const answered = selected !== null;
  const speechAvailable = 'speechSynthesis' in window;

  useEffect(() => {
    const targets = { question: firstOption, next: nextButton, summary: summaryHeading };
    targets[focus]?.current?.focus({ preventScroll: true });
  }, [focus]);

  useEffect(() => {
    if (!question || answered || finished) return;

    function handleKey(event) {
      if (/^[1-4]$/.test(event.key) && !event.repeat && !event.altKey && !event.ctrlKey && !event.metaKey) {
        const optionId = question.optionIds[Number(event.key) - 1];
        if (optionId !== undefined) onAnswer(optionId);
      }
    }

    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [question, answered, finished, onAnswer]);

  return (
    <>
      <div className="stats">
        <span>Вопрос {Math.min(index + 1, total)} / {total}</span>
        <span>{isExam ? `Баллы — ${correct} / ${total}` : `Верно ${correct}`}</span>
        {!isExam && <span>Выучено {mastered} / {words.length}</span>}
      </div>
      <div
        className="progress"
        role="progressbar"
        aria-valuemax={total}
        aria-valuenow={index + Number(answered)}
        aria-label={isExam ? 'Прогресс зачёта' : 'Прогресс тренировки'}
      >
        <span style={{ width: `${100 * (index + Number(answered)) / total}%` }} />
      </div>
      {finished ? (
        <div className="summary">
          <h2 ref={summaryHeading} tabIndex={-1}>
            {isExam ? `Набрано баллов — ${correct} из ${total}` : `${correct} из ${total} верно`}
          </h2>
          {isExam && <p className="exam-participant">{examParticipant.name} · Группа {examParticipant.group}</p>}
          <div className="tabs">
            <button className="primary" onClick={onAgain}>
              {isExam ? 'Новый зачёт' : 'Начать новый проход'}
            </button>
          </div>
        </div>
      ) : (
        <div className="question" key={word.id}>
          <div className="prompt">
            <div className="prompt-head">
              <p>Выбери английский перевод</p>
              {speechAvailable && <button onClick={() => say(word.russian, 'ru-RU')}>Озвучить вопрос</button>}
            </div>
            <h2>{word.russian}</h2>
          </div>
          <div className="options">
            {question.optionIds.map((optionId, number) => {
              const isCorrect = optionId === word.id;
              const highlight = isCorrect ? ' good' : optionId === selected ? ' bad' : '';

              return (
                <button
                  key={optionId}
                  ref={number === 0 ? firstOption : null}
                  className={`option${answered ? highlight : ''}`}
                  disabled={answered}
                  onClick={() => onAnswer(optionId)}
                >
                  <span className="key" aria-hidden="true">{number + 1}</span>
                  <span lang="en">{words[optionId].english}</span>
                </button>
              );
            })}
          </div>
          <div className="actions">
            <p className="feedback" aria-live="polite">
              {answered && (selected === word.id ? (
                isExam ? 'Верно! +1 балл' : 'Верно!'
              ) : (
                <>Правильный ответ — <span lang="en">{word.english}</span></>
              ))}
            </p>
            {answered && speechAvailable && (
              <button onClick={() => say(word.english.split(' / ')[0], 'en-GB')}>Озвучить слово</button>
            )}
            {answered && (
              <button ref={nextButton} className="primary arrow-button" onClick={onNext}>
                {index + 1 === total ? 'Итог' : 'Дальше'}
                <span aria-hidden="true">→</span>
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}
