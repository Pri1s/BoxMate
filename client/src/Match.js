import React from "react";

export default function Match({ localVideoRef, remoteVideoRef, onLeave }) {
  return (
    <div style={styles.container}>
      <video
        ref={remoteVideoRef}
        autoPlay
        playsInline
        style={styles.remoteVideo}
      />
      <video
        ref={localVideoRef}
        autoPlay
        muted
        playsInline
        style={styles.localVideo}
      />
      <button onClick={onLeave} style={styles.leaveButton}>
        Leave
      </button>
    </div>
  );
}

const styles = {
  container: {
    position: "relative",
    width: "100vw",
    height: "100vh",
    backgroundColor: "#000",
    overflow: "hidden",
  },
  remoteVideo: {
    width: "100%",
    height: "100%",
    objectFit: "cover",
  },
  localVideo: {
    position: "absolute",
    bottom: "1.5rem",
    right: "1.5rem",
    width: "160px",
    height: "120px",
    objectFit: "cover",
    borderRadius: "8px",
    border: "2px solid #fff",
  },
  leaveButton: {
    position: "absolute",
    bottom: "1.5rem",
    left: "50%",
    transform: "translateX(-50%)",
    padding: "0.5rem 1.5rem",
    fontSize: "1rem",
    cursor: "pointer",
    backgroundColor: "#fff",
    border: "none",
    borderRadius: "4px",
  },
};
