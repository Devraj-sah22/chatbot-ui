// WORKING AI Chatbot - Fixed CORS Version
class AIChatbot {
    constructor() {
        this.config = {
            chatgpt: { enabled: true, apiKey: '', available: false },
            gemini: { enabled: true, apiKey: '', available: false },
            mode: 'single',
            selectedAI: 'chatgpt'
        };
        
        this.chatHistory = [];
        this.isLoading = false;
        this.autoAI = 'chatgpt';
        
        this.init();
    }
    
    init() {
        this.bindElements();
        this.bindEvents();
        this.loadConfig();
        this.updateUI();
        this.setupExampleQuestions();
    }
    
    bindElements() {
        // API Configuration
        this.toggleChatGPT = document.getElementById('toggle-chatgpt');
        this.toggleGemini = document.getElementById('toggle-gemini');
        this.openaiKeyInput = document.getElementById('openai-key');
        this.geminiKeyInput = document.getElementById('gemini-key');
        this.saveKeysBtn = document.getElementById('save-keys');
        
        // API Status
        this.chatgptStatus = document.getElementById('chatgpt-status');
        this.geminiStatus = document.getElementById('gemini-status');
        
        // Mode Selection
        this.modeOptions = document.querySelectorAll('.mode-option');
        this.modeStatus = document.getElementById('mode-status');
        
        // AI Selector
        this.aiSelector = document.getElementById('ai-selector');
        this.dropdownBtn = document.getElementById('ai-dropdown-btn');
        this.dropdownMenu = document.getElementById('ai-dropdown-menu');
        this.selectedAiName = this.dropdownBtn.querySelector('span');
        
        // Active AIs
        this.aiBadges = document.getElementById('ai-badges');
        
        // Chat Elements
        this.chatMessages = document.getElementById('chat-messages');
        this.messageInput = document.getElementById('message-input');
        this.sendBtn = document.getElementById('send-btn');
        
        // UI Elements
        this.currentModeDisplay = document.querySelector('.current-mode span');
        this.currentModeIcon = document.querySelector('.current-mode i');
        this.currentAiDisplay = document.getElementById('current-ai-display');
        this.typingIndicator = document.getElementById('typing-indicator');
        this.hintText = document.getElementById('hint-text').querySelector('span');
        this.charCount = document.getElementById('char-count');
        
        // Actions
        this.clearChatBtn = document.getElementById('clear-chat');
        this.newChatBtn = document.getElementById('new-chat');
        
        // Loading
        this.loadingOverlay = document.getElementById('loading-overlay');
        this.loadingText = document.getElementById('loading-text');
        
        // Toast
        this.toast = document.getElementById('toast');
    }
    
