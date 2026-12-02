// One toast at a time. It confirms what just happened and may offer a way
// back. Never use it for an error: errors stay where they happened.

interface Toast {
  id: number;
  text: string;
  undo?: () => void;
}

let current = $state<Toast | null>(null);
let timer: ReturnType<typeof setTimeout> | undefined;
let next = 0;

export const toast = {
  get current() {
    return current;
  },
  say(text: string, undo?: () => void) {
    clearTimeout(timer);
    current = { id: ++next, text, undo };
    timer = setTimeout(() => (current = null), 4000);
  },
  undo() {
    current?.undo?.();
    this.clear();
  },
  clear() {
    clearTimeout(timer);
    current = null;
  },
};
