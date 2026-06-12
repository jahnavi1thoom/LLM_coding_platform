import { useEffect, useMemo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import "./App.css";

const backendUrl = "http://127.0.0.1:8000/ask";

const starterMessages = [
  {
    role: "assistant",
    kind: "text",
  },
];

function createConversationId() {
  return `chat-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function createConversation(title = "New chat", messages = starterMessages) {
  return {
    id: createConversationId(),
    title,
    messages,
    updatedAt: Date.now(),
  };
}

function shortTitle(prompt) {
  const compact = prompt.trim().replace(/\s+/g, " ");
  if (!compact) return "New chat";
  return compact.length > 30 ? `${compact.slice(0, 30).trim()}...` : compact;
}

function formatAssistantText(text) {
  const value = String(text ?? "").trim();

  if (!value) {
    return "I could not generate a response.";
  }

  if (value.includes("```")) {
    return value;
  }

  const looksLikeCode =
    value.includes("def ") ||
    value.includes("class ") ||
    value.includes("function ") ||
    value.includes("import ") ||
    value.includes("#include") ||
    value.includes("=>") ||
    (value.includes("{") && value.includes("}"));

  if (looksLikeCode && value.includes("\n")) {
    return `\`\`\`text\n${value}\n\`\`\``;
  }

  return value;
}

function App() {
  const initialConversation = useMemo(() => createConversation("React interview prep"), []);
  const [conversations, setConversations] = useState([initialConversation]);
  const [activeConversationId, setActiveConversationId] = useState(initialConversation.id);
  const [draft, setDraft] = useState("");
  const [isSending, setIsSending] = useState(false);
  const inputRef = useRef(null);
  const messagesEndRef = useRef(null);

  const activeConversation =
    conversations.find((conversation) => conversation.id === activeConversationId) ?? conversations[0];

  const recentChats = [...conversations].sort((left, right) => right.updatedAt - left.updatedAt);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [activeConversationId, activeConversation?.messages.length]);

  const resolveAssistantReply = async (prompt) => {
    const response = await fetch(backendUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ prompt }),
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => "");
      throw new Error(`Request failed ${response.status}: ${errText || response.statusText}`);
    }

    const text = await response.text();

    if (!text.trim()) {
      return prompt;
    }

    try {
      const parsed = JSON.parse(text);
      return parsed.response || parsed.reply || parsed.answer || parsed.message || text;
    } catch {
      return text;
    }
  };

  const startNewChat = () => {
    const conversation = createConversation();

    setConversations((currentConversations) => [conversation, ...currentConversations]);
    setActiveConversationId(conversation.id);
    setDraft("");
    window.requestAnimationFrame(() => inputRef.current?.focus());
  };

  const activateConversation = (conversationId) => {
    setActiveConversationId(conversationId);
    window.requestAnimationFrame(() => inputRef.current?.focus());
  };

  const handleSend = async () => {
    const prompt = draft.trim();

    if (!prompt || isSending || !activeConversation) {
      return;
    }

    const conversationId = activeConversation.id;
    const userMessage = { role: "user", text: prompt, kind: "text" };

    setDraft("");
    setIsSending(true);

    setConversations((currentConversations) =>
      currentConversations.map((conversation) => {
        if (conversation.id !== conversationId) {
          return conversation;
        }

        return {
          ...conversation,
          title: conversation.title === "New chat" ? shortTitle(prompt) : conversation.title,
          messages: [...conversation.messages, userMessage],
          updatedAt: Date.now(),
        };
      })
    );

    try {
      const assistantReply = formatAssistantText(await resolveAssistantReply(prompt));

      setConversations((currentConversations) =>
        currentConversations.map((conversation) => {
          if (conversation.id !== conversationId) {
            return conversation;
          }

          return {
            ...conversation,
            messages: [
              ...conversation.messages,
              {
                role: "assistant",
                text: assistantReply,
                kind: assistantReply.includes("```") ? "code" : "text",
              },
            ],
            updatedAt: Date.now(),
          };
        })
      );
    } catch (error) {
      setConversations((currentConversations) =>
        currentConversations.map((conversation) => {
          if (conversation.id !== conversationId) {
            return conversation;
          }

          return {
            ...conversation,
            messages: [
              ...conversation.messages,
              {
                role: "assistant",
                text: `I could not reach the backend: ${error.message}. Check the uvicorn host URL, CORS, or use the local reply mode.`,
                kind: "text",
              },
            ],
            updatedAt: Date.now(),
          };
        })
      );
    } finally {
      setIsSending(false);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    handleSend();
  };

  const fillPrompt = (prompt) => {
    setDraft(prompt);
    window.requestAnimationFrame(() => inputRef.current?.focus());
  };

  

  return (
    <div className="appShell">
      <aside className="sidebar">
        <div className="logo">
          <span className="logoMark">&lt;/&gt;</span>
          <div>
            <span className="logoName">CodeCoach AI</span>
            <span className="logoTag">Productive coding companion</span>
          </div>
        </div>

        <button className="newChat" type="button" onClick={startNewChat}>
          + New Chat
        </button>

        <div className="recentTitle">Recent Chats</div>

        <div className="recentList">
          {recentChats.map((conversation) => {
            const preview = conversation.messages
              .slice()
              .reverse()
              .find((message) => message.role === "user")?.text;
            return (
              <button
                key={conversation.id}
                className={`recentItem ${conversation.id === activeConversationId ? "active" : ""}`}
                type="button"
                onClick={() => activateConversation(conversation.id)}
              >
                <span className="recentTitleText">{conversation.title}</span>
                <span className="recentPreview">{preview || "Start a new conversation"}</span>
              </button>
            );
          })}
        </div>
      </aside>

      <main className="main">
        <section className="workspaceHeader">
          <div className="workspaceCopy">
            <span className="eyebrow">AI coding workspace</span>
            <h1>Build cleaner answers faster.</h1>
            <p>
              A focused mentor for debugging, interview prep, and explaining code with cleaner formatting.
            </p>
          </div>

          <div className="workspaceStats">
            <div>
              <span className="statLabel">Chats</span>
              <strong>{conversations.length}</strong>
            </div>
            <div>
              <span className="statLabel">Mode</span>
              <strong>Live backend</strong>
            </div>
          </div>
        </section>

        <section className="chatPanel" aria-label="Conversation">
          <div className="messages">
            {activeConversation.messages.map((message, index) => (
              <div key={`${message.role}-${index}`} className={`messageBubble ${message.role}`}>
                <div className="messageLabel">{message.role === "assistant" ? "AI" : "You"}</div>
                {message.role === "assistant" ? (
                  <ReactMarkdown
                    components={{
                      p: ({ children }) => <p className="messageText">{children}</p>,
                      pre: ({ children }) => <pre className="messageCode">{children}</pre>,
                      code: ({ inline, children }) =>
                        inline ? <code className="inlineCode">{children}</code> : <code>{children}</code>,
                    }}
                  >
                    {message.text}
                  </ReactMarkdown>
                ) : (
                  <div className="messageText userText">{message.text}</div>
                )}
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          <form className="inputContainer" onSubmit={handleSubmit}>
            <span className="leftIcon" aria-hidden="true">
              ✦
            </span>

            <input
              type="text"
              ref={inputRef}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Ask anything about coding..."
              aria-label="Message"
            />

            <div className="rightIcons">
              

              <button className="sendButton" type="submit" aria-label="Send message" disabled={isSending || !draft.trim()}>
                ➤
              </button>
            </div>
          </form>
        </section>
      </main>
    </div>
  );
}

export default App;
