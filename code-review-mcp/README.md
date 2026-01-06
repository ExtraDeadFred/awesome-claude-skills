# Code Review MCP Server

An MCP (Model Context Protocol) server that enables **Claude Code** to collaborate with **Google Gemini Pro** on code reviews. This creates a unique workflow where Claude writes code, Gemini reviews it, and they discuss together to find the best solution.

## Features

- 🤖 **AI-to-AI Code Review**: Claude and Gemini collaborate on finding the best implementation
- 💬 **Interactive Discussions**: Back-and-forth conversations about code quality and trade-offs
- 📝 **Session Management**: Track multiple review conversations with full history
- 🎯 **Comprehensive Reviews**: Covering correctness, best practices, performance, security, and readability
- 🔄 **Iterative Improvement**: Discuss and refine solutions together until both AIs agree

## How It Works

1. **Claude writes code** as requested by you
2. **Claude submits the code** to this MCP server for review
3. **Gemini analyzes the code** and provides detailed feedback
4. **Claude responds** to Gemini's feedback with questions or alternatives
5. **They discuss** back-and-forth until reaching the best solution
6. **Claude implements** the agreed-upon improvements

## Installation

### Prerequisites

- Node.js 18 or higher
- Google Gemini API key ([Get one here](https://ai.google.dev/))
- Claude Code installed

### Setup

1. **Clone or download this server:**

```bash
cd ~/.config/claude-code/mcp-servers/
git clone <this-repo> code-review-mcp
cd code-review-mcp
```

2. **Install dependencies:**

```bash
npm install
```

3. **Build the server:**

```bash
npm run build
```

4. **Configure environment:**

Create a `.env` file or set environment variable:

```bash
export GOOGLE_API_KEY="your-gemini-api-key-here"
```

5. **Configure Claude Code:**

Add to your Claude Code MCP configuration (typically `~/.config/claude-code/mcp.json`):

```json
{
  "mcpServers": {
    "code-review": {
      "command": "node",
      "args": ["/path/to/code-review-mcp/dist/index.js"],
      "env": {
        "GOOGLE_API_KEY": "your-gemini-api-key-here"
      }
    }
  }
}
```

Or if using the `npx` approach:

```json
{
  "mcpServers": {
    "code-review": {
      "command": "npx",
      "args": ["-y", "code-review-mcp"],
      "env": {
        "GOOGLE_API_KEY": "your-gemini-api-key-here"
      }
    }
  }
}
```

6. **Restart Claude Code**

## Usage

### Basic Workflow

When Claude Code writes code for you, you can ask it to get Gemini's review:

```
You: "Write a function to validate email addresses"

Claude: [writes code]

You: "Now get Gemini's review on this code"

Claude: [uses submit_code_for_review tool]
       [receives Gemini's feedback]
       [discusses any concerns with Gemini]
       [implements agreed improvements]
```

### Available Tools

The MCP server provides these tools to Claude Code:

#### 1. `submit_code_for_review`

Start a new code review session with Gemini.

**Parameters:**
- `code` (required): The code to review
- `filePath` (optional): File path for context (e.g., "src/utils/validator.ts")
- `language` (optional): Programming language (e.g., "typescript", "python")
- `context` (optional): Additional context about what the code does
- `specificConcerns` (optional): Specific areas to focus on (e.g., "performance", "security")

**Example:**
```typescript
{
  code: "function validateEmail(email) { ... }",
  filePath: "src/utils/validator.ts",
  language: "typescript",
  context: "This validates user emails during signup",
  specificConcerns: "security and edge cases"
}
```

#### 2. `respond_to_review`

Continue the conversation with Gemini about the review.

**Parameters:**
- `response` (required): Your response to Gemini's comments
- `sessionId` (optional): Specific session ID (uses current if not provided)

**Example:**
```typescript
{
  response: "Thanks for the feedback! Regarding the regex approach, wouldn't it be more maintainable to use a library like validator.js instead? What are your thoughts on the trade-offs?"
}
```

#### 3. `get_conversation_history`

View the complete conversation history.

**Parameters:**
- `sessionId` (optional): Session to view (uses current if not provided)
- `format` (optional): "markdown" or "json" (default: "markdown")

#### 4. `list_review_sessions`

See all review sessions.

**Parameters:**
- `format` (optional): "markdown" or "json" (default: "markdown")

#### 5. `start_new_review`

Clear the current session to start fresh.

## Example Conversation Flow

Here's what a typical review conversation looks like:

1. **You ask Claude to write code:**
   > "Write a function to fetch user data with retry logic"

2. **Claude writes the code:**
   ```typescript
   async function fetchUserData(userId: string) {
     // implementation
   }
   ```

3. **You ask for review:**
   > "Get Gemini's review on this"

4. **Claude submits to Gemini:**
   - Uses `submit_code_for_review` with the code
   - Gemini responds with detailed feedback

5. **Claude sees Gemini's feedback:**
   > "Gemini suggests using exponential backoff and adding timeout handling..."

6. **Claude discusses with Gemini:**
   - Uses `respond_to_review` to ask follow-up questions
   - Gemini clarifies recommendations
   - They discuss trade-offs

7. **Claude implements the agreed solution:**
   - Makes the improvements both AIs agreed on
   - You get the best of both AI perspectives!

## Advanced Usage

### Multiple Review Sessions

You can have multiple review sessions and switch between them:

```typescript
// List all sessions
list_review_sessions()

// Get history of a specific session
get_conversation_history({ sessionId: "review_123456" })

// Respond in a specific session
respond_to_review({
  response: "Let's revisit the caching approach",
  sessionId: "review_123456"
})
```

### Focused Reviews

Request reviews focused on specific concerns:

```typescript
submit_code_for_review({
  code: myCode,
  language: "python",
  specificConcerns: "I'm concerned about thread safety and memory leaks in this concurrent code"
})
```

## Benefits

### Why Use AI-to-AI Code Review?

1. **Two Perspectives**: Get insights from both Claude's implementation knowledge and Gemini's review expertise
2. **Better Solutions**: The discussion process often reveals better approaches than either AI would suggest alone
3. **Learning**: See how expert AIs reason about code quality and trade-offs
4. **Confidence**: When both AIs agree, you can be more confident in the solution
5. **Exploration**: The AIs explore alternative approaches you might not have considered

### Real-World Use Cases

- **Critical Code**: When you need extra confidence in important implementations
- **Optimization**: Discussing performance trade-offs with multiple AI perspectives
- **Best Practices**: Learning the "why" behind recommendations through AI discussion
- **Security**: Having security concerns analyzed from multiple angles
- **Architecture**: Debating design decisions with AI experts

## Configuration

### Environment Variables

- `GOOGLE_API_KEY` (required): Your Google Gemini API key

### Customization

You can modify the server code to:
- Change the Gemini model (default: `gemini-1.5-pro`)
- Adjust character limits for responses
- Customize the review prompt templates
- Add additional tools or features

## Troubleshooting

### Server Not Starting

1. Check that `GOOGLE_API_KEY` is set correctly
2. Verify Node.js version (18+)
3. Run `npm run build` to ensure compilation succeeded
4. Check logs in Claude Code output

### Reviews Not Working

1. Verify your Gemini API key is valid
2. Check API quota/rate limits on Google AI Studio
3. Look for error messages in the server output
4. Ensure the code isn't too long (25,000 character limit)

### Session Issues

- Use `list_review_sessions()` to see available sessions
- Use `start_new_review()` to clear current session
- Session IDs are preserved across server restarts (in-memory only)

## Development

### Building

```bash
npm run build
```

### Watching for Changes

```bash
npm run watch
```

### Testing Manually

The server runs as a long-running process on stdio. Test using the MCP inspector or directly through Claude Code.

## Contributing

Contributions welcome! Please feel free to submit issues or pull requests.

## License

Apache-2.0

## Credits

- Built with [MCP SDK](https://github.com/modelcontextprotocol)
- Uses [Google Generative AI](https://ai.google.dev/) for Gemini integration
- Designed for [Claude Code](https://claude.ai/)

---

**Note**: This is an experimental tool for enabling AI-to-AI collaboration. While it provides valuable additional perspectives, always review the final code yourself before deploying to production.
