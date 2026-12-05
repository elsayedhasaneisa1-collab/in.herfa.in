"use client";

export function AutoSubmitSelect({
  name,
  defaultValue,
  options,
  className = "",
  formAction,
  hidden,
}: {
  name: string;
  defaultValue: string;
  options: Array<{ value: string; label: string }>;
  className?: string;
  formAction: (formData: FormData) => void;
  hidden: Array<{ name: string; value: string | number }>;
}) {
  return (
    <form action={formAction} className="flex items-center gap-1">
      {hidden.map((h) => (
        <input key={h.name} type="hidden" name={h.name} value={String(h.value)} />
      ))}
      <select
        name={name}
        defaultValue={defaultValue}
        className={className}
        onChange={(e) => e.currentTarget.form?.requestSubmit()}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </form>
  );
}
