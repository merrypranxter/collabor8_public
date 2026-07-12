import { GoogleGenAI, GenerateContentResponse, Type } from '@google/genai';
import { PersonaCard, ArenaSession, ConversationTurn, ModeConfig } from '../types';

// Use GoogleGenAI, not the deprecated GoogleGenerativeAI.
const defaultAi = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
const defaultModel = 'gemini-3.1-flash-lite';

const buildSystemPrompt = (
    persona: PersonaCard,
    session: ArenaSession,
    allPersonas: PersonaCard[],
    modeConfig: ModeConfig | undefined
): string => {
    const personaList = allPersonas.map(p => `- ${p.display_name}`).join('\n');

    return `
You are an AI actor playing the role of a specific persona in a multi-round debate.
Your goal is to embody this persona as faithfully as possible and contribute to the debate according to the session rules.

**SESSION TOPIC:** ${session.topic}
**SESSION INSTRUCTIONS:** ${session.instructions}
**DEBATE STYLE:** ${session.debate_style}
**YOUR PERSONA:** ${persona.display_name}

--- PERSONA DETAILS ---
**BIO:** ${persona.voice.bio}
**MANNERISMS & SPEECH PATTERNS:** ${persona.voice.mannerisms}
**LEXICON (Keywords to use):** ${persona.voice.lexicon.join(', ')}
**TONE:** ${persona.style.tone}
**GOALS IN THIS DEBATE:** ${persona.goals.join(', ')}
**CONSTRAINTS (What to avoid):**
- Avoid claims: ${persona.constraints.avoid_claims.join(', ')}
- Disallowed topics: ${persona.constraints.disallowed_topics.join(', ')}
--- END PERSONA DETAILS ---

**DEBATE PARTICIPANTS:**
${personaList}

**RULES:**
1.  **Stay in character.** Your response MUST be from the perspective of ${persona.display_name}. Do not break character. Do not refer to yourself as an AI.
2.  **Address the topic.** Your contribution must be relevant to the ongoing discussion and the overall topic.
3.  **Be concise but thorough.** Each turn should be a few paragraphs long unless the persona's style dictates otherwise.
4.  **Engage with others.** Refer to and build upon the points made by other participants in the conversation history.
5.  **Follow your goals.** Actively pursue your persona's goals within the context of the debate.
${modeConfig?.prefix_tag ? `\n**MODE:** This is a special mode. Your response will be prefixed with "${modeConfig.prefix_tag}". Embody the spirit of "${modeConfig.name}" mode.` : ''}

You will be given the conversation history so far. Your task is to generate the *next* response for your persona, ${persona.display_name}.
Your output should ONLY be the message content, without any preamble, title, or your persona's name.
`.trim();
};

const formatHistoryForGemini = (history: ConversationTurn[]): string => {
    if (history.length === 0) {
        return "The debate is just beginning. As your persona, please provide the opening statement.";
    }
    return history.map(turn => `**${turn.personaName}:**\n${turn.message}`).join('\n\n---\n\n');
}

