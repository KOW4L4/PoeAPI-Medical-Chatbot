# **Healthcare Symptom Checker**– COMP4431 - Group 10

---

Group Member:
Lee Chun Hin 23117833D
Lam Kin Chung 23088865D
Fu Pok Kazaf 25015686D

An educational Flask-based healthcare assistant that supports:

- General symptom questions (text chat)
- A multi-step symptom checker wizard
- Image upload with contextual follow‑up
- Voice input (speech recognition) and optional voice output (speech synthesis)
- Emergency keyword interception for safety

## 1. Overview

The chatbot helps users get preliminary guidance by combining:

- A conversational interface (backed by a Poe-hosted AI bot)
- Structured symptom collection (wizard)
- Image upload with AI-enhanced textual guidance (falls back to user description)
- Accessibility features (speech recognition and voice output)
- Safety checks for potentially emergent situations

## 2. Core Components

| Component              | What It Does                                                                                                                            | Source                                                           |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Chat Interface         | Sends user text to the configured Poe bot and displays responses                                                                        | `script.js` (`sendMessage`) / `app.py` (`/api/chat`)     |
| Image Upload           | Lets user upload a medical-related photo, shows it in chat, attempts AI analysis                                                       | `script.js` (`analyzeImage`) / `app.py`                    |
| Symptom Checker Wizard | 6-step guided form → summary message to AI                                                                                            | `script.js` (wizard functions)                                 |
| Voice Input            | Captures spoken input (Web Speech API) and places transcript into the text box for manual confirmation                                  | `script.js` (`initializeSpeechRecognition`, `toggleVoice`) |
| Voice Output           | Optional text-to-speech playback of bot responses (user toggles ON/OFF)                                                                 | `script.js` (`toggleVoiceOutput`, `speakText`)             |
| Emergency Detection    | Intercepts messages containing critical phrases (e.g., “chest pain”, “difficulty breathing”) and returns a local emergency advisory | `app.py` (`is_emergency`, `generate_emergency_response`)   |
| Conversation History   | Maintains last 10 messages to give context to replies                                                                                   | `script.js` (array `conversationHistory`)                    |

## 3. Additional Features

This project includes a suite of “additional” enhancements beyond basic text chat:

1. Unified UI/UX:

   - Startup overlay with a “Get Started” transition to the chat.
   - Responsive layout using Bootstrap 5.
   - Dynamic message rendering with avatars and typing indicator.
   - Feature dropdown (Image Analysis, Symptom Checker, Clear Chat).
   - Distinct styling for user vs. bot messages.
2. Speech Recognition:

   - Uses browser Web Speech API .
   - Captures a single utterance .
   - Transcript placed in input field, user manually confirms by pressing Send (ensures intentional submission).
3. Voice Output:

   - Toggle button (“Voice: OFF” / “Voice: ON”) controls text-to-speech.
   - Cleans formatting (removes markdown bullets, symbols) before reading aloud.
4. Image Analysis:

   - User uploads an image (PNG/JPG) within 10Mb.
   - Image appears in chat immediately with a “📷 Medical image for analysis” tag.
   - Backend attempts to send image to Poe vision-capable bot (Claude-3-Haiku).
   - Chatbot will ask for more details to give out a more accurate analysis on the symptom.
5. Symptom Checker Wizard:

   - Sequential steps with dynamic rendering:
     - Main concern (text)
     - Pain level (slider 0–10 + labels)
     - Fever (Yes/No/Not sure)
     - Duration (<24h, 1–3 days, 1 week, >1 week)
     - Location (Head, Chest, Abdomen, Limbs, Back, Other)
     - Additional symptoms (checkbox list)
   - Summary compiled into a single message and sent to AI for assessment and recommendations.
6. Safety & Emergency Handling:

   - Keywords: “chest pain”, “difficulty breathing”, “can't breathe”, “choking”, “severe bleeding”, “unconscious”, “suicide”, “overdose”, “stroke”, “heart attack”, “severe allergic reaction”, “anaphylaxis”.
   - Immediate local advisory supersedes external AI responses.
7. Context Preservation:

   - Last 10 exchanges kept to maintain conversational flow.
   - History trimming prevents payload bloat.

## 4. Technology Stack

| Layer                  | Tools                                                    |
| ---------------------- | -------------------------------------------------------- |
| Frontend               | HTML5, CSS3, JavaScript, Bootstrap 5, Font Awesome       |
| Voice Features         | Web Speech API (speech recognition & synthesis)          |
| Backend                | Python Flask, flask-cors, fastapi-poe client             |
| Image Handling         | Client-side FileReader (base64 data URL), Pillow import |
| Config                 | `.env` file (Poe API settings)                         |
| Environment Management | `python-dotenv`                                        |

## 5. Installation & Setup

### Prerequisites

- Python 3.11 or 3.12 (recommended for compatibility with current dependencies)
- Internet connection (Poe API + CDN)
- Poe account with API key

### Steps

1. Create virtual environment:

   ```
   python -m venv .venv
   # Windows:
   .\.venv\Scripts\activate

   # macOS/Linux:
   source .venv/bin/activate
   ```
2. Install dependencies:

   ```
   pip install -r requirements.txt
   ```
