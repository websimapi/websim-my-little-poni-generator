import { GoogleGenerativeAI } from "@google/generative-ai";

// Existing elements
const colorOptionsDiv = document.getElementById('color-options');
const emojiOptionsDiv = document.getElementById('emoji-options');
const generateBtn = document.getElementById('generate-btn');
const poniDisplayDiv = document.getElementById('poni-display');
const poniImage = document.getElementById('poni-image');
const poniColorText = document.getElementById('poni-color-text');
const poniEmojiText = document.getElementById('poni-emoji-text');
const loadingDiv = document.getElementById('loading');
const historyList = document.getElementById('history-list');

// New Scene elements
const sceneCreatorDiv = document.getElementById('scene-creator');
const selectedPoniInfoSpan = document.getElementById('selected-poni-info');
const sceneOptionsDiv = document.getElementById('scene-options');
const sceneLoadingDiv = document.getElementById('scene-loading');
const sceneDisplayArea = document.getElementById('scene-display-area');

// Existing Data
const colors = ['#FFC0CB', '#ADD8E6', '#90EE90', '#FFFFE0', '#DDA0DD', '#FFB6C1', '#E6E6FA', '#F5DEB3']; // Pastel colors
const emojis = ['⭐', '💖', '🌈', '🎵', '🍎', '💎', '🎈', '🦋', '☀️', '🌙', '🌸', '🧁'];
const emojiToTextMap = {
    '⭐': 'star', '💖': 'sparkling heart', '🌈': 'rainbow', '🎵': 'musical note',
    '🍎': 'apple', '💎': 'diamond', '🎈': 'balloon', '🦋': 'butterfly',
    '☀️': 'sun', '🌙': 'crescent moon', '🌸': 'cherry blossom', '🧁': 'cupcake'
};

// New Scene Data
const sceneEmojis = ['🏞️', '🏰', '🏖️', '🌲', '🏙️', '🌌', '🍄', '☁️'];
const sceneEmojiToTextMap = {
    '🏞️': 'rolling green hills and a blue sky',
    '🏰': 'magical fairytale castle',
    '🏖️': 'sunny tropical beach with ocean waves',
    '🌲': 'enchanted forest with tall trees',
    '🏙️': 'bustling cartoon city skyline',
    '🌌': 'sparkling galaxy nebula in outer space',
    '🍄': 'whimsical giant mushroom landscape',
    '☁️': 'fluffy clouds in a bright sky'
};


// State variables
let selectedColor = null;
let selectedEmoji = null;
let poniHistory = JSON.parse(localStorage.getItem('poniHistory')) || [];
let selectedPoniForScene = null;
let selectedSceneEmoji = null;
let currentMovablePoni = null; // Reference to the poni image in the scene

// --- Initialize Options ---

function createButton(type, value, onClick) {
    const btn = document.createElement('button');
    btn.classList.add('option-btn');
    if (type === 'color') {
        btn.classList.add('color-btn');
        btn.style.backgroundColor = value;
        btn.dataset.color = value;
    } else { // emoji or scene
        btn.classList.add('emoji-btn'); // Use same style for scene emojis
        btn.textContent = value;
        if (type === 'emoji') btn.dataset.emoji = value;
        else if (type === 'scene') btn.dataset.scene = value; // Use data-scene for scenes
    }
    btn.addEventListener('click', () => onClick(value, btn));
    return btn;
}

function handleColorSelection(color, btn) {
    selectedColor = color;
    document.querySelectorAll('#color-options .color-btn').forEach(b => b.classList.remove('selected'));
    btn.classList.add('selected');
    checkSelections();
}

function handleEmojiSelection(emoji, btn) {
    selectedEmoji = emoji;
    document.querySelectorAll('#emoji-options .emoji-btn').forEach(b => b.classList.remove('selected'));
    btn.classList.add('selected');
    checkSelections();
}

// --- New Scene Option Handler ---
function handleSceneSelection(sceneEmoji, btn) {
    if (!selectedPoniForScene) {
        alert("Please select a Poni from the history first!");
        return;
    }
    selectedSceneEmoji = sceneEmoji;
    document.querySelectorAll('#scene-options .option-btn').forEach(b => b.classList.remove('selected'));
    btn.classList.add('selected');
    // Trigger scene generation immediately
    generateScene();
}

