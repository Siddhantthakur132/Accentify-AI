document.addEventListener('DOMContentLoaded', () => {
    let apiKey = "";
    let selectedWord = null;
    let mediaRecorder;
    let audioChunks = [];
    let isRecording = false;
    let wordDetailsCache = {};
    let availableVoices = [];

    const practiceData = {
        "Common 'S', 'SH', 'Z' Sounds": [{ word: 'is', tip: "You may have used a hard 's' sound. The correct pronunciation is closer to 'iz', with a soft 'z' sound." }, { word: 'she', tip: "For the 'sh' sound, round your lips and make a 'shhh' sound." }, { word: 'zoo', tip: "For 'z', keep your tongue back and make a 'zzz' buzzing sound." }, { word: 'pleasure', tip: "The 'su' sound here is 'zh', like in 'vision'." }, { word: 'measure', tip: "The 'su' sound is 'zh'. Try 'me-zhur'."}, { word: 'season', tip: "The 's' sounds like 'z'. Pronounce it 'see-zun'."}, { word: 'vision', tip: "This has the 'zh' sound. Pronounce it 'vi-zhun'."}],
        "Tricky 'TH' Sounds": [{ word: 'this', tip: "Place your tongue between your teeth and blow air." }, { word: 'three', tip: "It's different from 'tree'. Tongue between teeth." }, { word: 'thought', tip: "Practice the 'th' sound by putting your tongue between your teeth." }, { word: 'that', tip: "Ensure your tongue is between your teeth." }, { word: 'with', tip: "The 'th' at the end is soft." }],
        "Tricky 'V' & 'W' Sounds": [{ word: 'vest', tip: "For 'v', place top teeth on your bottom lip and vibrate." }, { word: 'wine', tip: "For 'w', your lips should be rounded." }, { word: 'very', tip: "A classic 'v' word. Remember: teeth on lip." }, { word: 'were', tip: "A classic 'w' word. Remember: round your lips." }],
        "Difficult 'R' Sounds": [{ word: 'world', tip: "Try saying 'were' then add 'ld'. 'were-ld'." }, { word: 'girl', tip: "Say 'gur' and then add an 'l' sound. 'gur-l'." }, { word: 'rural', tip: "Focus on the two 'r' sounds. 'roo-ral'." }],
        "Short vs. Long Vowels": [{ word: 'ship', tip: "Short 'i' sound, quick and sharp." }, { word: 'sheep', tip: "Long 'ee' sound. Stretch it out." }, { word: 'live', tip: "Short 'i' sound, as in 'I live here'." }, { word: 'leave', tip: "Long 'ee' sound. 'leeeve'." }, { word: 'pull', tip: "Short 'u' sound, like in 'put'." }, { word: 'pool', tip: "Long 'oo' sound, like in 'food'." }],
        "Silent Letters": [{ word: 'know', tip: "The 'k' is silent. Pronounce it like 'no'." }, { word: 'listen', tip: "The 't' is silent. Pronounce it 'lis-sen'." }, { word: 'honest', tip: "The 'h' is silent. Start with 'on-est'." }, { word: 'debt', tip: "The 'b' is silent. Pronounce it 'det'." }]
    };

    const dom = {
        categorizedWords: document.getElementById('categorized-words'),
        searchForm: document.getElementById('search-form'),
        searchInput: document.getElementById('search-input'),
        wordSelectionStep: document.getElementById('word-selection-step'),
        practiceStep: document.getElementById('practice-step'),
        feedbackArea: document.getElementById('feedback-area'),
        feedbackContent: document.getElementById('feedback-content'),
        selectedWordDisplay: document.getElementById('selected-word-display'),
        listenBtn: document.getElementById('listen-btn'),
        recordBtn: document.getElementById('record-btn'),
        backBtn: document.getElementById('back-btn'),
        messageBox: document.getElementById('message-box'),
        showDetailsBtn: document.getElementById('show-details-btn'),
        detailsModal: document.getElementById('details-modal'),
        modalContentArea: document.getElementById('modal-content-area'),
        accentUsBtn: document.getElementById('accent-us-btn'),
        accentUkBtn: document.getElementById('accent-uk-btn'),
        voiceSelect: document.getElementById('voice-select'),
    };

    function initialize() {
        // Check if the API_KEY is defined in config.js
        if (typeof API_KEY !== 'undefined' && API_KEY !== "PASTE_YOUR_API_KEY_HERE") {
            apiKey = API_KEY;
        } else {
            showMessage("API Key not found. Please create a config.js file and add your API key.", "error");
            dom.recordBtn.disabled = true;
            dom.showDetailsBtn.disabled = true;
        }
        loadVoices();
        renderPracticeOptions();
        setupEventListeners();
    }
    
    function loadVoices() {
        function populateVoiceList() {
            availableVoices = speechSynthesis.getVoices().filter(voice => voice.lang.startsWith('en-'));
            updateVoiceSelection();
        }
        if (speechSynthesis.getVoices().length > 0) {
            populateVoiceList();
        } else if (speechSynthesis.onvoiceschanged !== undefined) {
            speechSynthesis.onvoiceschanged = populateVoiceList;
        }
    }
    
    function updateVoiceSelection() {
        const currentAccent = document.querySelector('.accent-btn.active').dataset.accent;
        dom.voiceSelect.innerHTML = '';
        const filteredVoices = availableVoices.filter(voice => voice.lang.startsWith(currentAccent));
        
        if (filteredVoices.length > 0) {
            filteredVoices.forEach(voice => {
                const option = document.createElement('option');
                option.textContent = `${voice.name} (${voice.lang})`;
                option.setAttribute('data-voice-name', voice.name);
                dom.voiceSelect.appendChild(option);
            });
            dom.voiceSelect.disabled = false;
        } else {
             const option = document.createElement('option');
             option.textContent = 'No voices available';
             dom.voiceSelect.appendChild(option);
             dom.voiceSelect.disabled = true;
        }
    }

    function renderPracticeOptions() {
        dom.categorizedWords.innerHTML = ' <h3 class="text-lg font-semibold text-gray-200 mb-3">Common Challenge Words:</h3>';
        for (const category in practiceData) {
            const categoryDiv = document.createElement('div');
            categoryDiv.className = 'mb-4';
            const categoryTitle = document.createElement('h4');
            categoryTitle.className = 'text-md font-semibold text-indigo-300 mb-2';
            categoryTitle.textContent = category;
            categoryDiv.appendChild(categoryTitle);
            const wordButtonsDiv = document.createElement('div');
            wordButtonsDiv.className = 'flex flex-wrap gap-3';
            practiceData[category].forEach(item => {
                const button = document.createElement('button');
                button.textContent = item.word;
                button.dataset.word = item.word;
                button.className = 'btn btn-word border border-gray-500 hover:bg-gray-700 text-gray-200 font-medium py-2 px-4 rounded-lg';
                wordButtonsDiv.appendChild(button);
            });
            categoryDiv.appendChild(wordButtonsDiv);
            dom.categorizedWords.appendChild(categoryDiv);
        }
    }
    
    function selectWord(wordObject) {
        selectedWord = wordObject;
        dom.selectedWordDisplay.textContent = selectedWord.word.toUpperCase();
        dom.wordSelectionStep.classList.add('hidden');
        dom.practiceStep.classList.remove('hidden');
        dom.feedbackArea.classList.add('hidden');
        dom.messageBox.classList.add('hidden');
        
        document.querySelectorAll('.btn-word').forEach(btn => {
            btn.classList.toggle('active', btn.textContent === wordObject.word);
        });
    }

    function handleSearch(event) {
        event.preventDefault();
        const searchTerm = dom.searchInput.value.trim().toLowerCase();
        if (searchTerm) {
            selectWord({ word: searchTerm, tip: "For custom words, listen carefully and try to match the rhythm and sounds." });
            dom.searchInput.value = '';
        }
    }

    function showMessage(message, type = 'info') {
        dom.messageBox.textContent = message;
        dom.messageBox.classList.remove('hidden');
        if (type === 'loading') {
            dom.messageBox.innerHTML = `<div class="flex items-center justify-center gap-3"><div class="loader"></div><p>${message}</p></div>`;
        } else {
            dom.messageBox.classList.toggle('text-red-400', type === 'error');
        }
    }

    function playCorrectPronunciation() {
        if (!selectedWord) return;
        speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(selectedWord.word);
        
        const selectedVoiceName = dom.voiceSelect.selectedOptions[0]?.dataset.voiceName;
        const selectedVoice = availableVoices.find(voice => voice.name === selectedVoiceName);

        if (selectedVoice) {
            utterance.voice = selectedVoice;
        } else {
            utterance.lang = document.querySelector('.accent-btn.active').dataset.accent;
        }
        
        utterance.rate = 0.8;
        speechSynthesis.speak(utterance);
    }

    async function toggleRecording() {
        if (isRecording) return;
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
            audioChunks = [];
            mediaRecorder.ondataavailable = event => audioChunks.push(event.data);
            mediaRecorder.onstop = () => {
                stream.getTracks().forEach(track => track.stop());
                analyzePronunciationWithAI();
            };
            mediaRecorder.start();
            isRecording = true;
            dom.feedbackArea.classList.add('hidden');
            showMessage('Recording... (3 seconds)', 'info');
            dom.recordBtn.innerHTML = `<svg class="animate-pulse" xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="#ef4444" stroke="#ef4444" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle></svg>Recording...`;
            dom.recordBtn.disabled = true;
            setTimeout(() => {
                if (mediaRecorder.state === "recording") {
                    mediaRecorder.stop();
                    isRecording = false;
                }
            }, 3000);
        } catch (err) {
            console.error("Microphone access error:", err);
            showMessage("Microphone access denied. Please allow microphone permissions.", 'error');
        }
    }

    function blobToBase64(blob) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result.split(',')[1]);
            reader.onerror = reject;
            reader.readAsDataURL(blob);
        });
    }

    async function analyzePronunciationWithAI() {
        showMessage('Analyzing your pronunciation with AI...', 'loading');
        const audioBlob = new Blob(audioChunks, { type: 'audio/webm' });
        const base64Audio = await blobToBase64(audioBlob);
        const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent?key=${apiKey}`;
        const payload = { contents: [{ parts: [{ text: `Transcribe this audio. The user is trying to say the word: "${selectedWord.word}". Provide only the transcribed text.` }, { inlineData: { mimeType: 'audio/webm', data: base64Audio } }] }] };
        try {
            const response = await fetch(apiUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
            if (!response.ok) throw new Error(`API error: ${response.status} ${response.statusText}`);
            const result = await response.json();
            const transcribedText = result.candidates?.[0]?.content?.parts?.[0]?.text?.trim().toLowerCase().replace(/[^a-z\s']/gi, '') || '';
            displayFeedback(transcribedText === selectedWord.word.toLowerCase(), transcribedText);
        } catch (error) {
            console.error('Error during AI analysis:', error);
            showMessage('Sorry, something went wrong during analysis. Please try again.', 'error');
        } finally {
            dom.recordBtn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path><path d="M19 10v2a7 7 0 0 1-14 0v-2"></path><line x1="12" y1="19" x2="12" y2="22"></line></svg>Record`;
            dom.recordBtn.disabled = false;
        }
    }

    function displayFeedback(isCorrect, transcribedText = '') {
        dom.messageBox.classList.add('hidden');
        dom.feedbackArea.classList.remove('hidden');
        dom.feedbackContent.className = isCorrect ? 'feedback-correct p-5 rounded-lg' : 'feedback-incorrect p-5 rounded-lg';
        const icon = isCorrect ? 
            `<svg class="h-8 w-8 text-green-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>` :
            `<svg class="h-8 w-8 text-red-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M9.75 9.75l4.5 4.5m0-4.5l-4.5 4.5M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>`;

        if (isCorrect) {
            dom.feedbackContent.innerHTML = `<div class="flex items-center gap-4"><div class="flex-shrink-0">${icon}</div><div><h3 class="font-bold text-lg text-green-300">Excellent! That's correct!</h3><p class="text-gray-200 mt-1">Your pronunciation was perfect.</p></div></div>`;
        } else {
            dom.feedbackContent.innerHTML = `<div class="flex items-start gap-4"><div class="flex-shrink-0 pt-1">${icon}</div><div><h3 class="font-bold text-lg text-red-300">Let's try that again.</h3>
                ${transcribedText ? `<p class="text-gray-300 mt-1">The AI heard: <strong class="text-white">${transcribedText}</strong></p>` : ''}
                <p class="text-gray-200 mt-2"><strong class="font-semibold text-gray-100">Tip:</strong> ${selectedWord.tip}</p></div></div>`;
        }
    }

    async function fetchWordDetails() {
        const word = selectedWord.word;
        if (wordDetailsCache[word]) {
            populateDetailsModal(wordDetailsCache[word]);
            dom.detailsModal.classList.add('visible');
            return;
        }

        dom.modalContentArea.innerHTML = `<div class="flex justify-center items-center h-full p-8"><div class="loader"></div></div>`;
        dom.detailsModal.classList.add('visible');

        const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent?key=${apiKey}`;
        const prompt = `For the English word "${word}", provide a rich, detailed pronunciation analysis. Respond with a JSON object only, with this exact structure: { "ipa_us": "/string/", "ipa_uk": "/string/", "syllables": "string", "example_sentence": "An example sentence using the word.", "specific_tips": ["tip1", "tip2"], "nearby_words": ["word1", "word2", "word3"] }. Do not include any other text, explanations, or markdown formatting.`;
        const payload = { contents: [{ parts: [{ text: prompt }] }] };

        try {
            const response = await fetch(apiUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
            if (!response.ok) throw new Error('Failed to fetch details from AI.');
            const result = await response.json();
            const jsonString = result.candidates[0].content.parts[0].text.replace(/```json/g, '').replace(/```/g, '');
            const details = JSON.parse(jsonString);
            wordDetailsCache[word] = details;
            populateDetailsModal(details);
        } catch (error) {
            console.error("Error fetching word details:", error);
            dom.modalContentArea.innerHTML = `<div class="p-4"><h3 class="text-red-400 text-lg">Sorry, could not fetch details.</h3><p class="text-gray-300 mt-2">This can happen with very unique or uncommon words. Please try another word.</p><button id="close-modal-btn" class="mt-4 btn btn-secondary rounded-lg px-4 py-2">Close</button></div>`;
            document.getElementById('close-modal-btn').addEventListener('click', () => dom.detailsModal.classList.remove('visible'));
        }
    }

    function populateDetailsModal(details) {
        const tipsHtml = details.specific_tips.map(tip => `<li class="mb-2 flex items-start gap-2"><svg class="h-5 w-5 text-indigo-400 mt-1 flex-shrink-0" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z" clip-rule="evenodd" /></svg><span>${tip}</span></li>`).join('');
        const nearbyWordsHtml = details.nearby_words.map(w => `<button class="btn-word-detail inline-block bg-gray-700 hover:bg-gray-600 rounded-full px-3 py-1 text-sm font-semibold text-gray-200 mr-2 mb-2 transition">${w}</button>`).join('');
        const youtubeLink = `https://www.youtube.com/results?search_query=how+to+pronounce+${selectedWord.word}`;
        const googleTranslateLink = `https://translate.google.com/?sl=en&tl=en&text=${selectedWord.word}&op=translate`;
        
        dom.modalContentArea.innerHTML = `
            <div class="flex justify-between items-start mb-4">
                <h2 class="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-indigo-400">${selectedWord.word}</h2>
                <button id="close-modal-btn" class="text-gray-500 hover:text-white text-3xl leading-none">&times;</button>
            </div>
            <div class="space-y-6 text-gray-300">
                <div>
                    <h4 class="font-semibold text-lg text-gray-100 mb-2 border-b border-gray-700 pb-1">Example in a Sentence</h4>
                    <p class="italic">"${details.example_sentence}"</p>
                </div>
                <div>
                    <h4 class="font-semibold text-lg text-gray-100 mb-2 border-b border-gray-700 pb-1">Phonetic Breakdown</h4>
                    <div class="flex space-x-6">
                        <p><strong class="text-indigo-300">US (IPA):</strong> ${details.ipa_us}</p>
                        <p><strong class="text-indigo-300">UK (IPA):</strong> ${details.ipa_uk}</p>
                    </div>
                    <p class="mt-1"><strong class="text-indigo-300">Syllables:</strong> ${details.syllables}</p>
                </div>
                <div>
                    <h4 class="font-semibold text-lg text-gray-100 mb-2 border-b border-gray-700 pb-1">Pronunciation Tips</h4>
                    <ul class="list-none">${tipsHtml}</ul>
                </div>
                <div>
                    <h4 class="font-semibold text-lg text-gray-100 mb-2 border-b border-gray-700 pb-1">Nearby Words</h4>
                    <div class="flex flex-wrap">${nearbyWordsHtml}</div>
                </div>
                 <div>
                    <h4 class="font-semibold text-lg text-gray-100 mb-2 border-b border-gray-700 pb-1">External Resources</h4>
                    <div class="flex space-x-4">
                       <a href="${youtubeLink}" target="_blank" class="btn btn-secondary text-sm flex items-center gap-2 px-3 py-1.5 rounded-md"><svg class="h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M19.615 3.184c-3.604-.246-11.631-.245-15.23 0-3.897.266-4.356 2.62-4.385 8.816.029 6.185.484 8.549 4.385 8.816 3.6.245 11.626.246 15.23 0 3.897-.266 4.356-2.62 4.385-8.816-.029-6.185-.484-8.549-4.385-8.816zm-10.615 12.816v-8l8 3.993-8 4.007z"></path></svg>YouTube</a>
                       <a href="${googleTranslateLink}" target="_blank" class="btn btn-secondary text-sm flex items-center gap-2 px-3 py-1.5 rounded-md"><svg class="h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12.87 15.07l-2.54-2.51.03-.03c1.74-1.94 2.98-4.17 3.71-6.53H17V4h-7V2H8v2H1v1.99h11.17C11.5 7.92 10.44 9.75 9 11.35 8.07 10.32 7.3 9.19 6.69 8h-2c.73 1.63 1.73 3.17 2.98 4.56l-5.09 5.02L4 19l5-5 3.11 3.11.76-2.04zM18.5 10h-2L12 22h2l1.12-3h4.75L21 22h2l-4.5-12zm-2.62 7l1.62-4.33L19.12 17h-3.24z"></path></svg>Translate</a>
                    </div>
                </div>
            </div>
        `;
        document.getElementById('close-modal-btn').addEventListener('click', () => dom.detailsModal.classList.remove('visible'));
        document.querySelectorAll('.btn-word-detail').forEach(btn => {
            btn.addEventListener('click', () => {
                dom.detailsModal.classList.remove('visible');
                selectWord({ word: btn.textContent, tip: "For custom words, listen carefully and try to match the rhythm and sounds." });
            });
        });
    }

    function setupEventListeners() {
        dom.listenBtn.addEventListener('click', playCorrectPronunciation);
        dom.recordBtn.addEventListener('click', toggleRecording);
        dom.searchForm.addEventListener('submit', handleSearch);
        dom.backBtn.addEventListener('click', () => {
            dom.wordSelectionStep.classList.remove('hidden');
            dom.practiceStep.classList.add('hidden');
            dom.feedbackArea.classList.add('hidden');
            dom.messageBox.classList.add('hidden');
            document.querySelectorAll('.btn-word').forEach(btn => btn.classList.remove('active'));
        });
        dom.showDetailsBtn.addEventListener('click', fetchWordDetails);
        dom.detailsModal.addEventListener('click', (e) => {
            if (e.target === dom.detailsModal) {
                dom.detailsModal.classList.remove('visible');
            }
        });
        
        dom.categorizedWords.addEventListener('click', (e) => {
            if (e.target.classList.contains('btn-word')) {
                const word = e.target.dataset.word;
                for (const category in practiceData) {
                    const foundWord = practiceData[category].find(item => item.word === word);
                    if (foundWord) {
                        selectWord(foundWord);
                        break;
                    }
                }
            }
        });
        
        dom.accentUsBtn.addEventListener('click', () => {
            dom.accentUsBtn.classList.add('active');
            dom.accentUkBtn.classList.remove('active');
            updateVoiceSelection();
        });

        dom.accentUkBtn.addEventListener('click', () => {
            dom.accentUkBtn.classList.add('active');
            dom.accentUsBtn.classList.remove('active');
            updateVoiceSelection();
        });
    }

    initialize();
});
