import { useState } from "react";

export default function PostCard({ post, index, handleLike, handleComment, loadComments }) {
  const [showComments, setShowComments] = useState(false);
  const [commentInput, setCommentInput] = useState("");

  // fallback sicuri autore
  const authorId = post?.userId?._id || null;
  const authorName = post?.userId?.nome || post?.userId?.username || "Utente";
  const authorHref = authorId ? `/profile/${authorId}` : "#";

  const toggleComments = async () => {
    const next = !showComments;
    setShowComments(next);
    if (next && (!post.commentsData || post.commentsData.length === 0)) {
      await loadComments(post._id, index);
    }
  };

  return (
      <article className="post-card">
        <header className="post-header">
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <img
                src={authorId ? `/api/user-photo/${authorId}` : "fotoprofilo.png"}
                alt="Profilo"
                style={{ width: 32, height: 32, borderRadius: "50%", objectFit: "cover" }}
                onError={(e) => (e.target.src = "fotoprofilo.png")}
            />
            {authorId ? (
                <a href={authorHref} style={{ color: "blue", textDecoration: "none" }}>
                  {authorName}
                </a>
            ) : (
                <span>{authorName}</span>
            )}
          </div>

          <p className="post-location">{post?.location || "Posizione sconosciuta"}</p>
          <time>{post?.createdAt ? new Date(post.createdAt).toLocaleString("it-IT") : ""}</time>
        </header>

        {post?.imageUrl && (
            <div className="post-image-container">
              <img
                  src={post.imageUrl}
                  alt="Post"
                  className="post-image"
                  onError={(e) => (e.target.src = "placeholder.png")}
              />
            </div>
        )}

        <div className="post-actions">
          <button
              type="button"
              className={`like-btn ${post.liked ? "is-liked" : ""}`}
              onClick={() => handleLike(post._id, index)}
              aria-label={post.liked ? "Rimuovi like" : "Metti like"}
          >
            {post.liked ? (
                <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
                  <path
                      d="M12.1 21.35l-1.1-.99C5.14 15.24 2 12.36 2 8.9 2 6.28 4.1 4.2 6.7 4.2c1.61 0 3.15.75 4.1 1.96A5.37 5.37 0 0 1 14.9 4.2c2.6 0 4.7 2.08 4.7 4.7 0 3.46-3.14 6.34-8.0 11.46l-1.5 1z"
                      fill="currentColor"
                  />
                </svg>
            ) : (
                <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
                  <path
                      d="M16.5 3.5c-1.74 0-3.41.81-4.5 2.09A6.02 6.02 0 0 0 7.5 3.5 5.5 5.5 0 0 0 2 9c0 3.54 3.04 6.41 7.68 10.66l1.32 1.18 1.32-1.18C18.96 15.41 22 12.54 22 9a5.5 5.5 0 0 0-5.5-5.5Z"
                      fill="none"
                      stroke="black"
                      strokeWidth="2"
                      strokeLinejoin="round"
                  />
                </svg>
            )}
            <span className="like-count">{post.likes}</span>
          </button>

          <button type="button" className="comment-btn" onClick={toggleComments}>
            💬 <span className="comment-count">{post.comments}</span>
          </button>
        </div>

        <div className="post-description">
          <p className="post-desc-text">{post?.desc || ""}</p>
        </div>

        {showComments && (
            <div className="comment-section">
              <ul className="comments-list">
                {(post.commentsData || []).map((c, idx) => {
                  const user = c?.user || c?.userId || {};
                  const uname = user?.username || user?.nome || "utente";
                  const userId = user?._id || null;
                  const userHref = userId ? `/profile/${userId}` : "#";
                  return (
                      <li key={c._id || idx} className="comment-item" style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "8px" }}>
                        <img
                            src={userId ? `/api/user-photo/${userId}` : "fotoprofilo.png"}
                            alt="Profilo"
                            style={{ width: 24, height: 24, borderRadius: "50%", objectFit: "cover" }}
                            onError={(e) => (e.target.src = "fotoprofilo.png")}
                        />
                        <div>
                          {userId ? (
                              <a href={userHref} style={{ fontWeight: "bold", color: "blue", textDecoration: "none" }}>
                                {uname}
                              </a>
                          ) : (
                              <span style={{ fontWeight: "bold" }}>{uname}</span>
                          )}
                          <span> {c.text}</span>
                          <span className="comment-date"> • {c.createdAt ? new Date(c.createdAt).toLocaleString("it-IT") : ""}</span>
                        </div>
                      </li>
                  );
                })}
              </ul>

              <div className="comment-form">
                <input
                    type="text"
                    className="comment-input"
                    placeholder="Scrivi un commento…"
                    value={commentInput}
                    onChange={(e) => setCommentInput(e.target.value)}
                    onKeyDown={async (e) => {
                      if (e.key === "Enter" && commentInput.trim()) {
                        await handleComment(post._id, index, commentInput);
                        setCommentInput("");
                      }
                    }}
                />
                <button
                    className="comment-submit"
                    onClick={async () => {
                      if (!commentInput.trim()) return;
                      await handleComment(post._id, index, commentInput);
                      setCommentInput("");
                    }}
                >
                  Invia
                </button>
              </div>
            </div>
        )}
      </article>
  );
}
