import type { ReactNode, Ref } from 'react';
import { Button as AriaButton, type ButtonProps } from 'react-aria-components';

const LOOKS = {
  main: 'bg-main text-midnight hover:bg-main-hover',
  quiet: 'bg-page text-ink hover:bg-hover',
  onPage: 'bg-panel text-ink hover:bg-hover',
  danger: 'bg-alert text-white hover:bg-alert-hover',
  plain: 'bg-transparent text-ink hover:bg-hover',
};

const SIZES = {
  normal: 'rounded-[10px] px-4 py-2 text-body',
  small: 'rounded-[7px] px-2.5 py-[3px] text-small',
};

type Props = Omit<ButtonProps, 'className' | 'children'> & {
  look?: keyof typeof LOOKS;
  size?: keyof typeof SIZES;
  children: ReactNode;
  ref?: Ref<HTMLButtonElement>;
};

export function Button({ look = 'quiet', size = 'normal', ...props }: Props) {
  return (
    <AriaButton
      {...props}
      className={`shrink-0 font-semibold whitespace-nowrap disabled:opacity-60 ${LOOKS[look]} ${SIZES[size]}`}
    />
  );
}
