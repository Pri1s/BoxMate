import React, { useEffect } from "react";
import { Box, Button, Center, Group, Loader, Paper, Stack, Text, Title } from "@mantine/core";
import {
  IconArrowBigDownFilled,
  IconArrowBigLeftFilled,
  IconArrowBigRightFilled,
  IconArrowBigUpFilled,
  IconCheck,
  IconMinus,
} from "@tabler/icons-react";
import { motion } from "motion/react";
import { BEATS, useShadowBoxing } from "./game/useShadowBoxing";

const HITS_TO_WIN = 3;

const ARROWS = {
  up: IconArrowBigUpFilled,
  down: IconArrowBigDownFilled,
  left: IconArrowBigLeftFilled,
  right: IconArrowBigRightFilled,
};

const GLASS = {
  background: "rgba(0, 0, 0, 0.6)",
  backdropFilter: "blur(12px)",
  color: "white",
};

function Arrow({ direction, size = 20 }) {
  const Icon = ARROWS[direction] ?? IconMinus;
  return <Icon size={size} aria-label={direction ?? "no clear move"} />;
}

export default function ShadowBoxing({ videoRef, send, onMessageRef }) {
  const { game, trackerStatus, seen, hasPointed, ready, retry, handleMessage } = useShadowBoxing({
    videoRef,
    send,
  });

  useEffect(() => {
    onMessageRef.current = handleMessage;
    return () => {
      onMessageRef.current = null;
    };
  });

  const playing = !["setup", "waiting", "over"].includes(game.phase);

  return (
    <>
      <PreviewLabel game={game} seen={seen} trackerStatus={trackerStatus} playing={playing} />
      {playing ? (
        <Scoreboard game={game} seen={seen} />
      ) : (
        <Center pos="absolute" inset={0} pb={96} px="md" style={{ pointerEvents: "none" }}>
          <motion.div
            key={game.phase === "over" ? "over" : "setup"}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.25 }}
            style={{ pointerEvents: "auto" }}
          >
            <Paper p="xl" radius="xl" maw={420} style={GLASS}>
              {game.phase === "over" ? <Winner game={game} /> : <HowToPlay />}
              <ReadyButton
                game={game}
                seen={seen}
                hasPointed={hasPointed}
                trackerStatus={trackerStatus}
                onReady={ready}
                onRetry={retry}
              />
            </Paper>
          </motion.div>
        </Center>
      )}
    </>
  );
}

function HowToPlay() {
  return (
    <Stack gap="xs">
      <Title order={2}>Shadow boxing</Title>
      <Text>
        On the signal, the attacker points up, down, left or right while the defender looks up,
        down, left or right.
      </Text>
      <Text>
        Look the way they point and you're hit. Look anywhere else and you dodge, and it's your
        turn to attack.
      </Text>
      <Text fw={700}>Three hits in a row wins.</Text>
      <Text size="sm" c="gray.4">
        Point with one finger and curl the rest. Lower your hand between turns.
      </Text>
    </Stack>
  );
}

function Winner({ game }) {
  const won = game.result.winner === "you";
  return (
    <Stack gap="xs" align="center">
      <Title order={1} role="status">
        {won ? "You win!" : "You lose"}
      </Title>
      <Moves result={game.result} />
      {game.opponentReady && <Text>Your opponent wants a rematch.</Text>}
    </Stack>
  );
}

function ReadyButton({ game, seen, hasPointed, trackerStatus, onReady, onRetry }) {
  if (trackerStatus === "error") {
    return (
      <Stack gap="xs" mt="lg">
        <Text c="red.4">Camera tracking couldn't load. Check your connection.</Text>
        <Button onClick={onRetry}>Try again</Button>
      </Stack>
    );
  }

  if (game.phase === "waiting") {
    return (
      <Group mt="lg" gap="sm" justify="center">
        <Loader size="sm" color="violet" />
        <Text>Waiting for your opponent. Try a few moves.</Text>
      </Group>
    );
  }

  const loading = trackerStatus === "loading";
  let hint = "Face the screen, then press when you're set.";
  if (loading) hint = "Getting camera tracking ready...";
  else if (!seen.face) hint = "Move so your camera can see your face.";
  else if (!hasPointed) hint = "Point any direction to check your camera sees your hand.";
  else if (game.opponentReady) hint = "Your opponent is ready.";

  return (
    <Stack gap={6} mt="lg">
      <Button
        size="md"
        variant="gradient"
        gradient={{ from: "violet", to: "grape", deg: 135 }}
        loading={loading}
        disabled={!seen.face || !hasPointed}
        onClick={onReady}
      >
        {game.phase === "over" ? "Play again" : "I'm ready"}
      </Button>
      <Text size="sm" c="gray.4" ta="center">
        {hint}
      </Text>
    </Stack>
  );
}

