

import { useEffect, useState } from "react";
import PostCard from "./PostCard";

export default function Feed({ location }) {
  const [posts, setPosts] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [finished, setFinished] = useState(false);
  const [loading, setLoading] = useState(false);
  const [likingIndex, setLikingIndex] = useState(null);

  const pageSize = 10;

  // 🔔 ascolta i post creati (da CreatePostForm) e normalizza
  useEffect(() => {
    function handleNewPost(e) {
      const p = e.detail || {};
      const user = (() => {
        try { return JSON.parse(sessionStorage.getItem("user") || "null"); }
        catch { return null; }
      })();

      const normalized = {
        _id: p._id || `temp-${Date.now()}`,
        userId: p.userId && p.userId._id
            ? p.userId
            : user
                ? { _id: user.id, username: user.username, nome: user.nome }
                : { _id: "me", username: "me", nome: "Tu" },
        desc: p.desc ?? "",
        location: p.location ?? (location || "Posizione sconosciuta"),
        createdAt: p.createdAt || new Date().toISOString(),
        imageUrl: p.imageUrl ?? null,
        likes: typeof p.likes === "number" ? p.likes : 0,
        liked: !!p.liked,
        comments: typeof p.comments === "number" ? p.comments : 0,
        commentsData: Array.isArray(p.commentsData) ? p.commentsData : [],
      };

      setPosts(prev =>
          prev.some(x => x._id === normalized._id) ? prev : [normalized, ...prev]
      );
    }

    window.addEventListener("post:created", handleNewPost);
    return () => window.removeEventListener("post:created", handleNewPost);
  }, [location]);

  // Carica post (filtro location + paginazione)
  const caricaPost = async (page = 1) => {
    if (loading || (finished && page !== 1)) return;
    setLoading(true);
    try {
      const locationParam = encodeURIComponent(
          (location || "Fuori dalle aree conosciute").replace(/^Vicino a:\s*/, "").trim()
      );

      const res = await fetch(
          `/api/posts?page=${page}&pageSize=${pageSize}&location=${locationParam}`,
          { credentials: "include" }
      );
      if (!res.ok) throw new Error(`Errore ${res.status}`);
      const data = await res.json();

      setPosts(prev => (page === 1 ? data : [...prev, ...data]));
      setCurrentPage(page);
      setFinished(data.length < pageSize);
    } catch (err) {
      console.error("Errore nel caricamento post:", err);
    } finally {
      setLoading(false);
    }
  };

  // Like
  const handleLike = async (postId, index) => {
    try {
      if (likingIndex === index) return; // evita doppio tap
      setLikingIndex(index);

      const csrf = sessionStorage.getItem("csrfToken");
      const res = await fetch(`/api/posts/${postId}/like`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-csrf-token": csrf },
        credentials: "include",
      });
      if (!res.ok) throw new Error(`Errore like ${res.status}`);

      const updated = await res.json(); // { liked, likesCount }
      setPosts(prev =>
          prev.map((p, i) =>
              i === index ? { ...p, likes: updated.likesCount, liked: updated.liked } : p
          )
      );
    } catch (err) {
      console.error("Errore like:", err);
    } finally {
      setLikingIndex(null);
    }
  };

  // Commento (aggiunge + aggiorna counter localmente)
  const handleComment = async (postId, index, text) => {
    if (!text.trim()) return;
    try {
      const csrf = sessionStorage.getItem("csrfToken");
      const res = await fetch(`/api/posts/${postId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-csrf-token": csrf },
        credentials: "include",
        body: JSON.stringify({ text }),
      });
      if (!res.ok) throw new Error(`Errore commento ${res.status}`);
      const updated = await res.json(); // { commentsCount }

      const me = (() => {
        try { return JSON.parse(sessionStorage.getItem("user") || "null"); }
        catch { return null; }
      })();

      const newComment = {
        _id: `tmp-${Date.now()}`,
        text,
        createdAt: new Date().toISOString(),
        user: me ? { _id: me.id, username: me.username, nome: me.nome } : null,
      };

      setPosts(prev =>
          prev.map((p, i) =>
              i === index
                  ? {
                    ...p,
                    comments: updated.commentsCount,
                    commentsData: [...(p.commentsData || []), newComment],
                  }
                  : p
          )
      );
    } catch (err) {
      console.error("Errore commento:", err);
    }
  };

  // Carica i commenti dal server quando serve
  const loadComments = async (postId, index) => {
    try {
      const res = await fetch(`/api/posts/${postId}`, { credentials: "include" });
      if (!res.ok) throw new Error(`Errore dettagli post ${res.status}`);
      const data = await res.json(); // ha comments con user{username}
      setPosts(prev =>
          prev.map((p, i) =>
              i === index
                  ? {
                    ...p,
                    comments: Array.isArray(data.comments) ? data.comments.length : p.comments,
                    commentsData: data.comments || [],
                  }
                  : p
          )
      );
    } catch (err) {
      console.error("Errore caricamento commenti:", err);
    }
  };

  // ricarica quando cambia la location
  useEffect(() => {
    setFinished(false);
    setCurrentPage(1);
    caricaPost(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location]);

  return (
      <main className="feed-container">
        {posts.map((post, i) => (
            <PostCard
                key={post._id || `row-${i}`}      // ✅ key sempre unica
                post={post}
                index={i}
                handleLike={handleLike}
                handleComment={handleComment}
                loadComments={loadComments}
            />
        ))}

        {!finished && (
            <button onClick={() => caricaPost(currentPage + 1)} disabled={loading}>
              {loading ? "Caricamento..." : "Carica altri"}
            </button>
        )}
      </main>
  );
}
