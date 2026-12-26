import { CircleAlert, CircleCheck, CirclePause, CircleX, Clock, Info, TriangleAlert } from "lucide-react";
import { useId, type ReactNode } from "react";

type ControlProps = { id: string; "aria-invalid"?: true; "aria-describedby"?: string };

export function Field({ label, help, error, children }: {
  label: string; help?: string; error?: string; children: (props: ControlProps) => ReactNode;
}) {
  const id = useId();
  const note = error ?? help;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children({ id, "aria-invalid": error ? true : undefined, "aria-describedby": note ? `${id}-note` : undefined })}
      {note && (
        <p id={`${id}-note`} className={error ? "field-error" : "field-help"}>
          {error && <CircleX size={16} aria-hidden />}{note}
        </p>
      )}
    </div>
  );
}

const NOTICE_ICONS = { info: Info, success: CircleCheck, warning: TriangleAlert, error: CircleX };

export function Notice({ kind, title, children }: { kind: keyof typeof NOTICE_ICONS; title: string; children?: ReactNode }) {
  const Icon = NOTICE_ICONS[kind];
  return (
    <div className={`notice ${kind}`} role={kind === "error" ? "alert" : "status"}>
      <Icon size={20} aria-hidden />
      <div><strong>{title}</strong>{children && <div className="notice-text">{children}</div>}</div>
    </div>
  );
}

/** Colour says whether a change is good. The triangle says which way it went. */
export function Change({ value, goodWhen }: { value: number | null; goodWhen: "up" | "down" | "neither" }) {
  if (value === null) return <p className="change neutral">No earlier period to compare</p>;
  const rounded = Math.round(value);
  if (rounded === 0) return <p className="change neutral"><span aria-hidden>–</span> No change on last period</p>;
  const direction = rounded > 0 ? "up" : "down";
  const tone = goodWhen === "neither" ? "neutral" : goodWhen === direction ? "good" : "bad";
  return (
    <p className={`change ${tone}`}>
      <svg width="10" height="8" viewBox="0 0 10 8" aria-hidden="true">
        <path d={direction === "up" ? "M5 0 10 8H0Z" : "M5 8 0 0H10Z"} fill="currentColor" />
      </svg>
      <span className="sr-only">{direction === "up" ? "Up" : "Down"} </span>{Math.abs(rounded)}% on last period
    </p>
  );
}

const STATUSES: [RegExp, string, typeof Clock][] = [
  [/^active$/i, "good", CircleCheck],
  [/reject|not approved|error/i, "bad", CircleX],
  [/review|pending|learning|scheduled/i, "neutral", Clock],
  [/pause|inactive|off|complete|not[_ ]deliver|archived/i, "neutral", CirclePause],
];

export function Status({ value }: { value: string | null }) {
  if (!value) return <span className="muted">Not available</span>;
  const [, tone, Icon] = STATUSES.find(([pattern]) => pattern.test(value)) ?? [null, "neutral", CircleAlert];
  const words = value.replace(/_/g, " ").toLowerCase();
  return <span className={`status ${tone}`}><Icon size={16} aria-hidden />{words.charAt(0).toUpperCase() + words.slice(1)}</span>;
}
