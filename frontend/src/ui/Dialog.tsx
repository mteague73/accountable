import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import { Dialog as AriaDialog, Form, Heading, Modal, ModalOverlay } from 'react-aria-components';
import { useBlocker, useLocation, useNavigationType } from 'react-router';
import { messageOf } from '../api/client';
import { Button } from './Button';

type Render = (close: () => void) => ReactNode;

const DialogContext = createContext<(render: Render) => void>(() => {});

/** Opens a dialog over the current screen: `openDialog((close) => <DealForm close={close} />)`. */
export const useDialog = () => useContext(DialogContext);

/** Asks whether to discard what was typed, then carries on if the answer is yes. */
type Ask = (carryOn: () => void) => void;

/** Used by the open form while it has changes, so another dialog can't take its place without asking. */
const SetAskFirstContext = createContext<(ask: Ask | null) => void>(() => {});

/** Holds the open dialog. It closes if the page changes, such as when someone follows a link in it or goes Back. */
export function DialogHost({ children }: { children: ReactNode }) {
  const { pathname, key } = useLocation();
  const isBackOrForward = useNavigationType() === 'POP';
  const [open, setOpen] = useState<{ render: Render; number: number; pathname: string; key: string } | null>(null);
  const here = useRef({ pathname, key });
  useEffect(() => {
    here.current = { pathname, key };
  }, [pathname, key]);

  // Most dialogs open from the page, which can't be used while one is open. A message's button can be.
  const askFirst = useRef<Ask | null>(null);
  const setAskFirst = useCallback((ask: Ask | null) => {
    askFirst.current = ask;
  }, []);
  const openDialog = useCallback((render: Render) => {
    const show = () => setOpen((last) => ({ render, number: (last?.number ?? 0) + 1, ...here.current }));
    if (askFirst.current) askFirst.current(show);
    else show();
  }, []);
  const close = useCallback(() => setOpen(null), []);
  // Closed and not only hidden, or it would open by itself when someone comes back to its page.
  // Back can stay on the same page, with another search. A search that was just typed also changes the
  // address, sometimes after the dialog has opened, and that mustn't close it.
  const hasLeft = open !== null && (open.pathname !== pathname || (isBackOrForward && open.key !== key));
  if (hasLeft) setOpen(null);

  // A dialog returns the keyboard to what opened it. If that has gone, such as the row of a deleted
  // record, it goes to the page instead of back to the start of the menu.
  const isOpen = open !== null;
  useEffect(() => {
    if (!isOpen) return;
    return () => {
      setTimeout(() => {
        if (document.activeElement === document.body) document.querySelector('main')?.focus();
      }, 50);
    };
  }, [isOpen]);

  return (
    <DialogContext value={openDialog}>
      <SetAskFirstContext value={setAskFirst}>
        {children}
        {open && !hasLeft && <div key={open.number}>{open.render(close)}</div>}
      </SetAskFirstContext>
    </DialogContext>
  );
}

type FrameProps = {
  title: string;
  onClose: () => void;
  role?: 'dialog' | 'alertdialog';
  width?: string;
  children: ReactNode;
};

/** A dialog that keeps the keyboard inside it, closes with Esc and then returns to where you were. */
export function DialogFrame({ title, onClose, role = 'dialog', width = 'w-[600px]', children }: FrameProps) {
  return (
    <ModalOverlay
      isOpen
      onOpenChange={(isOpen) => !isOpen && onClose()}
      className="fixed inset-0 z-20 flex items-start justify-center overflow-y-auto bg-midnight/45 px-6 py-[7vh]"
    >
      <Modal className={`${width} max-w-full rounded-panel bg-panel p-6`}>
        <AriaDialog role={role} className="grid gap-5 outline-none">
          <Heading slot="title" level={2} className="text-figure leading-tight tracking-[-0.02em] wrap-break-word">
            {title}
          </Heading>
          {children}
        </AriaDialog>
      </Modal>
    </ModalOverlay>
  );
}

