# Quick Start Guide

Get up and running with Code Review MCP in 5 minutes!

## Step 1: Get a Gemini API Key

1. Go to [Google AI Studio](https://ai.google.dev/)
2. Click "Get API Key"
3. Create a new API key or use an existing one
4. Copy the API key (starts with `AIza...`)

## Step 2: Install the MCP Server

```bash
# Navigate to your MCP servers directory
cd ~/.config/claude-code/mcp-servers/

# Clone or copy this repo
# (Assuming you're setting this up from the awesome-claude-skills repo)
cp -r /path/to/awesome-claude-skills/code-review-mcp ./

# Enter the directory
cd code-review-mcp

# Install dependencies
npm install

# Build the server
npm run build
```

## Step 3: Configure Claude Code

Add this to your `~/.config/claude-code/mcp.json`:

```json
{
  "mcpServers": {
    "code-review": {
      "command": "node",
      "args": [
        "/home/YOUR_USERNAME/.config/claude-code/mcp-servers/code-review-mcp/dist/index.js"
      ],
      "env": {
        "GOOGLE_API_KEY": "AIza...your-actual-key-here"
      }
    }
  }
}
```

**Important**: Replace `YOUR_USERNAME` and `AIza...your-actual-key-here` with your actual values!

## Step 4: Restart Claude Code

Close and reopen Claude Code to load the new MCP server.

## Step 5: Try It Out!

Start a conversation with Claude Code:

```
You: Write a React component for a todo list with add, delete, and toggle functionality.

Claude: [writes the component]

You: Now get Gemini's review on this code and discuss any improvements.

Claude: [uses the MCP server to get Gemini's review, discusses it, and implements improvements]
```

## Verification

To verify the server is working:

1. Check Claude Code's MCP server list (should show "code-review")
2. Ask Claude: "Can you list the available code review tools?"
3. Claude should list: `submit_code_for_review`, `respond_to_review`, etc.

## Common Issues

### "GOOGLE_API_KEY environment variable is required"
- Make sure you added the API key to your `mcp.json` config
- Restart Claude Code after editing the config

### "npm: command not found"
- Install Node.js from [nodejs.org](https://nodejs.org/)
- Restart your terminal

### "Cannot find module '@modelcontextprotocol/sdk'"
- Run `npm install` in the code-review-mcp directory
- Then run `npm run build`

### Server doesn't appear in Claude Code
- Check the path in `mcp.json` is correct
- Verify `dist/index.js` exists (run `npm run build` if not)
- Check Claude Code logs for error messages

## Next Steps

Once it's working:

- Read the [full README](./README.md) for detailed usage
- Try submitting different types of code for review
- Experiment with specific concerns (security, performance, etc.)
- Watch Claude and Gemini discuss trade-offs!

## Need Help?

- Check the [README](./README.md) for more details
- Review the [MCP documentation](https://modelcontextprotocol.io/)
- Open an issue in the repository
