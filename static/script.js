// AI Healthcare Chatbot - Enhanced JavaScript

// Global variables
let recognition = null;
let synthesis = window.speechSynthesis;
let voiceOutputEnabled = false;
let conversationHistory = [];
const MAX_HISTORY_LENGTH = 10;

// Symptom Wizard State
let symptomWizard = {
    currentStep: 0,
    answers: {},
    steps: [
        {
            id: 'main_concern',
            question: "What's your main symptom or concern?",
            type: 'text',
            placeholder: 'e.g., headache, cough, stomach pain...'
        },
        {
            id: 'pain_level',
            question: "How would you rate your pain level?",
            type: 'slider',
            min: 0,
            max: 10,
            labels: ['No pain', 'Mild', 'Moderate', 'Severe', 'Extreme']
        },
        {
            id: 'fever',
            question: "Do you have a fever?",
            type: 'buttons',
            options: ['Yes', 'No', 'Not sure']
        },
        {
            id: 'duration',
            question: "How long have you been experiencing symptoms?",
            type: 'buttons',
            options: ['< 24 hours', '1-3 days', '1 week', '> 1 week']
        },
        {
            id: 'location',
            question: "Where is the primary location of discomfort?",
            type: 'buttons',
            options: ['Head', 'Chest', 'Abdomen', 'Limbs', 'Back', 'Other']
        },
        {
            id: 'additional_symptoms',
            question: "Do you have any of these additional symptoms? (Select all that apply)",
            type: 'checkboxes',
            options: ['Nausea', 'Fatigue', 'Dizziness', 'Difficulty breathing', 'Cough', 'Fever/Chills']
        }
    ]
};


// Initialization
document.addEventListener('DOMContentLoaded', function() {
    initializeSpeechRecognition();
    initializeImageUpload();
    initializeVoiceToggle();
    initializeStartupScreen();
});


// Startup Screen Management
function initializeStartupScreen() {
    // Hide chat UI on page load
    const chatContainer = document.getElementById('chatContainer');
    const inputArea = document.querySelector('.input-area');
    const startupOverlay = document.getElementById('startupOverlay');
    
    if (chatContainer) chatContainer.style.display = 'none';
    if (inputArea) inputArea.style.display = 'none';
    if (startupOverlay) startupOverlay.style.display = 'flex';
}

function startChat() {
    const startupOverlay = document.getElementById('startupOverlay');
    const chatContainer = document.getElementById('chatContainer');
    const inputArea = document.querySelector('.input-area');
    
    // Hide startup overlay with fade
    if (startupOverlay) {
        startupOverlay.style.animation = 'fadeOut 0.3s ease-out';
        setTimeout(() => {
            startupOverlay.style.display = 'none';
        }, 300);
    }
    
    // Show chat interface
    if (chatContainer) {
        chatContainer.style.display = 'block';
        chatContainer.style.animation = 'fadeIn 0.3s ease-out';
    }
    if (inputArea) {
        inputArea.style.display = 'block';
        inputArea.style.animation = 'fadeIn 0.3s ease-out';
    }
    
    // Send welcome message
    const welcomeMessage = `Hello! I'm your Healthcare Symptom Checker.

I can help you with:
• Symptom analysis and health questions
• Medical image consultation (you describe, I advise)
• Guided symptom assessment

💬 Type your health question below
🎤 Use the microphone for voice input
📋 Access additional features from the Features menu

How can I help you today?`;
    
    addMessage(welcomeMessage, 'bot');
}


// Welcome Card Management 
function checkWelcomeCard() {
    const welcomeCard = document.getElementById('welcomeCard');
    const dismissed = localStorage.getItem('welcomeDismissed');
    
    if (dismissed === 'true') {
        welcomeCard.classList.add('hidden');
    }
}

function dismissWelcome() {
    const welcomeCard = document.getElementById('welcomeCard');
    welcomeCard.style.animation = 'slideUp 0.3s ease-out';
    
    setTimeout(() => {
        welcomeCard.classList.add('hidden');
        localStorage.setItem('welcomeDismissed', 'true');
    }, 300);
}