/** Where the keyboard starts in a dialog that asks something: on the answer that changes nothing. */
export function useStartingButton() {
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => button.current?.focus(), []);
  return button;
}

export const DialogButtons = ({ children }: { children: ReactNode }) => (
  <div className="mt-1 flex justify-end gap-2.5">{children}</div>
);

export const SaveProblem = ({ error }: { error: unknown }) => (
  <p role="alert" className="text-error">
    {messageOf(error)}
  </p>
);

type FormDialogProps = {
  title: string;
  /** The label of the button that saves. */
  saveLabel: string;
  /** Whether anything was changed, in which case closing asks first. */
  isChanged: boolean;
  isSaving: boolean;
  /** Why the last save failed, if it wasn't about one field. */
  problem: unknown;
  /** Goes up each time a save fails, to take the keyboard to the first field with a problem. */
  failedSaves: number;
  onSave: () => void;
  onClose: () => void;
  children: ReactNode;
};

function DiscardDialog({ onKeepEditing, onDiscard }: { onKeepEditing: () => void; onDiscard: () => void }) {
  return (
    <DialogFrame title="Discard your changes?" role="alertdialog" width="w-[440px]" onClose={onKeepEditing}>
      <p>What you typed hasn't been saved.</p>
      <DialogButtons>
        <Button look="danger" onPress={onDiscard}>
          Discard changes
        </Button>
        <Button look="main" onPress={onKeepEditing} ref={useStartingButton()}>
          Keep editing
        </Button>
      </DialogButtons>
    </DialogFrame>
  );
}

const FIRST_FIELD = 'input, textarea';
const FIRST_PROBLEM = ['input', 'textarea', '[role=spinbutton]', 'button']
  .map((part) => `[data-invalid] ${part}`)
  .join();

/**
 * A form in a dialog. What was typed is never lost by accident: closing, going back, refreshing and opening
 * another dialog all ask.
 */
export function FormDialog({
  title,
  saveLabel,
  isChanged,
  isSaving,
  problem,
  failedSaves,
  onSave,
  onClose,
  children,
}: FormDialogProps) {
  // While it's asking whether to discard the changes, what to do if the answer is yes.
  const [asking, setAsking] = useState<{ carryOn: () => void } | null>(null);
  const form = useRef<HTMLFormElement>(null);
  const blocker = useBlocker(isChanged);
  const setAskFirst = useContext(SetAskFirstContext);

  useEffect(() => form.current?.querySelector<HTMLElement>(FIRST_FIELD)?.focus(), []);

  useEffect(() => {
    if (!isChanged) return;
    setAskFirst((carryOn) => setAsking({ carryOn }));
    return () => setAskFirst(null);
  }, [isChanged, setAskFirst]);

  useEffect(() => {
    if (!isChanged) return;
    const ask = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', ask);
    return () => window.removeEventListener('beforeunload', ask);
  }, [isChanged]);

  useEffect(() => {
    if (failedSaves > 0) form.current?.querySelector<HTMLElement>(FIRST_PROBLEM)?.focus();
  }, [failedSaves]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!isSaving) onSave();
  };
  const keepEditing = () => {
    setAsking(null);
    if (blocker.state === 'blocked') blocker.reset();
  };
  const discard = () => (blocker.state === 'blocked' ? blocker.proceed() : asking?.carryOn());

  return (
    <DialogFrame title={title} onClose={() => (isChanged ? setAsking({ carryOn: onClose }) : onClose())}>
      <Form ref={form} validationBehavior="aria" onSubmit={submit} className="grid gap-4">
        {children}
        {problem != null && <SaveProblem error={problem} />}
        <DialogButtons>
          <Button slot="close">Cancel</Button>
          <Button type="submit" look="main" isPending={isSaving}>
            {saveLabel}
          </Button>
        </DialogButtons>
      </Form>
      {(asking || blocker.state === 'blocked') && <DiscardDialog onKeepEditing={keepEditing} onDiscard={discard} />}
    </DialogFrame>
  );
}
