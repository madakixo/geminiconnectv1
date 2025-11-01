
import { GoogleGenAI, LiveServerMessage, Modality, Blob } from '@google/genai';
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Mic, MicOff, Video, VideoOff, Wifi, WifiOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

// Audio decoding and encoding functions MUST be defined in the component file as per guidelines.
function decode(base64: string): Uint8Array {
    const binaryString = atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;
}

async function decodeAudioData(
    data: Uint8Array,
    ctx: AudioContext,
    sampleRate: number,
    numChannels: number,
): Promise<AudioBuffer> {
    const dataInt16 = new Int16Array(data.buffer);
    const frameCount = dataInt16.length / numChannels;
    const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);
    for (let channel = 0; channel < numChannels; channel++) {
        const channelData = buffer.getChannelData(channel);
        for (let i = 0; i < frameCount; i++) {
            channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
        }
    }
    return buffer;
}

function encode(bytes: Uint8Array): string {
    let binary = '';
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
}

const LiveStreamPage: React.FC = () => {
    const { user } = useAuth();
    const videoRef = useRef<HTMLVideoElement>(null);
    const [isLive, setIsLive] = useState(false);
    const [isMuted, setIsMuted] = useState(false);
    const [isVideoOff, setIsVideoOff] = useState(false);
    const [status, setStatus] = useState('Not Live');
    const [transcripts, setTranscripts] = useState<{ speaker: 'user' | 'ai'; text: string }[]>([]);
    
    const sessionPromiseRef = useRef<Promise<any> | null>(null);
    const mediaStreamRef = useRef<MediaStream | null>(null);
    const inputAudioContextRef = useRef<AudioContext | null>(null);
    const outputAudioContextRef = useRef<AudioContext | null>(null);
    const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
    const mediaStreamSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
    const nextStartTimeRef = useRef(0);
    const audioSourcesRef = useRef(new Set<AudioBufferSourceNode>());

    const currentInputTranscriptionRef = useRef('');
    const currentOutputTranscriptionRef = useRef('');

    const stopStreaming = useCallback(() => {
        if (sessionPromiseRef.current) {
            sessionPromiseRef.current.then(session => session.close());
            sessionPromiseRef.current = null;
        }
        if (scriptProcessorRef.current) {
            scriptProcessorRef.current.disconnect();
            scriptProcessorRef.current = null;
        }
        if (mediaStreamSourceRef.current) {
            mediaStreamSourceRef.current.disconnect();
            mediaStreamSourceRef.current = null;
        }
        if(inputAudioContextRef.current && inputAudioContextRef.current.state !== 'closed') {
            inputAudioContextRef.current.close();
        }
        if(outputAudioContextRef.current && outputAudioContextRef.current.state !== 'closed') {
            outputAudioContextRef.current.close();
        }
        
        setIsLive(false);
        setStatus('Not Live');
    }, []);

    const startStreaming = useCallback(async () => {
        if (!user) return;
        setStatus('Initializing...');
        setTranscripts([]);

        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
            mediaStreamRef.current = stream;
            if (videoRef.current) {
                videoRef.current.srcObject = stream;
            }

            inputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
            outputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
            nextStartTimeRef.current = 0;
            audioSourcesRef.current.clear();
            currentInputTranscriptionRef.current = '';
            currentOutputTranscriptionRef.current = '';

            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });
            sessionPromiseRef.current = ai.live.connect({
                model: 'gemini-2.5-flash-native-audio-preview-09-2025',
                callbacks: {
                    onopen: () => {
                        setStatus('Connected. Speak now!');
                        setIsLive(true);
                        
                        mediaStreamSourceRef.current = inputAudioContextRef.current!.createMediaStreamSource(stream);
                        scriptProcessorRef.current = inputAudioContextRef.current!.createScriptProcessor(4096, 1, 1);
                        
                        scriptProcessorRef.current.onaudioprocess = (audioProcessingEvent) => {
                            const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
                            const pcmBlob: Blob = {
                                data: encode(new Uint8Array(new Int16Array(inputData.map(x => x * 32768)).buffer)),
                                mimeType: 'audio/pcm;rate=16000',
                            };
                            if (sessionPromiseRef.current) {
                                sessionPromiseRef.current.then((session) => {
                                    session.sendRealtimeInput({ media: pcmBlob });
                                });
                            }
                        };
                        mediaStreamSourceRef.current.connect(scriptProcessorRef.current);
                        scriptProcessorRef.current.connect(inputAudioContextRef.current!.destination);
                    },
                    onmessage: async (message: LiveServerMessage) => {
                        if (message.serverContent?.outputTranscription) {
                            currentOutputTranscriptionRef.current += message.serverContent.outputTranscription.text;
                        }
                        if (message.serverContent?.inputTranscription) {
                            currentInputTranscriptionRef.current += message.serverContent.inputTranscription.text;
                        }

                        if (message.serverContent?.turnComplete) {
                            const fullInput = currentInputTranscriptionRef.current;
                            const fullOutput = currentOutputTranscriptionRef.current;
                            
                            setTranscripts(prev => [
                                ...prev, 
                                { speaker: 'user', text: fullInput },
                                { speaker: 'ai', text: fullOutput }
                            ]);
                            
                            currentInputTranscriptionRef.current = '';
                            currentOutputTranscriptionRef.current = '';
                        }
                        
                        const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData.data;
                        if (base64Audio && outputAudioContextRef.current) {
                            const outputCtx = outputAudioContextRef.current;
                            const audioBuffer = await decodeAudioData(decode(base64Audio), outputCtx, 24000, 1);
                            
                            nextStartTimeRef.current = Math.max(nextStartTimeRef.current, outputCtx.currentTime);
                            const source = outputCtx.createBufferSource();
                            source.buffer = audioBuffer;
                            source.connect(outputCtx.destination);
                            source.addEventListener('ended', () => audioSourcesRef.current.delete(source));
                            source.start(nextStartTimeRef.current);
                            nextStartTimeRef.current += audioBuffer.duration;
                            audioSourcesRef.current.add(source);
                        }
                    },
                    onerror: (e: ErrorEvent) => {
                        console.error('Live stream error:', e);
                        setStatus('Error!');
                        stopStreaming();
                    },
                    onclose: () => {
                        setStatus('Stream Closed');
                        setIsLive(false);
                    },
                },
                config: {
                    responseModalities: [Modality.AUDIO],
                    outputAudioTranscription: {},
                    inputAudioTranscription: {},
                    systemInstruction: `You are a friendly and engaging AI companion for a live stream hosted by ${user.username}. Keep your responses concise and conversational.`
                }
            });

        } catch (err) {
            console.error('Failed to start stream:', err);
            setStatus('Failed to start. Check permissions.');
        }
    }, [user, stopStreaming]);

    useEffect(() => {
        return () => {
            stopStreaming();
            if (mediaStreamRef.current) {
                mediaStreamRef.current.getTracks().forEach(track => track.stop());
            }
        };
    }, [stopStreaming]);

    const toggleMute = () => {
        if(mediaStreamRef.current){
            mediaStreamRef.current.getAudioTracks().forEach(track => track.enabled = !track.enabled);
            setIsMuted(prev => !prev);
        }
    };

    const toggleVideo = () => {
        if(mediaStreamRef.current){
            mediaStreamRef.current.getVideoTracks().forEach(track => track.enabled = !track.enabled);
            setIsVideoOff(prev => !prev);
        }
    };


    return (
        <div className="container mx-auto px-4 py-6 md:py-8 max-w-4xl flex flex-col md:flex-row gap-6 h-[calc(100vh-8rem)] md:h-[calc(100vh-6rem)]">
            <div className="flex-grow md:w-2/3 relative flex flex-col bg-black rounded-lg overflow-hidden border border-gray-700">
                <video ref={videoRef} autoPlay muted playsInline className="w-full h-full object-cover"></video>
                <div className="absolute top-4 left-4 bg-black/50 p-2 rounded-md flex items-center space-x-2">
                    <div className={`w-3 h-3 rounded-full ${isLive ? 'bg-red-500 animate-pulse' : 'bg-gray-500'}`}></div>
                    <span className="font-semibold text-white">{status}</span>
                </div>
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center space-x-4 bg-black/50 p-3 rounded-full">
                    <button onClick={toggleMute} className="p-3 bg-white/10 rounded-full text-white hover:bg-white/20">
                        {isMuted ? <MicOff /> : <Mic />}
                    </button>
                     <button
                        onClick={isLive ? stopStreaming : startStreaming}
                        className={`px-6 py-3 rounded-full font-bold text-white transition-colors ${isLive ? 'bg-red-600 hover:bg-red-700' : 'bg-cyan-600 hover:bg-cyan-700'}`}
                    >
                        {isLive ? 'End Stream' : 'Go Live'}
                    </button>
                    <button onClick={toggleVideo} className="p-3 bg-white/10 rounded-full text-white hover:bg-white/20">
                        {isVideoOff ? <VideoOff /> : <Video />}
                    </button>
                </div>
            </div>
            <div className="md:w-1/3 bg-gray-800 rounded-lg border border-gray-700 flex flex-col">
                <h3 className="text-lg font-bold p-4 border-b border-gray-700">Live Transcript</h3>
                <div className="flex-grow p-4 overflow-y-auto">
                    {transcripts.map((t, i) => (
                        <div key={i} className={`mb-3 ${t.speaker === 'user' ? 'text-right' : 'text-left'}`}>
                            <span className={`inline-block px-3 py-1 rounded-lg ${t.speaker === 'user' ? 'bg-cyan-800' : 'bg-gray-700'}`}>{t.text}</span>
                        </div>
                    ))}
                     {transcripts.length === 0 && <p className="text-gray-400 text-center mt-8">Transcripts will appear here when you go live.</p>}
                </div>
            </div>
        </div>
    );
};

export default LiveStreamPage;
