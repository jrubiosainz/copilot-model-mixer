// Model-switching strategies for AHP sessions
// VS Code 1.133 allows mixing Copilot and Anthropic models between turns

export const PROVIDERS = {
  copilot: {
    name: 'GitHub Copilot',
    billing: 'subscription',
    models: [
      { id: 'gpt-4.1', strengths: ['code-generation', 'refactoring'] },
      { id: 'gpt-5.5', strengths: ['reasoning', 'architecture'] },
      { id: 'claude-sonnet-4', strengths: ['explanation', 'review'] },
      { id: 'o3', strengths: ['math', 'complex-reasoning'] },
    ],
  },
  anthropic: {
    name: 'Anthropic (API key)',
    billing: 'api-key',
    models: [
      { id: 'claude-opus-4', strengths: ['deep-analysis', 'long-context'] },
      { id: 'claude-sonnet-4', strengths: ['fast-coding', 'review'] },
    ],
  },
};

// Task classifiers — determine which provider/model fits a turn
const TASK_PATTERNS = [
  { pattern: /\b(write|create|implement|add|build)\b/i, task: 'code-generation' },
  { pattern: /\b(review|audit|check|lint|smell)\b/i, task: 'review' },
  { pattern: /\b(explain|why|how does|what is)\b/i, task: 'explanation' },
  { pattern: /\b(refactor|clean|simplify|extract)\b/i, task: 'refactoring' },
  { pattern: /\b(design|architect|plan|structure)\b/i, task: 'architecture' },
  { pattern: /\b(debug|fix|error|bug|crash)\b/i, task: 'debugging' },
];

export function classifyTask(prompt) {
  for (const { pattern, task } of TASK_PATTERNS) {
    if (pattern.test(prompt)) return task;
  }
  return 'general';
}

// Built-in strategies
export const STRATEGIES = {
  'cost-optimize': {
    description: 'Use Copilot subscription for most tasks, Anthropic API only for deep analysis',
    rules: [
      { task: 'deep-analysis', provider: 'anthropic', model: 'claude-opus-4' },
      { task: 'long-context', provider: 'anthropic', model: 'claude-opus-4' },
      { task: '*', provider: 'copilot', model: 'gpt-4.1' },
    ],
  },
  'quality-max': {
    description: 'Best model per task regardless of cost',
    rules: [
      { task: 'code-generation', provider: 'copilot', model: 'gpt-5.5' },
      { task: 'review', provider: 'anthropic', model: 'claude-opus-4' },
      { task: 'explanation', provider: 'anthropic', model: 'claude-opus-4' },
      { task: 'architecture', provider: 'copilot', model: 'gpt-5.5' },
      { task: 'refactoring', provider: 'copilot', model: 'gpt-4.1' },
      { task: '*', provider: 'copilot', model: 'claude-sonnet-4' },
    ],
  },
  'round-robin': {
    description: 'Alternate between Copilot and Anthropic every turn for comparison',
    rules: [
      { task: '*', provider: 'alternate', models: ['copilot/gpt-4.1', 'anthropic/claude-sonnet-4'] },
    ],
  },
  'anthropic-review': {
    description: 'Code with Copilot, review with Anthropic',
    rules: [
      { task: 'review', provider: 'anthropic', model: 'claude-opus-4' },
      { task: 'explanation', provider: 'anthropic', model: 'claude-sonnet-4' },
      { task: '*', provider: 'copilot', model: 'gpt-4.1' },
    ],
  },
};

export function resolveModel(strategy, taskType, turnIndex = 0) {
  const strat = STRATEGIES[strategy];
  if (!strat) return { error: `Unknown strategy: ${strategy}` };

  for (const rule of strat.rules) {
    if (rule.task === taskType || rule.task === '*') {
      if (rule.provider === 'alternate') {
        const idx = turnIndex % rule.models.length;
        const [provider, model] = rule.models[idx].split('/');
        return { provider, model, reason: `round-robin turn #${turnIndex + 1}` };
      }
      return { provider: rule.provider, model: rule.model, reason: `matched task: ${taskType}` };
    }
  }
  return { provider: 'copilot', model: 'gpt-4.1', reason: 'fallback' };
}
