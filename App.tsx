import React, { useState, useCallback } from 'react';
import { ArenaSession, PersonaCard, ConversationTurn } from './types';
import { INITIAL_PERSONAS, DEBATE_STYLES, OUTPUT_MODES, MODES } from './constants';
import { generateDebateTurnStream } from './services/geminiService';

import PersonaPanel from './components/PersonaPanel';
import SessionConfigPanel from './components/SessionConfigPanel';
import ConversationPanel from './components/ConversationPanel';
import PersonaBuilder from './components/PersonaBuilder';
import PersonaCreationChoiceModal from './components/PersonaCreationChoiceModal';
import PersonaGeneratorModal from './components/PersonaGeneratorModal';
import EngineSettingsPanel from './components/EngineSettingsPanel';
import { Sparkles, SlidersHorizontal, Users, Cpu } from 'lucide-react';

type ActiveTab = 'config' | 'personas' | 'engine';

const App: React.FC = () => {
    // State for personas, including user-created ones
    const [personas, setPersonas] = useState<PersonaCard[]>(INITIAL_PERSONAS);
    
    // State for the session configuration form
    const [sessionConfig, setSessionConfig] = useState<ArenaSession>({
        topic: 'Should humanity prioritize colonizing Mars or solving Earth\'s problems?',
        instructions: 'Focus on the ethical, economic, and technological implications. Each persona should argue from their core principles.',
        personas: [INITIAL_PERSONAS[0].id, INITIAL_PERSONAS[2].id],
        debate_style: 'Socratic Drill',
        rounds: 4,
        output_mode: 'consensus_report',
        mode: 'Normal',
    });

    // State for the live conversation
    const [conversation, setConversation] = useState<ConversationTurn[]>([]);
    const [currentTurn, setCurrentTurn] = useState<ConversationTurn | null>(null);
    
    // Application view state ('configuring', 'running', 'finished')
    const [appState, setAppState] = useState<'configuring' | 'running' | 'finished'>('configuring');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [stopSignal, setStopSignal] = useState(false);

    // State to manage which modal is open
    const [modalState, setModalState] = useState<'closed' | 'choice' | 'manual' | 'generate'>('closed');
    const [editingPersona, setEditingPersona] = useState<PersonaCard | null>(null);
    const [activeTab, setActiveTab] = useState<ActiveTab>('config');

    // Engine settings state persisted to local storage
    const [userApiKey, setUserApiKey] = useState(() => localStorage.getItem('collabor8_api_key') || '');
    const [selectedModel, setSelectedModel] = useState(() => localStorage.getItem('collabor8_model') || 'gemini-3.1-flash-lite');
    const [customProvider, setCustomProvider] = useState<'gemini' | 'openai_compatible'>(() => (localStorage.getItem('collabor8_provider') as any) || 'gemini');
    const [customEndpoint, setCustomEndpoint] = useState(() => localStorage.getItem('collabor8_endpoint') || 'https://api.openai.com/v1/chat/completions');

    const handleSaveEngineSettings = (settings: {
        apiKey: string;
        model: string;
        provider: 'gemini' | 'openai_compatible';
        customEndpoint: string;
    }) => {
        setUserApiKey(settings.apiKey);
        setSelectedModel(settings.model);
        setCustomProvider(settings.provider);
        setCustomEndpoint(settings.customEndpoint);
        localStorage.setItem('collabor8_api_key', settings.apiKey);
        localStorage.setItem('collabor8_model', settings.model);
        localStorage.setItem('collabor8_provider', settings.provider);
        localStorage.setItem('collabor8_endpoint', settings.customEndpoint);
    };

    // Derived state to get the config for the current mode (Normal, Unhinged, etc.)
    const currentModeConfig = MODES.find(m => m.name === sessionConfig.mode);

    const runSession = useCallback(async () => {
        if (sessionConfig.personas.length < 1) {
            setError("Please select at least one persona to start the session.");
            return;
        }

        setAppState('running');
        setIsLoading(true);
        setError(null);
        setConversation([]);
        setStopSignal(false);

        let tempConversation: ConversationTurn[] = [];

        for (let i = 0; i < sessionConfig.rounds * sessionConfig.personas.length; i++) {
            if (stopSignal) {
                console.log("Session stopped by user.");
                break;
            }

            const personaId = sessionConfig.personas[i % sessionConfig.personas.length];
            const persona = personas.find(p => p.id === personaId);

            if (!persona) continue;
            
            const currentPersonaTurn: ConversationTurn = {
                personaId: persona.id,
                personaName: persona.display_name,
                message: '',
            };
            setCurrentTurn(currentPersonaTurn);

            try {
                const stream = generateDebateTurnStream(
                    sessionConfig,
                    persona,
                    personas.filter(p => sessionConfig.personas.includes(p.id)),
                    tempConversation,
                    currentModeConfig,
                    userApiKey,
                    selectedModel,
                    customProvider,
                    customEndpoint
                );
                
                let fullMessage = '';
                for await (const chunk of stream) {
                    if (stopSignal) break;
                    fullMessage += chunk;
                    setCurrentTurn({ ...currentPersonaTurn, message: fullMessage });
                }

                if (stopSignal) break;

                const finalTurn = { ...currentPersonaTurn, message: fullMessage };
                tempConversation = [...tempConversation, finalTurn];
                setConversation(tempConversation);

            } catch (err: any) {
                setError(err.message || "An error occurred during the debate.");
                break;
            } finally {
                setCurrentTurn(null);
            }
        }

        setIsLoading(false);
        setAppState('finished');

    }, [sessionConfig, personas, currentModeConfig, stopSignal, userApiKey, selectedModel, customProvider, customEndpoint]);


    // Event Handlers
    const handleStartSession = () => {
        runSession();
    };

    const handleEndSession = () => {
        setStopSignal(true);
        setIsLoading(false);
        setAppState('finished');
        setCurrentTurn(null);
    };

    const handleReturnToConfig = () => {
        setConversation([]);
        setError(null);
        setAppState('configuring');
    };

    // Persona CRUD Handlers
    const handleAddPersona = () => {
        setEditingPersona(null);
        setModalState('choice');
    };
    
    const handleEditPersona = (persona: PersonaCard) => {
        setEditingPersona(persona);
        setModalState('manual');
    };

    const handleDeletePersona = (personaId: string) => {
        if (window.confirm("Are you sure you want to delete this persona?")) {
            setPersonas(personas.filter(p => p.id !== personaId));
            setSessionConfig(prev => ({
                ...prev,
                personas: prev.personas.filter(id => id !== personaId)
            }));
        }
    };

    const handleSavePersona = (personaData: PersonaCard | Omit<PersonaCard, 'id'>) => {
        if ('id' in personaData && personaData.id) {
            setPersonas(personas.map(p => p.id === personaData.id ? personaData : p));
        } else {
            const newPersona: PersonaCard = {
                ...personaData,
                id: `${personaData.display_name.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}`
            };
            setPersonas([...personas, newPersona]);
        }
        setModalState('closed');
        setEditingPersona(null);
    };

    const isSessionActive = appState !== 'configuring';

    const TabButton: React.FC<{tabName: ActiveTab, currentTab: ActiveTab, onClick: () => void, icon: React.ReactNode, children: React.ReactNode}> = ({ tabName, currentTab, onClick, icon, children }) => {
        const isActive = currentTab === tabName;
        return (
            <button
                onClick={onClick}
                className={`relative py-4 text-[10px] sm:text-xs font-bold uppercase tracking-wider font-mono flex items-center justify-center space-x-1.5 transition-all duration-300 w-1/3 ${
                    isActive
                    ? 'text-white'
                    : 'text-brand-text-dark hover:text-white'
                }`}
            >
                {icon}
                <span>{children}</span>
                {isActive && (
                    <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-brand-primary to-brand-secondary shadow-[0_1px_8px_rgba(99,102,241,0.5)]"></span>
                )}
            </button>
        );
    };

    return (
        <div className="bg-gradient-to-b from-brand-bg-start to-brand-bg min-h-screen font-sans text-brand-text-light flex flex-col">
            <header className="flex items-center justify-between px-6 py-4 border-b border-brand-border/60 flex-shrink-0 bg-brand-surface/75 backdrop-blur-md shadow-lg">
                <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-primary to-brand-secondary flex items-center justify-center shadow-glow">
                        <Sparkles className="w-5 h-5 text-white" />
                    </div>
                    <div>
                        <h1 className="text-xl font-black text-white tracking-wider bg-clip-text bg-gradient-to-r from-white to-brand-text-dark">Collabor8 AI</h1>
                        <p className="text-[10px] font-mono text-brand-text-dark uppercase tracking-widest mt-0.5">Generative Mind Gym</p>
                    </div>
                </div>
                <div className="flex items-center space-x-3">
                    <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-brand-surface border border-brand-border text-brand-text-light">
                        <span className={`w-1.5 h-1.5 mr-1.5 rounded-full ${userApiKey ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500 animate-pulse'}`}></span>
                        {userApiKey ? `Engine: ${selectedModel}` : 'Engine: Free Default'}
                    </span>
                </div>
            </header>

            <main className="flex-grow max-w-7xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 p-4 md:p-6 overflow-hidden">
                {/* Left Panel: Main Content (Conversation) */}
                <div className="lg:col-span-7 xl:col-span-8 overflow-hidden flex flex-col h-[78vh] lg:h-[82vh]">
                   <ConversationPanel
                        session={sessionConfig}
                        conversation={currentTurn ? [...conversation, currentTurn] : conversation}
                        personas={personas}
                        isLoading={isLoading}
                        error={error}
                        isSessionActive={isSessionActive}
                        onEndSession={handleEndSession}
                        onReturnToConfig={handleReturnToConfig}
                        userApiKey={userApiKey}
                        selectedModel={selectedModel}
                        customProvider={customProvider}
                    />
                </div>

                {/* Right Panel: Tabbed Config and Personas */}
                <div className="lg:col-span-5 xl:col-span-4 bg-brand-surface border border-brand-border rounded-xl overflow-hidden flex flex-col h-[78vh] lg:h-[82vh] shadow-xl">
                    <div className="flex border-b border-brand-border flex-shrink-0 bg-brand-surface/30">
                        <TabButton tabName="config" currentTab={activeTab} onClick={() => setActiveTab('config')} icon={<SlidersHorizontal className="w-3.5 h-3.5" />}>
                            Controls
                        </TabButton>
                        <TabButton tabName="personas" currentTab={activeTab} onClick={() => setActiveTab('personas')} icon={<Users className="w-3.5 h-3.5" />}>
                            Cast Profiles
                        </TabButton>
                        <TabButton tabName="engine" currentTab={activeTab} onClick={() => setActiveTab('engine')} icon={<Cpu className="w-3.5 h-3.5" />}>
                            AI Engine
                        </TabButton>
                    </div>
                    <div className="flex-grow overflow-hidden bg-brand-surface/20">
                        {activeTab === 'config' && (
                            <SessionConfigPanel
                                config={sessionConfig}
                                setConfig={setSessionConfig}
                                personas={personas}
                                isLoading={isLoading}
                                onStart={handleStartSession}
                                debateStyles={DEBATE_STYLES}
                                outputModes={OUTPUT_MODES}
                                modes={MODES}
                                isDisabled={isSessionActive}
                            />
                        )}
                        {activeTab === 'personas' && (
                            <PersonaPanel
                                personas={personas}
                                onAdd={handleAddPersona}
                                onEdit={handleEditPersona}
                                onDelete={handleDeletePersona}
                                isDisabled={isSessionActive}
                            />
                        )}
                        {activeTab === 'engine' && (
                            <EngineSettingsPanel
                                apiKey={userApiKey}
                                model={selectedModel}
                                provider={customProvider}
                                customEndpoint={customEndpoint}
                                onSave={handleSaveEngineSettings}
                                isDisabled={isSessionActive}
                            />
                        )}
                    </div>
                </div>
            </main>

            {/* Modals for Persona Creation/Editing */}
            {modalState === 'choice' && (
                <PersonaCreationChoiceModal
                    onClose={() => setModalState('closed')}
                    onChooseManual={() => setModalState('manual')}
                    onChooseGenerate={() => setModalState('generate')}
                />
            )}

            {modalState === 'manual' && (
                <PersonaBuilder
                    persona={editingPersona}
                    onSave={handleSavePersona}
                    onClose={() => { setModalState('closed'); setEditingPersona(null); }}
                />
            )}
            
            {modalState === 'generate' && (
                <PersonaGeneratorModal
                    onSave={handleSavePersona}
                    onClose={() => setModalState('closed')}
                    userApiKey={userApiKey}
                    selectedModel={selectedModel}
                    customProvider={customProvider}
                    customEndpoint={customEndpoint}
                />
            )}
        </div>
    );
};

export default App;
