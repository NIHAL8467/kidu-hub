
import React from 'react';
import { GeneratorConfig, ContentType, AgeRange, ResponseMode } from '../types';
import { Settings, User, BookOpen, Clock, MonitorPlay } from 'lucide-react';

interface Props {
  config: GeneratorConfig;
  onChange: (newConfig: GeneratorConfig) => void;
  isLoading: boolean;
  onGenerate: () => void;
}

const ConfigForm: React.FC<Props> = ({ config, onChange, isLoading, onGenerate }) => {
  
  const handleChange = (field: keyof GeneratorConfig, value: any) => {
    onChange({ ...config, [field]: value });
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 space-y-6">
      <div className="flex items-center space-x-2 border-b border-slate-100 pb-4">
        <Settings className="w-5 h-5 text-primary-600" />
        <h2 className="text-xl font-display font-semibold text-slate-800">Configuration</h2>
      </div>

      {/* Kid Name */}
      <div className="space-y-2">
        <label className="flex items-center text-sm font-medium text-slate-700">
          <User className="w-4 h-4 mr-2 text-slate-400" />
          Kid's Name
        </label>
        <input
          type="text"
          value={config.kidName}
          onChange={(e) => handleChange('kidName', e.target.value)}
          placeholder="e.g. Shaurya"
          className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-200 transition-all outline-none"
        />
      </div>

      {/* Type */}
      <div className="space-y-2">
        <label className="flex items-center text-sm font-medium text-slate-700">
          <BookOpen className="w-4 h-4 mr-2 text-slate-400" />
          Content Type
        </label>
        <div className="grid grid-cols-3 gap-2">
          {Object.values(ContentType).map((type) => (
            <button
              key={type}
              onClick={() => handleChange('type', type)}
              className={`px-3 py-2 text-sm rounded-lg capitalize border transition-all ${
                config.type === type
                  ? 'bg-primary-50 border-primary-500 text-primary-700 font-medium'
                  : 'bg-white border-slate-200 text-slate-600 hover:border-primary-300'
              }`}
            >
              {type}
            </button>
          ))}
        </div>
      </div>

      {/* Topic */}
      <div className="space-y-2">
        <label className="text-sm font-medium text-slate-700">Topic</label>
        <input
          type="text"
          value={config.topic}
          onChange={(e) => handleChange('topic', e.target.value)}
          placeholder="e.g. Solar System, Sharing Toys"
          className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-200 transition-all outline-none"
        />
      </div>

      {/* Age & Duration Row */}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-700">Age Range</label>
          <select
            value={config.ageRange}
            onChange={(e) => handleChange('ageRange', e.target.value)}
            className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:border-primary-500 outline-none bg-white"
          >
            {Object.values(AgeRange).map((age) => (
              <option key={age} value={age}>{age} Years</option>
            ))}
          </select>
        </div>
        
        <div className="space-y-2">
          <label className="flex items-center text-sm font-medium text-slate-700">
            <Clock className="w-4 h-4 mr-2 text-slate-400" />
            Duration (s)
          </label>
          <input
            type="number"
            min="30"
            max="600"
            value={config.durationSeconds}
            onChange={(e) => handleChange('durationSeconds', parseInt(e.target.value) || 60)}
            className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:border-primary-500 outline-none"
          />
        </div>
      </div>

      {/* Response Mode */}
      <div className="space-y-2">
        <label className="flex items-center text-sm font-medium text-slate-700">
          <MonitorPlay className="w-4 h-4 mr-2 text-slate-400" />
          Response Mode
        </label>
        <select
            value={config.responseMode}
            onChange={(e) => handleChange('responseMode', e.target.value)}
            className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:border-primary-500 outline-none bg-white"
          >
            <option value={ResponseMode.BASE64}>Base64 (Direct)</option>
            <option value={ResponseMode.URL}>URL (Simulated)</option>
          </select>
      </div>

      {/* Generate Button */}
      <button
        onClick={onGenerate}
        disabled={isLoading || !config.kidName || !config.topic}
        className={`w-full py-3 rounded-xl font-semibold text-white shadow-lg shadow-accent-500/20 transition-all transform active:scale-95 ${
          isLoading || !config.kidName || !config.topic
            ? 'bg-slate-300 cursor-not-allowed shadow-none'
            : 'bg-gradient-to-r from-accent-500 to-accent-600 hover:to-accent-500'
        }`}
      >
        {isLoading ? (
          <span className="flex items-center justify-center">
            <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            Creating Magic...
          </span>
        ) : (
          'Generate Audio Lesson'
        )}
      </button>
    </div>
  );
};

export default ConfigForm;
