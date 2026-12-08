import { performance } from "node:perf_hooks";
import { defaults, defaultsDark } from "@/lib/color-utils";
import { createInitialEditorState, themeReducer } from "@/features/theme-editor/state/theme-reducer";

const iterations = 120;
const baselineStart = performance.now();
let baselineLight = { ...defaults };
for (let index = 0; index < iterations; index += 1) {
  baselineLight = {
    ...baselineLight,
    primary: { ...baselineLight.primary, lightness: index % 101 },
  };
}
const baselineElapsed = performance.now() - baselineStart;

const start = performance.now();
let state = createInitialEditorState({ light: defaults, dark: defaultsDark });

for (let index = 0; index < iterations; index += 1) {
  state = themeReducer(state, {
    type: "SET_COLOR",
    token: "primary",
    patch: { lightness: index % 101 },
  });
}
state = themeReducer(state, { type: "COMMIT_HISTORY" });

const elapsed = performance.now() - start;
console.log(
  JSON.stringify(
    {
      scenario: "synthetic 120-step primary slider drag",
      iterations,
      baselineElapsedMs: Number(baselineElapsed.toFixed(2)),
      elapsedMs: Number(elapsed.toFixed(2)),
      historyEntries: state.history.length,
      historySnapshotsAdded: state.history.length - 1,
    },
    null,
    2,
  ),
);
