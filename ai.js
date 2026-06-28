/* ==========================================================================
   AETHERNOTES AI CHATBOT AGENT
   ========================================================================== */

// DOM Chat Elements
const chatEls = {
    drawer: document.getElementById('chatbot-drawer'),
    toggleBtn: document.getElementById('btn-toggle-chatbot'),
    arrow: document.getElementById('toggle-arrow'),
    notificationPulse: document.getElementById('chat-notification-pulse'),
    messagesBox: document.getElementById('chat-messages-box'),
    input: document.getElementById('chat-input'),
    sendBtn: document.getElementById('btn-send-chat'),
    clearBtn: document.getElementById('btn-clear-chat'),
};

// Chat history state
let chatHistory = [];

/* ==========================================================================
   INITIALIZATION
   ========================================================================== */
document.addEventListener('DOMContentLoaded', () => {
    setupChatDrawer();
    setupChatInput();
    setupSuggestionChips();
    loadChatHistory();
});

// Load chat history from localstorage
function loadChatHistory() {
    try {
        const storedHistory = localStorage.getItem('alex_chat_history');
        if (storedHistory) {
            chatHistory = JSON.parse(storedHistory);
            
            // Clear default system message if there is history
            if (chatHistory.length > 0) {
                chatEls.messagesBox.innerHTML = '';
                chatHistory.forEach(msg => {
                    appendMessageUI(msg.sender, msg.text, false);
                });
            }
        }
    } catch (e) {
        console.error("Failed to load chat history:", e);
    }
}

// Save chat history to localstorage
function saveChatHistory() {
    localStorage.setItem('alex_chat_history', JSON.stringify(chatHistory));
}

// Drawer collapsible handler
function setupChatDrawer() {
    chatEls.toggleBtn.addEventListener('click', () => {
        chatEls.drawer.classList.toggle('collapsed');
        
        // Hide notification badge when user opens chat
        if (!chatEls.drawer.classList.contains('collapsed')) {
            chatEls.notificationPulse.style.display = 'none';
            chatEls.input.focus();
            
            // Scroll to bottom
            setTimeout(() => {
                chatEls.messagesBox.scrollTop = chatEls.messagesBox.scrollHeight;
            }, 300);
        }
    });

    chatEls.clearBtn.addEventListener('click', () => {
        if (confirm("Clear chat history?")) {
            chatHistory = [];
            localStorage.removeItem('alex_chat_history');
            chatEls.messagesBox.innerHTML = `
                <div class="message system-msg">
                    <div class="msg-bubble">
                        <p>Hi! I'm your Alex Assistant. Tell me what's on your mind. I can automatically add tasks to your planner for the <strong>day, week, or month</strong>, and also create notes!</p>
                        <div class="suggestions">
                            <button class="suggest-btn" data-text="Add a task to read documentation for this week">"Add task to read docs this week"</button>
                            <button class="suggest-btn" data-text="Create a note about my brainstorming session with project title ideas">"Create note: Brainstorming title ideas"</button>
                            <button class="suggest-btn" data-text="I need to do laundry today at 7pm with high priority">"Laundry today 7pm high priority"</button>
                        </div>
                    </div>
                </div>
            `;
            setupSuggestionChips();
        }
    });
}

// Chat text inputs autoheight & buttons
function setupChatInput() {
    chatEls.input.addEventListener('input', () => {
        // Adjust height
        chatEls.input.style.height = 'auto';
        chatEls.input.style.height = (chatEls.input.scrollHeight) + 'px';
        
        const hasText = chatEls.input.value.trim().length > 0;
        chatEls.sendBtn.disabled = !hasText;
    });

    chatEls.input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    });

    chatEls.sendBtn.addEventListener('click', sendMessage);
}

// Suggestion buttons listener
function setupSuggestionChips() {
    const btns = chatEls.messagesBox.querySelectorAll('.suggest-btn');
    btns.forEach(btn => {
        btn.addEventListener('click', () => {
            const promptText = btn.dataset.text;
            chatEls.input.value = promptText;
            chatEls.input.dispatchEvent(new Event('input'));
            sendMessage();
        });
    });
}

/* ==========================================================================
   MESSAGING PIPELINE
   ========================================================================== */
