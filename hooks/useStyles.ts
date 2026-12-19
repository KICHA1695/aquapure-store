import { useMemo } from "react";
import { makeStyles } from "../constants/styles";
import { useTheme } from "../constants/theme";

export function useStyles() {
  const { colors } = useTheme();
  return useMemo(() => makeStyles(colors), [colors]);
}
