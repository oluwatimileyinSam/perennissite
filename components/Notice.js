// Shows ?error= and ?notice= messages from a redirect.
export default function Notice({ params }) {
  const error = typeof params?.error === "string" ? params.error.slice(0, 300) : "";
  const notice = typeof params?.notice === "string" ? params.notice.slice(0, 300) : "";
  if (!error && !notice) return null;
  return (
    <div className={`alert ${error ? "alert-error" : "alert-ok"}`} role="status">
      {error || notice}
    </div>
  );
}
