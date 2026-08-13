// Simulate a multi-turn session with model switching
import { classifyTask, resolveModel, STRATEGIES, PROVIDERS } from './strategies.js';

const SAMPLE_CONVERSATION = [
  'Create a REST API with Express for managing bookmarks',
  'Review the code for security issues',
  'Explain how the middleware chain works',
  'Refactor the route handlers to use async/await properly',
  'Design a caching layer for the bookmark lookups',
  'Fix the bug where duplicate bookmarks are not detected',
  'Write tests for the bookmark CRUD operations',
  'Audit the error handling across all routes',
];

// Simulated latency ranges per provider (ms)
const LATENCY = {
  copilot: { min: 800, max: 3500 },
  anthropic: { min: 1200, max: 5000 },
};

function simulateLatency(provider) {
  const range = LATENCY[provider] || LATENCY.copilot;
  return Math.floor(range.min + Math.random() * (range.max - range.min));
}

export function simulateSession(strategyName, prompts = SAMPLE_CONVERSATION) {
  const turns = [];
  let totalLatency = 0;
  let copilotTurns = 0;
  let anthropicTurns = 0;

  for (let i = 0; i < prompts.length; i++) {
    const prompt = prompts[i];
    const task = classifyTask(prompt);
    const resolution = resolveModel(strategyName, task, i);
    const latency = simulateLatency(resolution.provider);
    totalLatency += latency;

    if (resolution.provider === 'copilot') copilotTurns++;
    else anthropicTurns++;

    turns.push({
      turn: i + 1,
      prompt: prompt.length > 60 ? prompt.slice(0, 57) + '...' : prompt,
      task,
      provider: resolution.provider,
      model: resolution.model,
      reason: resolution.reason,
      latencyMs: latency,
    });
  }

  return {
    strategy: strategyName,
    description: STRATEGIES[strategyName]?.description,
    turns,
    summary: {
      totalTurns: prompts.length,
      copilotTurns,
      anthropicTurns,
      avgLatencyMs: Math.round(totalLatency / prompts.length),
      estimatedCopilotCredits: copilotTurns * 1, // 1 credit per turn (simplified)
      estimatedAnthropicCost: `$${(anthropicTurns * 0.015).toFixed(3)}`, // rough per-turn cost
    },
  };
}

export function compareStrategies(prompts = SAMPLE_CONVERSATION) {
  const results = {};
  for (const name of Object.keys(STRATEGIES)) {
    results[name] = simulateSession(name, prompts);
  }
  return results;
}
