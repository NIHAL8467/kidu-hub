
import React, { useState, useRef, useEffect } from 'react';
import { GeneratedResponse } from '../types';
import { Code, Play, Pause, Download, CheckCircle, Music, Image as ImageIcon, Video, Loader2 } from 'lucide-react';

interface Props {
  data: GeneratedResponse | null;
}

const OutputViewer: React.FC<Props> = ({ data }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeTab, setActiveTab] = useState<'preview' | 'json'>('preview');
  const [isRendering, setIsRendering] = useState(false);
  const [renderProgress, setRenderProgress] = useState(0);
  
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Reset state when new data arrives
  useEffect(() => {
    setIsPlaying(false);
    setIsRendering(false);
    setRenderProgress(0);
    if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
    }
  }, [data]);

  const handlePlayPause = () => {
    if (!audioRef.current) return;
    
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
    setIsPlaying(!isPlaying);
  };

  const handleAudioEnded = () => {
    setIsPlaying(false);
  };

  const handleDownloadAudio = () => {
    if (!data?.blobUrl) return;
    const a = document.createElement('a');
    a.href = data.blobUrl;
    a.download = `${data.metadata.title.replace(/\s+/g, '_')}.wav`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleDownloadVideo = async () => {
    if (!data?.blobUrl || !data.image_url) return;

    setIsRendering(true);
    setRenderProgress(0);

    try {
      // 1. Setup Audio
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const response = await fetch(data.blobUrl);
      const arrayBuffer = await response.arrayBuffer();
      const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
      
      const dest = audioCtx.createMediaStreamDestination();
      const source = audioCtx.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(dest);
      // Also connect to destination to hear it while rendering? Optional. Let's keep silent for render.
      // source.connect(audioCtx.destination); 

      // 2. Setup Canvas & Image
      const canvas = document.createElement('canvas');
      canvas.width = 1280;
      canvas.height = 720;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error("No canvas context");

      const img = new Image();
      img.crossOrigin = "anonymous";
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
        img.src = data.image_url!;
      });

      // 3. Setup Recorder
      const canvasStream = canvas.captureStream(30); // 30 FPS
      const combinedStream = new MediaStream([
        ...canvasStream.getVideoTracks(),
        ...dest.stream.getAudioTracks()
      ]);

      const recorder = new MediaRecorder(combinedStream, {
        mimeType: 'video/webm;codecs=vp9'
      });

      const chunks: Blob[] = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${data.metadata.title.replace(/\s+/g, '_')}.webm`;
        document.body.appendChild(a);
        a.click();
        
        // Cleanup
        setTimeout(() => URL.revokeObjectURL(url), 100);
        setIsRendering(false);
        setRenderProgress(0);
        audioCtx.close();
      };

      // 4. Start Rendering Loop
      recorder.start();
      source.start(0);
      const startTime = audioCtx.currentTime;
      const duration = audioBuffer.duration;

      const renderLoop = () => {
        if (!isRendering) return; // Safety check

        const elapsed = audioCtx.currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        setRenderProgress(Math.round(progress * 100));

        if (elapsed >= duration) {
           recorder.stop();
           source.stop();
           return;
        }

        // Draw Image with Ken Burns (Zoom)
        // Scale 1.0 -> 1.15
        const scale = 1.0 + (progress * 0.15);
        const w = canvas.width * scale;
        const h = canvas.height * scale;
        const x = (canvas.width - w) / 2;
        const y = (canvas.height - h) / 2;

        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, x, y, w, h);

        requestAnimationFrame(renderLoop);
      };

      renderLoop();

    } catch (e) {
      console.error("Video export failed", e);
      setIsRendering(false);
      alert("Failed to export video. Please try downloading audio instead.");
    }
  };

  if (!data) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-slate-400 p-12 bg-slate-50/50 rounded-2xl border-2 border-dashed border-slate-200">
        <div className="w-16 h-16 mb-4 rounded-full bg-slate-100 flex items-center justify-center">
            <Code className="w-8 h-8 text-slate-300" />
        </div>
        <p className="font-medium">Ready to Generate</p>
        <p className="text-sm mt-1">Configure the settings and click generate to see the magic.</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden flex flex-col h-full relative">
      
      {/* Rendering Overlay */}
      {isRendering && (
        <div className="absolute inset-0 z-50 bg-white/90 backdrop-blur-sm flex flex-col items-center justify-center">
            <Loader2 className="w-10 h-10 text-primary-600 animate-spin mb-4" />
            <h3 className="text-lg font-bold text-slate-800">Rendering Video...</h3>
            <p className="text-slate-500 text-sm mb-4">Please wait while we synthesize your video</p>
            <div className="w-64 h-2 bg-slate-200 rounded-full overflow-hidden">
                <div 
                    className="h-full bg-primary-600 transition-all duration-300"
                    style={{ width: `${renderProgress}%` }}
                />
            </div>
            <p className="text-xs text-slate-400 mt-2">{renderProgress}% Complete</p>
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-slate-100 relative">
        <button
          onClick={() => setActiveTab('preview')}
          className={`flex-1 py-3 text-sm font-medium transition-colors duration-300 z-10 ${
            activeTab === 'preview' ? 'text-primary-600' : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          Preview Content
        </button>
        <button
          onClick={() => setActiveTab('json')}
          className={`flex-1 py-3 text-sm font-medium transition-colors duration-300 z-10 ${
            activeTab === 'json' ? 'text-primary-600' : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          JSON Response
        </button>
        {/* Animated Slide Background for Tabs */}
        <div 
            className="absolute bottom-0 h-0.5 bg-primary-500 transition-all duration-300 ease-in-out"
            style={{
                width: '50%',
                left: activeTab === 'preview' ? '0%' : '50%'
            }}
        />
        <div 
            className="absolute inset-0 bg-primary-50 transition-all duration-300 ease-in-out opacity-0"
            style={{
                opacity: activeTab === 'preview' ? '0.3' : '0'
            }}
        />
      </div>

      {/* Content Area with Fade/Slide Transition */}
      <div className="flex-1 overflow-hidden relative">
          <div 
            className={`absolute inset-0 w-full h-full p-6 overflow-y-auto transition-all duration-500 ease-in-out transform ${
                activeTab === 'preview' ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-full pointer-events-none'
            }`}
          >
             {/* Header Info */}
             <div className="text-center space-y-2 mb-6">
                <h3 className="text-2xl font-display font-bold text-slate-800">{data.metadata.title}</h3>
                <div className="flex items-center justify-center space-x-4 text-sm text-slate-500">
                    <span>{Math.round(data.metadata.duration_seconds)} seconds</span>
                    <span>•</span>
                    <span>{data.audio_format.toUpperCase()}</span>
                    {data.image_url && (
                        <>
                            <span>•</span>
                            <span className="flex items-center text-accent-600 font-medium">
                                <ImageIcon className="w-3 h-3 mr-1" />
                                Visual Ready
                            </span>
                        </>
                    )}
                </div>
             </div>

             {/* Player Visual */}
             <div className="bg-slate-900 rounded-xl overflow-hidden shadow-xl relative group mb-8 aspect-video flex items-center justify-center z-0">
                
                {data.image_url ? (
                    <div className="absolute inset-0 overflow-hidden">
                        <img 
                            src={data.image_url}
                            alt="Generated visualization"
                            className={`w-full h-full object-cover transition-transform duration-[20s] ease-linear ${isPlaying ? 'scale-125' : 'scale-100'}`}
                            style={{ transformOrigin: 'center center' }}
                        />
                        <div className="absolute inset-0 bg-black/20"></div>
                    </div>
                ) : (
                    <div className="absolute inset-0 bg-gradient-to-br from-primary-600 to-accent-600 opacity-20"></div>
                )}
                
                {/* Audio Element (Hidden) */}
                <audio 
                    ref={audioRef} 
                    src={data.blobUrl} 
                    onEnded={handleAudioEnded}
                />

                <div className="absolute inset-0 flex items-center justify-center z-10">
                    <button 
                        onClick={handlePlayPause}
                        className="w-20 h-20 bg-white/90 backdrop-blur-sm rounded-full flex items-center justify-center shadow-lg hover:scale-110 transition-transform duration-200 hover:bg-white"
                    >
                        {isPlaying ? (
                            <Pause className="w-8 h-8 text-slate-900 fill-current" />
                        ) : (
                            <Play className="w-8 h-8 text-slate-900 fill-current ml-1" />
                        )}
                    </button>
                </div>

                <div className="absolute bottom-0 left-0 w-full px-0">
                     <div className="w-full bg-white/10 h-1 overflow-hidden">
                         <div className={`h-full bg-accent-400 transition-all duration-1000 ${isPlaying ? 'w-full animate-pulse' : 'w-0'}`}></div>
                     </div>
                </div>
             </div>

             {/* Metadata Segments */}
             <div className="space-y-3 mb-6">
                <h4 className="text-sm font-semibold text-slate-900 uppercase tracking-wider flex items-center">
                    <Music className="w-4 h-4 mr-2" />
                    Content Segments
                </h4>
                <div className="space-y-2">
                    {data.metadata.segments.map((seg) => (
                        <div key={seg.id} className="flex items-start p-3 bg-slate-50 rounded-lg border border-slate-100 hover:bg-white hover:shadow-sm transition-all">
                            <div className="w-12 text-xs font-mono text-slate-400 mt-0.5">{seg.start}s</div>
                            <div className="flex-1">
                                <p className="text-sm text-slate-700">{seg.text}</p>
                            </div>
                        </div>
                    ))}
                </div>
             </div>

             <div className="grid grid-cols-2 gap-3">
                <button 
                    onClick={handleDownloadAudio}
                    className="flex items-center justify-center w-full py-3 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
                >
                    <Download className="w-4 h-4 mr-2" />
                    Audio Only
                </button>
                <button 
                    onClick={handleDownloadVideo}
                    className="flex items-center justify-center w-full py-3 text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 rounded-xl transition-colors"
                >
                    <Video className="w-4 h-4 mr-2" />
                    Export Video
                </button>
             </div>
          </div>

          <div 
             className={`absolute inset-0 w-full h-full p-6 overflow-y-auto transition-all duration-500 ease-in-out transform ${
                activeTab === 'json' ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-full pointer-events-none'
             }`}
          >
            <div className="relative h-full">
                <pre className="bg-slate-900 text-slate-50 p-4 rounded-xl text-xs font-mono overflow-x-auto h-full shadow-inner">
                {JSON.stringify(
                    {
                        ...data,
                        audio_base64: data?.audio_base64 ? `${data.audio_base64.substring(0, 50)}...[truncated]` : null,
                        blobUrl: undefined, // Don't show internal blobUrl
                        image_url: undefined // Don't show internal image blob
                    }, 
                    null, 
                    2
                )}
                </pre>
                {data?.audio_base64 && (
                    <div className="absolute top-4 right-4 flex items-center text-xs text-green-400 bg-green-400/10 border border-green-400/20 px-2 py-1 rounded">
                        <CheckCircle className="w-3 h-3 mr-1" />
                        Base64 Audio Ready
                    </div>
                )}
            </div>
          </div>
      </div>
    </div>
  );
};

export default OutputViewer;
