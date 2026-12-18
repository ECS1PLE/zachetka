import { useEffect, useRef } from 'react';
import { say, words } from './vocabulary.js';

export function Round({ round, examParticipant, mastered, onAnswer, onNext, onAgain, onRetry }) {
  const { questions, index, correct, selected, mistakes, finished, focus } = round;
  const firstOption = useRef(null);
  const nextButton = useRef(null);
  const summaryHeading = useRef(null);

  const total = questions.length;
  const isExam = examParticipant !== null;
  const question = questions[index];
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
        const option = question.options[Number(event.key) - 1];
        if (option) onAnswer(option);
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
        aria-label={isExam ? 'Прогресс зачёта' : 'Прогресс раунда'}
      >
        <span style={{ width: `${100 * (index + Number(answered)) / total}%` }} />
      </div>
      {finished ? (
        <div className="summary">
          <h2 ref={summaryHeading} tabIndex={-1}>
            {isExam ? `Набрано баллов — ${correct} из ${total}` : `${correct} из ${total} верно`}
          </h2>
          {isExam && <p className="exam-participant">{examParticipant.name} · Группа {examParticipant.group}</p>}
          {!isExam && mistakes.length > 0 && <p>Можно сразу пройти слова, в которых ты ошибся.</p>}
          <div className="tabs">
            <button className="primary" onClick={onAgain}>
              {isExam ? 'Новый зачёт' : 'Новый раунд'}
            </button>
            {!isExam && mistakes.length > 0 && <button onClick={onRetry}>Повторить ошибки</button>}
          </div>
        </div>
      ) : (
        <div className="question" key={question.word.id}>
          <div className="prompt">
            <div className="prompt-head">
              <p>Выбери английский перевод</p>
              {speechAvailable && <button onClick={() => say(question.word.russian, 'ru-RU')}>Озвучить вопрос</button>}
            </div>
            <h2>{question.word.russian}</h2>
          </div>
          <div className="options">
            {question.options.map((option, number) => {
              const isCorrect = option.id === question.word.id;
              const highlight = isCorrect ? ' good' : option.id === selected ? ' bad' : '';

              return (
                <button
                  key={option.id}
                  ref={number === 0 ? firstOption : null}
                  className={`option${answered ? highlight : ''}`}
                  disabled={answered}
                  onClick={() => onAnswer(option)}
                >
                  <span className="key" aria-hidden="true">{number + 1}</span>
                  <span lang="en">{option.english}</span>
                </button>
              );
            })}
          </div>
          <div className="actions">
            <p className="feedback" aria-live="polite">
              {answered && (selected === question.word.id ? (
                isExam ? 'Верно! +1 балл' : 'Верно!'
              ) : (
                <>Правильный ответ — <span lang="en">{question.word.english}</span></>
              ))}
            </p>
            {answered && speechAvailable && (
              <button onClick={() => say(question.word.english.split(' / ')[0], 'en-GB')}>Озвучить слово</button>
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
