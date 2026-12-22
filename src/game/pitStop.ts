import { assetUrl } from '../assets';
import type { Task } from './modes';

// The race is suspended throughout. No timeout: the child chooses when to hide the pattern.
export function pitStop(panel: HTMLElement, task: Task, resume: () => void, exit: () => void): void {
  let step = 0;
  const title = document.createElement('h2');
  const progress = document.createElement('div');
  const answers = document.createElement('div');
  const feedback = document.createElement('p');
  feedback.setAttribute('role','status');
  answers.className = 'answers';
  progress.className = 'sequence';
  function button(label: string, action: () => void) {
    const b = document.createElement('button');
    b.className = 'secondary-button';
    b.textContent = label;
    b.onclick = action;
    return b;
  }
  panel.classList.toggle("has-picture", !!task.picture);
  panel.replaceChildren(title);
  if (task.picture) {
    const img = new Image();
    img.onerror = () => {
      title.textContent = 'No se pudo cargar el dibujo';
      answers.replaceChildren(button('Reintentar', () => pitStop(panel, task, resume, exit)));
    };
    img.src = assetUrl(`reading-images/${task.picture}.png`);
    img.alt = 'Dibujo de la pista';
    const credit = document.createElement('small');
    credit.textContent = 'Sergio Palao · ARASAAC · Gobierno de Aragón · CC BY-NC-SA 4.0';
    panel.append(img, credit);
  }
  panel.append(progress, answers, feedback, button('Garaje', exit));
  function render(reveal: boolean) {
    const complete = step === task.answers.length;
    title.textContent = complete ? '¡Muy bien!' : reveal ? 'Memoriza las señales' : task.prompt;
    progress.textContent = task.answers.length === 1 ? '' : task.answers.map((item,i) =>
      reveal || i < step ? item : '＿').join(' ');
    feedback.textContent = '';
    answers.classList.toggle('with-repeat', !!task.reveal && !complete && !reveal);
    if (complete) answers.replaceChildren(button('Seguir', resume));
    else if (reveal) answers.replaceChildren(button('Ya lo sé', () => render(false)));
    else {
      answers.replaceChildren(...task.options[step].map(value => button(value, () => {
        if (value !== task.answers[step]) {
          feedback.textContent = 'Prueba otra vez';
          return;
        }
        step++;
        render(false);
      })));
      if (task.reveal) {
        const repeat = button('Ver de nuevo', () => { step = 0; render(true); });
        repeat.classList.add('repeat-pattern');
        answers.style.setProperty('--signs', String(task.options[step].length));
        answers.append(repeat);
      }
    }
    answers.querySelector('button')?.focus({preventScroll:true});
  }
  render(!!task.reveal);
}
