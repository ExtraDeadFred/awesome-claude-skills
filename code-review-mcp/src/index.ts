#!/usr/bin/env node

/**
 * Code Review MCP Server
 *
 * An MCP server that enables Claude Code to collaborate with Google Gemini Pro
 * on code reviews, facilitating back-and-forth discussions to find the best solutions.
 */

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  Tool,
} from "@modelcontextprotocol/sdk/types.js";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { z } from "zod";

// Constants
const CHARACTER_LIMIT = 25000;
const GEMINI_MODEL = "gemini-1.5-pro";

// Types
interface Message {
  role: "claude" | "gemini";
  content: string;
  timestamp: Date;
}

interface ReviewSession {
  id: string;
  code: string;
  filePath?: string;
  language?: string;
  context?: string;
  messages: Message[];
  createdAt: Date;
  updatedAt: Date;
}

// Global state for review sessions
const reviewSessions = new Map<string, ReviewSession>();
let currentSessionId: string | null = null;

// Initialize Gemini AI
const apiKey = process.env.GOOGLE_API_KEY;
if (!apiKey) {
  console.error("Error: GOOGLE_API_KEY environment variable is required");
  process.exit(1);
}

const genAI = new GoogleGenerativeAI(apiKey);
const model = genAI.getGenerativeModel({ model: GEMINI_MODEL });

// Validation Schemas
const SubmitCodeSchema = z.object({
  code: z.string().min(1).describe("The code to review"),
  filePath: z.string().optional().describe("Optional file path for context (e.g., 'src/components/Button.tsx')"),
  language: z.string().optional().describe("Programming language (e.g., 'typescript', 'python', 'javascript')"),
  context: z.string().optional().describe("Additional context about the code, such as what it does, concerns you have, or specific areas to focus on"),
  specificConcerns: z.string().optional().describe("Specific aspects to review (e.g., 'performance', 'security', 'best practices', 'readability')"),
}).strict();

const RespondToReviewSchema = z.object({
  response: z.string().min(1).describe("Claude's response to Gemini's review comments, questions, or proposed alternatives"),
  sessionId: z.string().optional().describe("Optional session ID. If not provided, uses the current active session"),
}).strict();

const GetHistorySchema = z.object({
  sessionId: z.string().optional().describe("Optional session ID. If not provided, uses the current active session"),
  format: z.enum(["markdown", "json"]).default("markdown").describe("Response format: 'markdown' for human-readable, 'json' for structured data"),
}).strict();

const ListSessionsSchema = z.object({
  format: z.enum(["markdown", "json"]).default("markdown").describe("Response format"),
}).strict();

const StartNewReviewSchema = z.object({}).strict();

// Helper Functions
function truncateText(text: string, limit: number = CHARACTER_LIMIT): string {
  if (text.length <= limit) return text;
  return text.slice(0, limit) + "\n\n[Content truncated due to length...]";
}

function generateSessionId(): string {
  return `review_${Date.now()}_${Math.random().toString(36).substring(7)}`;
}

function formatConversationHistory(session: ReviewSession, format: "markdown" | "json"): string {
  if (format === "json") {
    return JSON.stringify({
      sessionId: session.id,
      code: session.code,
      filePath: session.filePath,
      language: session.language,
      context: session.context,
      messages: session.messages.map(m => ({
        role: m.role,
        content: m.content,
        timestamp: m.timestamp.toISOString(),
      })),
      createdAt: session.createdAt.toISOString(),
      updatedAt: session.updatedAt.toISOString(),
    }, null, 2);
  }

  // Markdown format
  let output = `# Code Review Session: ${session.id}\n\n`;
  output += `**Created:** ${session.createdAt.toLocaleString()}\n`;
  output += `**Last Updated:** ${session.updatedAt.toLocaleString()}\n\n`;

  if (session.filePath) output += `**File:** \`${session.filePath}\`\n`;
  if (session.language) output += `**Language:** ${session.language}\n`;
  if (session.context) output += `**Context:** ${session.context}\n`;

  output += `\n## Code Under Review\n\n\`\`\`${session.language || ''}\n${session.code}\n\`\`\`\n\n`;
  output += `## Conversation History\n\n`;

  session.messages.forEach((msg, idx) => {
    const speaker = msg.role === "claude" ? "🤖 Claude" : "✨ Gemini";
    output += `### ${speaker} (${msg.timestamp.toLocaleTimeString()})\n\n${msg.content}\n\n---\n\n`;
  });

  return truncateText(output);
}

