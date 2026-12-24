import { useEffect, useState } from "react";

export default function SuccessToast() {
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    const value = sessionStorage.getItem("cravoraLoginSuccess");
    if (!value) return;
    sessionStorage.removeItem("cravoraLoginSuccess");
    try { setNotice(JSON.parse(value)); } catch { return; }
  }, []);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = window.setTimeout(() => setNotice(null), 4500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  if (!notice) return null;
  const registering = notice.type === "register";
  return <div className="cravora-success-toast show" role="status"><div className="success-toast-icon">✓</div><div className="success-toast-content"><strong>{registering ? "Welcome to Cravora!" : "Login successful!"}</strong><p>{registering ? "Your account is ready. Let's find something delicious!" : "Welcome back! We're happy to see you again."}</p></div><button className="success-toast-close" type="button" aria-label="Dismiss notification" onClick={() => setNotice(null)}>×</button></div>;
}
