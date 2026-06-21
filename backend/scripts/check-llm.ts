import 'dotenv/config';
import { config } from '../src/config';
import { createDefaultLLMProvider } from '../src/llm';

/**
 * Verify the configured LLM key + base URL work — no database required.
 *   npm run check:llm
 */
async function main(): Promise<void> {
  const llm = createDefaultLLMProvider();
  if (!llm) {
    console.error('No LLM key configured. Set ANTHROPIC_API_KEY or GEMINI_API_KEY in backend/.env.');
    process.exit(1);
  }

  console.log(`Provider : ${llm.name}`);
  console.log(`Model    : ${config.llm.model}`);
  console.log(`Base URL : ${config.llm.anthropicBaseUrl}\n`);

  process.stdout.write('Testing connection… ');
  const ok = await llm.testConnection();
  console.log(ok ? 'OK ✅' : 'FAILED ❌');
  if (!ok) {
    console.error('\nThe key/base URL were rejected. Double-check ANTHROPIC_BASE_URL and the key.');
    process.exit(1);
  }

  console.log('\nParsing a sample message…\n  "spent 450 on groceries at dmart yesterday"\n');
  const result = await llm.extractExpenses('spent 450 on groceries at dmart yesterday', {
    today: new Date().toISOString().slice(0, 10),
    defaultCurrency: 'INR',
    knownCategories: ['Groceries', 'Dining', 'Transport'],
  });
  console.log(JSON.stringify(result, null, 2));
}

main().catch((err) => {
  console.error('\n✗ Error:', err instanceof Error ? err.message : err);
  process.exit(1);
});
