import React from "react";

export default function Lobby({ status, onPlay }) {
  const waiting = status === "waiting";

  return (
    <div style={styles.container}>
      <h1>BoxMate</h1>
      <p style={styles.status}>
        {waiting ? "Waiting for another player..." : "Click Play to find a match"}
      </p>
      <button onClick={onPlay} disabled={waiting} style={styles.button}>
        {waiting ? "Searching..." : "Play"}
      </button>
    </div>
  );
}

const styles = {
  container: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    height: "100vh",
    fontFamily: "sans-serif",
  },
  status: {
    fontSize: "1.2rem",
    color: "#666",
    margin: "1rem 0",
  },
  button: {
    padding: "0.75rem 2rem",
    fontSize: "1.1rem",
    cursor: "pointer",
  },
};
