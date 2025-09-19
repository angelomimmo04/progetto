import { useEffect, useRef, useState } from "react";

export default function CreatePostForm({ onCreated, currentLocation }) {
  const [desc, setDesc] = useState("");
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef(null);

  // Anteprima immagine
  useEffect(() => {
    if (!file) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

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

    const hasText = desc.trim().length > 0;
    const hasImage = !!file;
    if (!hasText && !hasImage) {
      setError("Scrivi qualcosa o carica una foto.");
      return;
    }

    try {
      setSubmitting(true);

      const csrf = await ensureCsrf();
      const form = new FormData();
      form.append("desc", desc.trim());

      // usa il nome zona, NON coordinate
      if (currentLocation) form.append("location", currentLocation);
      if (file) form.append("image", file);

      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { "x-csrf-token": csrf },
        credentials: "include",
        body: form,
      });

      if (!res.ok) throw new Error(`Errore creazione post (${res.status})`);
      const data = await res.json();

      // Normalizza ed emetti evento per il Feed
      const me = (() => {
        try { return JSON.parse(sessionStorage.getItem("user") || "null"); }
        catch { return null; }
      })();

      const normalized = {
        _id: data._id,
        userId: me
            ? { _id: me.id, username: me.username, nome: me.nome }
            : { _id: "me", username: "me", nome: "Tu" },
        desc: data.desc ?? desc.trim(),
        location: data.location ?? (currentLocation || "Posizione sconosciuta"),
        createdAt: data.createdAt || new Date().toISOString(),
        imageUrl: data.image ? `/api/post-image/${data._id}` : (data.imageUrl || null),
        likes: 0,
        liked: false,
        comments: 0,
        commentsData: [],
      };

      window.dispatchEvent(new CustomEvent("post:created", { detail: normalized }));

      // reset UI
      setDesc("");
      setFile(null);
      setPreview(null);
      if (onCreated) onCreated(data);
    } catch (err) {
      console.error("Errore creazione post:", err);
      setError("Errore durante la creazione del post.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
      <form onSubmit={handleSubmit} className="create-post-section">
      <textarea
          value={desc}
          onChange={(e) => setDesc(e.target.value)}
          placeholder="Scrivi qualcosa…"
          id="postDescInput"
      />
        <input
            type="file"
            ref={fileRef}
            accept="image/*"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
        />
        {preview && <img src={preview} alt="Anteprima" style={{ maxWidth: "100%" }} />}
        {error && <p id="createPostError">{error}</p>}
        <button type="submit" disabled={submitting} className="post-submit-button">
          {submitting ? "Pubblico..." : "Pubblica"}
        </button>
      </form>
  );
}
