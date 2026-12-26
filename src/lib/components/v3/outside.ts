// A press closes a dialog only when it starts and ends outside the panel, so
// selecting text and letting go beside it does not. Use on a <dialog> whose
// panel is a child: outside, the event's target is the dialog itself.

export function outsidePress(close: () => void) {
  let startedOutside = false;
  return {
    onpointerdown: (e: PointerEvent) => {
      startedOutside = e.target === e.currentTarget;
    },
    onclick: (e: MouseEvent) => {
      if (startedOutside && e.target === e.currentTarget) close();
      startedOutside = false;
    },
  };
}
