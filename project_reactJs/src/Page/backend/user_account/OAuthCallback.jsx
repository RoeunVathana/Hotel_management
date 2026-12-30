import { useEffect, useState } from "react";
import { AlertCircle, LoaderCircle, ShieldCheck } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Request from "../../util/Request";
import { setStoreUser } from "../../localStorage/userStore";
import "./oauth-callback.css";

const errorMessages = {
  google_sign_in_cancelled: "Google sign-in was cancelled.",
  google_not_configured: "Google sign-in is not configured on this server yet.",
  google_sign_in_failed: "Google sign-in could not be completed.",
  google_identity_missing: "Google did not return a valid identity.",
  google_email_not_verified: "Your Google email must be verified.",
  account_inactive: "This hotel account is inactive. Contact an administrator.",
};

const OAuthCallback = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [error, setError] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const code = searchParams.get("code");
      const providerError = searchParams.get("error");
      if (providerError) {
        setError(errorMessages[providerError] || "Google sign-in failed.");
        return;
      }
      if (!code) {
        setError("Google sign-in code is missing.");
        return;
      }

      Request("/api/user/google/exchange", "POST", { code })
        .then((response) => {
          if (!response?.token) throw new Error("Google sign-in token is missing.");
          setStoreUser(response.token, true);
          navigate("/", { replace: true });
        })
        .catch((requestError) => {
          setError(requestError?.response?.data?.message || requestError?.message || "Google sign-in failed.");
        });
    }, 0);

    return () => window.clearTimeout(timer);
  }, [navigate, searchParams]);

  return (
    <main className="oauth-callback-page">
      <section className="oauth-callback-card">
        <div className="oauth-callback-icon">{error ? <AlertCircle size={28} /> : <ShieldCheck size={28} />}</div>
        <span className="oauth-callback-kicker">BABEL OPERATIONS</span>
        <h1>{error ? "Sign-in unavailable" : "Securely signing you in"}</h1>
        <p>{error || "Verifying your Google account and preparing your hotel workspace."}</p>
        {!error && <LoaderCircle className="oauth-callback-loader" size={22} />}
        {error && <button type="button" onClick={() => navigate("/login", { replace: true })}>Back to login</button>}
      </section>
    </main>
  );
};

export default OAuthCallback;