// Voice Recognition (Input)
function initializeSpeechRecognition() {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
        recognition = new (window.SpeechRecognition || window.webkitSpeechRecognition)();
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.lang = 'en-US';

        recognition.onstart = function() {
            document.getElementById('voiceBtn').classList.add('recording');
            document.getElementById('voiceIndicator').style.display = 'flex';
        };

        recognition.onresult = function(event) {
            const transcript = event.results[0][0].transcript;
            document.getElementById('messageInput').value = transcript;
            // User must review and manually click Send button
        };

        recognition.onend = function() {
            document.getElementById('voiceBtn').classList.remove('recording');
            document.getElementById('voiceIndicator').style.display = 'none';
        };

        recognition.onerror = function(event) {
            console.error('Speech recognition error:', event.error);
            document.getElementById('voiceBtn').classList.remove('recording');
            document.getElementById('voiceIndicator').style.display = 'none';
            
            if (event.error === 'no-speech') {
                alert('No speech detected. Please try again.');
            } else if (event.error === 'not-allowed') {
                alert('Microphone access denied. Please allow microphone access in your browser settings.');
            } else {
                alert('Voice recognition error: ' + event.error);
            }
        };
    }
}

function toggleVoice() {
    if (!recognition) {
        alert('Voice recognition is not supported in your browser. Please use Chrome, Edge, or Safari.');
        return;
    }
    
    if (document.getElementById('voiceBtn').classList.contains('recording')) {
        recognition.stop();
    } else {
        recognition.start();
    }
}


// Voice Output (Text-to-Speech)
function initializeVoiceToggle() {
    updateVoiceToggleButton();
}

function toggleVoiceOutput() {
    voiceOutputEnabled = !voiceOutputEnabled;
    
    if (!voiceOutputEnabled && synthesis && synthesis.speaking) {
        synthesis.cancel();
    }
    
    updateVoiceToggleButton();
}

function updateVoiceToggleButton() {
    const btn = document.getElementById('voiceToggleBtn');
    const icon = document.getElementById('voiceIcon');
    const label = document.getElementById('voiceLabel');
    
    if (!icon || !label) return;
    
    if (voiceOutputEnabled) {
        icon.className = 'fas fa-volume-up';
        label.textContent = 'Voice: ON';
    } else {
        icon.className = 'fas fa-volume-mute';
        label.textContent = 'Voice: OFF';
    }
}

function speakText(text) {
    if (!voiceOutputEnabled || !synthesis) return;
    
    if (synthesis.speaking) {
        synthesis.cancel();
    }
    
    // Remove HTML tags and formatting for speech using DOM API
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = text;
    const cleanText = tempDiv.textContent || tempDiv.innerText || '';
    
    // Remove remaining markdown and special characters
    const finalText = cleanText
        .replace(/\*\*/g, '')
        .replace(/\*/g, '')
        .replace(/[•◦▪]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
    
    const utterance = new SpeechSynthesisUtterance(finalText);
    utterance.rate = 0.9;
    utterance.pitch = 1;
    utterance.volume = 0.8;
    
    synthesis.speak(utterance);
}


// Chat Functionality
function sendMessage() {
    const messageInput = document.getElementById('messageInput');
    const message = messageInput.value.trim();
    
    if (message === '') return;

    // Display user message
    addMessage(message, 'user');
    
    // Add to conversation history
    conversationHistory.push({
        role: 'user',
        content: message
    });
    
    // Limit history length
    if (conversationHistory.length > MAX_HISTORY_LENGTH) {
        conversationHistory = conversationHistory.slice(-MAX_HISTORY_LENGTH);
    }
    
    messageInput.value = '';

    // Show typing indicator
    showTypingIndicator();

    // Send message to backend
    fetch('/api/chat', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            message: message,
            history: conversationHistory.slice(0, -1)
        })
    })
    .then(response => response.json())
    .then(data => {
        hideTypingIndicator();
        
        if (data.error) {
            addMessage('Sorry, there was an error processing your request. Please try again.', 'bot');
        } else {
            const response = data.response;
            addMessage(response, 'bot');
            
            // Add to conversation history
            conversationHistory.push({
                role: 'bot',
                content: response
            });
            
            // Limit history length
            if (conversationHistory.length > MAX_HISTORY_LENGTH) {
                conversationHistory = conversationHistory.slice(-MAX_HISTORY_LENGTH);
            }
            
            // Text-to-speech
            speakText(response);
        }
    })
    .catch(error => {
        console.error('Error:', error);
        hideTypingIndicator();
        addMessage('Sorry, there was a network error. Please check your connection and try again.', 'bot');
    });
}

