import { useEffect, useMemo, useState } from "react";
import { Heart, MessageCircle, ImagePlus, LogOut, Send, Users, Sparkles, X, LoaderCircle } from "lucide-react";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const asset = (path) => path ? `${API.replace(/\/api\/?$/, "")}${path}` : "";

async function request(path, options = {}, token) {
  const headers = { ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (!(options.body instanceof FormData) && options.body) headers["Content-Type"] = "application/json";
  const response = await fetch(`${API}${path}`, { ...options, headers });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Something went wrong.");
  return data;
}

function initials(name = "U") {
  return name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase();
}
function timeAgo(date) {
  const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
  if (seconds < 60) return "Just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
}

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem("threew_token") || "");
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem("threew_user") || "null"));
  const [authMode, setAuthMode] = useState("login");
  const [authForm, setAuthForm] = useState({ name: "", email: "", password: "" });
  const [posts, setPosts] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [text, setText] = useState("");
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState("");
  const [commentDrafts, setCommentDrafts] = useState({});
  const [expanded, setExpanded] = useState({});
  const [loading, setLoading] = useState(false);
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function loadFeed(nextPage = 1, append = false) {
    setLoading(true);
    try {
      const data = await request(`/posts?page=${nextPage}&limit=10`);
      setPosts((current) => append ? [...current, ...data.posts] : data.posts);
      setPage(data.page); setPages(data.pages);
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }

  useEffect(() => { loadFeed(1); }, []);
  useEffect(() => {
    if (!token) return;
    request("/auth/me", {}, token).then((data) => {
      setUser(data.user); localStorage.setItem("threew_user", JSON.stringify(data.user));
    }).catch(() => logout());
  }, []);

  function logout() {
    localStorage.removeItem("threew_token"); localStorage.removeItem("threew_user");
    setToken(""); setUser(null); setNotice("You have been logged out.");
  }

  async function handleAuth(event) {
    event.preventDefault(); setError("");
    try {
      const endpoint = authMode === "signup" ? "/auth/signup" : "/auth/login";
      const data = await request(endpoint, { method: "POST", body: JSON.stringify(authForm) });
      localStorage.setItem("threew_token", data.token);
      localStorage.setItem("threew_user", JSON.stringify(data.user));
      setToken(data.token); setUser(data.user); setAuthForm({ name: "", email: "", password: "" });
      setNotice(authMode === "signup" ? "Account created. Welcome!" : "Welcome back!");
    } catch (err) { setError(err.message); }
  }

  function chooseImage(file) {
    if (!file) return;
    if (!file.type.startsWith("image/")) { setError("Please choose an image file."); return; }
    if (file.size > 5 * 1024 * 1024) { setError("Image must be 5 MB or smaller."); return; }
    setImage(file); setPreview(URL.createObjectURL(file)); setError("");
  }

  async function createPost(event) {
    event.preventDefault(); setError("");
    if (!text.trim() && !image) { setError("Add some text or choose an image first."); return; }
    const form = new FormData(); form.append("text", text); if (image) form.append("image", image);
    setPosting(true);
    try {
      const data = await request("/posts", { method: "POST", body: form }, token);
      setPosts((current) => [data.post, ...current]); setText(""); setImage(null);
      if (preview) URL.revokeObjectURL(preview); setPreview(""); setNotice("Your post is live!");
    } catch (err) { setError(err.message); }
    finally { setPosting(false); }
  }

  async function toggleLike(postId) {
    if (!token) { setError("Please log in to like a post."); return; }
    try {
      const data = await request(`/posts/${postId}/like`, { method: "POST" }, token);
      setPosts((current) => current.map((post) => post._id === postId ? { ...post, likes: data.likes } : post));
    } catch (err) { setError(err.message); }
  }

  async function addComment(postId) {
    if (!token) { setError("Please log in to comment."); return; }
    const comment = (commentDrafts[postId] || "").trim();
    if (!comment) return;
    try {
      const data = await request(`/posts/${postId}/comments`, { method: "POST", body: JSON.stringify({ text: comment }) }, token);
      setPosts((current) => current.map((post) => post._id === postId ? { ...post, comments: data.comments } : post));
      setCommentDrafts((current) => ({ ...current, [postId]: "" }));
      setExpanded((current) => ({ ...current, [postId]: true }));
    } catch (err) { setError(err.message); }
  }

  const totalLikes = useMemo(() => posts.reduce((sum, post) => sum + (post.likes?.length || 0), 0), [posts]);

  return <div className="app-shell">
    <header className="topbar">
      <a className="brand" href="#"><span className="brand-mark"><Sparkles size={19}/></span><span>socially<span className="brand-dot">.</span></span></a>
      <nav><a className="nav-active" href="#feed">Community</a><a href="#create">Create post</a></nav>
      <div className="account-area">{user ? <><div className="mini-avatar">{initials(user.name)}</div><span className="account-name">{user.name}</span><button className="icon-button" onClick={logout} title="Log out"><LogOut size={18}/></button></> : <button className="login-top" onClick={() => document.getElementById("auth-card")?.scrollIntoView({ behavior: "smooth" })}>Log in</button>}</div>
    </header>

    <main className="layout">
      <aside className="left-column">
        <section className="welcome-card">
          <div className="welcome-icon"><Users size={22}/></div>
          <p className="eyebrow">YOUR COMMUNITY</p>
          <h1>Good ideas grow when we share.</h1>
          <p className="muted">A friendly space to share thoughts, moments and inspiration.</p>
          <a className="text-link" href="#create">Share something <span>↗</span></a>
        </section>
        <section className="stats-card">
          <p className="eyebrow">FEED SNAPSHOT</p>
          <div className="stat-line"><span>Posts loaded</span><strong>{posts.length}</strong></div>
          <div className="stat-line"><span>Likes on this page</span><strong>{totalLikes}</strong></div>
          <div className="stat-line"><span>Community</span><strong>Everyone</strong></div>
        </section>
        {!user && <section className="auth-card" id="auth-card">
          <div className="auth-heading"><div><p className="eyebrow">JOIN THE COMMUNITY</p><h2>{authMode === "login" ? "Welcome back" : "Create account"}</h2></div><span className="auth-spark">✳</span></div>
          <form onSubmit={handleAuth} className="auth-form">
            {authMode === "signup" && <label>Your name<input value={authForm.name} onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })} placeholder="e.g. Alex Morgan" required maxLength={40}/></label>}
            <label>Email address<input type="email" value={authForm.email} onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })} placeholder="you@example.com" required/></label>
            <label>Password<input type="password" value={authForm.password} onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })} placeholder="At least 6 characters" minLength={6} required/></label>
            <button className="primary-button full" type="submit">{authMode === "login" ? "Log in" : "Sign up"}</button>
          </form>
          <p className="switch-auth">{authMode === "login" ? "New here?" : "Already have an account?"} <button onClick={() => { setAuthMode(authMode === "login" ? "signup" : "login"); setError(""); }}>{authMode === "login" ? "Create an account" : "Log in"}</button></p>
        </section>}
      </aside>

      <section className="feed-column" id="feed">
        <div className="feed-heading"><div><p className="eyebrow">THE SOCIAL SPACE</p><h2>Community feed</h2><p className="muted">See what everyone is talking about.</p></div><span className="live-pill"><i/> LIVE FEED</span></div>
        {notice && <div className="notice" role="status">{notice}<button onClick={() => setNotice("")}><X size={15}/></button></div>}
        {error && <div className="error-message" role="alert">{error}<button onClick={() => setError("")}><X size={15}/></button></div>}

        {user && <form className="composer card" id="create" onSubmit={createPost}>
          <div className="composer-top"><div className="avatar">{initials(user.name)}</div><div><strong>Share an update, {user.name.split(" ")[0]}</strong><p className="muted">What's on your mind today?</p></div></div>
          <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Write something worth sharing..." maxLength={2000}/>
          {preview && <div className="preview-wrap"><img src={preview} alt="Selected upload preview"/><button type="button" className="remove-image" onClick={() => { setImage(null); URL.revokeObjectURL(preview); setPreview(""); }}><X size={16}/></button></div>}
          <div className="composer-bottom"><label className="upload-label"><ImagePlus size={18}/> Add photo<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={(e) => chooseImage(e.target.files?.[0])}/></label><span className="char-count">{text.length}/2000</span><button className="primary-button post-button" disabled={posting}>{posting ? <><LoaderCircle className="spin" size={16}/> Posting</> : <><Send size={15}/> Share post</>}</button></div>
        </form>}
        {!user && <div className="sign-in-prompt"><div className="prompt-icon"><Sparkles size={20}/></div><div><strong>Have something to share?</strong><p className="muted">Log in or create an account to publish your first post.</p></div><button className="outline-button" onClick={() => document.getElementById("auth-card")?.scrollIntoView({ behavior: "smooth" })}>Join in</button></div>}

        <div className="post-list">
          {posts.map((post) => {
            const liked = user && post.likes?.some((like) => like.userId === user.id || like.userId === user._id);
            return <article className="post-card card" key={post._id}>
              <div className="post-header"><div className="avatar">{initials(post.username)}</div><div className="post-author"><strong>{post.username}</strong><span>{timeAgo(post.createdAt)}</span></div><span className="post-menu">•••</span></div>
              {post.text && <p className="post-text">{post.text}</p>}
              {post.image && <img className="post-image" src={asset(post.image)} alt={`Post by ${post.username}`} />}
              <div className="post-counts"><span>{post.likes?.length || 0} likes</span><button onClick={() => setExpanded((current) => ({ ...current, [post._id]: !current[post._id] }))}>{post.comments?.length || 0} comments</button></div>
              <div className="post-actions"><button className={liked ? "action-button liked" : "action-button"} onClick={() => toggleLike(post._id)}><Heart size={18} fill={liked ? "currentColor" : "none"}/> Like</button><button className="action-button" onClick={() => setExpanded((current) => ({ ...current, [post._id]: !current[post._id] }))}><MessageCircle size={18}/> Comment</button></div>
              {expanded[post._id] && <div className="comments-area">
                {post.comments?.map((comment, index) => <div className="comment" key={`${comment._id || index}`}><div className="comment-avatar">{initials(comment.username)}</div><div className="comment-bubble"><strong>{comment.username}</strong><p>{comment.text}</p></div></div>)}
                {user ? <div className="comment-input-row"><div className="comment-avatar">{initials(user.name)}</div><input value={commentDrafts[post._id] || ""} onChange={(e) => setCommentDrafts((current) => ({ ...current, [post._id]: e.target.value }))} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addComment(post._id); } }} placeholder="Write a comment..."/><button onClick={() => addComment(post._id)} aria-label="Send comment"><Send size={17}/></button></div> : <p className="muted comment-login">Log in to join the conversation.</p>}
              </div>}
            </article>;
          })}
          {posts.length === 0 && !loading && <div className="empty-state"><div>✳</div><h3>It's quiet here... for now.</h3><p className="muted">Be the first to share something with the community.</p></div>}
          {loading && <div className="loading-state"><LoaderCircle className="spin" size={20}/> Loading posts...</div>}
          {page < pages && !loading && <button className="load-more" onClick={() => loadFeed(page + 1, true)}>Load more posts</button>}
        </div>
      </section>
    </main>
    <footer>Made for sharing good things <span>✳</span></footer>
  </div>;
}