// Populate options on load
colors.forEach(color => {
    colorOptionsDiv.appendChild(createButton('color', color, handleColorSelection));
});
emojis.forEach(emoji => {
    emojiOptionsDiv.appendChild(createButton('emoji', emoji, handleEmojiSelection));
});
// Populate scene options (but the section is hidden initially)
sceneEmojis.forEach(scene => {
     sceneOptionsDiv.appendChild(createButton('scene', scene, handleSceneSelection));
});


function checkSelections() {
    generateBtn.disabled = !(selectedColor && selectedEmoji);
}

// --- Poni Generation ---

async function generatePoni() {
    if (!selectedColor || !selectedEmoji) return;

    generateBtn.disabled = true;
    loadingDiv.style.display = 'block';
    poniDisplayDiv.style.display = 'none'; // Hide display of newly generated poni temporarily

    const emojiDescription = emojiToTextMap[selectedEmoji] || selectedEmoji;
    // **** MODIFIED PROMPT: Explicitly ask for white background ****
    const prompt = `Generate an image of a cute "My Little Pony" style cartoon pony. The pony should have a ${selectedColor} colored body. Its cutie mark should prominently feature a ${emojiDescription} symbol on its flank. Simple, clean art style, **solid white background**.`;

    try {
        console.log("Generating image with prompt:", prompt);
        const result = await websim.imageGen({ prompt: prompt, aspect_ratio: "1:1" });
        console.log("Image generation result:", result);

        if (result && result.url) {
             const newPoni = {
                id: Date.now(),
                color: selectedColor,
                emoji: selectedEmoji,
                imageUrl: result.url, // Store the original URL
                prompt: prompt
            };

            // Display the newly generated poni temporarily (using original URL)
            poniImage.src = newPoni.imageUrl;
            poniColorText.textContent = newPoni.color;
            poniEmojiText.textContent = newPoni.emoji;
            poniDisplayDiv.style.display = 'block';


            poniHistory.unshift(newPoni);
            if (poniHistory.length > 10) {
                poniHistory.pop();
            }
            saveHistory();
            renderHistory(); // Update history list immediately

            // Clear selections for next generation
            selectedColor = null;
            selectedEmoji = null;
            document.querySelectorAll('#color-options .color-btn, #emoji-options .emoji-btn').forEach(b => b.classList.remove('selected'));
            checkSelections(); // Disable button

        } else {
            console.error("Image generation failed or returned invalid data:", result);
            alert("Sorry, couldn't generate the Poni image. Please try again.");
            poniDisplayDiv.style.display = 'none'; // Hide if failed
        }
    } catch (error) {
        console.error('Error generating Poni:', error);
        alert('An error occurred while generating the Poni. Please check the console for details.');
         poniDisplayDiv.style.display = 'none'; // Hide on error
    } finally {
        loadingDiv.style.display = 'none';
        // Button remains disabled until new selections are made
        checkSelections();
    }
}

generateBtn.addEventListener('click', generatePoni);

// --- History Management ---

function saveHistory() {
    localStorage.setItem('poniHistory', JSON.stringify(poniHistory));
}

function deletePoniFromHistory(event, id) {
    event.stopPropagation(); // Prevent the LI click handler from firing
    const poniToDelete = poniHistory.find(p => p.id === id);

    poniHistory = poniHistory.filter(poni => poni.id !== id);
    saveHistory();
    renderHistory();

     // If the deleted poni was the currently selected one for a scene, clear scene state
    if (selectedPoniForScene && selectedPoniForScene.id === id) {
        clearSceneSelection();
    }

     // If the deleted poni was the one shown in the temporary display, hide it
    if (poniImage.src === poniToDelete?.imageUrl && poniDisplayDiv.style.display !== 'none') {
        poniDisplayDiv.style.display = 'none';
        poniImage.src = "";
    }
}

