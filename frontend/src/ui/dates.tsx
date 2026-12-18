import { getLocalTimeZone, parseAbsolute, parseDate, toCalendarDateTime } from '@internationalized/date';
import {
  Button,
  Calendar,
  CalendarCell,
  CalendarGrid,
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
  <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
    <path d={path} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** Someone who types 27 for the year means 2027. */
const withFullYear = (value: DateValue): DateValue => (value.year < 100 ? value.add({ years: 2000 }) : value);

function DateControl({
  label,
  value,
  onChange,
  error,
  isRequired = false,
  hasTime = false,
}: FieldProps<DateValue | null> & { hasTime?: boolean }) {
  return (
    <DatePicker
      className={FIELD}
      value={value}
      onChange={onChange}
      onBlur={() => value && value.year < 100 && onChange(withFullYear(value))}
      granularity={hasTime ? 'minute' : 'day'}
      isInvalid={error !== undefined}
      isRequired={isRequired}
    >
      <FieldLabel isRequired={isRequired}>{label}</FieldLabel>
      <Group className={`${INPUT} flex items-center pr-1 data-invalid:border-alert`}>
        <DateInput className="num flex min-w-0 flex-1 items-center text-list">
          {(segment) => (
            <DateSegment
              segment={segment}
              // Each part is at least 24 pixels square, so it's easy to click the right one.
              className={({ type }) =>
                type === 'literal'
                  ? 'text-muted'
                  : 'min-w-6 rounded-[5px] px-0.5 text-center leading-6 tabular-nums outline-none data-focused:bg-ink data-focused:text-white data-placeholder:text-muted data-placeholder:data-focused:text-white'
              }
            />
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
                  className="grid size-9 cursor-pointer place-items-center rounded-lg text-list hover:bg-mist data-outside-month:hidden data-selected:bg-ink data-selected:text-white"
                />
              )}
            </CalendarGrid>
          </Calendar>
        </Dialog>
      </Popover>
    </DatePicker>
  );
}

/** A plain date, such as "2026-12-14", or null. */
export function DateField({ value, onChange, ...props }: FieldProps<string | null>) {
  return (
    <DateControl
      {...props}
      value={value === null ? null : parseDate(value)}
      onChange={(date) => onChange(date === null ? null : date.toString())}
    />
  );
}

/** A date and time here, kept as a moment in UTC such as "2026-12-15T01:05:00.000Z", or null. */
export function DateTimeField({ value, onChange, ...props }: FieldProps<string | null>) {
  const here = getLocalTimeZone();
  return (
    <DateControl
      {...props}
      hasTime
      value={value === null ? null : toCalendarDateTime(parseAbsolute(value, here))}
      onChange={(date) => onChange(date === null ? null : toCalendarDateTime(date).toDate(here).toISOString())}
    />
  );
}
