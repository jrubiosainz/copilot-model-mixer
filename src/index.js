#!/usr/bin/env node
// copilot-model-mixer — CLI for model-switching strategies in VS Code 1.133 AHP sessions

import { classifyTask, resolveModel, STRATEGIES, PROVIDERS } from './strategies.js';
import { simulateSession, compareStrategies } from './simulator.js';

const args = process.argv.slice(2);
const command = args[0];

function printHelp() {
  console.log(`
copilot-model-mixer — Model switching strategies for VS Code 1.133 AHP sessions

USAGE:
  model-mixer strategies              List available strategies
  model-mixer providers               List supported providers and models
  model-mixer classify <prompt>       Classify a prompt into a task type
  model-mixer resolve <strategy> <prompt>  Resolve which model to use
  model-mixer simulate <strategy>     Simulate a full session with a strategy
  model-mixer compare                 Compare all strategies side by side
  model-mixer config <strategy>       Generate VS Code settings snippet

EXAMPLES:
  model-mixer classify "review the auth middleware"
  model-mixer resolve quality-max "design a caching layer"
  model-mixer simulate cost-optimize
  model-mixer compare
  model-mixer config anthropic-review
  `);
}

function printStrategies() {
  console.log('\nAvailable strategies:\n');
  for (const [name, strat] of Object.entries(STRATEGIES)) {
    console.log(`  ${name}`);
    console.log(`    ${strat.description}`);
    console.log(`    Rules: ${strat.rules.length}`);
    console.log();
  }
}

function printProviders() {
  console.log('\nSupported providers:\n');
  for (const [key, prov] of Object.entries(PROVIDERS)) {
    console.log(`  ${prov.name} (${prov.billing})`);
    for (const m of prov.models) {
      console.log(`    - ${m.id}: ${m.strengths.join(', ')}`);
    }
    console.log();
  }
}

function printClassify(prompt) {
  const task = classifyTask(prompt);
  console.log(`\nPrompt: "${prompt}"`);
  console.log(`Task:   ${task}\n`);
}

function printResolve(strategy, prompt) {
  const task = classifyTask(prompt);
  const result = resolveModel(strategy, task);
  console.log(`\nPrompt:   "${prompt}"`);
  console.log(`Task:     ${task}`);
  console.log(`Strategy: ${strategy}`);
  console.log(`Provider: ${result.provider}`);
  console.log(`Model:    ${result.model}`);
  console.log(`Reason:   ${result.reason}\n`);
}

function printSimulation(strategy) {
  const result = simulateSession(strategy);
  console.log(`\nStrategy: ${result.strategy}`);
  console.log(`${result.description}\n`);
  console.log('Turn | Task             | Provider   | Model              | Latency');
  console.log('-----|------------------|------------|--------------------|--------');
  for (const t of result.turns) {
    console.log(
      `  ${String(t.turn).padStart(2)}  | ${t.task.padEnd(16)} | ${t.provider.padEnd(10)} | ${t.model.padEnd(18)} | ${t.latencyMs}ms`
    );
  }
  console.log(`\nSummary:`);
  const s = result.summary;
  console.log(`  Total turns:        ${s.totalTurns}`);
  console.log(`  Copilot turns:      ${s.copilotTurns}`);
  console.log(`  Anthropic turns:    ${s.anthropicTurns}`);
  console.log(`  Avg latency:        ${s.avgLatencyMs}ms`);
  console.log(`  Est. Copilot cost:  ${s.estimatedCopilotCredits} credits`);
  console.log(`  Est. Anthropic cost: ${s.estimatedAnthropicCost}`);
  console.log();
}

function printCompare() {
  const results = compareStrategies();
  console.log('\nStrategy Comparison:\n');
  console.log('Strategy           | Copilot | Anthropic | Avg Latency | Credits | API Cost');
  console.log('-------------------|---------|-----------|-------------|---------|--------');
  for (const [name, r] of Object.entries(results)) {
    const s = r.summary;
    console.log(
      `${name.padEnd(18)} | ${String(s.copilotTurns).padStart(7)} | ${String(s.anthropicTurns).padStart(9)} | ${String(s.avgLatencyMs + 'ms').padStart(11)} | ${String(s.estimatedCopilotCredits).padStart(7)} | ${s.estimatedAnthropicCost.padStart(7)}`
    );
  }
  console.log();
}

function printConfig(strategy) {
  const strat = STRATEGIES[strategy];
  if (!strat) {
    console.error(`Unknown strategy: ${strategy}`);
    process.exit(1);
  }
  const config = {
    'chat.agentHost.allowSignedOutWhenUsable': true,
    'copilot-model-mixer.strategy': strategy,
    'copilot-model-mixer.rules': strat.rules.map(r => ({
      task: r.task,
      provider: r.provider,
      model: r.model || r.models?.join(','),
    })),
  };
  console.log('\n// Add to .vscode/settings.json:\n');
  console.log(JSON.stringify(config, null, 2));
  console.log();
}

switch (command) {
  case 'strategies': printStrategies(); break;
  case 'providers': printProviders(); break;
  case 'classify': printClassify(args.slice(1).join(' ')); break;
  case 'resolve': printResolve(args[1], args.slice(2).join(' ')); break;
  case 'simulate': printSimulation(args[1] || 'cost-optimize'); break;
  case 'compare': printCompare(); break;
  case 'config': printConfig(args[1] || 'cost-optimize'); break;
  default: printHelp(); break;
}