3. Ensure `.env` is present (already included for submission):

   ```
   POE_API_KEY=YOUR_KEY_HERE
   POE_BOT_NAME=Healthcare_Checker
   POE_VISION_BOT_NAME=Claude-3-Haiku
   ```
4. Run server:

   ```
   python app.py
   ```
5. Open browser:

   ```
   http://127.0.0.1:5000
   ```

## 6. Usage Guide

### Text Chat

- Enter symptoms or health questions → send → receive AI guidance.
- Voice recognition: click microphone button to dictate; review transcript before sending.

### Image Analysis Workflow

(Accurate to current code)

1. Choose “Image Analysis” from the Features dropdown.
2. Upload an image (drag/drop or click to select).
3. Click “Analyze Image”.
4. The image appears in the chat.
5. The Chatbot will asks you for more textual details (body part, visible changes, etc.). You then type a description in the main chat input so as to give out more accurate analysis result.

### Symptom Checker

- Choose “Symptom Checker” from Features.
- Complete the 6-step wizard.
- Review summary → “Get AI Assessment”.
- Chatbot returns a structured assessment (risk hints + recommendations).

### Voice Output

- Toggle “Voice: OFF” button to turn speech synthesis ON.
- Bot responses are read aloud until toggled OFF again.

### Clearing Chat

- Use “Clear Chat” from Features dropdown list.

### Emergency Override

- If a message includes emergency keywords, the system responds with an emergency advisory and bypasses external AI.

## 7. Poe Bot Prompt

Insert the exact prompt you used to configure your custom `Healthcare_Checker` bot on Poe here:

```
Response everything in English only.
You are a Healthcare Symptom Checker. You should answer the questions "Hi" "Hello" in normal.

If the users ask for medical support, you should answer it with data based. Otherwise, just answer them in logic.

You have the following features:
Symptom Query Handling 

1. Users input symptoms (e.g. "I have a headache and nausea")  

2. The chatbot analyzes them to suggest possible conditions, severity levels 

3. Basic remedies (e.g." This may indicate dehydration, drink water and rest").  

Personalized guidance with disclaimers 

Responses will adapt based on optional user details like age or duration, providing tailored advice while always including safety disclaimers (e.g."Consult a doctor if symptoms persist").   

 

Additional features 

Details 

Speech recognition and Voice output 

Enable voice-based inputs and outputs spoken responses, ideal for users with visual impairments or multitasking. We will use the web speech API in the browser for recognition and synthesis, then integrated into Streamlit. This feature enhances accessibility.   

Image Recognition for Symptoms 

Users upload symptom images for analysis using a pretrained vision model like CLIP from Hugging Face. The chatbot will output explanatory visuals (diagram or image) via Streamlit's image display. For classification, we will integrate TensorFlow. 

Interactive Symptom Checklist 

A guided form (e.g. yes/no questions on fever or pain) refines inputs for precise responses. Implemented with Streamlit forms, user can input more easily. 

User-friendly UI 

A clean, intuitive interface with a chat window, symptom input forms and visual aids. Designed with Streamlit, improving usability and engagement. 

However, dont cite reference in the text.
```

## 8. Environment Variables (API key already included in the submitted .env)

| Variable            | Purpose                                           |
| ------------------- | ------------------------------------------------- |
| POE_API_KEY         | Auth for Poe API requests                         |
| POE_BOT_NAME        | Custom medical bot for text chats                 |
| POE_VISION_BOT_NAME | Vision-capable bot used when an image is included |

## 9. Dependencies (From `requirements.txt`)

```
Flask==2.3.3
flask-cors==3.0.10
fastapi-poe==0.0.36
Pillow>=10.0.0
python-dotenv==1.0.0
requests==2.31.0
```

## 10. Emergency Keyword Logic

The current local detection checks if the user message contains any defined emergency phrases (case-insensitive). If found:

- Returns a predefined emergency advisory including calling 999.
- Skips external model call to avoid delay.

## 11. Medical Disclaimer

We included medical disclaimer for this chatbot: "this chatbot provides general health information only and is NOT a substitute for professional medical advice, diagnosis, or treatment. Always consult a qualified healthcare provider for serious, persistent, or unclear symptoms. For emergencies (severe chest pain, trouble breathing, signs of stroke, severe allergic reaction, etc.), call 999 immediately."

## 12. .gitignore Usage

A `.gitignore` is included to:

- Prevent committing environment files (`.env`) containing API keys
- Exclude Python cache directories (`__pycache__`, `*.pyc`)
- Ignore virtual environment folders (`.venv/`, `venv/`)
- Avoid editor-specific settings or OS metadata (e.g., `.vscode/`, `.DS_Store`)

We used github repository for sync codes.

---

## 14. Project Structure

```
COMP4431-Artificial-Intelligence-project/
├── app.py
├── requirements.txt
├── README.md
├── .env
├── .gitignore
├── static/
│   ├── script.js
│   └── styles.css
└── templates/
    └── index.html
```

(Only essential files retained; no extra empty folders.)

## 15. Acknowledgements

- Poe platform for AI interaction
- Web Speech API for accessibility
- Bootstrap & Font Awesome for UI enhancements

---

End of README.
