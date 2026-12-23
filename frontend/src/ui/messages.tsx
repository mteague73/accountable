import type { ReactNode } from 'react';
import {
  Button as AriaButton,
  UNSTABLE_Toast as Toast,
  UNSTABLE_ToastContent as ToastContent,
  UNSTABLE_ToastQueue as ToastQueue,
  UNSTABLE_ToastRegion as ToastRegion,
} from 'react-aria-components';

// React Aria still calls its messages unstable, so they're only used in this file.

type Message = {
  text: ReactNode;
  problem?: boolean;
  /** A button, such as Undo or Edit. */
  action?: { label: string; run: () => void };
};

const queue = new ToastQueue<Message>({ maxVisibleToasts: 3 });

const SECONDS = 1000;

let confirmation: string | undefined;

/**
 * Shows a message at the bottom of the window. It stays longer while it's selected or pointed at. One
 * that only confirms something makes way for the next, so they don't pile up over the screen.
 */
export function tell(text: ReactNode, options: Omit<Message, 'text'> = {}): void {
  const isConfirmation = !options.action && !options.problem;
  const isPlain = isConfirmation && typeof text === 'string';
  if (confirmation) queue.close(confirmation);
  const key = queue.add({ text, ...options }, { timeout: (isPlain ? 5 : 10) * SECONDS });
  confirmation = isConfirmation ? key : undefined;
}

const BUTTON =
  'shrink-0 rounded-[7px] bg-midnight/35 px-2.5 py-[3px] text-small font-semibold text-white hover:bg-midnight/60';

export function Messages() {
  return (
    // React Aria's own label has the number of messages in it. With one that never changes, F6 can't find
    // the messages, because it only looks for them again when the label does.
    <ToastRegion
      queue={queue}
      className="on-dark fixed bottom-5 left-1/2 z-30 flex w-max max-w-[640px] -translate-x-1/2 flex-col items-center gap-2 outline-none"
    >
      {({ toast }) => (
        <Toast
          toast={toast}
          className={`flex items-center gap-3 rounded-panel px-4 py-3 text-white ${toast.content.problem ? 'bg-alert' : 'bg-info'}`}
        >
          <ToastContent className="min-w-0 flex-1 [&_a]:text-white [&_a]:underline">{toast.content.text}</ToastContent>
          {toast.content.action && (
            <AriaButton
              className={BUTTON}
              onPress={() => {
                toast.content.action?.run();
                queue.close(toast.key);
              }}
            >
              {toast.content.action.label}
            </AriaButton>
          )}
          <AriaButton slot="close" className={BUTTON}>
            Close
          </AriaButton>
        </Toast>
      )}
    </ToastRegion>
  );
}