async function sendMessage() {
    const text = chatEls.input.value.trim();
    if (!text) return;
    
    // UI clean
    chatEls.input.value = '';
    chatEls.input.style.height = 'auto';
    chatEls.sendBtn.disabled = true;

    // 1. Add User Message to Chat Log
    appendMessageUI('user', text);
    chatHistory.push({ sender: 'user', text });
    saveChatHistory();

    // 2. Add Typing Indicator
    const typingIndicator = appendTypingIndicator();

    // 3. Process AI Response (Local or API)
    try {
        const appSettings = window.alexNotesState.getSettings();
        let aiResponse = '';
        
        if (appSettings.geminiApiKey) {
            aiResponse = await generateGeminiResponse(text, appSettings.geminiApiKey, appSettings.geminiModel);
        }
        
        // Fallback to offline heuristic parser if gemini fails/is omitted
        if (!aiResponse && appSettings.fallbackParser) {
            aiResponse = processOfflineResponse(text);
        } else if (!aiResponse && !appSettings.fallbackParser) {
            aiResponse = "I'm currently disconnected. Please configure your Gemini API Key in Settings or enable Offline Fallback.";
        }

        // 4. Remove typing indicator & execute actions
        typingIndicator.remove();
        
        // Process any embedded actions inside the text
        const cleanedResponseText = executeActionsInText(aiResponse);
        
        // Append response to UI
        appendMessageUI('ai', cleanedResponseText);
        chatHistory.push({ sender: 'ai', text: cleanedResponseText });
        saveChatHistory();
        
        // Show pulse notification if drawer is collapsed
        if (chatEls.drawer.classList.contains('collapsed')) {
            chatEls.notificationPulse.style.display = 'block';
        }

    } catch (err) {
        console.error("AI Assistant Pipeline error:", err);
        typingIndicator.remove();
        
        const errorText = "I encountered an error trying to process your request. Check console log.";
        appendMessageUI('ai', errorText);
        chatHistory.push({ sender: 'ai', text: errorText });
        saveChatHistory();
    }
}

function appendMessageUI(sender, text, scroll = true) {
    const msg = document.createElement('div');
    msg.className = `message ${sender === 'user' ? 'user-msg' : 'ai-msg'}`;
    
    msg.innerHTML = `
        <div class="msg-bubble">
            <p>${formatMessageParagraphs(text)}</p>
        </div>
    `;
    
    chatEls.messagesBox.appendChild(msg);
    
    if (scroll) {
        chatEls.messagesBox.scrollTop = chatEls.messagesBox.scrollHeight;
    }
}

function appendTypingIndicator() {
    const msg = document.createElement('div');
    msg.className = 'message ai-msg typing';
    msg.innerHTML = `
        <div class="msg-bubble">
            <div class="typing-indicator">
                <span class="typing-dot"></span>
                <span class="typing-dot"></span>
                <span class="typing-dot"></span>
            </div>
        </div>
    `;
    chatEls.messagesBox.appendChild(msg);
    chatEls.messagesBox.scrollTop = chatEls.messagesBox.scrollHeight;
    return msg;
}

function formatMessageParagraphs(text) {
    // Simple line breaks conversion to paragraphs
    return text.replace(/\n/g, '<br>');
}

/* ==========================================================================
   OFFLINE NLP PARSER (REGEX HEURISTICS)
   ========================================================================== */
