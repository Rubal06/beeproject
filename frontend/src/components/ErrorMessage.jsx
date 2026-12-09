export default function ErrorMessage({ message }) {
  if (!message) return null;
  return <p className="error-msg visible" role="alert">{message}</p>;
}
