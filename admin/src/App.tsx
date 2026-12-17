
import { useState } from "react";
import {
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "./config/firebase";

function App() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [admin, setAdmin] = useState(false);
  const [message, setMessage] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      setLoading(true);
      setMessage("");

      const credential = await signInWithEmailAndPassword(
        auth,
        email,
        password
      );

      const user = credential.user;

      const userRef = doc(db, "users", user.uid);
      const userSnapshot = await getDoc(userRef);

      if (!userSnapshot.exists()) {
        await signOut(auth);
        throw new Error("Admin profile not found.");
      }

      const profile = userSnapshot.data();

      if (profile.role !== "admin" || profile.status !== "active") {
        await signOut(auth);
        throw new Error("Access denied. Admin privileges required.");
      }

      setAdmin(true);
      setMessage("Welcome to Aqua Flow Admin!");
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Login failed.";

      setMessage(errorMessage);
      console.error("Admin login error:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    setAdmin(false);
    setEmail("");
    setPassword("");
    setMessage("Logged out successfully.");
  };

  return (
    <main style={styles.container}>
      <section style={styles.card}>
        <h1 style={styles.title}>Aqua Flow</h1>
        <p style={styles.subtitle}>Administration Portal</p>

        {admin ? (
          <>
            <h2>Welcome, Admin!</h2>
            <p>{message}</p>
            <button style={styles.button} onClick={handleLogout}>
              Logout
            </button>
          </>
        ) : (
          <form onSubmit={handleLogin}>
            <label>Email Address</label>
            <input
              style={styles.input}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter admin email"
              required
            />

            <label>Password</label>
            <input
              style={styles.input}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              required
            />

            <button
              style={styles.button}
              type="submit"
              disabled={loading}
            >
              {loading ? "Signing in..." : "Admin Login"}
            </button>

            {message && <p style={styles.message}>{message}</p>}
          </form>
        )}
      </section>
    </main>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    minHeight: "100vh",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    background: "#f1f5f9",
    fontFamily: "Arial, sans-serif",
  },
  card: {
    width: "360px",
    padding: "35px",
    background: "#ffffff",
    borderRadius: "14px",
    boxShadow: "0 8px 30px rgba(0,0,0,0.08)",
  },
  title: {
    textAlign: "center",
    color: "#0284c7",
    fontSize: "32px",
    marginBottom: "5px",
  },
  subtitle: {
    textAlign: "center",
    color: "#64748b",
    marginBottom: "30px",
  },
  input: {
    display: "block",
    width: "100%",
    padding: "12px",
    margin: "10px 0 20px",
    boxSizing: "border-box",
    border: "1px solid #cbd5e1",
    borderRadius: "7px",
  },
  button: {
    width: "100%",
    padding: "13px",
    background: "#0284c7",
    color: "#ffffff",
    border: "none",
    borderRadius: "7px",
    cursor: "pointer",
    fontWeight: "bold",
  },
  message: {
    marginTop: "18px",
    color: "#334155",
    textAlign: "center",
  },
};

export default App;