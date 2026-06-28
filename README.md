# AlexNotes - AI-Powered Notes & Tasks Workspace

AlexNotes is a premium, high-performance Single Page Application (SPA) designed to combine rich notes management and task planning with a conversational AI chatbot assistant. 

Built with modern client-side technologies (HTML5, CSS3, and ES6 JavaScript), it requires **zero setup or Node.js/Python installations** to run. Just open `index.html` in any web browser and start tracking your day, week, and month!

---

## 1. System Architecture

The following diagram illustrates how the front-end interface, local storage engine, and AI engines (both offline and online) communicate to update notes and schedule tasks.

```mermaid
graph TD
    User([User]) <--> UI[AlexNotes UI Shell]
    
    subgraph Client-Side Application (Browser)
        UI <--> Controller[app.js Controller]
        UI <--> Chatbot[ai.js Chatbot Engine]
        Controller <--> Cache[(Local Storage)]
    end

    subgraph AI Processing Options
        Chatbot -->|Option A: Offline Heuristics| Parser[Local Regex NLP Engine]
        Chatbot -->|Option B: API Key Enabled| Gemini[Google Gemini API]
    end

    Parser -->|Returns XML Action Tags| Chatbot
    Gemini -->|Returns XML Action Tags| Chatbot
    
    Chatbot -->|window.alexAddTask| Controller
    Chatbot -->|window.alexCreateNote| Controller
```

---

## 2. Key Workflows

### A. Manual Note Creation Workflow
```mermaid
sequenceDiagram
    actor User
    participant UI as UI Shell
    participant Modal as Note Modal
    participant Ctrl as app.js Controller
    participant Storage as LocalStorage

    User->>UI: Click "New Note"
    UI->>Modal: Open Note Form
    User->>Modal: Input Title, Content, Tags & Accent Color
    User->>Modal: Click "Save Note"
    Modal->>Ctrl: SaveNoteFromModal()
    Ctrl->>Storage: SetItem("alex_notes")
    Ctrl->>UI: RenderNotes() (Reload Grid)
    UI->>User: Display Note Card with Accent Color Glow
```

### B. Chatbot Auto-Scheduling Workflow
```mermaid
flowchart TD
    A[User types prompt in Chat] --> B{Gemini API Key Set?}
    
    B -->|Yes| C[Call Gemini API Endpoint]
    B -->|No / Fails| D[Call Local Regex NLP Parser]
    
    C --> E[Generate Structured XML Action Tags]
    D --> F[Generate Structured XML Action Tags]
    
    E --> G[ai.js: executeActionsInText]
    F --> G
    
    G -->|Extracts Task Details| H[window.alexAddTask]
    G -->|Extracts Note Details| I[window.alexCreateNote]
    
    H --> J[Add to Day/Week/Month board in To Do]
    I --> K[Insert new Note in Notes Grid]
    
    J --> L[Sync with LocalStorage & Refresh UI]
    K --> L
    L --> M[Display Success Toast Notification]
```

---

## 3. Core Modules Guide

### 📂 Notes Workspace
- **Dynamic Grid Layout:** Organizes notes in a fluid card layout.
- **Search & Filter:** Search by keywords in title, body, or tags. Filter by tags instantly.
- **Accent Customization:** Choose Slate, Blue, Purple, Pink, or Green glowing accent borders for categorization.

### 📋 Task Planner Dashboard
- **Timeline Scopes:** Toggle between **Today / Day**, **This Week**, and **This Month** planners.
- **Kanban Board:** Track status columns (**To Do**, **In Progress**, **Completed**).
- **Drag & Drop:** Fully supports HTML5 Drag & Drop. Grab any task card and slide it into another column to update progress immediately.

### 🤖 Chatbot Assistant
- **Offline Mode:** Extracts task details using semantic keyword matching (e.g., *"remind me to..."*, *"add task..."*, *"priority..."*, *"today/week/month"*).
- **Gemini API Mode:** Connects to Google Gemini API (Flash/Pro) for human-like reasoning. It can perform complex operations like creating multiple tasks and notes simultaneously based on single statements (e.g., *"I need to prepare for my math test this week, clean the room today, and note down some gift ideas for mom"*).

---

## 4. Getting Started Guide

### Running Locally
1. Double-click the `index.html` file to open it in any browser.
2. Alternatively, serve it via any basic local server (e.g., VS Code Live Server or python http server).

### Configuring Gemini AI
1. Go to **Settings** in the left sidebar navigation.
2. Enter your Gemini API Key in the field.
3. Select your model (`gemini-2.5-flash` or `gemini-1.5-pro`).
4. Click **Save AI Config**.
5. Test the connection. If successful, the sidebar indicator will turn cyan showing **Gemini Active**.
