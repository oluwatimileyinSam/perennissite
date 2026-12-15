"use client";

// A dropdown that submits its form as soon as the choice changes.
export default function AutoSelect({ name, defaultValue, children }) {
  return (
    <select
      name={name}
      defaultValue={defaultValue}
      onChange={(event) => event.currentTarget.form?.requestSubmit()}
    >
      {children}
    </select>
  );
}
