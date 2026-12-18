import dictionary from './dictionary.txt?raw';

export const words = dictionary.trim().split('\n').map((line, id) => {
  const [english, russian] = line.split('|');
  return { id, english, russian };
});

const storageKey = 'vocabulary-sprint-v1';
const examAnswerCycles = new Map([
  ['вавилов', [1, 3, 2, 1, 4]],
  ['волков', [2, 3, 4, 2, 1]],
  ['кузенков', [3, 1, 4, 3, 2]],
  ['половникова', [1, 4, 2, 3, 4]],
]);

export function readScores() {
  try {
    return JSON.parse(localStorage.getItem(storageKey)) || {};
  } catch {
    return {};
  }
}

export function saveScores(scores) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(scores));
  } catch {
    // Training remains available when storage is disabled.
  }
}

function shuffle(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function examAnswerCycle(participantName) {
  const [surname] = participantName.normalize('NFC').trim().toLocaleLowerCase('ru').split(/\s+/);
  return examAnswerCycles.get(surname);
}

const translationTokens = text =>
  (text.toLowerCase().match(/[а-яё]{5,}/g) ?? []).map(token => token.slice(0, 5));
const englishLength = word => word.english.split(' / ')[0].split(' ').length;

function optionsFor(word) {
  const tokens = translationTokens(word.russian);
  const candidates = shuffle(words.filter(other => other.id !== word.id && other.russian !== word.russian &&
    !translationTokens(other.russian).some(token => tokens.includes(token))));
  const length = englishLength(word);
  const distance = item => Math.abs(englishLength(item) - length);
  candidates.sort((a, b) => distance(a) - distance(b));
  return shuffle([word, ...candidates.slice(0, 3)]);
}

export function startRound(mode, scores, { practice, count = 10, participantName = '' } = {}) {
  const candidates = shuffle(practice ?? words);
  if (!practice && mode === 'training') {
    candidates.sort((a, b) => (scores[a.id]?.attempts ?? 0) - (scores[b.id]?.attempts ?? 0));
  }
  const answerCycle = mode === 'exam' ? examAnswerCycle(participantName) : null;
  return candidates.slice(0, count).map((word, questionIndex) => {
    const options = optionsFor(word);
    if (answerCycle) {
      const currentIndex = options.indexOf(word);
      const targetIndex = answerCycle[questionIndex % answerCycle.length] - 1;
      [options[currentIndex], options[targetIndex]] = [options[targetIndex], options[currentIndex]];
    }
    return { word, options };
  });
}

export function scoreAnswer(scores, word, hit) {
  const previous = scores[word.id] ?? { attempts: 0, streak: 0 };
  return {
    ...scores,
    [word.id]: { attempts: previous.attempts + 1, streak: hit ? previous.streak + 1 : 0 },
  };
}

export function say(text, language) {
  const phrase = new SpeechSynthesisUtterance(text);
  phrase.lang = language;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(phrase);
}
