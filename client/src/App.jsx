import React, { useCallback, useEffect, useRef, useState } from "react";
import Lobby from "./Lobby";
import Match from "./Match";

const STUN_SERVERS = { iceServers: [{ urls: "stun:stun.l.google.com:19302" }] };
const WS_URL = "ws://localhost:8000/ws";

export default function App() {
  const [screen, setScreen] = useState("lobby");
  const [status, setStatus] = useState("idle");
  const [searching, setSearching] = useState(false);

  const localVideo = useRef(null);
  const remoteVideo = useRef(null);
  const ws = useRef(null);
  const pc = useRef(null);
  const localStream = useRef(null);

  const cleanupPeer = useCallback(() => {
    pc.current?.close();
    pc.current = null;
    if (remoteVideo.current) {
      remoteVideo.current.srcObject = null;
    }
  }, []);

  const cleanupAll = useCallback(() => {
    cleanupPeer();
    ws.current?.close();
    ws.current = null;
    localStream.current?.getTracks().forEach((t) => t.stop());
    localStream.current = null;
  }, [cleanupPeer]);

  const returnToLobby = useCallback(() => {
    cleanupAll();
    setScreen("lobby");
    setStatus("idle");
    setSearching(false);
  }, [cleanupAll]);

  useEffect(() => {
    return cleanupAll;
  }, [cleanupAll]);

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
      if (remoteVideo.current) {
        remoteVideo.current.srcObject = event.streams[0];
      }
    };

    return peerConnection;
  }

  function handleMessage(socket) {
    return async (event) => {
      const msg = JSON.parse(event.data);

      if (msg.type === "matched") {
        setScreen("match");
        setStatus("connected");
        setSearching(false);

        requestAnimationFrame(() => {
          if (localVideo.current) {
            localVideo.current.srcObject = localStream.current;
          }
        });

        const peerConnection = createPeerConnection(socket);
        pc.current = peerConnection;

        if (msg.role === "offerer") {
          const offer = await peerConnection.createOffer();
          await peerConnection.setLocalDescription(offer);
          socket.send(JSON.stringify({ type: "offer", sdp: offer.sdp }));
        }
      }

      if (msg.type === "offer") {
        await pc.current.setRemoteDescription(
          new RTCSessionDescription({ type: "offer", sdp: msg.sdp })
        );
        const answer = await pc.current.createAnswer();
        await pc.current.setLocalDescription(answer);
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
        cleanupPeer();
        setSearching(false);
        returnToLobby();
      }

      if (msg.type === "waiting") {
        setSearching(true);
      }
    };
  }

  async function play() {
    setStatus("waiting");

    const stream = await navigator.mediaDevices.getUserMedia({
      video: true,
      audio: true,
    });
    localStream.current = stream;

    const socket = new WebSocket(WS_URL);
    ws.current = socket;

    socket.onmessage = handleMessage(socket);

    socket.onclose = () => {
      returnToLobby();
    };
  }

  function nextMatch() {
    cleanupPeer();
    setSearching(true);
    if (ws.current && ws.current.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify({ type: "next" }));
    }
  }

  if (screen === "match") {
    return (
      <Match
        localVideoRef={localVideo}
        remoteVideoRef={remoteVideo}
        localStream={localStream.current}
        onLeave={returnToLobby}
        onNext={nextMatch}
        searching={searching}
      />
    );
  }

  return <Lobby status={status} onPlay={play} />;
}
