import { getLocalTimeZone, parseAbsolute, parseDate, toCalendarDateTime } from '@internationalized/date';
import { useContext, useEffect, useState } from 'react';
import {
  Button,
  Calendar,
  CalendarCell,
  CalendarGrid,
  DateFieldStateContext,
  DateInput,
  DatePicker,
  DateSegment,
  Dialog,
  Group,
  Heading,
  Popover,
  type DateValue,
} from 'react-aria-components';
import { FIELD, FieldLabel, ICON_BUTTON, INPUT, POPOVER, Problem, type FieldProps } from './fields';

const Icon = ({ path }: { path: string }) => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 18 18"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.6"
    aria-hidden="true"
  >
    <path d={path} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** The value while only part of a date is filled in, such as 12/20 without a year. A form has to refuse it. */
export const PART_OF_A_DATE = '';

/**
 * Says whether only part of the date is filled in. React Aria doesn't: it goes on giving the last whole
 * date, so a form would save that one, or none, without a word.
 */
function Completeness({ onRender }: { onRender: (isPart: boolean) => void }) {
  const segments = useContext(DateFieldStateContext)?.segments ?? [];
  const parts = segments.filter(({ isEditable }) => isEditable);
  const blank = parts.filter(({ isPlaceholder }) => isPlaceholder).length;
  useEffect(() => onRender(blank > 0 && blank < parts.length));
  return null;
}

/** Someone who types 27 for the year means 2027. */
const withFullYear = (value: DateValue): DateValue => (value.year < 100 ? value.add({ years: 2000 }) : value);

type ControlProps = FieldProps<string | null> & {
  hasTime?: boolean;
  /** From the form's text to a date, and back. */
  read: (text: string) => DateValue;
  write: (date: DateValue) => string;
};

function DateControl({
  label,
  value,
  onChange,
  error,
  isRequired = false,
  hasTime = false,
  read,
  write,
}: ControlProps) {
  // The last whole date. React Aria clears the parts that were typed when it's given another one, even an
  // equal one, so it's only read again when the form's value changes to a whole date.
  const [last, setLast] = useState(() => ({ value, date: value ? read(value) : null }));
  const isPart = value === PART_OF_A_DATE;
  let { date } = last;
  if (value !== last.value) {
    if (!isPart) date = value === null ? null : read(value);
    setLast({ value, date });
  }
  const change = (changed: DateValue | null) => onChange(changed && write(changed));
  const check = (isPartNow: boolean) => {
    if (isPartNow && !isPart) onChange(PART_OF_A_DATE);
    // Finished with the same date as before, or cleared altogether, which React Aria doesn't report.
    if (!isPartNow && isPart) change(date);
  };

  return (
    <DatePicker
      className={FIELD}
      value={date}
      onChange={change}
      onBlur={() => date && !isPart && date.year < 100 && change(withFullYear(date))}
      granularity={hasTime ? 'minute' : 'day'}
      isInvalid={error !== undefined}
      isRequired={isRequired}
    >
      <FieldLabel isRequired={isRequired}>{label}</FieldLabel>
      <Group className={`${INPUT} flex items-center pr-1 data-invalid:border-error`}>
        <DateInput className="num flex min-w-0 flex-1 items-center text-list">
          {(segment) => (
            <>
              <DateSegment
                segment={segment}
                // Each part is at least 24 pixels square, so it's easy to click the right one.
                className={({ type }) =>
                  type === 'literal'
                    ? 'text-muted'
                    : 'min-w-6 rounded-[5px] px-0.5 text-center leading-6 tabular-nums outline-none data-focused:bg-ink data-focused:text-on-ink data-placeholder:text-muted data-placeholder:data-focused:text-on-ink'
                }
              />
              {/* Once for each date, in here because this is where React Aria says what's filled in. */}
              {segment.type === 'year' && <Completeness onRender={check} />}
            </>
          )}
        </DateInput>
        <Button className={ICON_BUTTON}>
          <Icon path="M3 5.5h12v9.5H3zM3 8.5h12M6 3v3.5M12 3v3.5" />
        </Button>
      </Group>
      <Problem>{error}</Problem>
      <Popover className={`${POPOVER} p-3`}>
        <Dialog className="outline-none">
          <Calendar>
            <header className="mb-2 flex items-center justify-between">
              <Button slot="previous" className={ICON_BUTTON}>
                <Icon path="m11 4-5 5 5 5" />
              </Button>
              <Heading className="text-body font-semibold" />
              <Button slot="next" className={ICON_BUTTON}>
                <Icon path="m7 4 5 5-5 5" />
              </Button>
            </header>
            <CalendarGrid className="text-center text-small [&_th]:pb-1 [&_th]:font-medium [&_th]:text-muted">
              {(date) => (
                <CalendarCell
                  date={date}
                  className="grid size-9 cursor-pointer place-items-center rounded-lg text-list hover:bg-hover data-outside-month:hidden data-selected:bg-ink data-selected:text-on-ink"
                />
              )}
            </CalendarGrid>
          </Calendar>
        </Dialog>
      </Popover>
    </DatePicker>
  );
}

/** A plain date, such as "2026-12-14", null, or PART_OF_A_DATE. */
export const DateField = (props: FieldProps<string | null>) => (
  <DateControl {...props} read={parseDate} write={(date) => date.toString()} />
);

/** A date and time here, kept as a moment in UTC such as "2026-12-15T01:05:00.000Z", null, or PART_OF_A_DATE. */
export function DateTimeField(props: FieldProps<string | null>) {
  const here = getLocalTimeZone();
  return (
    <DateControl
      {...props}
      hasTime
      read={(text) => toCalendarDateTime(parseAbsolute(text, here))}
      write={(date) => toCalendarDateTime(date).toDate(here).toISOString()}
    />
  );
}
