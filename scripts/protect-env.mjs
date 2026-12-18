// Stops the coding agent editing .env. Claude Code runs this before each edit and shell command.
import { answer, protectEnv } from './agent-hooks.mjs';

await answer(protectEnv);
