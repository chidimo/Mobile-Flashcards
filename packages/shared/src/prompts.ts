// The prompts that turn an AI chat into a deck. The app (Import deck, "Copy AI prompt") and the website
// (/make) both use these. Keep the "file shape" sentence in step with what the app accepts.

const instructions = `Make 25-30 cards that test understanding, not just recall. If the topic is technical, mix theory with code: about half the cards should show code ("what does this do?", "spot the bug", "which property or function?") and the rest should cover concepts and why things work.

File shape: {"id", "title", "passMark" (1-100), "questions": [{"id", "question", "answer", "hint" (optional)}]}. Valid JSON only. Every "id" is a unique UUID v4. "question", "answer" and "hint" are Markdown; put code in fenced blocks that name the language (\`\`\`css, \`\`\`js).`;

/** For a page the person has just read: the AI asks for its link or text first. */
export const pagePrompt = `I want to turn a page I've just read into a flashcard deck. First ask me for the link to the page or its text, and wait for my answer. If you can't open the link, ask me to paste the text instead.

Then generate the deck as a downloadable file named [topic-name].json (lowercase, hyphens).

${instructions}`;

/** For a topic already talked through in the chat. */
export const conversationPrompt = `Turn what we've discussed into a flashcard deck and generate it as a downloadable file named [topic-name].json (lowercase, hyphens).

${instructions}`;
