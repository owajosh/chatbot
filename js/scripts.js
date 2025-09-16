// Chatbot JavaScript - scripts.js
class Chatbot {
    constructor() {
        this.messagesContainer = document.getElementById('messages') || document.getElementById('mesages'); // Handle typo in HTML
        this.chatForm = document.getElementById('chatform');
        this.userInput = document.getElementById('user-input');
        this.clearBtn = document.getElementById('clear-btn');
        this.isTyping = false;
        this.messageHistory = [];
        
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.loadChatHistory();
        this.displayWelcomeMessage();
    }

    setupEventListeners() {
        // Form submit event
        if (this.chatForm) {
            this.chatForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.sendMessage();
            });
        }

        // Clear button event
        if (this.clearBtn) {
            this.clearBtn.addEventListener('click', () => {
                this.clearChat();
            });
        }

        // Enter key to send message
        if (this.userInput) {
            this.userInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    this.sendMessage();
                }
            });

            // Auto-resize textarea
            this.userInput.addEventListener('input', () => {
                this.adjustInputHeight();
            });

            // Focus input on load
            window.addEventListener('load', () => {
                this.userInput.focus();
            });
        }
    }

    sendMessage() {
        if (!this.userInput) return;
        const message = this.userInput.value.trim();
        
        if (!message || this.isTyping) {
            return;
        }

        // Display user message
        this.displayMessage(message, 'user');
        
        // Clear input
        this.userInput.value = '';
        this.adjustInputHeight();
        
        // Save to history (text type)
        this.saveMessageToHistory({ type: 'text', content: message }, 'user');
        
        // Show typing indicator and get bot response
        this.showTypingIndicator();
        this.getBotResponse(message);
    }

    displayMessage(message, sender, timestamp = new Date()) {
        const messageElement = document.createElement('div');
        messageElement.className = `message ${sender}-message message-enter`;
        
        const isUser = sender === 'user';
        const avatarIcon = isUser ? 'bi-person-fill' : 'bi-robot';
        const timeString = this.formatTime(timestamp);
        
        messageElement.innerHTML = `
            <div class="message-avatar">
                <i class="bi ${avatarIcon}"></i>
            </div>
            <div class="message-content">
                ${this.formatMessageContent(message)}
                <div class="message-timestamp">${timeString}</div>
            </div>
        `;

        this.messagesContainer.appendChild(messageElement);
        this.scrollToBottom();
        
        setTimeout(() => {
            messageElement.classList.remove('message-enter');
        }, 400);
    }

    displayImage(url, alt = 'Image', sender = 'bot', caption = '', timestamp = new Date()) {
        const messageElement = document.createElement('div');
        messageElement.className = `message ${sender}-message message-enter`;
        const avatarIcon = sender === 'user' ? 'bi-person-fill' : 'bi-robot';
        const timeString = this.formatTime(timestamp);

        // Responsive image wrapper
        messageElement.innerHTML = `
            <div class="message-avatar">
                <i class="bi ${avatarIcon}"></i>
            </div>
            <div class="message-content">
                <div class="image-wrapper">
                    <img src="${url}" alt="${this.escapeHtml(alt)}" loading="lazy" style="max-width:100%;border-radius:8px;display:block;margin-bottom:6px;">
                </div>
                ${caption ? `<div class="image-caption">${this.escapeHtml(caption)}</div>` : ''}
                <div class="message-timestamp">${timeString}</div>
            </div>
        `;

        this.messagesContainer.appendChild(messageElement);
        this.scrollToBottom();
        
        setTimeout(() => {
            messageElement.classList.remove('message-enter');
        }, 400);
    }

    formatMessageContent(message) {
        // message is plain text (not HTML). escape then transform.
        message = this.escapeHtml(message);
        const urlRegex = /(https?:\/\/[^\s]+)/g;
        message = message.replace(urlRegex, '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>');
        message = message.replace(/\n/g, '<br>');
        message = message.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        message = message.replace(/\*(.*?)\*/g, '<em>$1</em>');
        message = message.replace(/`(.*?)`/g, '<code>$1</code>');
        return message;
    }

    escapeHtml(unsafe) {
        return unsafe
             .replace(/&/g, "&amp;")
             .replace(/</g, "&lt;")
             .replace(/>/g, "&gt;")
             .replace(/"/g, "&quot;")
             .replace(/'/g, "&#039;");
    }

    formatTime(timestamp) {
        return timestamp.toLocaleTimeString([], { 
            hour: '2-digit', 
            minute: '2-digit' 
        });
    }

    showTypingIndicator() {
        if (document.querySelector('.typing-indicator')) {
            return;
        }

        const typingElement = document.createElement('div');
        typingElement.className = 'typing-indicator message';
        typingElement.innerHTML = `
            <div class="message-avatar">
                <i class="bi bi-robot"></i>
            </div>
            <div class="message-content">
                Bot is typing<span class="typing-dots">...</span>
            </div>
        `;

        this.messagesContainer.appendChild(typingElement);
        this.scrollToBottom();
        this.isTyping = true;
    }

    hideTypingIndicator() {
        const typingElement = document.querySelector('.typing-indicator');
        if (typingElement) typingElement.remove();
        this.isTyping = false;
    }

    async getBotResponse(userMessage) {
        try {
            // add small randomized delay to simulate typing
            await this.delay(700 + Math.random() * 1200);

            const lang = this.detectLanguage(userMessage);
            const wantsImage = this.detectImageRequest(userMessage);

            if (wantsImage) {
                // Build an image query (try to derive subject words, fallback to "random")
                let subject = this.extractImageSubject(userMessage) || 'random';

                // Use Unsplash Source to get a relevant photo (no API key required)
                const imageUrl = `https://source.unsplash.com/800x600/?${encodeURIComponent(subject)}`;

                // Hide typing and show image result + caption in same language
                this.hideTypingIndicator();

                const caption = lang === 'tl'
                    ? `Narito ang larawan ng "${subject}". Sana makatulong!`
                    : `Here's an image of "${subject}". Hope this helps!`;

                this.displayImage(imageUrl, subject, 'bot', caption);
                this.saveMessageToHistory({ type: 'image', content: imageUrl, caption }, 'bot');
                return;
            }

            // For text responses
            const response = this.generateBotResponse(userMessage, lang);
            this.hideTypingIndicator();
            this.displayMessage(response, 'bot');
            this.saveMessageToHistory({ type: 'text', content: response }, 'bot');
        } catch (error) {
            console.error('Error getting bot response:', error);
            this.hideTypingIndicator();
            const errMsg = 'Sorry, I encountered an error. Please try again.';
            this.displayMessage(errMsg, 'bot');
        }
    }

    // Simple language detector: returns 'tl' for Tagalog, 'en' for English
    detectLanguage(text) {
        const tlHints = ['ano', 'anong', 'paano', 'saan', 'magkano', 'bakit', 'po', 'opo', 'salamat', 'larawan', 'kuhan', 'pict', 'picture', 'magbigay', 'pakita', 'kita'];
        const lower = text.toLowerCase();
        let scoreTL = 0;
        for (const w of tlHints) {
            if (lower.includes(w)) scoreTL++;
        }
        return scoreTL > 0 ? 'tl' : 'en';
    }

    // Detect if user is requesting an image
    detectImageRequest(text) {
        const triggers = ['picture', 'photo', 'image', 'larawan', 'kuhan', 'mag-picture', 'mag larawan', 'show me a', 'show me', 'can you show', 'pakita'];
        const lower = text.toLowerCase();
        return triggers.some(t => lower.includes(t));
    }

    // Attempt to extract the subject for the image request
    extractImageSubject(text) {
        const lower = text.toLowerCase();

        // remove common trigger words
        let subject = lower.replace(/(please|pls|pak|paki|pakita|show me|show|can you|can u|magbigay ng|mag picture|picture of|picture|photo of|photo|larawan ng|larawan|kuhan ng|kuhan)/g, '');
        // remove punctuation
        subject = subject.replace(/[?!.]/g, '').trim();
        // reduce multiple spaces
        subject = subject.replace(/\s{2,}/g, ' ');
        // If still too long, take first 4 words
        const words = subject.split(' ').filter(Boolean);
        if (words.length === 0) return null;
        return words.slice(0, 4).join(' ');
    }

    generateBotResponse(userMessage, lang = 'en') {
        const message = userMessage.toLowerCase();

        // Q&A dictionary (english + tagalog variants)
        const qa = {
            en: {
                "how are you": [
                    "I'm doing great, thanks for asking!",
                    "All good here. How about you?",
                    "I'm always ready to help!"
                ],
                "who are you": [
                    "I'm your chatbot assistant.",
                    "I'm your AI buddy built to chat with you.",
                    "I'm a simple chatbot created to assist you."
                ],
                "what is your name": [
                    "You can call me ChatBot Buddy.",
                    "I don't have an official name, maybe you can give me one?",
                    "I'm your friendly chatbot assistant!"
                ],
                "thank you": [
                    "You're welcome!",
                    "Happy to help!",
                    "No problem, anytime!"
                ],
                "bye": [
                    "Goodbye! Have a great day!",
                    "See you soon!",
                    "Take care!"
                ],
                "what can you do": [
                    "I can answer basic questions, show coding examples, and chat with you.",
                    "I'm here to assist you with small talk and coding help.",
                    "I can give you quick HTML, CSS, and JavaScript examples."
                ],
                "help": [
                    "Sure! How can I assist you?",
                    "I'm here to help! What do you need?",
                    "Feel free to ask me anything!"
                ],
                "joke": [
                    "Why did the developer go broke? Because he used up all his cache!",
                    "Why do programmers prefer dark mode? Because light attracts bugs!",
                    "Why do Java developers wear glasses? Because they don't see sharp!"
                ],
                "weather": [
                    "I'm not connected to the internet for live weather, but I hope it's sunny where you are!",
                    "I can't fetch live weather here, sorry. Try a weather site?"
                ],
                "time": [
                    `The current time is ${new Date().toLocaleTimeString()}.`,
                    `It's ${new Date().toLocaleTimeString()} right now.`
                ]
            },
            tl: {
                "kumusta": [
                    "Mabuti naman, salamat! Ikaw, kumusta?",
                    "Ayos lang dito. Kumusta ka naman?"
                ],
                "sino ka": [
                    "Ako ay iyong chatbot assistant.",
                    "AI buddy mo ako, handang tumulong."
                ],
                "ano ang pangalan mo": [
                    "Tawagin mo na lang akong ChatBot Buddy.",
                    "Wala pa akong official na pangalan — gusto mo bang magbigay?"
                ],
                "salamat": [
                    "Walang anuman!",
                    "Masaya akong makatulong!"
                ],
                "paalam": [
                    "Paalam! Ingat ka!",
                    "Sana magkita ulit tayo!"
                ],
                "ano ang kaya mong gawin": [
                    "Makasagot ng simpleng tanong, magbigay ng code examples, at makipagchat.",
                    "Makakatulong ako sa coding at mabilis na sagot."
                ],
                "tulong": [
                    "Oo, anong kailangan mo?",
                    "Sinasagot ko ang mga tanong mo. Sabihin mo lang."
                ],
                "biro": [
                    "Bakit hindi nagtrabaho ang computer? Nag-crash kasi ang kanyang party!",
                    "Anong tawag sa programmer na matipid? Cache-conscious!"
                ],
                "oras": [
                    `Ang oras ngayon ay ${new Date().toLocaleTimeString()}.`
                ]
            }
        };

        // Try to match Tagalog keys first if lang === 'tl'
        const searchSet = lang === 'tl' ? qa.tl : qa.en;

        for (let key in searchSet) {
            if (message.includes(key)) {
                return this.getRandomResponse(searchSet[key]);
            }
        }

        // fallback: try english set if tagalog didn't match and vice versa
        const otherSet = lang === 'tl' ? qa.en : qa.tl;
        for (let key in otherSet) {
            if (message.includes(key)) {
                return this.getRandomResponse(otherSet[key]);
            }
        }

        // generic responses in the detected language
        const defaultResponses = lang === 'tl'
            ? [
                "Interesante! Pwedeng mo pa bang dagdagan?",
                "Naiintindihan ko. Ano pa ang gusto mong malaman?",
                "Salamat sa sinabi. Paano kita matutulungan pa?"
            ]
            : [
                "That's interesting! Can you tell me more?",
                "I see! Could you be more specific?",
                "Thanks for sharing! What would you like to know?"
            ];

        return this.getRandomResponse(defaultResponses);
    }

    containsWords(text, words) {
        return words.some(word => text.includes(word));
    }

    getRandomResponse(responses) {
        return responses[Math.floor(Math.random() * responses.length)];
    }

    displayWelcomeMessage() {
        if (this.messageHistory.length === 0) {
            setTimeout(() => {
                const msg = "Hi! I'm your chatbot assistant. How can I help you today?";
                this.displayMessage(msg, 'bot');
                this.saveMessageToHistory({ type: 'text', content: msg }, 'bot');
            }, 500);
        }
    }

    clearChat() {
        if (this.messageHistory.length > 1 && !confirm('Are you sure you want to clear the chat history?')) {
            return;
        }

        this.messagesContainer.innerHTML = '';
        this.messageHistory = [];
        localStorage.removeItem('chatHistory');
        
        this.showEmptyState();
        
        setTimeout(() => {
            this.messagesContainer.innerHTML = '';
            this.displayWelcomeMessage();
        }, 1500);
    }

    showEmptyState() {
        const emptyState = document.createElement('div');
        emptyState.className = 'empty-state';
        emptyState.innerHTML = `
            <i class="bi bi-chat-dots"></i>
            <h6>Chat Cleared</h6>
            <p>Your conversation has been cleared.</p>
        `;
        this.messagesContainer.appendChild(emptyState);
    }

    scrollToBottom() {
        this.messagesContainer.scrollTop = this.messagesContainer.scrollHeight;
    }

    adjustInputHeight() {
        if (!this.userInput) return;
        this.userInput.style.height = 'auto';
        const maxHeight = 120;
        const newHeight = Math.min(this.userInput.scrollHeight, maxHeight);
        this.userInput.style.height = newHeight + 'px';
    }

    saveMessageToHistory(messageObj, sender) {
        // messageObj: { type: 'text'|'image', content: string, caption?: string }
        const messageData = {
            ...messageObj,
            sender,
            timestamp: new Date().toISOString()
        };
        
        this.messageHistory.push(messageData);
        
        // Keep last 200 messages
        const historyToSave = this.messageHistory.slice(-200);
        try {
            localStorage.setItem('chatHistory', JSON.stringify(historyToSave));
        } catch (error) {
            console.warn('Could not save chat history to localStorage:', error);
        }
    }

    loadChatHistory() {
        try {
            const savedHistory = localStorage.getItem('chatHistory');
            if (savedHistory) {
                this.messageHistory = JSON.parse(savedHistory);
                
                // Display saved messages
                this.messageHistory.forEach(({ type = 'text', content, caption, sender, timestamp }) => {
                    const ts = timestamp ? new Date(timestamp) : new Date();
                    if (type === 'image') {
                        this.displayImage(content, caption || 'Image', sender || 'bot', caption || '', ts);
                    } else {
                        this.displayMessage(content, sender || 'bot', ts);
                    }
                });
            }
        } catch (error) {
            console.warn('Could not load chat history from localStorage:', error);
        }
    }

    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

// Initialize the chatbot when the DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    const chatbot = new Chatbot();
    
    // Make chatbot globally available for debugging
    window.chatbot = chatbot;
    
    console.log('Chatbot initialized successfully!');
});

// Service Worker registration (optional, for offline support)
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
            .then((registration) => {
                console.log('SW registered: ', registration);
            })
            .catch((registrationError) => {
                console.log('SW registration failed: ', registrationError);
            });
    });
}

// Export for module systems (if needed)
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Chatbot;
}