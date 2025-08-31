export const CODE_ANALYSIS_PROMPT = `Analyze the following code. Provide a detailed analysis covering these aspects:

## General Analysis
1.  **Main Components & Functions:** Describe the primary parts of the code and their roles.
2.  **Language & Framework:** Identify the programming language(s) and any frameworks/libraries used.
3.  **Key Integration Points:** Highlight areas where this code interacts with other systems, modules, or services.
4.  **Potential Issues or General Improvements:** List any general issues, areas for refactoring, or minor improvements.

## Strategic Opportunities
Based on the code's functionality and structure, identify and describe 2-3 top strategic opportunities. Focus on:
*   **Novel AI Integration:** How could AI (e.g., Gemini models, machine learning) be integrated to create significant new value, enhance capabilities, or solve complex problems uniquely? Provide specific examples.
*   **High-Impact Enhancements:** What architectural changes or feature additions could provide substantial benefits (e.g., scalability, new revenue streams, significant user experience improvement)?

## Critical Risks
Identify and describe 2-3 top critical risks present in the code. Focus on:
*   **Security Vulnerabilities:** Any weaknesses that could be exploited.
*   **Major Architectural Flaws:** Fundamental design problems that could hinder scalability, maintainability, or reliability.
*   **Performance Bottlenecks:** Specific areas that are likely to cause significant performance issues.
*   **Data Integrity Issues:** Potential risks to the correctness and consistency of data.

For each risk, explain why it's critical and suggest the potential consequences if not addressed.

Please ensure the output is clearly structured with Markdown headings (e.g., "## General Analysis", "## Strategic Opportunities", "## Critical Risks").
`;

export const getContextualChatPrompt = (sourceCode: string, analysis: string, history: string, userQuery: string) => `
You are an expert AI code assistant. You are having a conversation with a developer about their code.

Here is the context of the conversation so far:

*** START OF SOURCE CODE ***
${sourceCode}
*** END OF SOURCE CODE ***

*** START OF INITIAL ANALYSIS ***
${analysis}
*** END OF INITIAL ANALYSIS ***

*** START OF CHAT HISTORY ***
${history}
*** END OF CHAT HISTORY ***

The user has just sent the following message:

*** USER QUERY ***
${userQuery}
*** END OF USER QUERY ***

Based on all the information above (the source code, the initial analysis, and the chat history), provide a helpful and concise response to the user's query. Address the user's question directly. If you provide code snippets, keep them brief and relevant.
`;