function addMessage(text, sender) {
    const chatContainer = document.getElementById('chatContainer');
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${sender}-message`;

    const avatar = document.createElement('div');
    avatar.className = `message-avatar ${sender}-avatar`;
    avatar.innerHTML = sender === 'user' ? '<i class="fas fa-user"></i>' : '<i class="fas fa-robot"></i>';

    const content = document.createElement('div');
    content.className = 'message-content';
    content.innerHTML = formatMessage(text);

    messageDiv.appendChild(avatar);
    messageDiv.appendChild(content);

    chatContainer.appendChild(messageDiv);
    chatContainer.scrollTop = chatContainer.scrollHeight;
}

function formatMessage(text) {
    // Escape HTML to prevent XSS
    const escapeHtml = (str) => {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    };
    
    // Escape the text first
    let escaped = escapeHtml(text);
    
    // Then apply markdown-style formatting
    return escaped
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.*?)\*/g, '<em>$1</em>')
        .replace(/\n/g, '<br>');
}

function showTypingIndicator() {
    const chatContainer = document.getElementById('chatContainer');
    const typingDiv = document.createElement('div');
    typingDiv.className = 'message bot-message typing-indicator';
    typingDiv.id = 'typingIndicator';
    
    const avatar = document.createElement('div');
    avatar.className = 'message-avatar bot-avatar';
    avatar.innerHTML = '<i class="fas fa-robot"></i>';
    
    const content = document.createElement('div');
    content.className = 'message-content';
    content.innerHTML = `
        <div class="typing-dots">
            <div class="typing-dot"></div>
            <div class="typing-dot"></div>
            <div class="typing-dot"></div>
        </div>
    `;
    
    typingDiv.appendChild(avatar);
    typingDiv.appendChild(content);
    chatContainer.appendChild(typingDiv);
    chatContainer.scrollTop = chatContainer.scrollHeight;
}

function hideTypingIndicator() {
    const typingIndicator = document.getElementById('typingIndicator');
    if (typingIndicator) {
        typingIndicator.remove();
    }
}

function clearChat() {
    if (confirm('Are you sure you want to clear the chat history?')) {
        const chatContainer = document.getElementById('chatContainer');
        chatContainer.innerHTML = '';
        conversationHistory = [];
    }
}

function handleKeyPress(event) {
    if (event.key === 'Enter') {
        sendMessage();
    }
}

// Handle feature dropdown selection
function handleFeatureSelect(event) {
    const value = event.target.value;
    if (value === 'image') {
        showImageUpload();
    } else if (value === 'symptom') {
        showSymptomChecker();
    } else if (value === 'clear') {
        clearChat();
    }
    // Reset dropdown
    event.target.value = '';
}


// Image Analysis
function initializeImageUpload() {
    const uploadArea = document.getElementById('uploadArea');
    const imageInput = document.getElementById('imageInput');

    if (!uploadArea || !imageInput) return;

    uploadArea.addEventListener('click', () => imageInput.click());

    uploadArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadArea.classList.add('dragover');
    });

    uploadArea.addEventListener('dragleave', () => {
        uploadArea.classList.remove('dragover');
    });

    uploadArea.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadArea.classList.remove('dragover');
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            handleImageFile(files[0]);
        }
    });

    imageInput.addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
            handleImageFile(e.target.files[0]);
        }
    });
}

function handleImageFile(file) {
    const reader = new FileReader();
    reader.onload = function(e) {
        document.getElementById('previewImg').src = e.target.result;
        document.getElementById('uploadArea').style.display = 'none';
        document.getElementById('imagePreview').style.display = 'block';
    };
    reader.readAsDataURL(file);
}

function showImageUpload() {
    const modal = new bootstrap.Modal(document.getElementById('imageUploadModal'));
    modal.show();
}

async function analyzeImage() {
    const previewImg = document.getElementById('previewImg');
    
    if (!previewImg.src) {
        alert('Please select an image first.');
        return;
    }

    bootstrap.Modal.getInstance(document.getElementById('imageUploadModal')).hide();

    // Show image in chat
    const chatContainer = document.getElementById('chatContainer');
    const messageDiv = document.createElement('div');
    messageDiv.className = 'message user-message';

    const avatar = document.createElement('div');
    avatar.className = 'message-avatar user-avatar';
    avatar.innerHTML = '<i class="fas fa-user"></i>';

    const content = document.createElement('div');
    content.className = 'message-content';
    
    const imageElement = document.createElement('img');
    imageElement.src = previewImg.src;
    imageElement.style.maxWidth = '100%';
    imageElement.style.borderRadius = '8px';
    imageElement.style.marginBottom = '0.5rem';
    
    const textElement = document.createElement('div');
    textElement.textContent = '📷 Medical image for analysis';
    
    content.appendChild(imageElement);
    content.appendChild(textElement);
    messageDiv.appendChild(avatar);
    messageDiv.appendChild(content);
    chatContainer.appendChild(messageDiv);
    chatContainer.scrollTop = chatContainer.scrollHeight;
    
    showTypingIndicator();
    
    try {
        // Simple message for image analysis
        const message = 'I have uploaded a medical image showing a health concern. Please analyze what you observe in this image and provide: 1) What symptoms or conditions you can see, 2) Possible causes, 3) Whether I should seek medical attention and what type of care is recommended.';
        
        // Send to Poe (will use vision bot automatically)
        const response = await fetch('/api/chat', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({
                message: message,
                history: conversationHistory,
                imageData: previewImg.src
            })
        });
        
        const data = await response.json();
        hideTypingIndicator();
        
        if (data.error) {
            // Fallback: ask user to describe
            addMessage(`I'm having trouble analyzing the image directly. Could you please describe what you see in the image? For example:
            
• What part of the body is shown?
• What symptoms are visible?
• Any discoloration, swelling, or other concerns?

This will help me provide better medical guidance.`, 'bot');
        } else {
            addMessage(data.response, 'bot');
            
            conversationHistory.push({
                role: 'user',
                content: 'Uploaded medical image for analysis'
            });
            conversationHistory.push({
                role: 'bot',
                content: data.response
            });
            
            if (conversationHistory.length > MAX_HISTORY_LENGTH) {
                conversationHistory = conversationHistory.slice(-MAX_HISTORY_LENGTH);
            }
            
            speakText(data.response);
        }
    } catch (error) {
        console.error('Error:', error);
        hideTypingIndicator();
        addMessage('Sorry, there was a network error. Please try again or describe what you see in the image.', 'bot');
    }

    resetImageUpload();
}

function removeImage() {
    resetImageUpload();
}

function resetImageUpload() {
    document.getElementById('uploadArea').style.display = 'block';
    document.getElementById('imagePreview').style.display = 'none';
    document.getElementById('previewImg').src = '';
    document.getElementById('imageInput').value = '';
}


// Symptom Checker Wizard
function showSymptomChecker() {
    symptomWizard.currentStep = 0;
    symptomWizard.answers = {};
    const modal = new bootstrap.Modal(document.getElementById('symptomCheckerModal'));
    renderWizardStep();
    modal.show();
}

function renderWizardStep() {
    const step = symptomWizard.steps[symptomWizard.currentStep];
    const progressContainer = document.getElementById('wizardProgress');
    const contentContainer = document.getElementById('wizardContent');
    
    // Render progress indicator
    progressContainer.innerHTML = '';
    symptomWizard.steps.forEach((s, index) => {
        const stepDiv = document.createElement('div');
        stepDiv.className = 'wizard-step';
        if (index < symptomWizard.currentStep) stepDiv.classList.add('completed');
        if (index === symptomWizard.currentStep) stepDiv.classList.add('active');
        
        const numberDiv = document.createElement('div');
        numberDiv.className = 'wizard-step-number';
        numberDiv.textContent = index < symptomWizard.currentStep ? '✓' : (index + 1);
        
        const labelDiv = document.createElement('div');
        labelDiv.className = 'wizard-step-label';
        labelDiv.textContent = `Step ${index + 1}`;
        
        stepDiv.appendChild(numberDiv);
        stepDiv.appendChild(labelDiv);
        progressContainer.appendChild(stepDiv);
    });
    
    // Render current question
    contentContainer.innerHTML = '';
    
    if (symptomWizard.currentStep === symptomWizard.steps.length) {
        renderSummary();
        return;
    }
    
    const questionDiv = document.createElement('div');
    questionDiv.className = 'wizard-question';
    
    const questionTitle = document.createElement('h4');
    questionTitle.textContent = step.question;
    questionDiv.appendChild(questionTitle);
    
    if (step.type === 'text') {
        const input = document.createElement('input');
        input.type = 'text';
        input.className = 'form-control form-control-lg';
        input.placeholder = step.placeholder;
        input.value = symptomWizard.answers[step.id] || '';
        input.id = 'wizard-input';
        questionDiv.appendChild(input);
    } else if (step.type === 'slider') {
        const sliderValue = document.createElement('div');
        sliderValue.className = 'slider-value';
        sliderValue.textContent = symptomWizard.answers[step.id] || '0';
        
        const slider = document.createElement('input');
        slider.type = 'range';
        slider.min = step.min;
        slider.max = step.max;
        slider.value = symptomWizard.answers[step.id] || '0';
        slider.className = 'form-range';
        slider.id = 'wizard-input';
        
        slider.addEventListener('input', (e) => {
            sliderValue.textContent = e.target.value;
        });
        
        const labelsDiv = document.createElement('div');
        labelsDiv.style.display = 'flex';
        labelsDiv.style.justifyContent = 'space-between';
        labelsDiv.style.fontSize = '0.85rem';
        labelsDiv.style.color = 'var(--text-muted)';
        labelsDiv.style.marginTop = '0.5rem';
        
        step.labels.forEach(label => {
            const span = document.createElement('span');
            span.textContent = label;
            labelsDiv.appendChild(span);
        });
        
        questionDiv.appendChild(sliderValue);
        questionDiv.appendChild(slider);
        questionDiv.appendChild(labelsDiv);
    } else if (step.type === 'buttons') {
        const optionsDiv = document.createElement('div');
        optionsDiv.className = 'wizard-options';
        
        step.options.forEach(option => {
            const optionDiv = document.createElement('div');
            optionDiv.className = 'wizard-option';
            if (symptomWizard.answers[step.id] === option) {
                optionDiv.classList.add('selected');
            }
            optionDiv.textContent = option;
            optionDiv.onclick = () => selectOption(step.id, option);
            optionsDiv.appendChild(optionDiv);
        });
        
        questionDiv.appendChild(optionsDiv);
    } else if (step.type === 'checkboxes') {
        const optionsDiv = document.createElement('div');
        optionsDiv.className = 'wizard-options';
        
        const currentAnswers = symptomWizard.answers[step.id] || [];
        
        step.options.forEach(option => {
            const optionDiv = document.createElement('div');
            optionDiv.className = 'wizard-option';
            if (currentAnswers.includes(option)) {
                optionDiv.classList.add('selected');
            }
            
            const checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.checked = currentAnswers.includes(option);
            checkbox.onchange = () => toggleCheckbox(step.id, option);
            
            optionDiv.appendChild(checkbox);
            optionDiv.appendChild(document.createTextNode(option));
            optionDiv.onclick = (e) => {
                if (e.target !== checkbox) {
                    checkbox.checked = !checkbox.checked;
                    toggleCheckbox(step.id, option);
                }
            };
            
            optionsDiv.appendChild(optionDiv);
        });
        
        questionDiv.appendChild(optionsDiv);
    }
    
    // Navigation buttons
    const navDiv = document.createElement('div');
    navDiv.className = 'wizard-navigation';
    
    const backBtn = document.createElement('button');
    backBtn.className = 'btn btn-secondary';
    backBtn.innerHTML = '<i class="fas fa-arrow-left"></i> Back';
    backBtn.onclick = previousStep;
    backBtn.disabled = symptomWizard.currentStep === 0;
    
    const nextBtn = document.createElement('button');
    nextBtn.className = 'btn btn-primary';
    nextBtn.innerHTML = symptomWizard.currentStep === symptomWizard.steps.length - 1 
        ? 'Review <i class="fas fa-arrow-right"></i>' 
        : 'Next <i class="fas fa-arrow-right"></i>';
    nextBtn.onclick = nextStep;
    
    navDiv.appendChild(backBtn);
    navDiv.appendChild(nextBtn);
    
    contentContainer.appendChild(questionDiv);
    contentContainer.appendChild(navDiv);
}

function selectOption(stepId, value) {
    symptomWizard.answers[stepId] = value;
    renderWizardStep();
}

function toggleCheckbox(stepId, value) {
    if (!symptomWizard.answers[stepId]) {
        symptomWizard.answers[stepId] = [];
    }
    
    const index = symptomWizard.answers[stepId].indexOf(value);
    if (index > -1) {
        symptomWizard.answers[stepId].splice(index, 1);
    } else {
        symptomWizard.answers[stepId].push(value);
    }
    
    renderWizardStep();
}

function nextStep() {
    const step = symptomWizard.steps[symptomWizard.currentStep];
    
    // Validate current step
    if (step.type === 'text') {
        const input = document.getElementById('wizard-input');
        if (!input.value.trim()) {
            alert('Please provide an answer before continuing.');
            return;
        }
        symptomWizard.answers[step.id] = input.value.trim();
    } else if (step.type === 'slider') {
        const slider = document.getElementById('wizard-input');
        symptomWizard.answers[step.id] = slider.value;
    }
    
    symptomWizard.currentStep++;
    renderWizardStep();
}

function previousStep() {
    if (symptomWizard.currentStep > 0) {
        symptomWizard.currentStep--;
        renderWizardStep();
    }
}

function renderSummary() {
    const contentContainer = document.getElementById('wizardContent');
    contentContainer.innerHTML = '';
    
    const summaryDiv = document.createElement('div');
    summaryDiv.className = 'wizard-summary';
    
    const title = document.createElement('h5');
    title.innerHTML = '<i class="fas fa-clipboard-check"></i> Review Your Responses';
    summaryDiv.appendChild(title);
    
    symptomWizard.steps.forEach(step => {
        const item = document.createElement('div');
        item.className = 'wizard-summary-item';
        
        const label = document.createElement('div');
        label.className = 'wizard-summary-label';
        label.textContent = step.question;
        
        const value = document.createElement('div');
        value.className = 'wizard-summary-value';
        const answer = symptomWizard.answers[step.id];
        value.textContent = Array.isArray(answer) ? answer.join(', ') : answer || 'Not answered';
        
        item.appendChild(label);
        item.appendChild(value);
        summaryDiv.appendChild(item);
    });
    
    contentContainer.appendChild(summaryDiv);
    
    // Navigation
    const navDiv = document.createElement('div');
    navDiv.className = 'wizard-navigation';
    
    const backBtn = document.createElement('button');
    backBtn.className = 'btn btn-secondary';
    backBtn.innerHTML = '<i class="fas fa-arrow-left"></i> Back';
    backBtn.onclick = previousStep;
    
    const submitBtn = document.createElement('button');
    submitBtn.className = 'btn btn-success btn-lg';
    submitBtn.innerHTML = '<i class="fas fa-check"></i> Get AI Assessment';
    submitBtn.onclick = submitSymptomChecker;
    
    navDiv.appendChild(backBtn);
    navDiv.appendChild(submitBtn);
    
    contentContainer.appendChild(navDiv);
}

async function submitSymptomChecker() {
    // Hide modal
    bootstrap.Modal.getInstance(document.getElementById('symptomCheckerModal')).hide();
    
    // Add user message
    addMessage('✅ I\'ve completed the symptom checker questionnaire.', 'user');
    
    // Show typing indicator
    showTypingIndicator();
    
    // Create comprehensive summary for Poe
    let summary = 'Based on symptom checker results: ';
    
    symptomWizard.steps.forEach(step => {
        const answer = symptomWizard.answers[step.id];
        if (answer) {
            const answerText = Array.isArray(answer) ? answer.join(', ') : answer;
            summary += `${step.question.replace('?', '')}: ${answerText}. `;
        }
    });
    
    summary += 'Please provide a detailed medical assessment, recommendations, and indicate if I should seek immediate medical attention.';
    
    try {
        // Send to Poe API
        const response = await fetch('/api/chat', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                message: summary,
                history: conversationHistory
            })
        });
        
        const data = await response.json();
        hideTypingIndicator();
        
        if (data.error) {
            addMessage('Sorry, there was an error processing your symptom assessment. Please try again.', 'bot');
        } else {
            addMessage(data.response, 'bot');
            
            // Update conversation history
            conversationHistory.push({
                role: 'user',
                content: summary
            });
            conversationHistory.push({
                role: 'bot',
                content: data.response
            });
            
            if (conversationHistory.length > MAX_HISTORY_LENGTH) {
                conversationHistory = conversationHistory.slice(-MAX_HISTORY_LENGTH);
            }
            
            speakText(data.response);
        }
    } catch (error) {
        console.error('Error:', error);
        hideTypingIndicator();
        addMessage('Sorry, there was a network error processing your symptom assessment.', 'bot');
    }
}
