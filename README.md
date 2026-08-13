![hero](assets/hero.png)

# copilot-model-mixer

CLI to define and benchmark model-switching strategies for VS Code 1.133 AHP sessions.

VS Code 1.133 (released August 12, 2026) lets you mix Copilot and Anthropic models in the same Claude session, switching providers between turns. This tool helps you decide **when** to switch and **which model** to pick for each task type.

## Why

Switching models mid-session is powerful but chaotic without a plan. You burn API credits on tasks where the subscription model works fine, or you stay on one provider when the other would deliver better results. This CLI gives you named strategies, task classification, and simulated cost/latency comparisons so you can pick the right approach before you start coding.

## Install

```bash
git clone https://github.com/jrubiosainz/copilot-model-mixer.git
cd copilot-model-mixer
node src/index.js --help
```

## Usage

### List strategies

```bash
node src/index.js strategies
```

Four built-in strategies:
- **cost-optimize** — Copilot subscription for most tasks, Anthropic API only for deep analysis
- **quality-max** — Best model per task regardless of cost
- **round-robin** — Alternate providers every turn for A/B comparison
- **anthropic-review** — Code with Copilot, review with Anthropic

### Classify a prompt

```bash
node src/index.js classify "review the auth middleware for injection flaws"
# Task: review
```

### Resolve which model to use

```bash
node src/index.js resolve quality-max "design a caching layer"
# Provider: copilot | Model: gpt-5.5 | Reason: matched task: architecture
```

### Simulate a full session

```bash
node src/index.js simulate anthropic-review
```

Runs 8 sample prompts through the strategy and shows per-turn model selection, latency estimates, and cost breakdown.

### Compare all strategies

```bash
node src/index.js compare
```

```
Strategy           | Copilot | Anthropic | Avg Latency | Credits | API Cost
-------------------|---------|-----------|-------------|---------|--------
cost-optimize      |       8 |         0 |      2023ms |       8 |  $0.000
quality-max        |       5 |         3 |      2575ms |       5 |  $0.045
round-robin        |       4 |         4 |      2580ms |       4 |  $0.060
anthropic-review   |       5 |         3 |      2351ms |       5 |  $0.045
```

### Generate VS Code settings

```bash
node src/index.js config anthropic-review
```

Outputs a JSON snippet to paste into `.vscode/settings.json`.

## How it works

1. **Task classification** — regex-based classifier maps prompts to task types (code-generation, review, explanation, refactoring, architecture, debugging)
2. **Strategy resolution** — each strategy defines ordered rules mapping task types to provider/model pairs
3. **Simulation** — runs sample conversations through strategies with simulated latency to compare cost and performance

## VS Code 1.133 setup

1. Update to VS Code 1.133+
2. Configure your Anthropic API key in Claude settings
3. Enable `chat.agentHost.allowSignedOutWhenUsable` if needed
4. Open the model picker in a Claude session to see both provider groups
5. Use this CLI to decide your switching strategy

## License

MIT
