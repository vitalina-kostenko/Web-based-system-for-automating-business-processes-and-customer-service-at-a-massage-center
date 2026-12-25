"use client";

import { useEffect, useState, type FC } from "react";
import { Search } from "lucide-react";

// interface
interface IProps { value: string; placeholder: string; onChange: (value: string) => void }

// constant
const DELAY_MS = 350;

// component
const FilterSearchComponent: FC<Readonly<IProps>> = (props) => {
  const { value, placeholder, onChange } = props;
  const [text, setText] = useState(value);
  const [sent, setSent] = useState(value);
  const [seen, setSeen] = useState(value);

  if (value !== seen) {
    setSeen(value);

    if (value !== sent) {
      setSent(value);
      setText(value);
    }
  }

  useEffect(() => {
    if (text.trim() === sent) return;

    const timer = setTimeout(() => {
      setSent(text.trim());
      onChange(text.trim());
    }, DELAY_MS);

    return () => clearTimeout(timer);
  }, [text, sent, onChange]);

  // return
  return (
    <span className="relative block w-full sm:w-64">
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
      <input className="input pl-9" type="search" maxLength={100} value={text} placeholder={placeholder} aria-label={placeholder} onChange={(event) => setText(event.target.value)} />
    </span>
  );
};

export default FilterSearchComponent;
