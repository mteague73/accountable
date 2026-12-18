import { useState } from 'react';
import {
  Button,
  ComboBox,
  Group,
  Input,
  ListBox,
  ListBoxItem,
  ListLayout,
  Popover,
  Virtualizer,
} from 'react-aria-components';
import {
  ChevronDown,
  FIELD,
  FieldLabel,
  ICON_BUTTON,
  INPUT,
  OPTION,
  POPOVER,
  Problem,
  type FieldProps,
} from './fields';

export type PickerChoice = {
  id: number;
  name: string;
  /** Something to tell apart two with the same name, such as where a contact works. */
  detail?: string | undefined;
};

/** The value while what's typed isn't the name of any choice. A form has to refuse it. */
export const NOT_A_CHOICE = 0;

const NOTHING_FOUND = <div className="px-2.5 py-2 text-muted">No matches</div>;

/** Chooses an organization, contact or deal by typing part of its name. Only draws the choices in view. */
export function Picker({
  label,
  value,
  onChange,
  error,
  isRequired = false,
  choices,
}: FieldProps<number | null> & { choices: PickerChoice[] }) {
  // What's in the box, until it's the name of the choice that was made.
  const [typed, setTyped] = useState<string | null>(null);
  const type = (text: string) => {
    setTyped(text);
    const wanted = text.trim().toLowerCase();
    const matches = choices.filter(({ name }) => name.toLowerCase() === wanted);
    onChange(wanted === '' ? null : matches.length === 1 ? matches[0]!.id : NOT_A_CHOICE);
  };
  const choose = (id: number) => {
    setTyped(null);
    onChange(id);
  };

  return (
    <ComboBox
      className={FIELD}
      defaultItems={choices}
      value={value === NOT_A_CHOICE ? null : value}
      onChange={(key) => key !== null && choose(Number(key))}
      inputValue={typed ?? choices.find(({ id }) => id === value)?.name ?? ''}
      onInputChange={type}
      allowsCustomValue
      isInvalid={error !== undefined}
      isRequired={isRequired}
      allowsEmptyCollection
    >
      <FieldLabel isRequired={isRequired}>{label}</FieldLabel>
      <Group className="relative">
        <Input className={`${INPUT} pr-11`} placeholder="Type part of the name" />
        <Button className={`${ICON_BUTTON} absolute top-1 right-1`}>
          <ChevronDown />
        </Button>
      </Group>
      <Problem>{error}</Problem>
      <Popover className={POPOVER}>
        <Virtualizer layout={ListLayout} layoutOptions={{ estimatedRowHeight: 38 }}>
          <ListBox<PickerChoice>
            className="max-h-72 w-full overflow-y-auto outline-none"
            renderEmptyState={() => NOTHING_FOUND}
          >
            {(choice) => (
              <ListBoxItem id={choice.id} textValue={choice.name} className={OPTION}>
                <span className="min-w-0 wrap-break-word">{choice.name}</span>
                {choice.detail && <span className="ml-auto text-right text-small text-muted">{choice.detail}</span>}
              </ListBoxItem>
            )}
          </ListBox>
        </Virtualizer>
      </Popover>
    </ComboBox>
  );
}

/** Free text, with suggestions of what has been typed before. */
export function SuggestField({
  label,
  value,
  onChange,
  error,
  suggestions,
}: FieldProps<string> & { suggestions: string[] }) {
  return (
    <ComboBox
      className={FIELD}
      defaultItems={suggestions.map((name) => ({ name }))}
      inputValue={value}
      onInputChange={onChange}
      isInvalid={error !== undefined}
      allowsCustomValue
    >
      <FieldLabel>{label}</FieldLabel>
      <Group className="relative">
        <Input className={`${INPUT} pr-11`} />
        <Button className={`${ICON_BUTTON} absolute top-1 right-1`}>
          <ChevronDown />
        </Button>
      </Group>
      <Problem>{error}</Problem>
      <Popover className={POPOVER}>
        <ListBox<{ name: string }> className="max-h-72 overflow-y-auto outline-none">
          {({ name }) => (
            <ListBoxItem id={name} textValue={name} className={OPTION}>
              {name}
            </ListBoxItem>
          )}
        </ListBox>
      </Popover>
    </ComboBox>
  );
}
