import 'dotenv/config';
import { config } from '../src/config';
import { prisma } from '../src/db';
import { processInboundText } from '../src/pipeline/process-message';

/**
 * Local test harness — run a WhatsApp message through the real pipeline
 * (intent → extract → categorize → store → reply) without Twilio/Meta or a
 * tunnel. Needs the database running and an LLM key configured (either an
 * ANTHROPIC_API_KEY / GEMINI_API_KEY in .env, or one saved via the portal).
 *
 *   npm run try -- "spent 450 on groceries at dmart yesterday"
 *   npm run try -- "how much on dining this month?"
 *   npm run try -- "120 coffee and 60 auto"
 */
async function main(): Promise<void> {
  const text = process.argv.slice(2).join(' ').trim();
  if (!text) {
    console.error('Usage: npm run try -- "spent 450 on groceries yesterday"');
    process.exit(1);
  }

  const from = config.whatsapp.allowlist[0] ?? '+15551234567';
  console.log(`\n📲  ${from} → Ledger:  "${text}"\n`);

  const reply = await processInboundText(from, text);

  console.log('🤖  Ledger replies:\n');
  console.log(reply.replace(/^/gm, '    '));
  console.log('');
}

main()
  .catch((err) => {
    console.error('\n✗ Pipeline error:', err instanceof Error ? err.message : err);
    console.error(
      '\nChecklist: is the database running (docker compose up -d db) and migrated\n' +
        '(npx prisma migrate dev), and is an LLM key set in .env or the portal?\n',
    );
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
