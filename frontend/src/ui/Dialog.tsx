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
import { useBlocker, useLocation } from 'react-router';
import { messageOf } from '../api/client';
import { Button } from './Button';

type Render = (close: () => void) => ReactNode;

const DialogContext = createContext<(render: Render) => void>(() => {});

/** Opens a dialog over the current screen: `openDialog((close) => <DealForm close={close} />)`. */
export const useDialog = () => useContext(DialogContext);

/** Holds the open dialog. It closes if the page changes, such as when someone follows a link in it. */
export function DialogHost({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const [open, setOpen] = useState<{ render: Render; number: number; pathname: string } | null>(null);
  const here = useRef(pathname);
  useEffect(() => {
    here.current = pathname;
  }, [pathname]);

  const openDialog = useCallback((render: Render) => {
    setOpen((last) => ({ render, number: (last?.number ?? 0) + 1, pathname: here.current }));
  }, []);
  const close = useCallback(() => setOpen(null), []);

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
      {children}
      {open?.pathname === pathname && <div key={open.number}>{open.render(close)}</div>}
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
      className="fixed inset-0 z-20 flex items-start justify-center overflow-y-auto bg-ink/45 px-6 py-[7vh]"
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

export const DialogButtons = ({ children }: { children: ReactNode }) => (
  <div className="mt-1 flex justify-end gap-2.5">{children}</div>
);

export const SaveProblem = ({ error }: { error: unknown }) => (
  <p role="alert" className="text-alert">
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

const FIRST_PROBLEM = ['input', 'textarea', '[role=spinbutton]', 'button'].map((part) => `[data-invalid] ${part}`).join();

/** A form in a dialog. What was typed is never lost by accident: closing, going back and refreshing all ask. */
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
  const [isAsking, setIsAsking] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const blocker = useBlocker(isChanged);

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
    setIsAsking(false);
    if (blocker.state === 'blocked') blocker.reset();
  };
  const discard = () => (blocker.state === 'blocked' ? blocker.proceed() : onClose());

  return (
    <DialogFrame title={title} onClose={() => (isChanged ? setIsAsking(true) : onClose())}>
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
      {(isAsking || blocker.state === 'blocked') && (
        <DialogFrame title="Discard your changes?" role="alertdialog" width="w-[440px]" onClose={keepEditing}>
          <p>What you typed hasn't been saved.</p>
          <DialogButtons>
            <Button look="danger" onPress={discard}>
              Discard changes
            </Button>
            <Button look="main" onPress={keepEditing} autoFocus>
              Keep editing
            </Button>
          </DialogButtons>
        </DialogFrame>
      )}
    </DialogFrame>
  );
}