/** Shows players what the camera reads from them, so a missed move is never a mystery. */
function PreviewLabel({ game, seen, trackerStatus, playing }) {
  if (trackerStatus !== "ready") return null;

  const attacking = game.role === "attacker";
  let content;
  if (!playing) {
    content = (
      <>
        <Text size="xs">Look</Text>
        {seen.face && !seen.head ? <IconCheck size={16} /> : <Arrow direction={seen.head} size={16} />}
        <Text size="xs">Point</Text>
        <Arrow direction={seen.point} size={16} />
      </>
    );
  } else if (!attacking && !seen.face) {
    content = <Text size="xs">Can't see your face</Text>;
  } else {
    content = (
      <>
        <Text size="xs">{attacking ? "Point" : "Look"}</Text>
        <Arrow direction={attacking ? seen.point : seen.head} size={16} />
      </>
    );
  }

  return (
    <Group
      pos="absolute"
      right={24}
      bottom={222}
      w={160}
      gap={6}
      justify="center"
      py={4}
      style={{ ...GLASS, borderRadius: 999 }}
    >
      {content}
    </Group>
  );
}

function Scoreboard({ game, seen }) {
  const attacking = game.role === "attacker";
  const color = attacking ? "var(--mantine-color-violet-5)" : "var(--mantine-color-red-6)";

  return (
    <Center pos="absolute" top={24} left={0} right={0} style={{ pointerEvents: "none" }}>
      <Paper px="xl" py="md" radius="xl" miw={300} style={{ ...GLASS, border: `2px solid ${color}` }}>
        <Stack gap={8} align="center">
          <Group gap="sm">
            <Text fw={700}>{attacking ? "You're attacking" : "You're defending"}</Text>
            <Group gap={6} aria-label={`${game.combo} of ${HITS_TO_WIN} hits`}>
              {Array.from({ length: HITS_TO_WIN }, (_, hit) => (
                <Box
                  key={hit}
                  w={12}
                  h={12}
                  style={{
                    borderRadius: "50%",
                    border: `2px solid ${color}`,
                    background: hit < game.combo ? color : "transparent",
                  }}
                />
              ))}
            </Group>
          </Group>
          <Signal game={game} seen={seen} attacking={attacking} />
        </Stack>
      </Paper>
    </Center>
  );
}

function Signal({ game, seen, attacking }) {
  if (game.phase === "result") {
    return (
      <>
        <Title order={2} role="status">
          {describe(game.result, attacking)}
        </Title>
        <Moves result={game.result} />
      </>
    );
  }

  const notReset = attacking ? seen.point : seen.head;
  let text = attacking ? "POINT!" : "LOOK!";
  let hint = " ";
  if (game.phase === "countdown") {
    text = BEATS + 1 - game.beat;
    if (notReset) hint = attacking ? "Lower your hand" : "Face forward";
  } else if (game.phase === "sent") {
    text = <Arrow direction={game.myMove} size={56} />;
  }

  return (
    <>
      <motion.div
        key={`${game.phase}-${game.beat}`}
        initial={{ scale: 1.4, opacity: 0.4 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.15 }}
      >
        <Center h={64} fz={56} fw={800} lh={1}>
          {text}
        </Center>
      </motion.div>
      <Text size="sm" style={{ whiteSpace: "pre" }}>
        {hint}
      </Text>
    </>
  );
}

function describe({ outcome, yourMove, theirMove }, attacking) {
  if (outcome === "redo") return "No moves seen, going again";
  if (outcome === "hit") {
    if (attacking) return "Hit!";
    return yourMove ? "You got hit" : "No look seen, you got hit";
  }
  if (attacking) return yourMove ? "They dodged" : "No point seen, attack lost";
  return theirMove ? "Dodged!" : "They didn't point";
}

function Moves({ result }) {
  return (
    <Group gap="lg">
      <Group gap={6}>
        <Text>You</Text>
        <Arrow direction={result.yourMove} size={28} />
      </Group>
      <Group gap={6}>
        <Text>Them</Text>
        <Arrow direction={result.theirMove} size={28} />
      </Group>
    </Group>
  );
}
