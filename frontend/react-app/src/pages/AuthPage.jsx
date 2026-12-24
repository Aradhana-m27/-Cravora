import { useState } from "react";
import SiteHeader from "../components/SiteHeader.jsx";
import SiteFooter from "../components/SiteFooter.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { api } from "../services/api.js";
import { imagePath } from "../services/assets.js";

export default function AuthPage({ registering = false }) {
  const { signIn } = useAuth();
  const [values, setValues] = useState({ full_name: "", email: "", email_or_username: "", username: "", phone_number: "", password: "", confirm_password: "" });
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  function update(event) {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError(false);
    setMessage(registering ? "Creating your account…" : "Signing you in…");
    const payload = registering
      ? { full_name: values.full_name, email: values.email, username: values.username, phone_number: values.phone_number, password: values.password, confirm_password: values.confirm_password }
      : { email_or_username: values.email_or_username, password: values.password };
    try {
      const result = await api.post(registering ? "/auth/register/" : "/auth/login/", payload);
      signIn(result.token, result.user || null);
      sessionStorage.setItem("cravoraLoginSuccess", JSON.stringify({ type: registering ? "register" : "login" }));
      window.location.href = "index.html";
    } catch (requestError) {
      setError(true);
      setMessage(requestError.message);
      setSubmitting(false);
    }
  }

  return (
    <div className={`auth-page${registering ? "" : " login-page"}`}>
      <SiteHeader authLabel={registering ? "Sign in" : "Create account"} authHref={registering ? "login.html" : "register.html"} />
      <main className="auth-content"><section className={`auth-card${registering ? " auth-card-register" : ""}`} aria-labelledby={registering ? "register-title" : "login-title"}>
        <div className="auth-image-panel"><img src={imagePath(registering ? "category-pastries.jpg" : "front login pic.jpg")} alt={registering ? "Freshly baked pastries arranged in a bakery display" : "Cravora's featured food presentation"} /><div className="auth-image-copy"><span className="eyebrow">{registering ? "A SEAT AT OUR TABLE" : "WELCOME BACK"}</span><p>{registering ? "Save your favourites and make every craving count." : "Your next lovely meal is just around the corner."}</p></div></div>
        <div className="auth-form-panel"><a href="index.html" className="auth-back-link">← Back to Cravora</a><span className="eyebrow">{registering ? "LET’S GET YOU STARTED" : "GOOD TO SEE YOU"}</span><h1 id={registering ? "register-title" : "login-title"}>{registering ? "Create your account" : "Sign in"}</h1><p className="auth-intro">{registering ? "A few details, then you’re ready to explore." : "Log in to revisit favourites and keep up with your orders."}</p>
          <form className="auth-form" onSubmit={submit}>
            {registering ? <><div className="form-group"><label htmlFor="register-name">Full name</label><input id="register-name" name="full_name" type="text" autoComplete="name" placeholder="Your name" required value={values.full_name} onChange={update} /></div><div className="form-group"><label htmlFor="register-email">Email address</label><input id="register-email" name="email" type="email" autoComplete="email" placeholder="you@example.com" required value={values.email} onChange={update} /></div><div className="auth-form-row"><div className="form-group"><label htmlFor="register-username">Username</label><input id="register-username" name="username" type="text" autoComplete="username" placeholder="Choose a username" required value={values.username} onChange={update} /></div><div className="form-group"><label htmlFor="register-phone">Phone number</label><input id="register-phone" name="phone_number" type="tel" autoComplete="tel" placeholder="Your phone number" value={values.phone_number} onChange={update} /></div></div><div className="auth-form-row"><div className="form-group"><label htmlFor="register-password">Password</label><input id="register-password" name="password" type="password" autoComplete="new-password" placeholder="Create a password" minLength={8} required value={values.password} onChange={update} /></div><div className="form-group"><label htmlFor="register-confirm-password">Confirm password</label><input id="register-confirm-password" name="confirm_password" type="password" autoComplete="new-password" placeholder="Type it again" minLength={8} required value={values.confirm_password} onChange={update} /></div></div></> : <><div className="form-group"><label htmlFor="login-email">Email or username</label><input id="login-email" name="email_or_username" type="text" autoComplete="username" placeholder="you@example.com" required value={values.email_or_username} onChange={update} /></div><div className="form-group"><label htmlFor="login-password">Password</label><input id="login-password" name="password" type="password" autoComplete="current-password" placeholder="Enter your password" required value={values.password} onChange={update} /></div></>}
            <button type="submit" className="btn btn-primary auth-submit" disabled={submitting}>{submitting ? "Please wait…" : registering ? "Create account" : "Sign in"}</button>
          </form>
          <p className={`auth-message${error ? " is-error" : ""}`} role="status" aria-live="polite">{message}</p>
          <p className="auth-switch">{registering ? <>Already have an account? <a href="login.html">Sign in</a></> : <>New to Cravora? <a href="register.html">Create an account</a></>}</p>
          <p className="auth-preview-note">{registering ? "Cravora creates a customer account only. Passwords are handled by Django’s password system." : "Your password is sent to Django over the local development connection and checked by the account API."}</p>
        </div>
      </section></main>
      <SiteFooter />
    </div>
  );
}