    bindEvents() {
        // API Toggles
        this.toggleChatGPT.addEventListener('change', () => this.toggleAI('chatgpt'));
        this.toggleGemini.addEventListener('change', () => this.toggleAI('gemini'));
        
        // API Inputs
        this.openaiKeyInput.addEventListener('input', () => this.updateAPIStatus('chatgpt'));
        this.geminiKeyInput.addEventListener('input', () => this.updateAPIStatus('gemini'));
        
        // Save Keys
        this.saveKeysBtn.addEventListener('click', () => this.saveKeys());
        
        // Mode Selection
        this.modeOptions.forEach(option => {
            option.addEventListener('click', (e) => {
                const mode = e.currentTarget.dataset.mode;
                this.selectMode(mode);
            });
        });
        
        // AI Dropdown
        this.dropdownBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.dropdownMenu.classList.toggle('show');
            this.dropdownBtn.classList.toggle('active');
        });
        
        document.querySelectorAll('.dropdown-item').forEach(item => {
            item.addEventListener('click', (e) => {
                e.stopPropagation();
                const ai = e.currentTarget.dataset.ai;
                if (this.config[ai].available) {
                    this.config.selectedAI = ai;
                    this.updateSelectedAI();
                    this.saveConfig();
                    this.dropdownMenu.classList.remove('show');
                    this.dropdownBtn.classList.remove('active');
                } else {
                    this.showToast(`${this.getAIName(ai)} is not available. Please configure API key.`, 'error');
                }
            });
        });
        
        // Message Input
        this.messageInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.sendMessage();
            }
        });
        
        this.messageInput.addEventListener('input', () => {
            this.updateCharCount();
            this.autoResizeTextarea();
            this.sendBtn.disabled = this.messageInput.value.trim().length === 0;
        });
        
        this.sendBtn.addEventListener('click', () => this.sendMessage());
        
        // Actions
        this.clearChatBtn.addEventListener('click', () => this.clearChat());
        this.newChatBtn.addEventListener('click', () => this.newChat());
        
        // Close dropdown when clicking outside
        document.addEventListener('click', (e) => {
            if (!e.target.closest('.ai-dropdown')) {
                this.dropdownMenu.classList.remove('show');
                this.dropdownBtn.classList.remove('active');
            }
        });
    }
    
    setupExampleQuestions() {
        document.querySelectorAll('.question').forEach(question => {
            question.addEventListener('click', (e) => {
                const questionText = e.currentTarget.dataset.question;
                this.messageInput.value = questionText;
                this.updateCharCount();
                this.autoResizeTextarea();
                this.sendBtn.disabled = false;
                this.messageInput.focus();
            });
        });
    }
    
    // API Configuration Methods
    toggleAI(ai) {
        const toggle = ai === 'chatgpt' ? this.toggleChatGPT : this.toggleGemini;
        const option = document.getElementById(`${ai}-option`);
        
        this.config[ai].enabled = toggle.checked;
        
        if (toggle.checked) {
            option.classList.add('active');
        } else {
            option.classList.remove('active');
            this.config[ai].available = false;
        }
        
        this.updateAPIStatus(ai);
        this.updateActiveAIBadges();
        this.updateModeStatus();
        this.updateSendButton();
        this.updateHintText();
        this.saveConfig();
    }
    
    updateAPIStatus(ai) {
        const statusEl = ai === 'chatgpt' ? this.chatgptStatus : this.geminiStatus;
        const keyInput = ai === 'chatgpt' ? this.openaiKeyInput : this.geminiKeyInput;
        const key = keyInput.value.trim();
        
        if (!this.config[ai].enabled) {
            statusEl.innerHTML = '<i class="fas fa-circle" style="color:#94a3b8"></i><span>Disabled</span>';
            statusEl.style.color = '#94a3b8';
            this.config[ai].available = false;
        } else if (!key) {
            statusEl.innerHTML = '<i class="fas fa-exclamation-circle" style="color:#f59e0b"></i><span>API Key Required</span>';
            statusEl.style.color = '#f59e0b';
            this.config[ai].available = false;
        } else {
            // Basic validation
            const isValid = ai === 'chatgpt' ? 
                (key.startsWith('sk-') && key.length > 20) :
                (key.startsWith('AIza') && key.length > 20);
            
            if (isValid) {
                statusEl.innerHTML = '<i class="fas fa-check-circle" style="color:#10b981"></i><span>Ready</span>';
                statusEl.style.color = '#10b981';
                this.config[ai].available = true;
                this.config[ai].apiKey = key;
            } else {
                statusEl.innerHTML = '<i class="fas fa-times-circle" style="color:#ef4444"></i><span>Invalid Format</span>';
                statusEl.style.color = '#ef4444';
                this.config[ai].available = false;
            }
        }
        
        // Update availability icons
        this.updateAvailabilityIcons();
    }
    
    updateAvailabilityIcons() {
        const chatgptAvailability = document.getElementById('chatgpt-availability');
        const geminiAvailability = document.getElementById('gemini-availability');
        
        if (this.config.chatgpt.available) {
            chatgptAvailability.innerHTML = '<i class="fas fa-check-circle" style="color:#10b981"></i>';
        } else {
            chatgptAvailability.innerHTML = '<i class="fas fa-times-circle" style="color:#ef4444"></i>';
        }
        
        if (this.config.gemini.available) {
            geminiAvailability.innerHTML = '<i class="fas fa-check-circle" style="color:#10b981"></i>';
        } else {
            geminiAvailability.innerHTML = '<i class="fas fa-times-circle" style="color:#ef4444"></i>';
        }
    }
    
    saveKeys() {
        const openaiKey = this.openaiKeyInput.value.trim();
        const geminiKey = this.geminiKeyInput.value.trim();
        
        // Save API keys to localStorage
        if (openaiKey) {
            localStorage.setItem('openai_api_key', openaiKey);
            this.config.chatgpt.apiKey = openaiKey;
        }
        
        if (geminiKey) {
            localStorage.setItem('gemini_api_key', geminiKey);
            this.config.gemini.apiKey = geminiKey;
        }
        
        // Update status
        this.updateAPIStatus('chatgpt');
        this.updateAPIStatus('gemini');
        
        this.showToast('API keys saved successfully!', 'success');
        this.updateUI();
        this.saveConfig();
    }
    
    // Mode Selection Methods
    selectMode(mode) {
        this.config.mode = mode;
        
        // Update UI
        this.modeOptions.forEach(option => {
            option.classList.remove('active');
            option.querySelector('.check-circle').classList.remove('active');
        });
        
        const selectedOption = document.querySelector(`.mode-option[data-mode="${mode}"]`);
        selectedOption.classList.add('active');
        selectedOption.querySelector('.check-circle').classList.add('active');
        
        // Show/hide AI selector
        if (mode === 'single') {
            this.aiSelector.classList.add('show');
            this.updateAIforSingleMode();
        } else {
            this.aiSelector.classList.remove('show');
        }
        
        this.updateModeDisplay();
        this.updateModeStatus();
        this.updateHintText();
        this.saveConfig();
    }
    
    updateModeDisplay() {
        const modeIcons = {
            single: 'fas fa-user',
            both: 'fas fa-code-branch',
            auto: 'fas fa-random'
        };
        
        const modeNames = {
            single: 'Single AI Mode',
            both: 'Dual AI Mode',
            auto: 'Auto Switch Mode'
        };
        
        this.currentModeIcon.className = modeIcons[this.config.mode];
        this.currentModeDisplay.textContent = modeNames[this.config.mode];
    }
    
    updateModeStatus() {
        const availableAIs = this.getAvailableAIs();
        
        if (availableAIs.length === 0) {
            this.modeStatus.innerHTML = '<i class="fas fa-exclamation-circle"></i><span>No AIs available</span>';
            this.modeStatus.style.background = '#fef2f2';
            this.modeStatus.style.color = '#dc2626';
        } else if (availableAIs.length === 2) {
            this.modeStatus.innerHTML = '<i class="fas fa-check-circle"></i><span>Both AIs available</span>';
            this.modeStatus.style.background = '#f0fdf4';
            this.modeStatus.style.color = '#10b981';
        } else {
            const aiName = this.getAIName(availableAIs[0]);
            this.modeStatus.innerHTML = `<i class="fas fa-check-circle"></i><span>${aiName} available</span>`;
            this.modeStatus.style.background = '#f0fdf4';
            this.modeStatus.style.color = '#10b981';
        }
    }
    
    // AI Selection Methods
    selectAI(ai) {
        if (this.config[ai].available) {
            this.config.selectedAI = ai;
            this.updateSelectedAI();
            this.saveConfig();
        } else {
            this.showToast(`${this.getAIName(ai)} is not available. Please configure API key.`, 'error');
        }
    }
    
    updateSelectedAI() {
        const ai = this.config.selectedAI;
        const aiName = this.getAIName(ai);
        
        // Update dropdown button
        this.selectedAiName.textContent = aiName;
        const icon = this.dropdownBtn.querySelector('i:first-child');
        icon.className = ai === 'chatgpt' ? 'fab fa-openai' : 'fab fa-google';
        
        // Update current AI display
        const currentAiIcon = this.currentAiDisplay.querySelector('i');
        const currentAiText = this.currentAiDisplay.querySelector('span');
        
        currentAiIcon.className = ai === 'chatgpt' ? 'fab fa-openai' : 'fab fa-google';
        currentAiText.textContent = aiName;
        
        if (ai === 'gemini') {
            this.currentAiDisplay.classList.add('gemini');
        } else {
            this.currentAiDisplay.classList.remove('gemini');
        }
    }
    
    updateAIforSingleMode() {
        const availableAIs = this.getAvailableAIs();
        if (availableAIs.length > 0 && !availableAIs.includes(this.config.selectedAI)) {
            this.config.selectedAI = availableAIs[0];
            this.updateSelectedAI();
        }
    }
    
    updateActiveAIBadges() {
        this.aiBadges.innerHTML = '';
        
        ['chatgpt', 'gemini'].forEach(ai => {
            if (this.config[ai].enabled) {
                const badge = document.createElement('div');
                badge.className = `ai-badge ${this.config[ai].available ? 'active' : ''}`;
                badge.dataset.ai = ai;
                
                const icon = ai === 'chatgpt' ? 
                    '<i class="fab fa-openai"></i>' : 
                    '<i class="fab fa-google"></i>';
                
                const name = this.getAIName(ai);
                
                badge.innerHTML = `
                    ${icon}
                    <span>${name}</span>
                    <i class="fas fa-times remove-ai"></i>
                `;
                
                // Add remove event
                badge.querySelector('.remove-ai').addEventListener('click', (e) => {
                    e.stopPropagation();
                    this.disableAI(ai);
                });
                
                this.aiBadges.appendChild(badge);
            }
        });
    }
    
    disableAI(ai) {
        if (ai === 'chatgpt') {
            this.toggleChatGPT.checked = false;
        } else {
            this.toggleGemini.checked = false;
        }
        
        this.toggleAI(ai);
        this.showToast(`${this.getAIName(ai)} disabled`, 'success');
    }
    
    getAvailableAIs() {
        return ['chatgpt', 'gemini'].filter(ai => this.config[ai].available);
    }
    
    getAIName(ai) {
        return ai === 'chatgpt' ? 'ChatGPT' : 'Gemini';
    }
    
    // Chat Methods - FIXED CORS VERSION
    async sendMessage() {
        const message = this.messageInput.value.trim();
        if (!message || this.isLoading) {
            this.showToast('Please enter a message', 'warning');
            return;
        }
        
        const availableAIs = this.getAvailableAIs();
        if (availableAIs.length === 0) {
            this.showToast('Please configure at least one API key', 'error');
            return;
        }
        
        // Add user message
        this.addMessage(message, 'user');
        
        // Clear input
        this.messageInput.value = '';
        this.updateCharCount();
        this.messageInput.style.height = 'auto';
        this.sendBtn.disabled = true;
        
        // Get AIs to respond
        const aisToUse = this.getAIsForResponse();
        
        if (aisToUse.length === 0) {
            this.showToast('No AI available to respond', 'error');
            return;
        }
        
        this.setLoading(true, aisToUse[0]);
        
        try {
            if (this.config.mode === 'both' && aisToUse.length > 1) {
                // Get responses from both AIs
                const responses = await this.getResponsesFromMultipleAIs(message, aisToUse);
                this.addComparisonResponses(responses);
            } else {
                // Get response from single AI
                const ai = aisToUse[0];
                const response = await this.getAIResponse(message, ai);
                this.addMessage(response, ai);
                
                // Update autoAI for next message
                if (this.config.mode === 'auto') {
                    this.autoAI = ai === 'chatgpt' ? 'gemini' : 'chatgpt';
                }
            }
        } catch (error) {
            console.error('Error getting response:', error);
            const ai = aisToUse[0];
            const errorMessage = this.getErrorMessage(error);
            this.addMessage(errorMessage, ai);
            this.showToast(`Error: ${error.message || 'API call failed'}`, 'error');
        } finally {
            this.setLoading(false);
            this.scrollToBottom();
        }
    }
    
    getErrorMessage(error) {
        if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
            return `Network error. This might be due to:<br>
                    1. CORS restrictions - Try installing a CORS browser extension<br>
                    2. API key issues - Check if your API key is valid<br>
                    3. Network connectivity - Check your internet connection`;
        }
        return `Sorry, I encountered an error: ${error.message || 'Please check your API key and try again.'}`;
    }
    
    getAIsForResponse() {
        const availableAIs = this.getAvailableAIs();
        
        switch (this.config.mode) {
            case 'single':
                return [this.config.selectedAI].filter(ai => availableAIs.includes(ai));
                
            case 'both':
                return availableAIs.slice(0, 2);
                
            case 'auto':
                if (availableAIs.length === 1) return availableAIs;
                // Alternate between available AIs
                const nextAI = this.autoAI === 'chatgpt' && availableAIs.includes('gemini') ? 
                    'gemini' : 'chatgpt';
                this.autoAI = nextAI;
                return [nextAI];
                
            default:
                return availableAIs.slice(0, 1);
        }
    }
    
    async getAIResponse(message, ai) {
        console.log(`Getting response from ${ai}...`);
        
        // Check if API key is available
        if (!this.config[ai].available || !this.config[ai].apiKey) {
            throw new Error(`${this.getAIName(ai)} API not configured. Please add a valid API key.`);
        }
        
        try {
            // Try to use CORS proxy for ChatGPT
            if (ai === 'chatgpt') {
                return await this.callChatGPTWithProxy(message);
            } else {
                return await this.callGeminiDirect(message);
            }
        } catch (error) {
            console.error(`API call failed for ${ai}:`, error);
            throw error;
        }
    }
    
    async callChatGPTWithProxy(message) {
        console.log('Calling ChatGPT via CORS proxy...');
        
        // Prepare messages
        const messages = [
            {
                role: "system",
                content: "You are a helpful AI assistant. Answer questions clearly and accurately."
            },
            {
                role: "user",
                content: message
            }
        ];
        
        // Add conversation history
        const recentHistory = this.chatHistory.slice(-10);
        recentHistory.forEach(msg => {
            if (msg.sender === 'user') {
                messages.push({ role: "user", content: msg.message });
            } else if (msg.sender === 'chatgpt') {
                messages.push({ role: "assistant", content: msg.message });
            }
        });
        
        // Add current message at the end
        messages.push({ role: "user", content: message });
        
        // Use CORS proxy to avoid CORS issues
        const proxyUrl = 'https://corsproxy.io/?';
        const apiUrl = 'https://api.openai.com/v1/chat/completions';
        
        const response = await fetch(proxyUrl + encodeURIComponent(apiUrl), {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${this.config.chatgpt.apiKey}`
            },
            body: JSON.stringify({
                model: "gpt-3.5-turbo",
                messages: messages,
                max_tokens: 1000,
                temperature: 0.7
            })
        });
        
        if (!response.ok) {
            const errorText = await response.text();
            console.error('ChatGPT API error:', errorText);
            throw new Error(`ChatGPT API Error: ${response.status}`);
        }
        
        const data = await response.json();
        return data.choices[0].message.content.trim();
    }
    
    async callGeminiDirect(message) {
        console.log('Calling Gemini API...');
        
        // Gemini usually doesn't have CORS issues
        const contents = [
            {
                role: 'user',
                parts: [{ text: message }]
            }
        ];
        
        // Add conversation history for Gemini
        const recentHistory = this.chatHistory.slice(-10);
        recentHistory.forEach(msg => {
            const role = msg.sender === 'user' ? 'user' : 'model';
            contents.push({
                role: role,
                parts: [{ text: msg.message }]
            });
        });
        
        // Add current message
        contents.push({
            role: 'user',
            parts: [{ text: message }]
        });
        
        const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${this.config.gemini.apiKey}`,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    contents: contents,
                    generationConfig: {
                        maxOutputTokens: 1000,
                        temperature: 0.7
                    }
                })
            }
        );
        
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error?.message || `Gemini API Error: ${response.status}`);
        }
        
        const data = await response.json();
        
        if (!data.candidates || !data.candidates[0] || !data.candidates[0].content) {
            throw new Error('Invalid response from Gemini API');
        }
        
        return data.candidates[0].content.parts[0].text.trim();
    }
    
    async getResponsesFromMultipleAIs(message, ais) {
        const responses = {};
        const promises = ais.map(async (ai) => {
            try {
                responses[ai] = await this.getAIResponse(message, ai);
            } catch (error) {
                responses[ai] = this.getErrorMessage(error);
            }
        });
        
        await Promise.all(promises);
        return responses;
    }
    
    addMessage(content, sender, timestamp = new Date()) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${sender}`;
        
        const timeStr = timestamp.toLocaleTimeString([], { 
            hour: '2-digit', 
            minute: '2-digit' 
        });
        
        let avatarIcon = 'fas fa-user';
        let senderName = 'You';
        
        if (sender === 'chatgpt') {
            avatarIcon = 'fab fa-openai';
            senderName = 'ChatGPT';
        } else if (sender === 'gemini') {
            avatarIcon = 'fab fa-google';
            senderName = 'Gemini';
        }
        
        messageDiv.innerHTML = `
            <div class="message-avatar">
                <i class="${avatarIcon}"></i>
            </div>
            <div class="message-content">
                <div class="message-header">
                    <div class="message-sender">
                        <i class="${avatarIcon}"></i>
                        ${senderName}
                    </div>
                    <div class="message-time">${timeStr}</div>
                </div>
                <div class="message-text">${this.formatMessage(content)}</div>
            </div>
        `;
        
        // Remove welcome screen if it exists
        const welcomeScreen = this.chatMessages.querySelector('.welcome-screen');
        if (welcomeScreen) {
            welcomeScreen.remove();
        }
        
        this.chatMessages.appendChild(messageDiv);
        this.scrollToBottom();
        
        // Save to chat history
        this.chatHistory.push({
            id: Date.now(),
            message: content,
            sender,
            timestamp: timestamp.getTime()
        });
        
        // Save chat history to localStorage
        this.saveChatHistory();
    }
    
    addComparisonResponses(responses) {
        const comparisonDiv = document.createElement('div');
        comparisonDiv.className = 'comparison-messages';
        
        const timestamp = new Date();
        const timeStr = timestamp.toLocaleTimeString([], { 
            hour: '2-digit', 
            minute: '2-digit' 
        });
        
        let columnsHTML = '';
        
        Object.keys(responses).forEach(ai => {
            const aiName = this.getAIName(ai);
            const aiIcon = ai === 'chatgpt' ? 'fab fa-openai' : 'fab fa-google';
            
            columnsHTML += `
                <div class="comparison-column">
                    <div class="comparison-header ${ai}">
                        <i class="${aiIcon}"></i>
                        <span>${aiName}</span>
                        <span class="message-time">${timeStr}</span>
                    </div>
                    <div class="message ${ai}">
                        <div class="message-avatar">
                            <i class="${aiIcon}"></i>
                        </div>
                        <div class="message-content">
                            <div class="message-text">${this.formatMessage(responses[ai])}</div>
                        </div>
                    </div>
                </div>
            `;
        });
        
        comparisonDiv.innerHTML = columnsHTML;
        
        // Remove welcome screen if it exists
        const welcomeScreen = this.chatMessages.querySelector('.welcome-screen');
        if (welcomeScreen) {
            welcomeScreen.remove();
        }
        
        this.chatMessages.appendChild(comparisonDiv);
        
        // Save responses to chat history
        Object.keys(responses).forEach(ai => {
            this.chatHistory.push({
                id: Date.now(),
                message: responses[ai],
                sender: ai,
                timestamp: timestamp.getTime()
            });
        });
        
        // Save chat history to localStorage
        this.saveChatHistory();
    }
    
    formatMessage(text) {
        // Simple formatting
        let formatted = text
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/\n/g, '<br>');
        
        // Basic markdown-like formatting
        formatted = formatted
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\*(.*?)\*/g, '<em>$1</em>')
            .replace(/`(.*?)`/g, '<code>$1</code>');
        
        return formatted;
    }
    
    setLoading(isLoading, ai = 'chatgpt') {
        this.isLoading = isLoading;
        
        if (isLoading) {
            this.loadingOverlay.style.display = 'flex';
            this.typingIndicator.classList.add('show');
            this.sendBtn.disabled = true;
            this.loadingText.textContent = `${this.getAIName(ai)} is thinking...`;
        } else {
            this.loadingOverlay.style.display = 'none';
            this.typingIndicator.classList.remove('show');
            this.updateSendButton();
        }
    }
    
    updateCharCount() {
        const length = this.messageInput.value.length;
        const maxLength = 2000;
        this.charCount.textContent = `${length}/${maxLength}`;
        
        if (length > maxLength * 0.9) {
            this.charCount.style.color = '#f59e0b';
        } else if (length > maxLength) {
            this.charCount.style.color = '#ef4444';
        } else {
            this.charCount.style.color = '#94a3b8';
        }
    }
    
    autoResizeTextarea() {
        this.messageInput.style.height = 'auto';
        this.messageInput.style.height = Math.min(this.messageInput.scrollHeight, 150) + 'px';
    }
    
    scrollToBottom() {
        setTimeout(() => {
            this.chatMessages.scrollTop = this.chatMessages.scrollHeight;
        }, 100);
    }
    
    updateHintText() {
        const availableAIs = this.getAvailableAIs();
        
        if (availableAIs.length === 0) {
            this.hintText.textContent = 'Add API keys to start chatting';
        } else if (this.config.mode === 'single') {
            const aiName = this.getAIName(this.config.selectedAI);
            this.hintText.textContent = `Chatting with ${aiName}`;
        } else if (this.config.mode === 'both') {
            this.hintText.textContent = 'Comparing responses from both AIs';
        } else {
            this.hintText.textContent = 'Auto-switching between available AIs';
        }
    }
    
    updateSendButton() {
        const availableAIs = this.getAvailableAIs();
        const hasMessage = this.messageInput.value.trim().length > 0;
        this.sendBtn.disabled = availableAIs.length === 0 || !hasMessage || this.isLoading;
    }
    
    // UI Methods
    showToast(message, type = 'info') {
        this.toast.textContent = message;
        this.toast.className = `toast ${type}`;
        this.toast.classList.add('show');
        
        setTimeout(() => {
            this.toast.classList.remove('show');
        }, 3000);
    }
    
    clearChat() {
        if (this.chatHistory.length === 0) {
            this.showToast('Chat is already empty', 'info');
            return;
        }
        
        if (confirm('Clear the current chat?')) {
            this.chatHistory = [];
            localStorage.removeItem('chat_history');
            this.chatMessages.innerHTML = `
                <div class="welcome-screen">
                    <h1><i class="fas fa-robot"></i> AI Chatbot</h1>
                    <p class="subtitle">Chat with ChatGPT, Gemini, or compare both!</p>
                    
                    <div class="quick-start">
                        <h3>Get Started</h3>
                        <div class="steps">
                            <div class="step">
                                <div class="step-number">1</div>
                                <div class="step-content">
                                    <h4>Configure APIs</h4>
                                    <p>Add your API keys for ChatGPT and/or Gemini</p>
                                </div>
                            </div>
                            <div class="step">
                                <div class="step-number">2</div>
                                <div class="step-content">
                                    <h4>Select Mode</h4>
                                    <p>Choose how you want to chat</p>
                                </div>
                            </div>
                            <div class="step">
                                <div class="step-number">3</div>
                                <div class="step-content">
                                    <h4>Start Chatting</h4>
                                    <p>Ask questions and get intelligent answers</p>
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    <div class="example-questions">
                        <h3>Try asking:</h3>
                        <div class="question-grid">
                            <div class="question" data-question="What is artificial intelligence?">What is AI?</div>
                            <div class="question" data-question="How do I learn programming?">Learn programming</div>
                            <div class="question" data-question="Explain quantum computing">Quantum computing</div>
                            <div class="question" data-question="Write a Python function to calculate factorial">Python factorial</div>
                            <div class="question" data-question="What are the planets in our solar system?">Planets</div>
                            <div class="question" data-question="How does machine learning work?">Machine learning</div>
                        </div>
                    </div>
                </div>
            `;
            
            this.setupExampleQuestions();
            this.showToast('Chat cleared', 'success');
        }
    }
    
    newChat() {
        this.clearChat();
    }
    
    // Configuration Management
    loadConfig() {
        // Load API keys from localStorage
        const openaiKey = localStorage.getItem('openai_api_key');
        const geminiKey = localStorage.getItem('gemini_api_key');
        
        if (openaiKey) {
            this.openaiKeyInput.value = openaiKey;
            this.config.chatgpt.apiKey = openaiKey;
        }
        
        if (geminiKey) {
            this.geminiKeyInput.value = geminiKey;
            this.config.gemini.apiKey = geminiKey;
        }
        
        // Load chat history
        const savedHistory = localStorage.getItem('chat_history');
        if (savedHistory) {
            try {
                this.chatHistory = JSON.parse(savedHistory);
                // Re-render chat history
                if (this.chatHistory.length > 0) {
                    this.renderChatHistory();
                }
            } catch (e) {
                console.error('Error loading chat history:', e);
            }
        }
        
        // Load config
        const savedConfig = localStorage.getItem('chatbot_config');
        if (savedConfig) {
            try {
                const parsedConfig = JSON.parse(savedConfig);
                Object.assign(this.config, parsedConfig);
            } catch (e) {
                console.error('Error loading config:', e);
            }
        }
        
        // Update toggles
        this.toggleChatGPT.checked = this.config.chatgpt.enabled;
        this.toggleGemini.checked = this.config.gemini.enabled;
        
        // Trigger change events to update UI
        setTimeout(() => {
            this.toggleAI('chatgpt');
            this.toggleAI('gemini');
            
            // Select mode
            const modeOption = document.querySelector(`.mode-option[data-mode="${this.config.mode}"]`);
            if (modeOption) {
                this.selectMode(this.config.mode);
            }
            
            // Select AI
            this.updateSelectedAI();
        }, 100);
    }
    
    saveConfig() {
        localStorage.setItem('chatbot_config', JSON.stringify(this.config));
    }
    
    saveChatHistory() {
        localStorage.setItem('chat_history', JSON.stringify(this.chatHistory.slice(-50)));
    }
    
    renderChatHistory() {
        // Clear current messages
        const welcomeScreen = this.chatMessages.querySelector('.welcome-screen');
        if (welcomeScreen) {
            welcomeScreen.remove();
        }
        
        // Render all messages from history
        this.chatHistory.forEach(msg => {
            if (msg.sender === 'user' || msg.sender === 'chatgpt' || msg.sender === 'gemini') {
                this.addMessage(msg.message, msg.sender, new Date(msg.timestamp));
            }
        });
    }
    
    updateUI() {
        this.updateActiveAIBadges();
        this.updateSelectedAI();
        this.updateModeDisplay();
        this.updateModeStatus();
        this.updateHintText();
        this.updateSendButton();
        this.updateAvailabilityIcons();
    }
}

// Initialize chatbot when page loads
document.addEventListener('DOMContentLoaded', () => {
    window.chatbot = new AIChatbot();
    console.log('AI Chatbot initialized!');
    
    // Test function for debugging
    window.testChatGPT = async function() {
        const chatbot = window.chatbot;
        if (!chatbot.config.chatgpt.apiKey) {
            alert('Please add ChatGPT API key first');
            return;
        }
        
        const testMessage = "Hello! Can you tell me a fun fact about technology?";
        
        try {
            chatbot.setLoading(true, 'chatgpt');
            const response = await chatbot.callChatGPTWithProxy(testMessage);
            chatbot.setLoading(false);
            
            chatbot.addMessage(testMessage, 'user');
            chatbot.addMessage(response, 'chatgpt');
            
            alert('ChatGPT API is working! Response received.');
        } catch (error) {
            chatbot.setLoading(false);
            console.error('ChatGPT Test failed:', error);
            alert(`ChatGPT Error: ${error.message}`);
        }
    };
    
    window.testGemini = async function() {
        const chatbot = window.chatbot;
        if (!chatbot.config.gemini.apiKey) {
            alert('Please add Gemini API key first');
            return;
        }
        
        const testMessage = "Hello! Can you tell me a fun fact about technology?";
        
        try {
            chatbot.setLoading(true, 'gemini');
            const response = await chatbot.callGeminiDirect(testMessage);
            chatbot.setLoading(false);
            
            chatbot.addMessage(testMessage, 'user');
            chatbot.addMessage(response, 'gemini');
            
            alert('Gemini API is working! Response received.');
        } catch (error) {
            chatbot.setLoading(false);
            console.error('Gemini Test failed:', error);
            alert(`Gemini Error: ${error.message}`);
        }
    };
});