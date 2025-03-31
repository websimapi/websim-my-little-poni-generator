import { GoogleGenerativeAI } from "@google/generative-ai";

const colorOptionsDiv = document.getElementById('color-options');
const emojiOptionsDiv = document.getElementById('emoji-options');
const generateBtn = document.getElementById('generate-btn');
const poniDisplayDiv = document.getElementById('poni-display');
const poniImage = document.getElementById('poni-image');
const poniColorText = document.getElementById('poni-color-text');
const poniEmojiText = document.getElementById('poni-emoji-text');
const loadingDiv = document.getElementById('loading');
const historyList = document.getElementById('history-list');

const colors = ['#FFC0CB', '#ADD8E6', '#90EE90', '#FFFFE0', '#DDA0DD', '#FFB6C1', '#E6E6FA', '#F5DEB3']; // Pastel colors
const emojis = ['⭐', '💖', '🌈', '🎵', '🍎', '💎', '🎈', '🦋', '☀️', '🌙', '🌸', '🧁'];

// Add a mapping for emojis to text descriptions for the LLM prompt
const emojiToTextMap = {
    '⭐': 'star',
    '💖': 'sparkling heart',
    '🌈': 'rainbow',
    '🎵': 'musical note',
    '🍎': 'apple',
    '💎': 'diamond',
    '🎈': 'balloon',
    '🦋': 'butterfly',
    '☀️': 'sun',
    '🌙': 'crescent moon',
    '🌸': 'cherry blossom',
    '🧁': 'cupcake'
};

let selectedColor = null;
let selectedEmoji = null;
let poniHistory = JSON.parse(localStorage.getItem('poniHistory')) || [];

// --- Initialize Options ---

function createButton(type, value, onClick) {
    const btn = document.createElement('button');
    btn.classList.add('option-btn');
    if (type === 'color') {
        btn.classList.add('color-btn');
        btn.style.backgroundColor = value;
        btn.dataset.color = value;
    } else { // emoji
        btn.classList.add('emoji-btn');
        btn.textContent = value;
        btn.dataset.emoji = value;
    }
    btn.addEventListener('click', () => onClick(value, btn));
    return btn;
}

function handleColorSelection(color, btn) {
    selectedColor = color;
    document.querySelectorAll('.color-btn').forEach(b => b.classList.remove('selected'));
    btn.classList.add('selected');
    checkSelections();
}

function handleEmojiSelection(emoji, btn) {
    selectedEmoji = emoji;
    document.querySelectorAll('.emoji-btn').forEach(b => b.classList.remove('selected'));
    btn.classList.add('selected');
    checkSelections();
}

colors.forEach(color => {
    colorOptionsDiv.appendChild(createButton('color', color, handleColorSelection));
});

emojis.forEach(emoji => {
    emojiOptionsDiv.appendChild(createButton('emoji', emoji, handleEmojiSelection));
});

function checkSelections() {
    generateBtn.disabled = !(selectedColor && selectedEmoji);
}

// --- Poni Generation ---

async function generatePoni() {
    if (!selectedColor || !selectedEmoji) return;

    generateBtn.disabled = true;
    loadingDiv.style.display = 'block';
    poniDisplayDiv.style.display = 'none';

    // Get the text description for the selected emoji
    const emojiDescription = emojiToTextMap[selectedEmoji] || selectedEmoji; // Fallback to emoji itself if not found

    // Updated prompt to use the text description of the emoji for clarity
    const prompt = `Generate an image of a cute "My Little Pony" style cartoon pony. The pony should have a ${selectedColor} colored body. Its cutie mark should prominently feature a ${emojiDescription} symbol on its flank. Simple, clean art style, white background.`;

    try {
        console.log("Generating image with prompt:", prompt);
        const result = await websim.imageGen({ prompt: prompt, aspect_ratio: "1:1" });
        console.log("Image generation result:", result);

        if (result && result.url) {
             const newPoni = {
                id: Date.now(), // Simple unique ID
                color: selectedColor,
                emoji: selectedEmoji, // Store the actual emoji character
                imageUrl: result.url,
                prompt: prompt // Store the prompt used
            };

            poniImage.src = newPoni.imageUrl;
            poniColorText.textContent = newPoni.color;
            poniEmojiText.textContent = newPoni.emoji; // Display the actual emoji
            poniDisplayDiv.style.display = 'block';

            // Add to history and save
            poniHistory.unshift(newPoni); // Add to the beginning
            if (poniHistory.length > 10) { // Limit history size
                poniHistory.pop();
            }
            saveHistory();
            renderHistory();

        } else {
            console.error("Image generation failed or returned invalid data:", result);
            alert("Sorry, couldn't generate the Poni image. Please try again.");
        }
    } catch (error) {
        console.error('Error generating Poni:', error);
        alert('An error occurred while generating the Poni. Please check the console for details.');
    } finally {
        loadingDiv.style.display = 'none';
        // Re-enable button only if selections are still valid (they should be)
        checkSelections();
    }
}

generateBtn.addEventListener('click', generatePoni);

// --- History Management ---

function saveHistory() {
    localStorage.setItem('poniHistory', JSON.stringify(poniHistory));
}

function deletePoniFromHistory(id) {
    poniHistory = poniHistory.filter(poni => poni.id !== id);
    saveHistory();
    renderHistory();
     // If the deleted poni was the currently displayed one, hide the display
    if (poniImage.src === poniHistory.find(p => p.id === id)?.imageUrl) {
        poniDisplayDiv.style.display = 'none';
        poniImage.src = "";
    }
}

function renderHistory() {
    historyList.innerHTML = ''; // Clear current list
    poniHistory.forEach(poni => {
        const li = document.createElement('li');

        const img = document.createElement('img');
        img.src = poni.imageUrl;
        img.alt = `Poni (${poni.color}, ${poni.emoji})`;
        img.addEventListener('click', () => displayPoniFromHistory(poni)); // Click to view
        img.style.cursor = 'pointer';

        const span = document.createElement('span');
        span.textContent = `Color: ${poni.color}, Mark: ${poni.emoji}`;
        span.addEventListener('click', () => displayPoniFromHistory(poni)); // Click to view
        span.style.cursor = 'pointer';

        const deleteBtn = document.createElement('button');
        deleteBtn.textContent = 'X';
        deleteBtn.title = 'Delete this Poni';
        deleteBtn.addEventListener('click', () => deletePoniFromHistory(poni.id));

        li.appendChild(img);
        li.appendChild(span);
        li.appendChild(deleteBtn);
        historyList.appendChild(li);
    });
}

function displayPoniFromHistory(poni) {
    poniImage.src = poni.imageUrl;
    poniColorText.textContent = poni.color;
    poniEmojiText.textContent = poni.emoji;
    poniDisplayDiv.style.display = 'block';
    // Optionally scroll to the top or to the display area
    poniDisplayDiv.scrollIntoView({ behavior: 'smooth' });
}

// --- Initial Load ---
renderHistory(); // Load history on page load