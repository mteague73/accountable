import type { UseMutationResult } from '@tanstack/react-query';
import { useState } from 'react';
import { ApiError } from '../api/client';

export type Problems<Values> = Partial<Record<keyof Values, string | undefined>>;

type Options<Values extends object, Fields, Reply> = {
  start: Values;
  /** What's wrong with what was typed, by field. */
  check: (values: Values) => Problems<Values>;
  toFields: (values: Values) => Fields;
  save: UseMutationResult<Reply, Error, { id?: number; fields: Fields }>;
  /** The record being changed, or undefined to add one. */
  id?: number | undefined;
  onSaved: (reply: Reply) => void;
};

/** What was typed in a form, what's wrong with it, and saving it. A failed save leaves it all in place. */
export function useForm<Values extends object, Fields, Reply>(options: Options<Values, Fields, Reply>) {
  const { check, toFields, save, id, onSaved } = options;
  const [start] = useState(options.start);
  const [values, setValues] = useState(start);
  const [problems, setProblems] = useState<Problems<Values>>({});
  const [failedSaves, setFailedSaves] = useState(0);

  const change = (changes: Partial<Values>) => {
    setValues((old) => ({ ...old, ...changes }));
    setProblems((old) => ({ ...old, ...Object.fromEntries(Object.keys(changes).map((name) => [name, undefined])) }));
  };

  const showProblems = (found: Problems<Values>) => {
    setProblems(found);
    setFailedSaves((count) => count + 1);
  };

  const submit = () => {
    const found = check(values);
    if (Object.values(found).some(Boolean)) return showProblems(found);
    save.mutate(
      { ...(id !== undefined && { id }), fields: toFields(values) },
      {
        onSuccess: onSaved,
        onError: (error) => error instanceof ApiError && showProblems(error.errors as Problems<Values>),
      },
    );
  };

  return {
    start,
    values,
    change,
    /** The value, error and change handler of one field. */
    field: <Name extends keyof Values>(name: Name) => ({
      value: values[name],
      onChange: (value: Values[Name]) => change({ [name]: value } as unknown as Partial<Values>),
      error: problems[name],
    }),
    /** What the dialog around the form needs. */
    dialog: {
      isChanged: (Object.keys(values) as (keyof Values)[]).some((name) => values[name] !== start[name]),
      isSaving: save.isPending,
      problem: save.error,
      failedSaves,
      onSave: submit,
    },
  };
}
