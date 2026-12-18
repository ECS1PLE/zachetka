import { createPass, words } from './vocabulary.js';

function newProgress() {
  return {
    training: createPass('training', {}),
    scores: {},
    totals: { correct: 0, incorrect: 0, completed: 0 },
    exams: [],
  };
}

function readValue(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function parseProgress(value) {
  try {
    const progress = JSON.parse(value);
    if (progress?.training?.questions?.length === words.length &&
        progress.scores && progress.totals && Array.isArray(progress.exams)) {
      return progress;
    }
  } catch {
    // A damaged record can be replaced by a new pass.
  }
  return null;
}

function progressKey({ name, group }) {
  const normalize = value => value.normalize('NFC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('ru');
  return `vocabulary-sprint-progress-v1:${JSON.stringify([normalize(name), normalize(group)])}`;
}

export function createProgressStore(participant) {
  const key = progressKey(participant);
  const listeners = new Set();
  let stored = readValue(key);
  let progress = parseProgress(stored) ?? newProgress();

  function publish() {
    listeners.forEach(listener => listener());
  }

  function refresh() {
    const value = readValue(key);
    if (value === stored) return;

    stored = value;
    progress = parseProgress(value) ?? newProgress();
    publish();
  }

  function onStorage(event) {
    if (event.key === key || event.key === null) refresh();
  }

  return {
    getSnapshot: () => progress,
    subscribe(listener) {
      listeners.add(listener);
      window.addEventListener('storage', onStorage);
      refresh();
      return () => {
        listeners.delete(listener);
        if (!listeners.size) window.removeEventListener('storage', onStorage);
      };
    },
    update(change) {
      function commit() {
        refresh();
        const next = change(progress);
        if (next === progress) return;

        progress = next;
        try {
          const value = JSON.stringify(progress);
          localStorage.setItem(key, value);
          stored = value;
        } catch {
          // The current participant can continue in memory when storage fails.
        }
        publish();
      }

      if (navigator.locks) {
        void navigator.locks.request(key, commit);
      } else {
        commit();
      }
    },
  };
}
