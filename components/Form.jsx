'use client';

import { useActionState, useEffect, useRef, startTransition } from 'react';

// A form bound to a server action that returns { error } or { ok }; shows the message and a busy button.
// Submitting by hand keeps what the person typed when the server answers with an error
// (a plain <form action> is cleared by React after every submission).
export default function Form({ action, submit, children, className = 'form', resetOnOk = false }) {
  const [state, formAction, pending] = useActionState(action, null);
  const ref = useRef(null);
  useEffect(() => { if (resetOnOk && state?.ok) ref.current?.reset(); }, [state, resetOnOk]);
  const onSubmit = e => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => formAction(fd));
  };
  return (
    <form ref={ref} onSubmit={onSubmit} className={className}>
      {children}
      {state?.error && <p className="msg err" role="alert">{state.error}</p>}
      {state?.ok && <p className="msg ok" role="status">{state.ok}</p>}
      <button className="btn" type="submit" disabled={pending}>{pending ? 'Подождите…' : submit}</button>
    </form>
  );
}
