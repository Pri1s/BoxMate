import React, { useEffect, useRef, useState } from "react";

const STUN_SERVERS = { iceServers: [{ urls: "stun:stun.l.google.com:19302" }] };
const WS_URL = "ws://localhost:8000/ws";

export default function App() {
  const [status, setStatus] = useState("idle");
  const localVideo = useRef(null);
  const remoteVideo = useRef(null);
  const ws = useRef(null);
  const pc = useRef(null);
  const localStream = useRef(null);

  useEffect(() => {
    return () => {
      localStream.current?.getTracks().forEach((t) => t.stop());
      pc.current?.close();
      ws.current?.close();
    };
  }, []);

  async function connect() {
    setStatus("waiting");

    const stream = await navigator.mediaDevices.getUserMedia({
      video: true,
      audio: true,
    });
    localStream.current = stream;
    localVideo.current.srcObject = stream;

    const socket = new WebSocket(WS_URL);
    ws.current = socket;

    socket.onmessage = async (event) => {
      const msg = JSON.parse(event.data);

      if (msg.type === "waiting") {
        setStatus("waiting");
      }

      if (msg.type === "matched") {
        setStatus("connected");
        const peerConnection = createPeerConnection(socket);
        pc.current = peerConnection;

        if (msg.role === "offerer") {
          const offer = await peerConnection.createOffer();
          await peerConnection.setLocalDescription(offer);
          socket.send(JSON.stringify({ type: "offer", sdp: offer.sdp }));
        }
      }

      if (msg.type === "offer") {
        const peerConnection = pc.current;
        await peerConnection.setRemoteDescription(
          new RTCSessionDescription({ type: "offer", sdp: msg.sdp })
        );
        const answer = await peerConnection.createAnswer();
        await peerConnection.setLocalDescription(answer);
        socket.send(JSON.stringify({ type: "answer", sdp: answer.sdp }));
      }

      if (msg.type === "answer") {
        await pc.current.setRemoteDescription(
          new RTCSessionDescription({ type: "answer", sdp: msg.sdp })
        );
      }

      if (msg.type === "ice-candidate") {
        await pc.current.addIceCandidate(new RTCIceCandidate(msg.candidate));
      }

      if (msg.type === "partner-left") {
        setStatus("partner-left");
        pc.current?.close();
        pc.current = null;
        remoteVideo.current.srcObject = null;
      }
    };

    socket.onclose = () => {
      setStatus("idle");
      pc.current?.close();
      pc.current = null;
    };
  }

  function createPeerConnection(socket) {
    const peerConnection = new RTCPeerConnection(STUN_SERVERS);

    localStream.current.getTracks().forEach((track) => {
      peerConnection.addTrack(track, localStream.current);
    });

    peerConnection.onicecandidate = (event) => {
      if (event.candidate) {
        socket.send(
          JSON.stringify({ type: "ice-candidate", candidate: event.candidate })
        );
      }
    };

    peerConnection.ontrack = (event) => {
      remoteVideo.current.srcObject = event.streams[0];
    };

    return peerConnection;
  }

  function disconnect() {
    ws.current?.close();
    pc.current?.close();
    pc.current = null;
    localStream.current?.getTracks().forEach((t) => t.stop());
    localStream.current = null;
    localVideo.current.srcObject = null;
    remoteVideo.current.srcObject = null;
    setStatus("idle");
  }

  return (
    <div style={styles.container}>
      <h1>BoxMate</h1>
      <p style={styles.status}>
        {status === "idle" && "Click connect to find a match"}
        {status === "waiting" && "Waiting for another player..."}
        {status === "connected" && "Connected!"}
        {status === "partner-left" && "Partner left. Connect again?"}
      </p>
      <div style={styles.controls}>
        {(status === "idle" || status === "partner-left") && (
          <button onClick={connect} style={styles.button}>
            Connect
          </button>
        )}
        {(status === "waiting" || status === "connected") && (
          <button onClick={disconnect} style={styles.button}>
            Disconnect
          </button>
        )}
      </div>
      <div style={styles.videos}>
        <div>
          <p>You</p>
          <video
            ref={localVideo}
            autoPlay
            muted
            playsInline
            style={styles.video}
          />
        </div>
        <div>
          <p>Partner</p>
          <video
            ref={remoteVideo}
            autoPlay
            playsInline
            style={styles.video}
          />
        </div>
      </div>
    </div>
  );
}

const styles = {
  container: {
    textAlign: "center",
    fontFamily: "sans-serif",
    padding: "2rem",
  },
  status: {
    fontSize: "1.2rem",
    color: "#666",
  },
  controls: {
    margin: "1rem 0",
  },
  button: {
    padding: "0.75rem 2rem",
    fontSize: "1rem",
    cursor: "pointer",
  },
  videos: {
    display: "flex",
    justifyContent: "center",
    gap: "2rem",
    marginTop: "2rem",
  },
  video: {
    width: "400px",
    height: "300px",
    backgroundColor: "#000",
    borderRadius: "8px",
  },
};
