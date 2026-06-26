// The SuperMemo-2 Algorithm for Spaced Repetition

export interface ReviewResult {
  interval: number;
  repetitions: number;
  easeFactor: number;
  dueDate: number;
}

export const calculateReview = (
  quality: number, // 0-5 rating
  repetitions: number,
  previousInterval: number,
  previousEase: number
): ReviewResult => {
  let interval: number;
  let nextEase: number;

  if (quality >= 3) {
    if (repetitions === 0) {
      interval = 1;
    } else if (repetitions === 1) {
      interval = 6;
    } else {
      interval = Math.round(previousInterval * previousEase);
    }

    repetitions += 1;
    nextEase = previousEase + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
  } else {
    repetitions = 0;
    interval = 1;
    nextEase = previousEase;
  }

  if (nextEase < 1.3) nextEase = 1.3;

  return {
    interval,
    repetitions,
    easeFactor: nextEase,
    dueDate: Date.now() + interval * 24 * 60 * 60 * 1000,
  };
};