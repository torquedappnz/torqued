// A number box that takes decimals (4.5 litres, 0.25 of a tube) without fighting the typing:
// it keeps the text as typed and reports the number.
import React, { useEffect, useState } from 'react';

type Props = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type'> & { value: number; onValue: (n: number) => void };

const parse = (text: string) => { const n = parseFloat(text.replace(',', '.')); return Number.isFinite(n) && n > 0 ? n : 0; };

export function DecimalInput({ value, onValue, ...rest }: Props) {
  const [text, setText] = useState(value ? String(value) : '');
  // Follow changes made elsewhere (opening another quote, removing a row).
  useEffect(() => { if (parse(text) !== (value || 0)) setText(value ? String(value) : ''); }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
  return <input {...rest} type="text" inputMode="decimal" value={text}
    onChange={e => {
      const next = e.target.value;
      if (!/^\d*([.,]\d{0,3})?$/.test(next)) return;
      setText(next); onValue(parse(next));
    }} />;
}