async function sendToGemini(prompt: string): Promise<string> {
  try {
    const result = await model.generateContent(prompt);
    const response = result.response;
    return response.text();
  } catch (error) {
    if (error instanceof Error) {
      throw new Error(`Gemini API error: ${error.message}`);
    }
    throw new Error("Unknown error communicating with Gemini");
  }
}

function buildInitialReviewPrompt(
  code: string,
  filePath?: string,
  language?: string,
  context?: string,
  specificConcerns?: string
): string {
  let prompt = `You are an expert code reviewer helping Claude Code, an AI coding assistant. Claude has written some code and would like your professional review. Please provide thoughtful, constructive feedback.\n\n`;

  if (filePath) prompt += `**File:** ${filePath}\n`;
  if (language) prompt += `**Language:** ${language}\n`;
  if (context) prompt += `**Context:** ${context}\n`;
  if (specificConcerns) prompt += `**Specific Concerns:** ${specificConcerns}\n`;

  prompt += `\n**Code to Review:**\n\`\`\`${language || ''}\n${code}\n\`\`\`\n\n`;
  prompt += `Please provide a comprehensive code review covering:\n`;
  prompt += `1. **Correctness:** Are there any bugs or logical errors?\n`;
  prompt += `2. **Best Practices:** Does it follow language/framework conventions?\n`;
  prompt += `3. **Performance:** Any performance concerns or optimizations?\n`;
  prompt += `4. **Security:** Any security vulnerabilities?\n`;
  prompt += `5. **Readability:** Is the code clear and maintainable?\n`;
  prompt += `6. **Suggestions:** Specific recommendations for improvement\n\n`;
  prompt += `After your review, Claude may respond with questions or alternative approaches, and we can discuss to find the best solution together.`;

  return prompt;
}

function buildConversationPrompt(session: ReviewSession, newResponse: string): string {
  let prompt = `You are continuing a code review conversation with Claude Code. Here's the context:\n\n`;
  prompt += `**Original Code:**\n\`\`\`${session.language || ''}\n${session.code}\n\`\`\`\n\n`;

  prompt += `**Conversation History:**\n`;
  session.messages.forEach(msg => {
    const speaker = msg.role === "claude" ? "Claude" : "Gemini (you)";
    prompt += `\n**${speaker}:** ${msg.content}\n`;
  });

  prompt += `\n**Claude's Latest Response:**\n${newResponse}\n\n`;
  prompt += `Please respond to Claude's points. This is a collaborative discussion to find the best solution. Be constructive and open to alternative approaches.`;

  return prompt;
}

