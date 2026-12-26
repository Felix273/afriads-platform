"use client";

import { useState } from "react";
import { Field } from "./ui";

export const MIN_PASSWORD = 10;

export function PasswordField({ label = "Password", name = "password", isNew = false, error }: { label?: string; name?: string; isNew?: boolean; error?: string }) {
  const [shown, setShown] = useState(false);
  return (
    <Field label={label} help={isNew ? `At least ${MIN_PASSWORD} characters.` : undefined} error={error}>
      {(props) => (
        <div className="password">
          <input {...props} name={name} type={shown ? "text" : "password"} autoComplete={isNew ? "new-password" : "current-password"} autoCapitalize="none" spellCheck={false} />
          <button type="button" className="link" aria-label={shown ? "Hide password" : "Show password"} onClick={() => setShown(!shown)}>{shown ? "Hide" : "Show"}</button>
        </div>
      )}
    </Field>
  );
}
