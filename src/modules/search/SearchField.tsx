import { MAX_QUERY } from '@lib/search';
import { Search } from '@modules/ui/Icons';
import cn from 'classnames';
import { type Ref } from 'react';

type SearchFieldProps = {
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  inputRef?: Ref<HTMLInputElement>;
  autoFocus?: boolean;
  className?: string;
};

/**
 * The search box. It is a real GET form to `/search`, so Enter works without
 * JavaScript too.
 */
export function SearchField({
  value,
  defaultValue,
  onChange,
  inputRef,
  autoFocus,
  className,
}: SearchFieldProps) {
  return (
    <form
      action="/search"
      method="get"
      role="search"
      className={cn(
        'flex items-center gap-3 rounded-full border border-white/15 bg-white/[.07] px-5 transition-colors duration-200 ease-silk focus-within:border-accent-soft/60',
        className,
      )}
    >
      <Search width={18} height={18} className="flex-none text-dim" />
      <label htmlFor="site-search" className="sr-only">
        Search films and shows
      </label>
      <input
        id="site-search"
        ref={inputRef}
        type="search"
        name="q"
        value={value}
        defaultValue={defaultValue}
        onChange={(event) => onChange?.(event.target.value)}
        maxLength={MAX_QUERY}
        autoFocus={autoFocus}
        autoComplete="off"
        enterKeyHint="search"
        placeholder="Search films and shows"
        className="h-12 min-w-0 flex-1 bg-transparent text-[16px] text-chalk placeholder:text-dimmer focus:outline-none"
      />
    </form>
  );
}
