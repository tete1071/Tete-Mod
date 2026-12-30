import React, {useEffect, useRef, useState} from 'react';
import {Mic, Send, X} from 'lucide-react';

interface VoiceAssistantModalProps {
  voiceFeedback: boolean;
  onExecuteCommand: (text: string) => string;
  onClose: () => void;
}

const EXAMPLE_COMMANDS = [
  'Canlı TV aç',
  'Radyo aç',
  'TRT FM çal',
  'Kadranlar',
  'Simülasyon başlat',
  'Yolculuk ve namaz vakitleri',
  'Yakıt notu 1500 TL',
  'Duraklat',
];

export const VoiceAssistantModal: React.FC<VoiceAssistantModalProps> = ({
  voiceFeedback,
  onExecuteCommand,
  onClose,
}) => {
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [reply, setReply] = useState<string>('Dinliyorum… bir komut söyle veya aşağıdan seç.');
  const [manualInput, setManualInput] = useState('');
  const recognitionRef = useRef<{stop: () => void} | null>(null);

  const speak = (text: string) => {
    if (!voiceFeedback || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'tr-TR';
      window.speechSynthesis.speak(utter);
    } catch {
      // ignore speech errors
    }
  };

  const runCommand = (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    setTranscript(clean);
    const result = onExecuteCommand(clean);
    setReply(result);
    speak(result);
  };

  const startListening = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (ev: {results: ArrayLike<ArrayLike<{transcript: string}>>}) => void;
        onend: () => void;
        onerror: () => void;
        start: () => void;
        stop: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (ev: {results: ArrayLike<ArrayLike<{transcript: string}>>}) => void;
        onend: () => void;
        onerror: () => void;
        start: () => void;
        stop: () => void;
      };
    };

    const Rec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Rec) {
      setReply('Bu tarayıcıda sesli tanıma desteklenmiyor. Komutu yazarak çalıştırabilirsin.');
      return;
    }

    try {
      const rec = new Rec();
      rec.lang = 'tr-TR';
      rec.interimResults = false;
      recognitionRef.current = rec;
      setListening(true);
      setReply('Dinliyorum…');

      rec.onresult = (event) => {
        const spoken = event.results?.[0]?.[0]?.transcript || '';
        if (spoken) runCommand(spoken);
      };
      rec.onerror = () => {
        setListening(false);
        setReply('Mikrofon erişilemedi. Komutu yazarak da verebilirsin.');
      };
      rec.onend = () => {
        setListening(false);
      };
      rec.start();
    } catch {
      setListening(false);
      setReply('Mikrofon başlatılamadı.');
    }
  };

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4">
      <div className="w-full max-w-lg rounded-t-[32px] sm:rounded-[32px] bg-[#141715] border border-white/10 p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-display font-bold text-white">Sesli Asistan</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="w-10 h-10 rounded-full bg-white/8 hover:bg-white/14 flex items-center justify-center text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-col items-center text-center py-3">
          <button
            type="button"
            onClick={() => {
              if (listening) {
                recognitionRef.current?.stop();
                setListening(false);
              } else {
                startListening();
              }
            }}
            className={`w-20 h-20 rounded-full flex items-center justify-center transition shadow-xl cursor-pointer ${
              listening
                ? 'bg-[#c4885a] text-white ring-8 ring-[#c4885a]/25'
                : 'bg-[var(--mola-accent)] text-[var(--mola-accent-ink)] hover:opacity-95'
            }`}
          >
            <Mic className="w-9 h-9" />
          </button>
          {transcript && (
            <p className="text-sm font-medium text-white mt-4">“{transcript}”</p>
          )}
          <p className="text-xs text-white/60 mt-2 max-w-sm">{reply}</p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            runCommand(manualInput);
            setManualInput('');
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={manualInput}
            onChange={(e) => setManualInput(e.target.value)}
            placeholder="Komut yaz… (ör: Canlı TV aç)"
            className="flex-1 h-11 px-4 rounded-full bg-[#1d211f] border border-white/10 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[var(--mola-accent)]/60"
          />
          <button
            type="submit"
            aria-label="Gönder"
            className="w-11 h-11 rounded-full bg-[var(--mola-accent)] text-[var(--mola-accent-ink)] flex items-center justify-center cursor-pointer shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>

        <div className="flex flex-wrap gap-2">
          {EXAMPLE_COMMANDS.map((cmd) => (
            <button
              key={cmd}
              type="button"
              onClick={() => runCommand(cmd)}
              className="px-3.5 py-2 rounded-full bg-white/7 hover:bg-white/14 border border-white/8 text-xs text-white/85 transition cursor-pointer"
            >
              {cmd}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
