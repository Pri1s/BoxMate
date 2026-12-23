import React, { useEffect, useState } from "react";
import { ActionIcon, Button, Group, Loader, Overlay, Stack, Text, Tooltip } from "@mantine/core";
import {
  IconMicrophone,
  IconMicrophoneOff,
  IconVideo,
  IconVideoOff,
  IconPlayerSkipForward,
  IconDoorExit,
} from "@tabler/icons-react";
import { motion } from "motion/react";
import ShadowBoxing from "./ShadowBoxing";

export default function Match({
  localVideoRef,
  remoteVideoRef,
  localStream,
  onLeave,
  onNext,
  searching,
  matchId,
  send,
  onGameMessageRef,
}) {
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);

  useEffect(() => {
    localVideoRef.current.srcObject = localStream;
  }, [localVideoRef, localStream]);

  function toggleMic() {
    const audio = localStream?.getAudioTracks()[0];
    if (audio) {
      audio.enabled = !audio.enabled;
      setMicOn(audio.enabled);
    }
  }

  function toggleCam() {
    const video = localStream?.getVideoTracks()[0];
    if (video) {
      video.enabled = !video.enabled;
      setCamOn(video.enabled);
    }
  }

  return (
    <div
      style={{
        position: "relative",
        width: "100vw",
        height: "100vh",
        backgroundColor: "#000",
        overflow: "hidden",
      }}
    >
      <video
        ref={remoteVideoRef}
        autoPlay
        playsInline
        style={{ width: "100%", height: "100%", objectFit: "cover" }}
      />

      <video
        ref={localVideoRef}
        autoPlay
        muted
        playsInline
        style={{
          position: "absolute",
          bottom: 96,
          right: 24,
          width: 160,
          height: 120,
          objectFit: "cover",
          transform: "scaleX(-1)",
          borderRadius: 16,
          border: "3px solid rgba(255, 255, 255, 0.6)",
        }}
      />

      {!searching && (
        <ShadowBoxing
          key={matchId}
          videoRef={localVideoRef}
          send={send}
          onMessageRef={onGameMessageRef}
        />
      )}

      {searching && (
        <Overlay color="#000" backgroundOpacity={0.7} zIndex={5}>
          <Stack align="center" justify="center" h="100%">
            <Loader size="lg" color="violet" />
            <Text size="lg" c="white" fw={600}>
              Finding next player...
            </Text>
          </Stack>
        </Overlay>
      )}

      <motion.div
        initial={{ opacity: 0, x: "-50%", y: 30 }}
        animate={{ opacity: 1, x: "-50%", y: 0 }}
        transition={{ delay: 0.3, duration: 0.4 }}
        style={{
          position: "absolute",
          bottom: 24,
          left: "50%",
          zIndex: 10,
        }}
      >
        <Group
          gap="sm"
          px="lg"
          py="sm"
          style={{
            background: "rgba(0, 0, 0, 0.55)",
            backdropFilter: "blur(12px)",
            borderRadius: 999,
          }}
        >
          <Tooltip label={micOn ? "Mute mic" : "Unmute mic"}>
            <ActionIcon
              size="lg"
              variant={micOn ? "subtle" : "filled"}
              color={micOn ? "gray" : "red"}
              onClick={toggleMic}
            >
              {micOn ? <IconMicrophone size={20} /> : <IconMicrophoneOff size={20} />}
            </ActionIcon>
          </Tooltip>

          <Tooltip label={camOn ? "Turn off camera" : "Turn on camera"}>
            <ActionIcon
              size="lg"
              variant={camOn ? "subtle" : "filled"}
              color={camOn ? "gray" : "red"}
              onClick={toggleCam}
            >
              {camOn ? <IconVideo size={20} /> : <IconVideoOff size={20} />}
            </ActionIcon>
          </Tooltip>

          <Button
            variant="gradient"
            gradient={{ from: "violet", to: "grape", deg: 135 }}
            size="sm"
            leftSection={<IconPlayerSkipForward size={18} />}
            onClick={onNext}
            disabled={searching}
          >
            Next
          </Button>

          <Button
            variant="subtle"
            color="red"
            size="sm"
            leftSection={<IconDoorExit size={18} />}
            onClick={onLeave}
          >
            Leave
          </Button>
        </Group>
      </motion.div>
    </div>
  );
}
