import React, { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";

export default function SearchPage() {
  const [utenteLoggato, setUtenteLoggato] = useState(null);
  const [risultati, setRisultati] = useState([]);
  const [recenti, setRecenti] = useState([]);
  const [queryCorrente, setQueryCorrente] = useState("");
  const [paginaCorrente, setPaginaCorrente] = useState(1);
  const [fineLista, setFineLista] = useState(false);
  const [loading, setLoading] = useState(false);
  const timeoutRef = useRef(null);

  const limitePerPagina = 10;
  const navigate = useNavigate();

  useEffect(() => {
    fetch("/api/user", { credentials: "include" })
      .then((res) => (res.ok ? res.json() : null))
      .then(setUtenteLoggato)
      .catch(() => setUtenteLoggato(null));
  }, []);

  const mostraRecenti = () => {
    fetch("/api/recent-users", { credentials: "include" })
      .then((res) => (res.ok ? res.json() : []))
      .then(setRecenti)
      .catch(console.error);
  };
  useEffect(() => {
    mostraRecenti();
  }, []);

  const salvaInCronologia = (utente) => {
    fetch(`/api/visit-user/${utente.id || utente._id}`, {
      method: "POST",
      credentials: "include",
    })
      .then(() => mostraRecenti())
      .catch(console.error);
  };

  const cercaUtente = async (query, page = 1) => {
    if (!query) {
      setRisultati([]);
      setPaginaCorrente(1);
      setFineLista(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(
        `/api/search-users?q=${encodeURIComponent(query)}&page=${page}&limit=${limitePerPagina}`,
        { credentials: "include" }
      );
      if (!res.ok) {
        setFineLista(true);
        setRisultati([{ id: "error", username: `Errore ${res.status}` }]);
        return;
      }
      const data = await res.json();
      let utenti = Array.isArray(data.results) ? data.results : [];
      if (utenteLoggato) {
        utenti = utenti.filter(
          (u) => (u.id || u._id) !== (utenteLoggato._id || utenteLoggato.id)
        );
      }
      setRisultati(page === 1 ? utenti : (prev) => [...prev, ...utenti]);
      setFineLista(page * limitePerPagina >= (data.totalCount || utenti.length));
      setPaginaCorrente(page);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    clearTimeout(timeoutRef.current);
    const value = e.target.value.trim();
    setQueryCorrente(value);
    setPaginaCorrente(1);
    timeoutRef.current = setTimeout(() => cercaUtente(value, 1), 300);
  };

  const handleLoadMore = () => {
    if (!fineLista && !loading && queryCorrente) {
      cercaUtente(queryCorrente, paginaCorrente + 1);
    }
  };

  const apriProfilo = (user) => {
    salvaInCronologia(user);
    const id = user.id || user._id;
    if (utenteLoggato && id === (utenteLoggato._id || utenteLoggato.id)) {
      navigate("/profile");
    } else {
      navigate(`/profile/${id}`);
    }
  };

  return (
    <div className="page">
      <div
        style={{
          maxWidth: 720,
          margin: "0 auto",
          background: "#fff",
          border: "1px solid #eaeaea",
          borderRadius: 12,
          padding: 16,
          boxShadow: "0 2px 6px rgba(0,0,0,.06)",
        }}
      >
        <h2 style={{ marginBottom: 12 }}>Cerca utente</h2>

        <input
          type="text"
          placeholder="Scrivi un username…"
          value={queryCorrente}
          onChange={handleInputChange}
          style={{
            width: "100%",
            padding: "12px 16px",
            border: "1px solid #ccc",
            borderRadius: 10,
            fontSize: 16,
            marginBottom: 16,
            background: "#fafafa",
          }}
        />

        <div id="risultati" style={{ marginBottom: 16 }}>
          {risultati.map((user) => (
            <div
              key={user.id || user._id}
              onClick={() => apriProfilo(user)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === "Enter" && apriProfilo(user)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: "10px 14px",
                margin: "8px 0",
                borderRadius: 10,
                cursor: "pointer",
                backgroundColor: "#fff",
                border: "1px solid #e1e4e8",
              }}
            >
              <img
                src={user.profilePicUrl || "fotoprofilo.png"}
                onError={(e) => (e.currentTarget.src = "fotoprofilo.png")}
                alt="avatar"
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: "50%",
                  objectFit: "cover",
                  border: "2px solid #ccc",
                }}
              />
              <strong>{user.username}</strong>
            </div>
          ))}
        </div>

        {!fineLista && risultati.length > 0 && (
          <button
            className="btn"
            onClick={handleLoadMore}
            disabled={loading}
            style={{ display: "block", margin: "10px auto 0" }}
          >
            {loading ? "Caricamento..." : "Carica altri"}
          </button>
        )}

        <h3 style={{ marginTop: 22 }}>Visitati di recente</h3>
        <div id="recenti">
          {recenti.map((user) => (
            <div
              key={user.id || user._id}
              onClick={() => apriProfilo(user)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: "10px 14px",
                margin: "8px 0",
                borderRadius: 10,
                cursor: "pointer",
                backgroundColor: "#fff",
                border: "1px solid #e1e4e8",
              }}
            >
              <img
                src={user.profilePicUrl || "fotoprofilo.png"}
                onError={(e) => (e.currentTarget.src = "fotoprofilo.png")}
                alt="avatar"
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: "50%",
                  objectFit: "cover",
                  border: "2px solid #ccc",
                }}
              />
              <strong>{user.username}</strong>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

