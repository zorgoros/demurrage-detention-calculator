import React, { useId, useState } from 'react';
import { type TermId, TERMS } from '../i18n/terms.ts';
import type { Language } from '../i18n/translations.ts';

/** A word with a dotted underline that explains itself: on hover, on keyboard focus, and on tap (for phones). Escape closes it. */
export const Term: React.FC<{ id: TermId; lang: Language; children: React.ReactNode }> = ({ id, lang, children }) => {
  const [open, setOpen] = useState(false);
  const tip = useId();
  const g = TERMS[lang];
  return (
    <span className="term-wrap" onMouseLeave={() => setOpen(false)}>
      <button
        type="button"
        className="term"
        aria-expanded={open}
        aria-describedby={tip}
        title={g.more}
        onClick={(e) => { e.preventDefault(); setOpen((o) => !o); }} // inside a <label>: explain, don't focus the field
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
      >
        {children}
      </button>
      <span role="tooltip" id={tip} className="term-tip">
        <b>{g.items[id].name}</b> {g.items[id].text}
      </span>
    </span>
  );
};

/** Every term in one place, closed by default; not printed. */
export const Glossary: React.FC<{ lang: Language }> = ({ lang }) => {
  const g = TERMS[lang];
  return (
    <details className="glossary">
      <summary>{g.title}</summary>
      <p className="hint">{g.intro}</p>
      <dl>
        {Object.values(g.items).map((x) => (
          <React.Fragment key={x.name}>
            <dt>{x.name}</dt>
            <dd>{x.text}</dd>
          </React.Fragment>
        ))}
      </dl>
    </details>
  );
};
