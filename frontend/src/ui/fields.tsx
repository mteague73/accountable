import type { ReactNode } from 'react';
import {
  Button,
  Checkbox,
  FieldError,
  Input,
  Label,
  ListBox,
  ListBoxItem,
  NumberField as AriaNumberField,
  Popover,
  Select,
  SelectValue,
  TextArea,
  TextField as AriaTextField,
} from 'react-aria-components';

// The pieces that forms are made of. Each shows its own problem beneath it, in words.

export const FIELD = 'grid min-w-0 content-start gap-1';
export const INPUT =
  'h-10 w-full min-w-0 rounded-[10px] border border-edge bg-panel px-3 text-body text-ink placeholder:text-muted invalid:border-alert aria-invalid:border-alert disabled:bg-page disabled:text-muted';
export const POPOVER = 'min-w-(--trigger-width) rounded-panel bg-panel p-1.5 shadow-[0_8px_30px_rgb(7_59_76/0.25)]';
export const OPTION =
  'flex cursor-pointer items-baseline gap-3 rounded-lg px-2.5 py-2 text-body outline-none data-focused:bg-mist data-selected:font-semibold';
export const ICON_BUTTON = 'grid size-8 shrink-0 place-items-center rounded-lg text-ink hover:bg-page';

export type FieldProps<Value> = {
  label: string;
  value: Value;
  onChange: (value: Value) => void;
  error?: string | undefined;
  isRequired?: boolean;
  isDisabled?: boolean;
  /** Something worth knowing about the field, beneath it. */
  hint?: ReactNode;
};

export function FieldLabel({ children, isRequired = false }: { children: ReactNode; isRequired?: boolean | undefined }) {
  return (
    <Label className="text-list font-medium">
      {children}
      {isRequired && <span aria-hidden="true"> *</span>}
    </Label>
  );
}

export const Problem = ({ children }: { children: string | undefined }) => (
  <FieldError className="text-list text-alert">{children}</FieldError>
);

export function TextField({
  label,
  value,
  onChange,
  error,
  isRequired = false,
  type = 'text',
  autoFocus = false,
  lines,
}: FieldProps<string> & { type?: 'text' | 'email' | 'tel'; autoFocus?: boolean; lines?: number }) {
  return (
    <AriaTextField
      className={FIELD}
      value={value}
      onChange={onChange}
      isInvalid={error !== undefined}
      isRequired={isRequired}
      type={type}
      // The first field of a dialog, where the keyboard should start.
      autoFocus={autoFocus}
      autoComplete="off"
    >
      <FieldLabel isRequired={isRequired}>{label}</FieldLabel>
      {lines ? (
        <TextArea rows={lines} className={`${INPUT} h-auto resize-y py-2 leading-[1.45]`} />
      ) : (
        <Input className={INPUT} />
      )}
      <Problem>{error}</Problem>
    </AriaTextField>
  );
}

// Only whole numbers are saved, but a decimal point can be typed, and the form then says what's wrong. If
// none were allowed, React Aria would drop the point and keep the digits: 18500.00 would be $1,850,000.
const FORMATS = {
  dollars: { style: 'currency', currency: 'USD', minimumFractionDigits: 0, maximumFractionDigits: 2 },
  percent: { style: 'unit', unit: 'percent', maximumFractionDigits: 2 },
} satisfies Record<string, Intl.NumberFormatOptions>;

export function NumberField({
  label,
  value,
  onChange,
  error,
  isRequired = false,
  isDisabled = false,
  hint,
  format,
}: FieldProps<number | null> & { format: keyof typeof FORMATS }) {
  return (
    <AriaNumberField
      className={FIELD}
      value={value ?? NaN}
      onChange={(number) => onChange(Number.isNaN(number) ? null : number)}
      minValue={0}
      isInvalid={error !== undefined}
      isRequired={isRequired}
      isDisabled={isDisabled}
      formatOptions={FORMATS[format]}
      // Scrolling the page shouldn't change what was typed.
      isWheelDisabled
    >
      <FieldLabel isRequired={isRequired}>{label}</FieldLabel>
      <Input className={`${INPUT} num`} />
      {hint && <p className="text-small text-muted">{hint}</p>}
      <Problem>{error}</Problem>
    </AriaNumberField>
  );
}

export const ChevronDown = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
    <path d="m4 6 4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** One of a few choices. For choosing a record, use Picker. */
export function ChoiceField<Choice extends string>({
  label,
  value,
  onChange,
  error,
  isRequired = false,
  choices,
  names,
  isLabelHidden = false,
}: FieldProps<Choice> & { choices: Choice[]; names: Record<Choice, string>; isLabelHidden?: boolean }) {
  return (
    <Select
      className={FIELD}
      {...(isLabelHidden && { 'aria-label': label })}
      value={value}
      onChange={(key) => key !== null && onChange(key as Choice)}
      isInvalid={error !== undefined}
      isRequired={isRequired}
    >
      {!isLabelHidden && <FieldLabel isRequired={isRequired}>{label}</FieldLabel>}
      <Button className={`${INPUT} flex items-center justify-between gap-2`}>
        <SelectValue />
        <ChevronDown />
      </Button>
      <Problem>{error}</Problem>
      <Popover className={POPOVER}>
        <ListBox className="outline-none" items={choices.map((id) => ({ id }))}>
          {({ id }) => (
            <ListBoxItem id={id} className={OPTION}>
              {names[id]}
            </ListBoxItem>
          )}
        </ListBox>
      </Popover>
    </Select>
  );
}

export function CheckField({
  label,
  value,
  onChange,
  isDisabled = false,
  describedAs,
}: Omit<FieldProps<boolean>, 'error'> & { describedAs?: string }) {
  return (
    <Checkbox
      isSelected={value}
      onChange={onChange}
      isDisabled={isDisabled}
      {...(describedAs && { 'aria-label': describedAs })}
      className="group flex w-fit cursor-pointer items-center gap-2 text-list data-disabled:cursor-default data-disabled:text-muted"
    >
      <span className="grid size-[18px] shrink-0 place-items-center rounded-[5px] border border-edge bg-panel text-ink group-data-focus-visible:outline-2 group-data-focus-visible:outline-offset-2 group-data-focus-visible:outline-ink group-data-selected:border-main group-data-selected:bg-main">
        <svg
          width="12"
          height="12"
          viewBox="0 0 12 12"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className="hidden group-data-selected:block"
          aria-hidden="true"
        >
          <path d="m2.5 6.5 2.5 2.5 4.5-5.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      {label}
    </Checkbox>
  );
}
