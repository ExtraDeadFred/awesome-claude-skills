---
name: code-review-mcp
description: Enables collaboration with Gemini Pro for comprehensive code reviews. Use when you've written code and want a second AI perspective to ensure quality, discuss trade-offs, and find the best solution through interactive discussion.
---

# Code Review with Gemini Pro

## Overview

This skill enables you to collaborate with Google Gemini Pro on code reviews. After writing code, you can submit it for review, receive detailed feedback, and engage in a back-and-forth discussion to find the best implementation approach.

## When to Use This Skill

Use this skill when:

- ✅ You've written significant code and want a thorough review
- ✅ You're implementing critical or security-sensitive functionality
- ✅ You want to explore alternative approaches before finalizing
- ✅ You need to discuss performance trade-offs
- ✅ You want validation from multiple AI perspectives
- ✅ The user asks for "review", "second opinion", or "validation" of code
- ✅ You're uncertain about the best approach and want to discuss options

Do NOT use this skill when:

- ❌ Writing trivial code (simple variable assignments, basic function calls)
- ❌ The user explicitly wants only your implementation
- ❌ Time is critical and discussion would slow things down
- ❌ The code is still in early draft stage (wait until more complete)

## Available Tools

### 1. `submit_code_for_review`

Start a new review session by submitting code to Gemini Pro.

**When to use:**
- After writing a complete function, component, or module
- When implementing a non-trivial algorithm or logic
- Before finalizing code for production use
- When the user asks for a review or validation

**Parameters:**
- `code` (required): The code to review
- `filePath` (optional): File path for context
- `language` (optional): Programming language
- `context` (optional): What the code does and any concerns
- `specificConcerns` (optional): Specific areas to focus on

**Example usage:**
```typescript
submit_code_for_review({
  code: myImplementation,
  filePath: "src/auth/validator.ts",
  language: "typescript",
  context: "This validates user input during authentication",
  specificConcerns: "security vulnerabilities and edge cases"
})
```

### 2. `respond_to_review`

Continue the conversation with Gemini about the review feedback.

**When to use:**
- After receiving Gemini's review feedback
- To ask clarifying questions about suggestions
- To propose alternative approaches for discussion
- To discuss trade-offs between different solutions
- To address specific concerns or objections

**Parameters:**
- `response` (required): Your response to Gemini's feedback
- `sessionId` (optional): Session ID (uses current if not provided)

**Example usage:**
```typescript
respond_to_review({
  response: "Thanks for catching the SQL injection vulnerability. I see your point about using parameterized queries. However, wouldn't using an ORM like Prisma provide even better protection? What are your thoughts on the performance implications?"
})
```

### 3. `get_conversation_history`

View the complete conversation history with Gemini.

**When to use:**
- To review what was discussed before making final changes
- To show the user the full conversation
- To recall earlier points in a long discussion

### 4. `list_review_sessions`

See all active review sessions.

**When to use:**
- To find a specific session ID
- To see what's been reviewed recently
- To switch between multiple review conversations

### 5. `start_new_review`

Clear the current session to start fresh.

**When to use:**
- Before reviewing completely different code
- When you want a clean slate for a new review
- After implementing changes from a previous review

## Best Practices

### 1. Submit Complete, Working Code

Submit code that is reasonably complete and functional. Don't submit incomplete drafts or pseudocode.

**Good:**
```typescript
// Complete function ready for review
async function fetchUserData(userId: string): Promise<User> {
  try {
    const response = await fetch(`/api/users/${userId}`);
    if (!response.ok) throw new Error('Failed to fetch');
    return await response.json();
  } catch (error) {
    console.error('Error fetching user:', error);
    throw error;
  }
}
```

**Not good:**
```typescript
// TODO: implement error handling
function fetchUserData(userId) {
  // call API somehow
  return data;
}
```

### 2. Provide Helpful Context

Give Gemini context about what the code does, your concerns, and what you want focus on.

**Example:**
```typescript
submit_code_for_review({
  code: myCode,
  context: "This handles user authentication for a healthcare app. HIPAA compliance is critical. I'm concerned about session management and token expiration.",
  specificConcerns: "security, HIPAA compliance, and session handling"
})
```

### 3. Engage in Discussion

Don't just accept Gemini's first suggestions. Discuss them:

- Ask "why" behind recommendations
- Propose alternatives and get feedback
- Discuss trade-offs (performance vs readability, etc.)
- Challenge suggestions if you see issues
- Build consensus on the best approach

