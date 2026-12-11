import { CircleAlert } from 'lucide-react'

/**
 * Labelled input with one visual vocabulary for every state:
 * resting border, darker on hover, teal ring on focus, coral ring and
 * message when invalid. `trailing` renders inside the field (e.g. the
 * password visibility button).
 */
export function Field({
  id,
  label,
  error,
  hint,
  trailing,
  inputRef,
  ...inputProps
}) {
  const errorId = `${id}-error`
  const hintId = `${id}-hint`
  const describedBy =
    [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(' ') ||
    undefined

  return (
    <div>
      <label
        htmlFor={id}
        className="mb-2 block text-[0.9375rem] font-medium text-ink"
      >
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          ref={inputRef}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={[
            'block h-12 w-full rounded-[10px] border bg-field px-3.5 text-base text-ink outline-none',
            'transition-[border-color,box-shadow] duration-150 ease-out',
            trailing ? 'pr-12' : '',
            error
              ? 'border-danger focus:shadow-[0_0_0_3px_var(--danger-ring)]'
              : 'border-field-border hover:border-field-border-hover focus:border-accent focus:shadow-[0_0_0_3px_var(--accent-ring)]',
          ].join(' ')}
          {...inputProps}
        />
        {trailing}
      </div>
      {error ? (
        <p
          id={errorId}
          className="mt-2 flex items-center gap-1.5 text-sm font-medium text-danger"
        >
          <CircleAlert
            className="size-4 shrink-0 text-coral"
            strokeWidth={2.25}
            aria-hidden="true"
          />
          {error}
        </p>
      ) : null}
      {hint ? (
        <p
          id={hintId}
          className="mt-2 flex items-center gap-1.5 text-sm text-ink-muted"
        >
          {hint}
        </p>
      ) : null}
    </div>
  )
}