// Server Setup
const server = new Server(
  {
    name: "code-review-mcp",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Tool Definitions
const tools: Tool[] = [
  {
    name: "submit_code_for_review",
    description: "Submit code to Gemini Pro for comprehensive code review. This starts a new review session where Gemini will analyze the code and provide detailed feedback on correctness, best practices, performance, security, and readability. After receiving the review, you can use 'respond_to_review' to discuss the feedback and iterate on solutions.",
    inputSchema: {
      type: "object",
      properties: {
        code: {
          type: "string",
          description: "The code to review (required)",
        },
        filePath: {
          type: "string",
          description: "Optional file path for context (e.g., 'src/components/Button.tsx')",
        },
        language: {
          type: "string",
          description: "Programming language (e.g., 'typescript', 'python', 'javascript')",
        },
        context: {
          type: "string",
          description: "Additional context: what the code does, your concerns, or background information",
        },
        specificConcerns: {
          type: "string",
          description: "Specific aspects to focus on (e.g., 'performance', 'security', 'best practices')",
        },
      },
      required: ["code"],
    },
  },
  {
    name: "respond_to_review",
    description: "Continue the code review conversation with Gemini Pro. Use this to respond to Gemini's review comments, ask clarifying questions, propose alternative solutions, or discuss trade-offs. Gemini will respond to your points, enabling a back-and-forth discussion to find the best solution. The conversation continues in the current session until you start a new review.",
    inputSchema: {
      type: "object",
      properties: {
        response: {
          type: "string",
          description: "Your response to Gemini's review (questions, explanations, alternatives, etc.)",
        },
        sessionId: {
          type: "string",
          description: "Optional session ID (uses current session if not provided)",
        },
      },
      required: ["response"],
    },
  },
  {
    name: "get_conversation_history",
    description: "Retrieve the complete conversation history for a code review session. Shows all messages exchanged between Claude and Gemini, along with the original code and context. Useful for reviewing the discussion before making final implementation decisions.",
    inputSchema: {
      type: "object",
      properties: {
        sessionId: {
          type: "string",
          description: "Optional session ID (uses current session if not provided)",
        },
        format: {
          type: "string",
          enum: ["markdown", "json"],
          description: "Response format: 'markdown' (default) for readable output, 'json' for structured data",
        },
      },
    },
  },
  {
    name: "list_review_sessions",
    description: "List all code review sessions. Shows session IDs, file paths, creation times, and message counts. Use this to see available sessions or find a specific session ID.",
    inputSchema: {
      type: "object",
      properties: {
        format: {
          type: "string",
          enum: ["markdown", "json"],
          description: "Response format: 'markdown' (default) or 'json'",
        },
      },
    },
  },
  {
    name: "start_new_review",
    description: "Start a fresh code review session. This clears the current session context so you can submit new code for review without the previous conversation history. The previous session is still accessible via its session ID.",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
];

// Request Handlers
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return { tools };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    if (name === "submit_code_for_review") {
      const validated = SubmitCodeSchema.parse(args);

      // Create new session
      const sessionId = generateSessionId();
      const session: ReviewSession = {
        id: sessionId,
        code: validated.code,
        filePath: validated.filePath,
        language: validated.language,
        context: validated.context,
        messages: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      // Build prompt and get Gemini's review
      const prompt = buildInitialReviewPrompt(
        validated.code,
        validated.filePath,
        validated.language,
        validated.context,
        validated.specificConcerns
      );

      const geminiReview = await sendToGemini(prompt);

      // Store Gemini's response
      session.messages.push({
        role: "gemini",
        content: geminiReview,
        timestamp: new Date(),
      });

      reviewSessions.set(sessionId, session);
      currentSessionId = sessionId;

      // Format response
      let response = `# Code Review from Gemini Pro\n\n`;
      response += `**Session ID:** \`${sessionId}\`\n`;
      if (validated.filePath) response += `**File:** \`${validated.filePath}\`\n`;
      response += `\n---\n\n${geminiReview}\n\n---\n\n`;
      response += `💡 **Next Steps:**\n`;
      response += `- Use \`respond_to_review\` to discuss this feedback with Gemini\n`;
      response += `- Use \`get_conversation_history\` to see the full conversation\n`;
      response += `- Use \`start_new_review\` when you're done and want to review different code\n`;

      return {
        content: [{ type: "text", text: truncateText(response) }],
      };
    }

    if (name === "respond_to_review") {
      const validated = RespondToReviewSchema.parse(args);
      const sessionId = validated.sessionId || currentSessionId;

      if (!sessionId) {
        return {
          content: [{
            type: "text",
            text: "Error: No active review session. Please use 'submit_code_for_review' first to start a new session.",
          }],
          isError: true,
        };
      }

      const session = reviewSessions.get(sessionId);
      if (!session) {
        return {
          content: [{
            type: "text",
            text: `Error: Session '${sessionId}' not found. Use 'list_review_sessions' to see available sessions.`,
          }],
          isError: true,
        };
      }

      // Add Claude's response to history
      session.messages.push({
        role: "claude",
        content: validated.response,
        timestamp: new Date(),
      });

      // Build conversation prompt and get Gemini's response
      const prompt = buildConversationPrompt(session, validated.response);
      const geminiResponse = await sendToGemini(prompt);

      // Add Gemini's response
      session.messages.push({
        role: "gemini",
        content: geminiResponse,
        timestamp: new Date(),
      });

      session.updatedAt = new Date();

      // Format response
      let response = `# Gemini's Response\n\n`;
      response += `**Session:** \`${sessionId}\`\n`;
      response += `**Exchange:** ${Math.floor(session.messages.length / 2)}\n\n`;
      response += `---\n\n${geminiResponse}\n\n---\n\n`;
      response += `💡 You can continue the discussion by calling \`respond_to_review\` again, or use \`get_conversation_history\` to review the full conversation.`;

      return {
        content: [{ type: "text", text: truncateText(response) }],
      };
    }

    if (name === "get_conversation_history") {
      const validated = GetHistorySchema.parse(args);
      const sessionId = validated.sessionId || currentSessionId;

      if (!sessionId) {
        return {
          content: [{
            type: "text",
            text: "Error: No active review session. Use 'list_review_sessions' to see all sessions.",
          }],
          isError: true,
        };
      }

      const session = reviewSessions.get(sessionId);
      if (!session) {
        return {
          content: [{
            type: "text",
            text: `Error: Session '${sessionId}' not found.`,
          }],
          isError: true,
        };
      }

      const history = formatConversationHistory(session, validated.format || "markdown");

      return {
        content: [{ type: "text", text: history }],
      };
    }

    if (name === "list_review_sessions") {
      const validated = ListSessionsSchema.parse(args);

      if (reviewSessions.size === 0) {
        return {
          content: [{
            type: "text",
            text: "No review sessions found. Use 'submit_code_for_review' to start a new session.",
          }],
        };
      }

      if (validated.format === "json") {
        const sessions = Array.from(reviewSessions.values()).map(s => ({
          id: s.id,
          filePath: s.filePath,
          language: s.language,
          messageCount: s.messages.length,
          createdAt: s.createdAt.toISOString(),
          updatedAt: s.updatedAt.toISOString(),
          isCurrent: s.id === currentSessionId,
        }));

        return {
          content: [{ type: "text", text: JSON.stringify(sessions, null, 2) }],
        };
      }

      // Markdown format
      let output = `# Code Review Sessions\n\n`;
      output += `**Total Sessions:** ${reviewSessions.size}\n`;
      if (currentSessionId) output += `**Current Session:** \`${currentSessionId}\`\n\n`;

      Array.from(reviewSessions.values()).forEach(session => {
        const isCurrent = session.id === currentSessionId;
        output += `${isCurrent ? '→ ' : '  '}**${session.id}**${isCurrent ? ' (current)' : ''}\n`;
        if (session.filePath) output += `  - File: \`${session.filePath}\`\n`;
        if (session.language) output += `  - Language: ${session.language}\n`;
        output += `  - Messages: ${session.messages.length}\n`;
        output += `  - Created: ${session.createdAt.toLocaleString()}\n`;
        output += `  - Updated: ${session.updatedAt.toLocaleString()}\n\n`;
      });

      return {
        content: [{ type: "text", text: output }],
      };
    }

    if (name === "start_new_review") {
      StartNewReviewSchema.parse(args);

      const previousSession = currentSessionId;
      currentSessionId = null;

      let response = `✅ Ready for a new code review session.\n\n`;
      if (previousSession) {
        response += `The previous session (\`${previousSession}\`) is still accessible using its session ID.\n\n`;
      }
      response += `Use \`submit_code_for_review\` to start a new review.`;

      return {
        content: [{ type: "text", text: response }],
      };
    }

    return {
      content: [{
        type: "text",
        text: `Error: Unknown tool '${name}'`,
      }],
      isError: true,
    };

  } catch (error) {
    if (error instanceof z.ZodError) {
      return {
        content: [{
          type: "text",
          text: `Validation error: ${error.errors.map(e => `${e.path.join('.')}: ${e.message}`).join(', ')}`,
        }],
        isError: true,
      };
    }

    const errorMessage = error instanceof Error ? error.message : String(error);
    return {
      content: [{
        type: "text",
        text: `Error: ${errorMessage}`,
      }],
      isError: true,
    };
  }
});

// Start Server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Code Review MCP Server running on stdio");
}

main().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});
