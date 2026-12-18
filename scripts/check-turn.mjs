// Sends the coding agent back to fix what `npm run check:quick` finds. Claude Code runs this when it finishes a turn.
import { answer, checkTurn } from './agent-hooks.mjs';

await answer(checkTurn);