function processOfflineResponse(text) {
    const raw = text.toLowerCase();
    
    // TASK REGEX PATTERNS
    // Pattern 1: Add task [desc] (due | this week | today)
    const taskKeywords = ['add task', 'schedule task', 'remind me to', 'i need to', 'todo:'];
    const hasTaskKeyword = taskKeywords.some(kw => raw.includes(kw));
    
    if (hasTaskKeyword) {
        let taskDesc = text;
        // Clean out keywords
        taskKeywords.forEach(kw => {
            if (raw.includes(kw)) {
                const idx = raw.indexOf(kw);
                taskDesc = text.substring(idx + kw.length).trim();
            }
        });
        
        // Extract Timeframe
        let timeframe = 'day';
        let dueDetail = '';
        const lowerDesc = taskDesc.toLowerCase();
        
        if (lowerDesc.includes('this week') || lowerDesc.includes('by friday') || lowerDesc.includes('for the week')) {
            timeframe = 'week';
        } else if (lowerDesc.includes('this month') || lowerDesc.includes('by month end') || lowerDesc.includes('next month')) {
            timeframe = 'month';
        }
        
        // Extract Priorities
        let priority = 'medium';
        if (lowerDesc.includes('high priority') || lowerDesc.includes('urgent') || lowerDesc.includes('asap')) {
            priority = 'high';
        } else if (lowerDesc.includes('low priority') || lowerDesc.includes('whenever')) {
            priority = 'low';
        }
        
        // Extract due detail
        const dueMatch = taskDesc.match(/(?:by|at|on|due)\s+([^,.]+)/i);
        if (dueMatch) {
            dueDetail = dueMatch[1].trim();
        }
        
        // Clean text formatting for task
        let cleanedDesc = taskDesc
            .replace(/(?:high|medium|low)\s+priority/gi, '')
            .replace(/(?:this\s+week|this\s+month|today|tomorrow)/gi, '')
            .trim();
        
        // Capitalize first letter
        cleanedDesc = cleanedDesc.charAt(0).toUpperCase() + cleanedDesc.slice(1);
        
        return `I've registered a new task in your planner!\n\n**Action:** Add Task\n**Task:** ${cleanedDesc}\n**Timeframe:** ${timeframe.toUpperCase()}\n**Priority:** ${priority.toUpperCase()}\n\n<add_task description="${cleanedDesc}" timeframe="${timeframe}" priority="${priority}" due="${dueDetail}" />`;
    }
    
    // NOTE REGEX PATTERNS
    const noteKeywords = ['create note', 'write a note', 'take note', 'new note', 'note down:'];
    const hasNoteKeyword = noteKeywords.some(kw => raw.includes(kw));
    
    if (hasNoteKeyword) {
        let noteContent = text;
        noteKeywords.forEach(kw => {
            if (raw.includes(kw)) {
                const idx = raw.indexOf(kw);
                noteContent = text.substring(idx + kw.length).trim();
            }
        });
        
        // Split title and content by colon or break
        let title = 'AI Note';
        let body = noteContent;
        
        const splitIdx = noteContent.indexOf(':');
        if (splitIdx !== -1) {
            title = noteContent.substring(0, splitIdx).trim();
            body = noteContent.substring(splitIdx + 1).trim();
        } else {
            // Take first 4 words as title
            const words = noteContent.split(/\s+/);
            if (words.length > 4) {
                title = words.slice(0, 4).join(' ') + '...';
            } else {
                title = noteContent;
            }
        }
        
        title = title.charAt(0).toUpperCase() + title.slice(1);
        body = body.charAt(0).toUpperCase() + body.slice(1);
        
        // Check for tags (simple words)
        const tags = [];
        if (raw.includes('work')) tags.push('work');
        if (raw.includes('personal')) tags.push('personal');
        if (raw.includes('idea')) tags.push('ideas');
        
        return `I've created a new note in your workspace!\n\n**Action:** Create Note\n**Title:** ${title}\n**Body:** ${body}\n\n<create_note title="${title}" content="${body}" tags="${tags.join(',')}" color="accent-purple" />`;
    }
    
    // Conversational Fallbacks
    return "I am currently running in Offline Mode. I can schedule tasks and create notes based on commands.\n\nTry phrases like:\n- \"Add task to complete slides by Friday high priority\"\n- \"Create note Workout Log: 50 pushups, 20 squats\"";
}

/* ==========================================================================
   GEMINI API SYSTEM PROMPT & REQUESTS
   ========================================================================== */
