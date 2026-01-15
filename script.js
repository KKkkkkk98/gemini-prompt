document.addEventListener('DOMContentLoaded', () => {
    // Elements
    const subjectInput = document.getElementById('subject');
    const styleInput = document.getElementById('style');
    const lightingInput = document.getElementById('lighting');
    const cameraInput = document.getElementById('camera');
    const arInput = document.getElementById('ar');
    const generateBtn = document.getElementById('generateBtn');
    const outputArea = document.getElementById('output');
    const copyBtn = document.getElementById('copyBtn');
    const apiKeyInput = document.getElementById('apiKey');
    const useAICheckbox = document.getElementById('useAI');
    const useAILabel = document.getElementById('useAILabel');

    // State
    let isGenerating = false;

    // Load API Key from localStorage
    const savedKey = localStorage.getItem('gemini_api_key');
    if (savedKey) {
        apiKeyInput.value = savedKey;
        enableAICheckbox();
    }

    // Event Listeners
    apiKeyInput.addEventListener('input', (e) => {
        const key = e.target.value.trim();
        if (key) {
            localStorage.setItem('gemini_api_key', key);
            enableAICheckbox();
        } else {
            localStorage.removeItem('gemini_api_key');
            disableAICheckbox();
        }
    });

    generateBtn.addEventListener('click', handleGenerate);
    
    copyBtn.addEventListener('click', () => {
        if (!outputArea.value) return;
        navigator.clipboard.writeText(outputArea.value);
        
        // Visual feedback
        const originalHTML = copyBtn.innerHTML;
        copyBtn.innerHTML = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"></polyline></svg>`;
        setTimeout(() => copyBtn.innerHTML = originalHTML, 2000);
    });

    function enableAICheckbox() {
        useAICheckbox.disabled = false;
        useAILabel.style.opacity = '1';
    }

    function disableAICheckbox() {
        useAICheckbox.checked = false;
        useAICheckbox.disabled = true;
        useAILabel.style.opacity = '0.5';
    }

    async function handleGenerate() {
        if (isGenerating) return;
        
        const subject = subjectInput.value.trim();
        if (!subject) {
            alert('请先输入主题！(Please enter a subject)');
            return;
        }

        isGenerating = true;
        generateBtn.disabled = true;
        generateBtn.textContent = '生成中... (Generating)';

        try {
            if (useAICheckbox.checked && apiKeyInput.value) {
                await generateWithAI(subject);
            } else {
                generateWithTemplate(subject);
            }
        } catch (error) {
            console.error(error);
            alert('生成过程中发生错误。');
        } finally {
            isGenerating = false;
            generateBtn.disabled = false;
            generateBtn.textContent = '✨ 生成魔法提示词';
        }
    }

    function generateWithTemplate(subject) {
        // Collect selected options
        const parts = [
            subject,
            styleInput.value,
            lightingInput.value,
            cameraInput.value,
            "high quality, masterpiece, ultra-detailed" // Always add quality boosters
        ];

        // Filter out empty strings
        let finalPrompt = parts.filter(p => p).join(', ');
        
        // Add AR at the end
        if (arInput.value) {
            finalPrompt += ` ${arInput.value}`;
        }

        outputArea.value = finalPrompt;
    }

    async function generateWithAI(subject) {
        const key = apiKeyInput.value;
        const style = styleInput.options[styleInput.selectedIndex].text;
        const lighting = lightingInput.options[lightingInput.selectedIndex].text;
        
        // Simple Gemini API call
        const prompt = `You are a professional prompt engineer for AI image generators (like Midjourney, Imagen or Stable Diffusion). 
        The user will provide a main idea, likely in CHINESE.
        
        Your task:
        1. Translate the main idea to English (if it's not already).
        2. Create a detailed, creative, and highly visual prompt based on it.
        
        User Input: "${subject}"
        
        Constraints:
        - Art Style: ${style.includes('Default') ? 'Choose a fitting style' : style}
        - Lighting: ${lighting.includes('Default') ? 'Choose cinematic lighting' : lighting}
        - Format: Return ONLY the raw English prompt text. No explanations.
        - Tone: Descriptive, evocative, high quality.
        - Length: medium to long paragraph.
        `;

        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${key}`;
        
        try {
            const response = await fetch(url, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    contents: [{
                        parts: [{
                            text: prompt
                        }]
                    }]
                })
            });

            if (!response.ok) {
                throw new Error(`API Error: ${response.status}`);
            }

            const data = await response.json();
            let aiText = data.candidates?.[0]?.content?.parts?.[0]?.text || "No text generated.";
            
            // Clean up if there are any markdown quotes
            aiText = aiText.replace(/^"|"$/g, '');

             // Add AR at the end if selected
            if (arInput.value) {
                aiText += ` ${arInput.value}`;
            }

            outputArea.value = aiText;

        } catch (err) {
            console.error(err);
            outputArea.value = "连接 Gemini API 出错。正在切换回模板模式...\n(API Error, falling back to template mode...)\n\n";
            generateWithTemplate(subject); // Fallback
        }
    }
});
