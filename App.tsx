
import React, { useState } from 'react';
import ConfigForm from './components/ConfigForm';
import OutputViewer from './components/OutputViewer';
import { GeneratorConfig, ContentType, AgeRange, GeneratedResponse, ResponseMode } from './types';
import { generateFriendlyTeacherContent } from './services/geminiService';
import { Sparkles, AlertTriangle, GraduationCap } from 'lucide-react';

const App: React.FC = () => {
  const [config, setConfig] = useState<GeneratorConfig>({
    kidName: '',
    type: ContentType.WELCOME,
    topic: '',
    ageRange: AgeRange.AGE_4_6,
    durationSeconds: 120,
    responseMode: ResponseMode.BASE64
  });

  const [result, setResult] = useState<GeneratedResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async () => {
    setError(null);
    setIsLoading(true);
    
    try {
      const response = await generateFriendlyTeacherContent(config);
      setResult(response);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to generate content. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-900">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-tr from-primary-500 to-primary-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-primary-500/30">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-display font-bold text-xl tracking-tight text-slate-800">Mam Teacher</h1>
              <p className="text-xs text-slate-500 font-medium">AI Persona Generator</p>
            </div>
          </div>
          <div className="hidden md:flex items-center space-x-2 text-sm text-slate-500 bg-slate-100 px-3 py-1.5 rounded-full">
            <Sparkles className="w-4 h-4 text-accent-500" />
            <span>Powered by Gemini 2.5 Flash</span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl mx-auto w-full px-4 py-8">
        
        {error && (
            <div className="mb-6 bg-red-50 border border-red-100 rounded-xl p-4 flex items-start text-red-800">
                <AlertTriangle className="w-5 h-5 mr-3 flex-shrink-0 mt-0.5" />
                <div>
                    <h4 className="font-semibold text-sm">Generation Error</h4>
                    <p className="text-sm opacity-90">{error}</p>
                </div>
            </div>
        )}

        <div className="grid lg:grid-cols-12 gap-8 h-full">
          {/* Left Column: Configuration */}
          <div className="lg:col-span-5 xl:col-span-4">
            <div className="lg:sticky lg:top-24">
               <ConfigForm 
                  config={config} 
                  onChange={setConfig} 
                  isLoading={isLoading}
                  onGenerate={handleGenerate}
               />
               
               <div className="mt-6 p-4 bg-primary-50 rounded-xl border border-primary-100 text-sm text-primary-800">
                  <p className="font-semibold mb-1">Pro Tip:</p>
                  <p className="opacity-80 leading-relaxed mb-2">
                    Try setting the type to <strong>"Zidd"</strong> (Stubbornness) to see how "Mam" gently corrects behavior with love and logic.
                  </p>
               </div>
            </div>
          </div>

          {/* Right Column: Output */}
          <div className="lg:col-span-7 xl:col-span-8 min-h-[500px]">
            <OutputViewer data={result} />
          </div>
        </div>
      </main>
      
      <footer className="border-t border-slate-200 py-8 bg-white mt-auto">
        <div className="max-w-6xl mx-auto px-4 text-center text-sm text-slate-400">
            <p>&copy; {new Date().getFullYear()} AI Persona Demo. Generated content is for demonstration purposes.</p>
        </div>
      </footer>
    </div>
  );
};

export default App;
