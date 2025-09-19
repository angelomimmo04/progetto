import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import styles from "../assets/Register.module.css";

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || "";

export default function Register() {
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [csrfToken, setCsrfToken] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  // CSRF token
  useEffect(() => {
    const csrfUrl = BACKEND_URL ? `${BACKEND_URL}/csrf-token` : `/csrf-token`;
    fetch(csrfUrl, { credentials: "include" })
      .then((res) => res.json())
      .then((data) => setCsrfToken(data.csrfToken))
      .catch((err) => console.error("Errore CSRF:", err));
  }, []);

  // Submit registrazione
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      setError("Le password non coincidono");
      return;
    }
    if (!csrfToken) {
      setError("CSRF token mancante, ricarica la pagina");
      return;
    }

    setLoading(true);
    try {
      const url = BACKEND_URL ? `${BACKEND_URL}/register` : `/register`;
      const res = await fetch(url, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          "csrf-token": csrfToken,
        },
        body: JSON.stringify({ nome: name, username, password }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.message || "Errore durante la registrazione");
        return;
      }

      alert("Registrazione completata! Effettua il login.");
      navigate("/login");
    } catch (err) {
      console.error("Errore di rete:", err);
      setError("Errore di rete");
    } finally {
      setLoading(false);
    }
  };

  // Google Sign-In (opzionale anche qui: login diretto)
  useEffect(() => {
    const initGsi = () => {
      if (!window.google || window.__gsi_register_inited) return;
      window.__gsi_register_inited = true;

      window.google.accounts.id.initialize({
        client_id:
          "42592859457-ausft7g5gohk7mf96st2047ul9rk8o0v.apps.googleusercontent.com",
        callback: async (response) => {
          try {
            const url = BACKEND_URL ? `${BACKEND_URL}/auth/google` : `/auth/google`;
            const res = await fetch(url, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              credentials: "include",
              body: JSON.stringify({ id_token: response.credential }),
            });

            if (!res.ok) throw new Error("Errore login Google");
            // Registrazione/login completata via Google -> vai in Home
            alert("Login effettuato con Google!");
            navigate("/");
          } catch (err) {
            console.error(err);
            alert("Errore durante il login con Google");
          }
        },
      });

      const btn = document.getElementById("googleSignInButton");
      if (btn) {
        window.google.accounts.id.renderButton(btn, {
          theme: "outline",
          size: "large",
        });
      }
    };

    if (window.google) {
      initGsi();
    } else {
      const s = document.createElement("script");
      s.src = "https://accounts.google.com/gsi/client";
      s.async = true;
      s.defer = true;
      s.onload = initGsi;
      document.body.appendChild(s);
    }
  }, []);

  return (
    <div className={styles.registerPage}>
      <header>
        <img src="/logobepoli.png" alt="Logo" className={styles.logo} />
      </header>

      <form onSubmit={handleSubmit} className={styles.form}>
        <h2>BePoli</h2>
        <h3>Condividi il momento, solo con chi lo vive</h3>

        <input
          type="text"
          placeholder="Nome"
          value={name}
          required
          onChange={(e) => setName(e.target.value)}
          autoComplete="name"
        />
        <input
          type="text"
          placeholder="Username"
          value={username}
          required
          onChange={(e) => setUsername(e.target.value)}
          autoComplete="username"
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          required
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="new-password"
        />
        <input
          type="password"
          placeholder="Conferma Password"
          value={confirmPassword}
          required
          onChange={(e) => setConfirmPassword(e.target.value)}
          autoComplete="new-password"
        />

        <button type="submit" disabled={!csrfToken || loading}>
          {loading ? "Invio..." : "Registrati"}
        </button>

        {error && <p className={styles.error}>{error}</p>}

        <div className={styles.loginLink}>
          <span>Sei già iscritto?</span> <Link to="/login">Accedi</Link>
        </div>
      </form>

      <span>oppure</span>
      <div id="googleSignInButton" className={styles.googleWrapper}></div>
    </div>
  );
}



