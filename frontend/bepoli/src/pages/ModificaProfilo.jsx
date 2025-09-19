// src/pages/ModificaProfilo.jsx
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

export default function ModificaProfilo() {
  const [bio, setBio] = useState("");
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  // carica dati utente per precompilare bio e mostrare foto attuale
  useEffect(() => {
    (async () => {
      try {
        const r = await fetch("/api/user", { credentials: "include" });
        if (!r.ok) return;
        const u = await r.json();
        setBio(u.bio || "");
        // non carico l'immagine binaria: la mostro via URL /api/user-photo/:id
        setPreview(`/api/user-photo/${u._id}`);
      } catch {}
    })();
  }, []);

  // anteprima immagine nuova
  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  // assicura token CSRF (se non presente)
  async function ensureCsrf() {
    const token = sessionStorage.getItem("csrfToken");
    if (token) return token;
    const r = await fetch("/csrf-token", { credentials: "include" });
    const d = await r.json();
    sessionStorage.setItem("csrfToken", d.csrfToken);
    return d.csrfToken;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    try {
      setSubmitting(true);
      const csrf = await ensureCsrf();

      const form = new FormData();
      form.append("bio", bio);
      if (file) form.append("profilePic", file);

      const r = await fetch("/api/update-profile", {
        method: "POST",
        credentials: "include",
        headers: { "x-csrf-token": csrf }, // il backend legge anche x-csrf-token
        body: form,
      });

      if (!r.ok) {
        const msg = await r.text();
        throw new Error(`Errore aggiornamento profilo (${r.status}): ${msg}`);
      }

      // opzionale: aggiorna user in sessione se vuoi ricaricare subito l’avatar altrove
      alert("Profilo aggiornato!");
      navigate("/profile");
    } catch (err) {
      console.error(err);
      setError("Aggiornamento fallito. Riprova.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div style={{ maxWidth: 600, margin: "20px auto", padding: 16, background: "#fff", borderRadius: 12, border: "1px solid #e5e7eb" }}>
      <h2 style={{ marginBottom: 12 }}>Modifica profilo</h2>

      <form onSubmit={handleSubmit} style={{ display: "grid", gap: 12 }}>
        {/* anteprima immagine */}
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <img
            src={preview || "/fotoprofilo.png"}
            onError={(e) => (e.currentTarget.src = "/fotoprofilo.png")}
            alt="Anteprima"
            style={{ width: 96, height: 96, borderRadius: "50%", objectFit: "cover", border: "1px solid #ddd" }}
          />
          <label style={{ display: "inline-block" }}>

            <input
              type="file"
              accept="image/*"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
          </label>
        </div>

        <label>
          <div style={{ marginBottom: 6 }}>Bio</div>
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            rows={4}
            style={{ width: "100%", padding: 8, border: "1px solid #ccc", borderRadius: 8 }}
            placeholder="Scrivi qualcosa su di te…"
          />
        </label>

        {error && <div style={{ color: "crimson", fontSize: 14 }}>{error}</div>}

        <div style={{ display: "flex", gap: 8 }}>
          <button
            type="button"
            onClick={() => navigate(-1)}
            style={{ padding: "10px 16px", borderRadius: 8, border: "1px solid #ddd", background: "#f3f4f6" }}
          >
            Annulla
          </button>

          <button
            type="submit"
            disabled={submitting}
            style={{ padding: "10px 16px", borderRadius: 8, border: "none", background: "#2563eb", color: "#fff" }}
          >
            {submitting ? "Salvataggio…" : "Salva"}
          </button>
        </div>
      </form>
    </div>
  );
}
