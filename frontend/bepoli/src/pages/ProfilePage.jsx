import React, { useEffect, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import styles from "../assets/ProfilePage.module.css";

export default function ProfilePage() {
  const [user, setUser] = useState(null);
  const [isOwnProfile, setIsOwnProfile] = useState(false);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState("followers");
  const [modalUsers, setModalUsers] = useState([]);
  const [modalPage, setModalPage] = useState(1);
  const [modalHasMore, setModalHasMore] = useState(true);
  const [modalLoading, setModalLoading] = useState(false);

  const { id } = useParams();
  const navigate = useNavigate();

  useEffect(() => {
    async function loadUser() {
      try {
        let res;
        if (id) {
          res = await fetch(`/api/user/${id}`, { credentials: "include" });
          setIsOwnProfile(false);
        } else {
          res = await fetch("/api/user", { credentials: "include" });
          setIsOwnProfile(true);
        }
        if (!res.ok) throw new Error("Utente non trovato");
        const data = await res.json();

        if (id) {
          try {
            const fr = await fetch(`/api/follow-info/${data._id}`, {
              credentials: "include",
            });
            if (fr.ok) {
              const fd = await fr.json();
              data.isFollowing = fd.isFollowing;
            }
          } catch {}
        }

        setUser(data);
      } catch (err) {
        console.error(err);
        navigate("/login");
      }
    }

    loadUser();
  }, [id, navigate]);

  useEffect(() => {
    if (!user?._id) return;

    async function loadPosts() {
      try {
        const res = await fetch(
            `/api/user/${user._id}/posts?page=1&pageSize=12`,
            { credentials: "include" }
        );
        if (!res.ok) {
          console.error("Errore HTTP:", res.status, await res.text());
          setPosts([]);
          return;
        }
        const data = await res.json();
        setPosts(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error("Errore caricamento post", err);
      } finally {
        setLoading(false);
      }
    }

    loadPosts();
  }, [user]);

  const handleFollowToggle = async () => {
    if (!user) return;
    try {
      const res = await fetch(`/api/follow/${user._id}`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
      });
      const result = await res.json();
      if (res.ok) {
        setUser((prev) => ({
          ...prev,
          followersCount: result.followersCount,
          isFollowing: result.following,
        }));
      } else {
        alert("Errore: " + (result?.message || "Operazione non riuscita"));
      }
    } catch (err) {
      console.error("Errore follow/unfollow", err);
    }
  };

  const openModal = (type) => {
    setModalType(type);
    setModalUsers([]);
    setModalPage(1);
    setModalHasMore(true);
    setModalLoading(true);
    setModalOpen(true);
    loadMoreUsers(type, 1, true);
  };

  const loadMoreUsers = async (
      type = modalType,
      page = modalPage,
      reset = false
  ) => {
    if (!user || (!modalHasMore && !reset)) return;
    setModalLoading(true);

    const endpoint =
        type === "followers"
            ? `/api/user/${user._id}/followers?page=${page}&limit=12`
            : `/api/user/${user._id}/following?page=${page}&limit=12`;

    try {
      const res = await fetch(endpoint, { credentials: "include" });
      if (!res.ok) {
        console.error("Errore caricamento utenti:", res.status);
        setModalHasMore(false);
        return;
      }
      const data = await res.json();

      const newUsers =
          type === "followers" ? data.followers || [] : data.following || [];

      setModalUsers((prev) => (reset ? newUsers : [...prev, ...newUsers]));
      setModalPage(page + 1);
      setModalHasMore(newUsers.length >= 12);
    } catch (err) {
      console.error("Errore caricamento utenti modale", err);
      setModalHasMore(false);
    } finally {
      setModalLoading(false);
    }
  };

  const apriProfiloUtente = (u) => {
    if ((u._id || u.id) === user._id) navigate("/profile");
    else navigate(`/profile/${u._id || u.id}`);
    setModalOpen(false);
  };

  if (!user) return <p style={{ padding: 20 }}>Caricamento…</p>;

  return (
      <div className={styles.container}>
        <header className={styles.header}>
          <img
              src="/logobepoli.png"
              alt="Logo"
              className={styles.logo}
              onClick={() => navigate("/")}
          />
        </header>

        <nav className={styles.mainnav}>
          <Link to="/">Home</Link>
          <Link to="/search">Cerca</Link>
          <Link to="/profile" className={isOwnProfile ? styles.active : ""}>
            Profilo
          </Link>
        </nav>

        <section className={styles.info}>
          <img
              src={`/api/user-photo/${user._id}`}
              alt="Profilo"
              className={styles.profilePic}
              onError={(e) => (e.currentTarget.src = "/fotoprofilo.png")}
          />
          <div className={styles.nameSection}>
            <span className={styles.username}>{user.username}</span>
            <h2 className={styles.name}>{user.nome}</h2>
            <p className={styles.bio}>{user.bio || "Nessuna bio"}</p>

            <div className={styles.social}>
            <span
                role="button"
                style={{ cursor: "pointer" }}
                onClick={() => openModal("followers")}
            >
              Follower: {user.followersCount || 0}
            </span>
              <span
                  role="button"
                  style={{ cursor: "pointer" }}
                  onClick={() => openModal("following")}
              >
              Seguiti: {user.followingCount || 0}
            </span>
              <span>Post: {posts.length}</span>
            </div>

            {isOwnProfile ? (
                <button className="btn" onClick={() => navigate("/modificaprofilo")}>
                  Modifica profilo
                </button>
            ) : (
                <button className="btn" onClick={handleFollowToggle}>
                  {user.isFollowing ? "Smetti di seguire" : "Segui"}
                </button>
            )}
          </div>
        </section>

        <section className={styles.postSection}>
          <h3 style={{ marginBottom: 10 }}>
            {isOwnProfile ? "I tuoi post" : "Post"}
          </h3>
          {loading ? (
              <p>Caricamento post…</p>
          ) : (
              <div className={styles.postsContainer}>
                {posts.map((p) => (
                    <div key={p._id} className={styles.postCard}>
                      {p.imageUrl && (
                          <img
                              src={p.imageUrl}
                              alt="Post"
                              onError={(e) => (e.currentTarget.src = "/placeholder.png")}
                          />
                      )}
                      <div className={styles.postDesc}>{p.desc}</div>
                      <div className={styles.postMeta}>
                        ❤️ {p.likes} &nbsp; | &nbsp; 💬 {p.comments}
                      </div>
                    </div>
                ))}
              </div>
          )}
        </section>

        {modalOpen && (
            <div
                style={{
                  position: "fixed",
                  inset: 0,
                  background: "rgba(0,0,0,0.5)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  zIndex: 1000,
                }}
                onClick={() => setModalOpen(false)}
            >
              <div
                  style={{
                    background: "#fff",
                    padding: 20,
                    borderRadius: 8,
                    width: "90%",
                    maxWidth: 520,
                  }}
                  onClick={(e) => e.stopPropagation()}
              >
                <h2>{modalType === "followers" ? "Follower" : "Seguiti"}</h2>

                {modalLoading && <p>Caricamento utenti…</p>}
                {!modalLoading && modalUsers.length === 0 && (
                    <p>Nessun utente da mostrare</p>
                )}

                <ul style={{ listStyle: "none", padding: 0 }}>
                  {modalUsers.map((u) => (
                      <li
                          key={u.id || u._id}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 10,
                            padding: "8px 0",
                            cursor: "pointer",
                          }}
                          onClick={() => apriProfiloUtente(u)}
                      >
                        <img
                            src={
                                u.profilePicUrl || `/api/user-photo/${u.id || u._id}`
                            }
                            alt="Foto profilo"
                            style={{ width: 32, height: 32, borderRadius: "50%" }}
                            onError={(e) => (e.currentTarget.src = "/fotoprofilo.png")}
                        />
                        <span>
                    {u.username} ({u.nome})
                  </span>
                      </li>
                  ))}
                </ul>

                {modalHasMore && !modalLoading && (
                    <button className="btn" onClick={() => loadMoreUsers()}>
                      Carica altri
                    </button>
                )}
              </div>
            </div>
        )}
      </div>
  );
}