function renderHistory() {
    historyList.innerHTML = ''; // Clear current list
    if (poniHistory.length === 0) {
        historyList.innerHTML = '<li>No Ponies generated yet!</li>';
        sceneCreatorDiv.style.display = 'none'; // Hide scene creator if no history
        return;
    }

    poniHistory.forEach(poni => {
        const li = document.createElement('li');
        li.dataset.poniId = poni.id; // Store ID for easy retrieval

        // Check if this poni is the currently selected one for a scene
        if (selectedPoniForScene && selectedPoniForScene.id === poni.id) {
             li.classList.add('selected-for-scene');
        }

        const img = document.createElement('img');
        img.src = poni.imageUrl;
        img.alt = `Poni (${poni.color}, ${poni.emoji})`;

        const span = document.createElement('span');
        span.textContent = `Color: ${poni.color}, Mark: ${poni.emoji}`;

        const deleteBtn = document.createElement('button');
        deleteBtn.textContent = 'X';
        deleteBtn.title = 'Delete this Poni';
        // Pass event to delete handler to stop propagation
        deleteBtn.addEventListener('click', (e) => deletePoniFromHistory(e, poni.id));

        li.appendChild(img);
        li.appendChild(span);
        li.appendChild(deleteBtn);

        // Add click listener to the LI element itself to select for scene
        li.addEventListener('click', () => selectPoniForScene(poni.id));

        historyList.appendChild(li);
    });
}

// --- Modified function to select Poni for Scene ---
function selectPoniForScene(id) {
    const poni = poniHistory.find(p => p.id === id);
    if (!poni) return;

    // If already selected, deselect (optional, maybe just re-selecting is fine)
    // if (selectedPoniForScene && selectedPoniForScene.id === id) {
    //     clearSceneSelection();
    //     return;
    // }

    selectedPoniForScene = poni;

    // Update history list visuals
    document.querySelectorAll('#history-list li').forEach(item => {
        if (item.dataset.poniId == id) { // Use == for string/number comparison tolerance
             item.classList.add('selected-for-scene');
        } else {
             item.classList.remove('selected-for-scene');
        }
    });

    // Show scene creator section
    sceneCreatorDiv.style.display = 'block';
    selectedPoniInfoSpan.textContent = `${poni.color} Poni with ${poni.emoji}`;
    sceneCreatorDiv.scrollIntoView({ behavior: 'smooth', block: 'start' });

    // Reset scene emoji selection and hide display area until a scene is chosen
    selectedSceneEmoji = null;
    document.querySelectorAll('#scene-options .option-btn').forEach(b => b.classList.remove('selected'));
    sceneDisplayArea.style.display = 'none';
    sceneDisplayArea.style.backgroundImage = 'none'; // Clear previous background
    if (currentMovablePoni) {
        currentMovablePoni.remove(); // Remove old poni from scene
        currentMovablePoni = null;
    }
     sceneLoadingDiv.style.display = 'none'; // Hide loading indicator

    // Hide the temporary poni display area if it was showing something
     poniDisplayDiv.style.display = 'none';

}

// Function to clear scene selection state
function clearSceneSelection() {
    selectedPoniForScene = null;
    selectedSceneEmoji = null;
    sceneCreatorDiv.style.display = 'none'; // Hide the whole section
    sceneDisplayArea.style.display = 'none'; // Hide display area
    sceneDisplayArea.style.backgroundImage = 'none';
    selectedPoniInfoSpan.textContent = 'None';
    if (currentMovablePoni) {
        currentMovablePoni.remove();
        currentMovablePoni = null;
    }
    // Remove visual selection from history
    document.querySelectorAll('#history-list li').forEach(item => {
        item.classList.remove('selected-for-scene');
    });
}

// --- New Scene Generation ---
async function generateScene() {
    if (!selectedPoniForScene || !selectedSceneEmoji) return;

    sceneLoadingDiv.style.display = 'block';
    sceneDisplayArea.style.display = 'none'; // Hide while loading
    if (currentMovablePoni) { // Remove previous poni if any
        currentMovablePoni.remove();
        currentMovablePoni = null;
    }
    sceneDisplayArea.style.backgroundImage = 'none'; // Clear previous background

    const sceneDescription = sceneEmojiToTextMap[selectedSceneEmoji] || 'a nice place'; // Fallback
    const prompt = `A beautiful background scene featuring ${sceneDescription}. Wide view, cartoon style, suitable for placing a small pony character onto. No characters in the background.`;

    try {
        console.log("Generating scene with prompt:", prompt);
        const result = await websim.imageGen({ prompt: prompt, aspect_ratio: "16:9" }); // Use widescreen
        console.log("Scene generation result:", result);

        if (result && result.url) {
            sceneDisplayArea.style.backgroundImage = `url('${result.url}')`;
            sceneDisplayArea.style.display = 'block'; // Show the area now

            // Add the selected Poni to the scene
            // **** Pass the Poni object, not just the URL ****
            await addPoniToScene(selectedPoniForScene);

            // Scroll to the scene
            sceneDisplayArea.scrollIntoView({ behavior: 'smooth', block: 'center' });

        } else {
            console.error("Scene generation failed or returned invalid data:", result);
            alert("Sorry, couldn't generate the scene background. Please try again.");
        }

    } catch (error) {
        console.error('Error generating Scene:', error);
        alert('An error occurred while generating the scene. Please check the console.');
    } finally {
        sceneLoadingDiv.style.display = 'none';
    }
}


