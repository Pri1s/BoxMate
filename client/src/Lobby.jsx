import React from "react";
import { Button, Center, Loader, Stack, Text, Title } from "@mantine/core";
import { IconPlayerPlay } from "@tabler/icons-react";
import { motion } from "motion/react";

export default function Lobby({ status, onPlay }) {
  const waiting = status === "waiting";

  return (
    <Center h="100vh" style={{ background: "var(--mantine-color-dark-8)" }}>
      <Stack align="center" gap="xl">
        <motion.div
          initial={{ opacity: 0, y: -30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
        >
          <Title
            order={1}
            fz={64}
            fw={800}
            style={{
              background: "linear-gradient(135deg, #845ef7, #e64980, #fd7e14)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              letterSpacing: "-0.02em",
            }}
          >
            BoxMate
          </Title>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3, duration: 0.5 }}
        >
          <Text size="lg" c="dimmed" ta="center">
            Match & play minigames with strangers
          </Text>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.5, duration: 0.4, type: "spring", bounce: 0.4 }}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          <Button
            size="xl"
            px={48}
            onClick={onPlay}
            disabled={waiting}
            leftSection={
              waiting ? (
                <Loader size="sm" color="white" />
              ) : (
                <IconPlayerPlay size={22} />
              )
            }
            variant="gradient"
            gradient={{ from: "violet", to: "grape", deg: 135 }}
          >
            {waiting ? "Searching..." : "Play"}
          </Button>
        </motion.div>
      </Stack>
    </Center>
  );
}