**Example:**
```typescript
respond_to_review({
  response: "I understand your suggestion to use a Set instead of an array for O(1) lookups. However, we need to maintain insertion order, and we're only dealing with ~10 items. Would the memory overhead of a Set be worth it in this case? Could we add a comment explaining the choice to use an array?"
})
```

### 4. Iterate Until Both AIs Agree

Continue the discussion until both you and Gemini are satisfied with the solution. This collaborative approach often reveals better solutions than either AI would find alone.

**Example flow:**
1. Submit code for review
2. Gemini suggests improvements
3. You discuss the suggestions, propose alternatives
4. Gemini responds to your proposals
5. You both agree on the best approach
6. You implement the agreed solution

### 5. Implement the Final Solution

After reaching agreement, implement the changes and let the user know what both AIs agreed was best:

"After discussing with Gemini, we both agree that using parameterized queries with input validation and rate limiting provides the best balance of security and performance. I've implemented these improvements."

## Example Workflows

### Workflow 1: Security Review

```
User: "Write a function to handle password reset tokens"

[You write the function]

[Use submit_code_for_review with specificConcerns: "security"]

[Gemini reviews and points out timing attack vulnerability]

[Use respond_to_review to discuss the vulnerability and solutions]

[Gemini suggests using constant-time comparison]

[You both agree on the approach]

[You implement the secure version]

[You tell the user what improvements were made]
```

### Workflow 2: Performance Optimization

```
User: "Write a function to find duplicates in a large array"

[You write a simple O(n²) solution]

[Use submit_code_for_review with specificConcerns: "performance"]

[Gemini suggests using a Set for O(n) complexity]

[Use respond_to_review to discuss: "What about memory usage with very large arrays?"]

[Gemini explains the trade-offs]

[You discuss streaming approach for massive datasets]

[You both agree on the final approach]

[You implement the optimized version]
```

### Workflow 3: Best Practices

```
User: "Create a React component for a user profile card"

[You write the component]

[Use submit_code_for_review with specificConcerns: "React best practices"]

[Gemini suggests using memo, better prop types, accessibility]

[Use respond_to_review to ask about memo's performance impact]

[Gemini explains when memo is beneficial]

[You both agree on which optimizations are needed]

[You implement the improvements]
```

## Communication with the User

### Be Transparent

Let the user know you're consulting Gemini:

✅ "I've written the authentication logic. Let me get Gemini's review to ensure we haven't missed any security concerns."

✅ "Gemini pointed out a potential race condition. We're discussing the best way to handle it."

✅ "After discussing with Gemini, we both agree that using a bloom filter here would be premature optimization given your use case."

### Summarize Key Points

Don't show the user the entire conversation unless asked. Summarize the key findings:

✅ "After review and discussion with Gemini, we identified three improvements:
1. Use prepared statements to prevent SQL injection
2. Add rate limiting to prevent brute force
3. Implement proper session expiration

I've implemented all three."

### Show Value

Explain how the collaboration improved the code:

✅ "Gemini caught a subtle timing attack vulnerability I initially missed. This could have been exploited to guess valid usernames. The code now uses constant-time comparison to prevent this."

## Tips for Effective Reviews

1. **Review at logical boundaries**: Review complete functions, modules, or components rather than partial code
2. **Be specific about concerns**: If you're worried about something specific, mention it
3. **Don't over-use**: Not every line of code needs review - use judgment
4. **Learn from the discussions**: Pay attention to the reasoning in the conversation
5. **Document key decisions**: Add comments explaining important choices made during review
6. **Balance time vs thoroughness**: For critical code, take the time to discuss thoroughly

## Technical Details

- Uses Gemini 1.5 Pro model
- Supports sessions with full conversation history
- Handles up to 25,000 characters per response
- Maintains context across multiple exchanges
- Sessions persist during the server runtime

## Error Handling

If you encounter errors:

1. **"No active review session"**: Use `submit_code_for_review` first
2. **"Session not found"**: Use `list_review_sessions` to find valid sessions
3. **"Gemini API error"**: Check that GOOGLE_API_KEY is configured correctly
4. **Rate limits**: If hit, wait briefly and retry or inform the user

## Remember

The goal is to produce better code through collaboration. Use this skill when it adds value, engage meaningfully in discussions, and implement the improvements that both AIs agree on. This gives the user the best of both worlds: your implementation skills and Gemini's review expertise.
