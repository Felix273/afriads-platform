/** Checks shared by the account forms. The backend must check everything again. */
export const EMAIL_ERROR = "Enter an email address, like name@business.co.ke.";
export const isEmail = (value: string) => /^\S+@\S+\.\S+$/.test(value.trim());

/** Shows the errors and moves to the first field that has one. Returns true when there are none. */
export function check<T extends Record<string, string | undefined>>(form: HTMLFormElement, errors: T, show: (errors: T) => void) {
  show(errors);
  const first = Object.keys(errors)[0];
  if (first) form.querySelector<HTMLInputElement>(`[name="${first}"]`)?.focus();
  return !first;
}
