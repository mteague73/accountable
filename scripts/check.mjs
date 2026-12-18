// Runs every check and test: `npm run check`. `npm run check:quick` leaves out the end-to-end tests.
import { CHECKS, main, QUICK_CHECKS } from './checks.mjs';

await main(process.argv.includes('--quick') ? QUICK_CHECKS : CHECKS);