async function generateGeminiResponse(userInput, apiKey, model) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
    
    // Build context
    const currentNotes = window.alexNotesState.getNotes();
    const currentTasks = window.alexNotesState.getTasks();
    
    // Format summaries for LLM prompt context
    const notesSummary = currentNotes.map(n => `- ID: ${n.id}, Title: "${n.title}", Tags: [${n.tags.join(', ')}]`).join('\n') || 'No notes currently stored.';
    const tasksSummary = currentTasks.map(t => `- ID: ${t.id}, Desc: "${t.description}", Timeframe: ${t.timeframe}, Status: ${t.status}, Priority: ${t.priority}`).join('\n') || 'No tasks currently stored.';
    
    const systemInstruction = `
You are Alex Assistant, the premium AI co-pilot for AlexNotes.
You help users manage notes and tasks. Talk to them in a friendly, concise, and helpful tone.

CURRENT WORKSPACE CONTENT:
Notes list:
${notesSummary}

Tasks list:
${tasksSummary}

CRITICAL CAPABILITY (Action Tags):
You can perform actions on the user's workspace by appending structured XML tags to the END of your response. 
Use these exact formats (must be valid attributes):
1. To add a task: <add_task description="Clean task text" timeframe="day|week|month" priority="low|medium|high" due="Due detail text" />
2. To create a note: <create_note title="Note title" content="Full note body text" tags="tag1,tag2" color="accent-default|accent-blue|accent-purple|accent-pink|accent-green" />

Instructions for Actions:
- If a user mentions a task to track for their day, week, or month, output <add_task ... />.
  - "Today" or "tomorrow" maps to timeframe="day".
  - "This week" or "Friday" maps to timeframe="week".
  - "Next month" or "October" maps to timeframe="month".
- If the user wants to brainstorm, jot something down, or save a note, output <create_note ... />.
- You can combine multiple action tags in one message if requested.
- Place the tags right at the very end of your response. Do not explain the tags.

Example conversation:
User: "schedule coding homework for this week priority high, also note down that I need to buy milk tomorrow"
Assistant: "I've added the homework task to your weekly schedule and written down the reminder to buy milk in a new note.<add_task description="Coding homework" timeframe="week" priority="high" due="" /><create_note title="Shopping Reminders" content="Buy milk tomorrow" tags="shopping,reminders" color="accent-blue" />"
`;

    // Map conversation logs into format
    const contents = [];
    
    // Add system instruction as part of history or first user message structure
    // Since Gemini API structure expects system instructions in system_instruction parameter, we can structure it:
    const requestBody = {
        contents: [
            {
                role: 'user',
                parts: [{ text: `${systemInstruction}\n\nUser Input: ${userInput}` }]
            }
        ]
    };
    
    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(requestBody)
        });
        
        if (!response.ok) {
            throw new Error(`API Error: ${response.status} ${response.statusText}`);
        }
        
        const data = await response.json();
        if (data.candidates && data.candidates[0] && data.candidates[0].content) {
            return data.candidates[0].content.parts[0].text;
        }
        return '';
    } catch (err) {
        console.error("Gemini API call failed:", err);
        return '';
    }
}

// Function to test Gemini credentials
async function testGeminiConnection(apiKey, model) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
    const testBody = {
        contents: [{ role: 'user', parts: [{ text: 'Hello, respond with ONLY the word: SUCCESS' }] }]
    };
    
    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(testBody)
        });
        
        if (!response.ok) return false;
        
        const data = await response.json();
        return !!(data.candidates && data.candidates[0]);
    } catch (err) {
        return false;
    }
}

window.testGeminiConnection = testGeminiConnection;

/* ==========================================================================
   ACTION XML TAG EXECUTOR & CLEANER
   ========================================================================== */
function executeActionsInText(rawText) {
    let cleanedText = rawText;
    
    // 1. Process Task Tags
    // Format: <add_task description="..." timeframe="..." priority="..." due="..." />
    const taskRegex = /<add_task\s+description="([^"]+)"\s+timeframe="([^"]+)"\s+priority="([^"]+)"\s+due="([^"]*)"\s*\/>/gi;
    let match;
    
    while ((match = taskRegex.exec(rawText)) !== null) {
        const desc = match[1];
        const timeframe = match[2];
        const priority = match[3];
        const due = match[4];
        
        // Fire app.js workspace task creation
        window.alexAddTask(desc, timeframe, priority, due);
    }
    
    // Clean out task tags
    cleanedText = cleanedText.replace(/<add_task[^>]*\/>/gi, '');
    
    // 2. Process Note Tags
    // Format: <create_note title="..." content="..." tags="..." color="..." />
    const noteRegex = /<create_note\s+title="([^"]+)"\s+content="([^"]+)"\s+tags="([^"]*)"\s+color="([^"]*)"\s*\/>/gi;
    
    while ((match = noteRegex.exec(rawText)) !== null) {
        const title = match[1];
        const content = match[2];
        const tagsStr = match[3];
        const color = match[4];
        
        const tags = tagsStr ? tagsStr.split(',').map(t => t.trim()) : [];
        
        // Fire app.js workspace note creation
        window.alexCreateNote(title, content, tags, color);
    }
    
    // Clean out note tags
    cleanedText = cleanedText.replace(/<create_note[^>]*\/>/gi, '');
    
    return cleanedText.trim();
}