// Helper function to remove white background using canvas
async function removeWhiteBackground(imageUrl) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        // IMPORTANT: Set crossOrigin to anonymous to avoid canvas taint issues when loading external images
        img.crossOrigin = "Anonymous";
        img.onload = () => {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d', { willReadFrequently: true }); // Optimization hint
            canvas.width = img.naturalWidth;
            canvas.height = img.naturalHeight;
            ctx.drawImage(img, 0, 0);

            try {
                const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
                const data = imageData.data;
                const tolerance = 30; // How close to white (255, 255, 255) a pixel needs to be

                for (let i = 0; i < data.length; i += 4) {
                    const r = data[i];
                    const g = data[i + 1];
                    const b = data[i + 2];
                    // Check if the pixel is close to white
                    if (r > 255 - tolerance && g > 255 - tolerance && b > 255 - tolerance) {
                        // Make it transparent
                        data[i + 3] = 0;
                    }
                }
                ctx.putImageData(imageData, 0, 0);
                resolve(canvas.toDataURL()); // Get image data as base64 PNG
            } catch (error) {
                 // Catch potential security errors (though crossOrigin should help)
                console.error("Canvas background removal failed:", error);
                // Fallback: return original URL if processing fails
                resolve(imageUrl);
            }
        };
        img.onerror = (error) => {
            console.error("Error loading image for background removal:", error);
            // Fallback: return original URL on load error
            resolve(imageUrl);
        };
        img.src = imageUrl;
    });
}


// --- New Poni in Scene Logic ---
// **** Modified to accept poni object and perform background removal ****
async function addPoniToScene(poniData) {
    if (currentMovablePoni) {
        currentMovablePoni.remove(); // Remove existing if any
    }

    // Process the image to remove background
    const transparentPoniUrl = await removeWhiteBackground(poniData.imageUrl);

    currentMovablePoni = document.createElement('img');
    currentMovablePoni.src = transparentPoniUrl; // Use the processed image URL
    currentMovablePoni.alt = `Movable ${poniData.color} Poni with ${poniData.emoji}`;
    currentMovablePoni.classList.add('movable-poni');

    // Initial position (e.g., center)
    currentMovablePoni.style.left = '50%';
    currentMovablePoni.style.top = '50%';

    sceneDisplayArea.appendChild(currentMovablePoni);
}

// --- New Movement Logic ---
sceneDisplayArea.addEventListener('click', (event) => {
    if (!currentMovablePoni) return; // Don't do anything if no poni is in the scene

    const rect = sceneDisplayArea.getBoundingClientRect();
    // Calculate click position relative to the sceneDisplayArea
    // clientX/Y are viewport coordinates, subtract element's top/left
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    // Convert pixel coordinates to percentage for responsiveness
    const xPercent = (x / rect.width) * 100;
    const yPercent = (y / rect.height) * 100;

    // Update poni position using percentages
    // The CSS transform: translate(-50%, -50%) handles centering the image
    currentMovablePoni.style.left = `${xPercent}%`;
    currentMovablePoni.style.top = `${yPercent}%`;
});


// --- Initial Load ---
renderHistory(); // Load history on page load
// Ensure scene creator is hidden initially if no poni is pre-selected
if (!selectedPoniForScene) {
    sceneCreatorDiv.style.display = 'none';
}

// Hide the temporary single poni display initially
poniDisplayDiv.style.display = 'none';