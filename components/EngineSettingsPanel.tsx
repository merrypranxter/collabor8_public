import React, { useState } from 'react';
import { ENGINE_MODELS, ModelOption } from '../constants';
import Button from './ui/Button';
import Input from './ui/Input';
import Select from './ui/Select';
import { Key, Cpu, HelpCircle, Eye, EyeOff, CheckCircle2, AlertTriangle, ShieldCheck } from 'lucide-react';

interface EngineSettingsPanelProps {
  apiKey: string;
  selectedModel: string;
  customProvider: 'gemini' | 'openai_compatible';
  customEndpoint: string;
  onSave: (key: string, model: string, provider: 'gemini' | 'openai_compatible', endpoint: string) => void;
  isDisabled: boolean;
}

const EngineSettingsPanel: React.FC<EngineSettingsPanelProps> = ({
  apiKey,
  selectedModel,
  customProvider,
  customEndpoint,
  onSave,
  isDisabled,
}) => {
  const [localKey, setLocalKey] = useState(apiKey);
  const [localModel, setLocalModel] = useState(selectedModel);
  const [localProvider, setLocalProvider] = useState<'gemini' | 'openai_compatible'>(customProvider);
  const [localEndpoint, setLocalEndpoint] = useState(customEndpoint);
  const [showKey, setShowKey] = useState(false);
  
  const [testStatus, setTestStatus] = useState<'idle' | 'testing' | 'success' | 'failed'>('idle');
  const [testError, setTestError] = useState<string | null>(null);

  const handleSave = () => {
    onSave(localKey.trim(), localModel, localProvider, localEndpoint.trim());
    setTestStatus('idle');
  };

  const testConnection = async () => {
    setTestStatus('testing');
    setTestError(null);

    const testKey = localKey.trim();
    
    if (localProvider === 'gemini') {
      try {
        // Simple client-side check if a key is passed
        if (!testKey && !process.env.GEMINI_API_KEY) {
          throw new Error("No Gemini API key specified.");
        }
        
        // Dynamic load to test connection using official SDK
        const { GoogleGenAI } = await import('@google/genai');
        const ai = new GoogleGenAI({
          apiKey: testKey || process.env.GEMINI_API_KEY || '',
          httpOptions: {
            headers: { 'User-Agent': 'aistudio-build' }
          }
        });
        
        const response = await ai.models.generateContent({
          model: localModel === 'gemini-3.1-pro-preview' ? 'gemini-3.1-pro-preview' : 'gemini-3.1-flash-lite',
          contents: 'Say "Ok"',
        });

        if (response && response.text) {
          setTestStatus('success');
        } else {
          throw new Error("Empty response from Gemini.");
        }
      } catch (err: any) {
        console.error("Test connection failed:", err);
        setTestStatus('failed');
        setTestError(err.message || "Failed to contact Gemini. Check your API key.");
      }
    } else {
      // OpenAI Compatible provider testing
      try {
        const endpoint = localEndpoint.trim() || 'https://api.openai.com/v1/chat/completions';
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${testKey}`,
          },
          body: JSON.stringify({
            model: localModel,
            messages: [{ role: 'user', content: 'Say "Ok"' }],
            max_tokens: 5,
          }),
        });

        if (!response.ok) {
          const errText = await response.text();
          throw new Error(`Endpoint returned status ${response.status}: ${errText}`);
        }
        
        const data = await response.json();
        if (data?.choices?.[0]?.message?.content) {
          setTestStatus('success');
        } else {
          throw new Error("No text content returned from the custom endpoint.");
        }
      } catch (err: any) {
        console.error("Custom endpoint connection failed:", err);
        setTestStatus('failed');
        setTestError(err.message || "Failed to contact the API endpoint. Check the URL and token.");
      }
    }
  };

  const isChanged = 
    localKey.trim() !== apiKey ||
    localModel !== selectedModel ||
    localProvider !== customProvider ||
    localEndpoint.trim() !== customEndpoint;

  return (
    <fieldset disabled={isDisabled} className="h-full flex flex-col disabled:opacity-50 transition-all duration-300">
      <div className="p-5 space-y-5 overflow-y-auto flex-grow">
        
        {/* Main Badge / Description */}
        <div className="p-4 bg-brand-surface/40 border border-brand-border/60 rounded-xl space-y-2">
          <div className="flex items-center space-x-2 text-brand-secondary">
            <ShieldCheck className="w-5 h-5 text-brand-primary" />
            <span className="text-xs font-bold uppercase tracking-wider font-mono">Personal Keys & Brains</span>
          </div>
          <p className="text-[11px] text-brand-text-dark leading-relaxed">
            Collabor8 AI is public-facing. By default, it runs on a <strong className="text-brand-primary">Free Default Tier</strong>. To unlock advanced reasoning, deeper persona emulation, and avoid system-wide quota limits, plug in your own API credentials!
          </p>
        </div>

        {/* Provider Toggle */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-brand-text-dark mb-1.5 font-mono">
            Provider Type
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => {
                setLocalProvider('gemini');
                setLocalModel('gemini-3.1-flash-lite');
              }}
              className={`px-3 py-2 rounded-xl text-xs font-bold transition-all duration-300 border ${
                localProvider === 'gemini'
                  ? 'border-brand-primary bg-brand-primary/10 text-white shadow-sm shadow-brand-primary/10'
                  : 'border-brand-border bg-brand-surface/20 text-brand-text-dark hover:text-white'
              }`}
            >
              Google Gemini
            </button>
            <button
              onClick={() => {
                setLocalProvider('openai_compatible');
                setLocalModel('huggingface-or-custom-model');
              }}
              className={`px-3 py-2 rounded-xl text-xs font-bold transition-all duration-300 border ${
                localProvider === 'openai_compatible'
                  ? 'border-brand-primary bg-brand-primary/10 text-white shadow-sm shadow-brand-primary/10'
                  : 'border-brand-border bg-brand-surface/20 text-brand-text-dark hover:text-white'
              }`}
            >
              Custom / Hugging Face
            </button>
          </div>
        </div>

        {/* API Key Box */}
        <div>
          <div className="flex justify-between items-center mb-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-brand-text-dark font-mono">
              {localProvider === 'gemini' ? 'Gemini API Key' : 'API Token / Bearer Key'}
            </label>
            <button 
              onClick={() => setShowKey(!showKey)}
              className="text-brand-text-dark hover:text-white flex items-center space-x-1 text-[10px] font-mono transition-colors"
            >
              {showKey ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
              <span>{showKey ? "Hide" : "Show"}</span>
            </button>
          </div>
          <Input
            type={showKey ? "text" : "password"}
            value={localKey}
            onChange={e => setLocalKey(e.target.value)}
            placeholder={
              localProvider === 'gemini' 
                ? "AIzaSy... (leave blank to use system free tier)" 
                : "Enter your Bearer Token / API key"
            }
          />
          {localProvider === 'gemini' && !localKey && (
            <p className="text-[10px] text-brand-text-dark/85 mt-1 font-mono italic">
              * Blank key defaults to the app\'s shared free model.
            </p>
          )}
        </div>

        {/* Custom Endpoint (OpenAI format) */}
        {localProvider === 'openai_compatible' && (
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-brand-text-dark mb-1.5 font-mono">
              Base URL / Endpoint
            </label>
            <Input
              value={localEndpoint}
              onChange={e => setLocalEndpoint(e.target.value)}
              placeholder="https://api.openai.com/v1/chat/completions"
            />
            <p className="text-[10px] text-brand-text-dark/85 mt-1 font-mono">
              Compatible with OpenRouter, Hugging Face, GitHub Models, or any OpenAI proxy.
            </p>
          </div>
        )}

        {/* Model Selection */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-brand-text-dark mb-1.5 font-mono">
            Selected Brain (Model)
          </label>
          {localProvider === 'gemini' ? (
            <Select
              value={localModel}
              onChange={e => setLocalModel(e.target.value)}
            >
              {ENGINE_MODELS.map(model => (
                <option key={model.id} value={model.id}>
                  {model.name}
                </option>
              ))}
            </Select>
          ) : (
            <Input
              value={localModel}
              onChange={e => setLocalModel(e.target.value)}
              placeholder="e.g. meta-llama/Llama-3-8B-Instruct"
            />
          )}

          {/* Model Description Box */}
          {localProvider === 'gemini' && (
            <div className="text-[11px] text-brand-text-dark mt-2.5 p-3 bg-brand-bg/60 border border-brand-border/40 rounded-xl leading-relaxed">
              {ENGINE_MODELS.find(m => m.id === localModel)?.description}
            </div>
          )}
        </div>

        {/* Test Connection / Status Area */}
        <div className="pt-2">
          <Button 
            variant="secondary" 
            onClick={testConnection} 
            disabled={localProvider === 'openai_compatible' && !localKey.trim()} 
            className="w-full text-xs py-2 h-9 border border-brand-border/60 bg-brand-surface/40 hover:bg-brand-surface font-mono"
          >
            {testStatus === 'testing' ? 'Dialing LLM Engine...' : '⚡ Test Connection'}
          </Button>

          {testStatus === 'success' && (
            <div className="flex items-start space-x-2 p-3 bg-emerald-950/20 border border-emerald-500/30 rounded-xl text-xs text-emerald-300 mt-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
              <span>Connection active! The model responded correctly to test handshake.</span>
            </div>
          )}

          {testStatus === 'failed' && (
            <div className="flex items-start space-x-2 p-3 bg-red-950/20 border border-red-500/30 rounded-xl text-xs text-red-300 mt-2.5">
              <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
              <div className="space-y-1">
                <span className="font-bold">Handshake failed:</span>
                <p className="leading-relaxed opacity-90">{testError}</p>
              </div>
            </div>
          )}
        </div>

      </div>

      {/* Save Settings */}
      <div className="p-4 mt-auto border-t border-brand-border/60 bg-brand-surface/30 flex items-center justify-between">
        <span className="text-[10px] font-mono text-brand-text-dark">
          {isChanged ? '● Settings modified' : 'Settings synced'}
        </span>
        <Button 
          onClick={handleSave} 
          disabled={!isChanged} 
          className="px-5 py-2 text-xs font-bold"
        >
          Save Changes
        </Button>
      </div>
    </fieldset>
  );
};

export default EngineSettingsPanel;
