import dictionary from './dictionary.txt?raw';

export const words = dictionary.trim().split('\n').map((line, id) => {
  const [english, russian] = line.split('|');
  return { id, english, russian };
});

const examAnswerCycles = new Map([
  ['вавилов', [1, 3, 2, 1, 4]],
  ['волков', [2, 3, 4, 2, 1]],
  ['кузенков', [3, 1, 4, 3, 2]],
  ['половникова', [1, 4, 2, 3, 4]],
]);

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

export function createPass(mode, scores, { count = words.length, participantName = '', focus = null } = {}) {
  const candidates = shuffle(words);
  if (mode === 'training') {
    candidates.sort((a, b) => (scores[a.id]?.attempts ?? 0) - (scores[b.id]?.attempts ?? 0));
  }
  const answerCycle = mode === 'exam' ? examAnswerCycle(participantName) : null;
  const questions = candidates.slice(0, count).map((word, questionIndex) => {
    const options = optionsFor(word);
    if (answerCycle) {
      const currentIndex = options.indexOf(word);
      const targetIndex = answerCycle[questionIndex % answerCycle.length] - 1;
      [options[currentIndex], options[targetIndex]] = [options[targetIndex], options[currentIndex]];
    }
    return { wordId: word.id, optionIds: options.map(option => option.id) };
  });
  return { questions, index: 0, correct: 0, selected: null, finished: false, focus };
}

export function scoreAnswer(scores, wordId, hit) {
  const previous = scores[wordId] ?? { attempts: 0, streak: 0 };
  return {
    ...scores,
    [wordId]: { attempts: previous.attempts + 1, streak: hit ? previous.streak + 1 : 0 },
  };
}

export function say(text, language) {
  const phrase = new SpeechSynthesisUtterance(text);
  phrase.lang = language;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(phrase);
}