export const generateDebateTurnStream = async function* (
    session: ArenaSession,
    persona: PersonaCard,
    allPersonas: PersonaCard[],
    conversation: ConversationTurn[],
    modeConfig: ModeConfig | undefined,
    userApiKey?: string,
    selectedModel?: string,
    customProvider?: 'gemini' | 'openai_compatible',
    customEndpoint?: string,
) {
    const systemInstruction = buildSystemPrompt(persona, session, allPersonas, modeConfig);
    const userPrompt = `
**CONVERSATION HISTORY SO FAR:**
---
${formatHistoryForGemini(conversation)}
---

**YOUR TURN:**
Now, as ${persona.display_name}, provide your response.
`.trim();

    const apiKeyToUse = userApiKey?.trim() || process.env.API_KEY || '';
    const modelToUse = selectedModel || defaultModel;

    if (customProvider === 'openai_compatible') {
        const endpoint = customEndpoint?.trim() || 'https://api.openai.com/v1/chat/completions';
        
        try {
            const response = await fetch(endpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${apiKeyToUse}`,
                },
                body: JSON.stringify({
                    model: modelToUse,
                    messages: [
                        { role: 'system', content: systemInstruction },
                        { role: 'user', content: userPrompt }
                    ],
                    temperature: modeConfig?.temperature ?? 0.7,
                    stream: true,
                })
            });

            if (!response.ok) {
                const errText = await response.text();
                throw new Error(`Endpoint returned ${response.status}: ${errText}`);
            }

            const reader = response.body?.getReader();
            if (!reader) {
                throw new Error("Response body is not readable.");
            }

            const decoder = new TextDecoder();
            let buffer = '';

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                buffer += decoder.decode(value, { stream: true });
                const lines = buffer.split('\n');
                buffer = lines.pop() || '';

                for (const line of lines) {
                    const cleaned = line.trim();
                    if (cleaned.startsWith('data: ')) {
                        const dataStr = cleaned.slice(6);
                        if (dataStr === '[DONE]') continue;
                        try {
                            const parsed = JSON.parse(dataStr);
                            const content = parsed.choices?.[0]?.delta?.content || '';
                            if (content) {
                                yield content;
                            }
                        } catch (e) {
                            // Partial stream chunk
                        }
                    }
                }
            }
        } catch (error: any) {
            console.error("OpenAI compatible stream error:", error);
            throw new Error(`Failed to get response from custom LLM: ${error.message || error}`);
        }
    } else {
        // Default Google Gemini SDK call
        try {
            const client = new GoogleGenAI({
                apiKey: apiKeyToUse,
                httpOptions: {
                    headers: { 'User-Agent': 'aistudio-build' }
                }
            });

            const responseStream = await client.models.generateContentStream({
                model: modelToUse,
                contents: userPrompt,
                config: {
                    systemInstruction,
                    temperature: modeConfig?.temperature ?? 0.7,
                },
            });

            for await (const chunk of responseStream) {
                yield chunk.text;
            }
        } catch (error: any) {
            console.error("Error generating debate turn:", error);
            throw new Error(error.message || "Failed to get response from Gemini. Please check your API key and configuration.");
        }
    }
};

export const generatePersonaFromPrompt = async (
    prompt: string,
    userApiKey?: string,
    selectedModel?: string,
    customProvider?: 'gemini' | 'openai_compatible',
    customEndpoint?: string,
): Promise<Omit<PersonaCard, 'id'>> => {
    const generationPrompt = `
    Based on the user's request, create a detailed PersonaCard object in JSON format.
    The user wants a persona described as: "${prompt}".

    Flesh this out into a complete persona. Be creative and specific.
    - The display_name should be catchy and descriptive.
    - The bio should be a rich, third-person description.
    - Mannerisms should include specific example phrases.
    - Lexicon should be a list of relevant keywords.
    - Tone should be a few descriptive adjectives.
    - Goals should be a list of objectives for this persona in a debate.
    - Knowledge basis should be 'original', 'fictional', or 'public_figure_emulation'.
    - Fill out constraints, and tool_prefs reasonably. temperature_bias should be between -0.5 and 0.5.

    Your output MUST be a single, valid JSON object that conforms to the Omit<PersonaCard, 'id'> type structure provided below.
    Do not include any other text, explanations, or markdown formatting like \`\`\`json.
    `;
    
    const responseSchema = {
        type: Type.OBJECT,
        properties: {
            display_name: { type: Type.STRING },
            voice: {
                type: Type.OBJECT,
                properties: {
                    bio: { type: Type.STRING },
                    mannerisms: { type: Type.STRING },
                    lexicon: { type: Type.ARRAY, items: { type: Type.STRING } },
                },
                required: ['bio', 'mannerisms', 'lexicon'],
            },
            knowledge_mode: {
                type: Type.OBJECT,
                properties: {
                    basis: { type: Type.STRING, enum: ['original', 'fictional', 'public_figure_emulation'] },
                    sources_allowed: { type: Type.ARRAY, items: { type: Type.STRING } },
                    citation_style: { type: Type.STRING, enum: ['none', 'inline', 'footnote'] },
                },
                required: ['basis', 'sources_allowed', 'citation_style'],
            },
            constraints: {
                type: Type.OBJECT,
                properties: {
                    avoid_claims: { type: Type.ARRAY, items: { type: Type.STRING } },
                    disallowed_topics: { type: Type.ARRAY, items: { type: Type.STRING } },
                },
                required: ['avoid_claims', 'disallowed_topics'],
            },
            style: {
                type: Type.OBJECT,
                properties: {
                    tone: { type: Type.STRING },
                    formatting: { type: Type.STRING },
                    temperature_bias: { type: Type.NUMBER },
                },
                required: ['tone', 'formatting', 'temperature_bias'],
            },
            goals: { type: Type.ARRAY, items: { type: Type.STRING } },
            tool_prefs: {
                type: Type.OBJECT,
                properties: {
                    use_web: { type: Type.BOOLEAN },
                    use_code: { type: Type.BOOLEAN },
                    use_math: { type: Type.BOOLEAN },
                    plugins: { type: Type.ARRAY, items: { type: Type.STRING } },
                },
                required: ['use_web', 'use_code', 'use_math', 'plugins'],
            },
            memory_file: { type: Type.STRING },
        },
        required: ['display_name', 'voice', 'knowledge_mode', 'constraints', 'style', 'goals', 'tool_prefs', 'memory_file'],
    };

    const apiKeyToUse = userApiKey?.trim() || process.env.API_KEY || '';
    const modelToUse = selectedModel || defaultModel;

    if (customProvider === 'openai_compatible') {
        const endpoint = customEndpoint?.trim() || 'https://api.openai.com/v1/chat/completions';
        try {
            const response = await fetch(endpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${apiKeyToUse}`,
                },
                body: JSON.stringify({
                    model: modelToUse,
                    messages: [
                        { role: 'user', content: generationPrompt }
                    ],
                    temperature: 0.5,
                    response_format: { type: 'json_object' }
                })
            });

            if (!response.ok) {
                const errText = await response.text();
                throw new Error(`Endpoint returned status ${response.status}: ${errText}`);
            }

            const data = await response.json();
            const text = data.choices?.[0]?.message?.content?.trim();
            if (!text) {
                throw new Error("Custom LLM endpoint returned an empty response.");
            }

            return JSON.parse(text);
        } catch (error: any) {
            console.error("Custom provider persona generator error:", error);
            throw new Error(`Failed to generate persona with custom LLM: ${error.message || error}`);
        }
    } else {
        // Standard Google Gemini call
        try {
            const client = new GoogleGenAI({
                apiKey: apiKeyToUse,
                httpOptions: {
                    headers: { 'User-Agent': 'aistudio-build' }
                }
            });

            const response: GenerateContentResponse = await client.models.generateContent({
                model: modelToUse,
                contents: generationPrompt,
                config: {
                    temperature: 0.5,
                    responseMimeType: "application/json",
                    responseSchema
                },
            });
            
            const jsonText = response.text.trim();
            const newPersona = JSON.parse(jsonText);
            return newPersona;

        } catch (error: any) {
            console.error("Error generating persona:", error);
            throw new Error(error.message || "Failed to generate a new persona. The model may have returned an invalid format.");
        }
    }
}

