import { createTheme } from "@mantine/core";

const theme = createTheme({
  primaryColor: "violet",
  defaultRadius: "xl",
  fontFamily: "'Inter', system-ui, -apple-system, sans-serif",
  headings: {
    fontFamily: "'Inter', system-ui, -apple-system, sans-serif",
    fontWeight: "800",
  },
  components: {
    Button: {
      defaultProps: {
        radius: "xl",
      },
    },
    ActionIcon: {
      defaultProps: {
        radius: "xl",
      },
    },
  },
});

export default theme;
