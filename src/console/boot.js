import { fill } from '../lib/h.js';
import { reducedMotion } from '../lib/motion.js';

const STEP_MS = 170;

// Prints the boot lines one by one. Returns finish(), which prints the rest at once.
export function runBoot({ lines, values, print, onDone }) {
  const pending = lines.map((l) => ({ ...l, text: fill(l.text, values) }));
  let timer = null;
  let done = false;

  const finish = () => {
    if (done) return;
    done = true;
    clearTimeout(timer);
    pending.splice(0).forEach(print);
    onDone();
  };
  const step = () => {
    print(pending.shift());
    if (pending.length) timer = setTimeout(step, STEP_MS);
    else finish();
  };

  if (reducedMotion()) finish();
  else timer = setTimeout(step, STEP_MS);
  return finish;
}
