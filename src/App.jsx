import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, RotateCcw, Settings, TrendingUp, Award, Share2, Moon, Sun } from 'lucide-react';

const App = () => {
  const [taps, setTaps] = useState(0);
  const [timeLeft, setTimeLeft] = useState(300);
  const [selectedDuration, setSelectedDuration] = useState(300);
  const [isRunning, setIsRunning] = useState(false);
  const [isDark, setIsDark] = useState(false);
  const [activeTab, setActiveTab] = useState('home');
  const [sessions, setSessions] = useState([]);
  const [showConfetti, setShowConfetti] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [hapticEnabled, setHapticEnabled] = useState(true);
  const [tapAnimation, setTapAnimation] = useState(false);
  const [mode, setMode] = useState('timed');
  const [goalTaps, setGoalTaps] = useState(100);
  const [startTime, setStartTime] = useState(null);
  const [tapHistory, setTapHistory] = useState([]);
  
  const timerRef = useRef(null);
  const audioContextRef = useRef(null);

  // Load saved data
  useEffect(() => {
    try {
      const saved = localStorage.getItem('tapmaster_data');
      if (saved) {
        const data = JSON.parse(saved);
        setSessions(data.sessions || []);
        setIsDark(data.isDark || false);
        setSoundEnabled(data.soundEnabled !== false);
        setHapticEnabled(data.hapticEnabled !== false);
      }
    } catch (e) {
      console.error('Failed to load data:', e);
    }
  }, []);

  // Save data
  useEffect(() => {
    try {
      localStorage.setItem('tapmaster_data', JSON.stringify({
        sessions,
        isDark,
        soundEnabled,
        hapticEnabled
      }));
    } catch (e) {
      console.error('Failed to save data:', e);
    }
  }, [sessions, isDark, soundEnabled, hapticEnabled]);

  // Timer logic
  useEffect(() => {
    if (isRunning && timeLeft > 0 && mode === 'timed') {
      timerRef.current = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            endSession();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timerRef.current);
  }, [isRunning, timeLeft, mode]);

  const playTapSound = () => {
    if (!soundEnabled) return;
    
    try {
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
      }
      
      const ctx = audioContextRef.current;
      const oscillator = ctx.createOscillator();
      const gainNode = ctx.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(ctx.destination);
      
      oscillator.frequency.value = 800;
      oscillator.type = 'sine';
      
      gainNode.gain.setValueAtTime(0.3, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);
      
      oscillator.start(ctx.currentTime);
      oscillator.stop(ctx.currentTime + 0.1);
    } catch (e) {
      console.error('Audio error:', e);
    }
  };

  const triggerHaptic = () => {
    if (!hapticEnabled) return;
    if (navigator.vibrate) {
      navigator.vibrate(10);
    }
  };

  const handleTap = () => {
    if (mode === 'timed' && timeLeft === 0) return;
    
    if (!isRunning && mode === 'timed') {
      setIsRunning(true);
      setStartTime(Date.now());
    }
    
    setTaps(prev => prev + 1);
    setTapHistory(prev => [...prev, Date.now()]);
    setTapAnimation(true);
    setTimeout(() => setTapAnimation(false), 200);
    
    playTapSound();
    triggerHaptic();

    if (mode === 'goal' && taps + 1 >= goalTaps) {
      endSession();
    }
  };

  const endSession = () => {
    setIsRunning(false);
    setShowConfetti(true);
    
    const duration = mode === 'timed' ? selectedDuration - timeLeft : (Date.now() - startTime) / 1000;
    const tps = duration > 0 ? (taps / duration).toFixed(2) : 0;
    
    const newSession = {
      id: Date.now(),
      date: new Date().toISOString(),
      taps,
      duration: Math.round(duration),
      tps: parseFloat(tps),
      mode
    };
    
    setSessions(prev => [newSession, ...prev].slice(0, 50));
    
    setTimeout(() => setShowConfetti(false), 3000);
  };

  const resetCounter = () => {
    setTaps(0);
    setTimeLeft(selectedDuration);
    setIsRunning(false);
    setTapHistory([]);
    setStartTime(null);
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const shareResults = () => {
    const duration = mode === 'timed' ? selectedDuration - timeLeft : (Date.now() - startTime) / 1000;
    const tps = duration > 0 ? (taps / duration).toFixed(2) : 0;
    const text = `🎯 TapMaster Results:\n${taps} taps in ${Math.round(duration)}s\n⚡ ${tps} taps/second`;
    
    if (navigator.share) {
      navigator.share({ text }).catch(() => {});
    } else {
      navigator.clipboard.writeText(text);
      alert('Results copied to clipboard!');
    }
  };

  const durations = [
    { label: '30s', value: 30 },
    { label: '1m', value: 60 },
    { label: '2m', value: 120 },
    { label: '5m', value: 300 },
    { label: '10m', value: 600 }
  ];

  const avgTps = sessions.length > 0 
    ? (sessions.reduce((sum, s) => sum + s.tps, 0) / sessions.length).toFixed(2)
    : 0;
  
  const bestTps = sessions.length > 0
    ? Math.max(...sessions.map(s => s.tps)).toFixed(2)
    : 0;

  const currentTps = isRunning && timeLeft < selectedDuration
    ? (taps / (selectedDuration - timeLeft)).toFixed(2)
    : 0;

  const progress = mode === 'timed' 
    ? ((selectedDuration - timeLeft) / selectedDuration) * 100
    : mode === 'goal'
    ? (taps / goalTaps) * 100
    : 0;

  return (
    <div className={`min-h-screen ${isDark ? 'bg-gray-900 text-white' : 'bg-gradient-to-br from-blue-50 to-purple-50 text-gray-900'} transition-colors duration-300`}>
      {/* Confetti */}
      {showConfetti && (
        <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
          {[...Array(50)].map((_, i) => (
            <div
              key={i}
              className="absolute w-2 h-2 animate-ping"
              style={{
                left: `${Math.random() * 100}%`,
                top: '-10px',
                backgroundColor: ['#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6'][Math.floor(Math.random() * 5)],
                animationDelay: `${Math.random() * 0.5}s`,
                animationDuration: `${2 + Math.random()}s`
              }}
            />
          ))}
        </div>
      )}

      {/* Header */}
      <div className={`${isDark ? 'bg-gray-800' : 'bg-white'} shadow-lg px-6 py-4 flex justify-between items-center`}>
        <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-500 to-purple-500 bg-clip-text text-transparent">
          TapMaster
        </h1>
        <button
          onClick={() => setIsDark(!isDark)}
          className="p-2 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
        >
          {isDark ? <Sun size={24} /> : <Moon size={24} />}
        </button>
      </div>

      {/* Main Content */}
      {activeTab === 'home' && (
        <div className="flex flex-col items-center justify-center p-6 space-y-6 pb-24">
          {/* Mode Selector */}
          <div className="flex gap-2 mb-4">
            <button
              onClick={() => { setMode('timed'); resetCounter(); }}
              className={`px-4 py-2 rounded-lg font-medium transition-all ${
                mode === 'timed'
                  ? 'bg-blue-500 text-white shadow-lg scale-105'
                  : isDark ? 'bg-gray-700 text-gray-300' : 'bg-white text-gray-700'
              }`}
            >
              Timed
            </button>
            <button
              onClick={() => { setMode('goal'); resetCounter(); }}
              className={`px-4 py-2 rounded-lg font-medium transition-all ${
                mode === 'goal'
                  ? 'bg-purple-500 text-white shadow-lg scale-105'
                  : isDark ? 'bg-gray-700 text-gray-300' : 'bg-white text-gray-700'
              }`}
            >
              Goal
            </button>
            <button
              onClick={() => { setMode('endless'); resetCounter(); }}
              className={`px-4 py-2 rounded-lg font-medium transition-all ${
                mode === 'endless'
                  ? 'bg-green-500 text-white shadow-lg scale-105'
                  : isDark ? 'bg-gray-700 text-gray-300' : 'bg-white text-gray-700'
              }`}
            >
              Endless
            </button>
          </div>

          {/* Timer Display */}
          {mode === 'timed' && (
            <>
              <div className="relative">
                <svg className="transform -rotate-90" width="200" height="200">
                  <circle
                    cx="100"
                    cy="100"
                    r="90"
                    stroke={isDark ? '#374151' : '#e5e7eb'}
                    strokeWidth="8"
                    fill="none"
                  />
                  <circle
                    cx="100"
                    cy="100"
                    r="90"
                    stroke={timeLeft <= 10 ? '#ef4444' : '#3b82f6'}
                    strokeWidth="8"
                    fill="none"
                    strokeDasharray={`${2 * Math.PI * 90}`}
                    strokeDashoffset={`${2 * Math.PI * 90 * (1 - progress / 100)}`}
                    strokeLinecap="round"
                    className="transition-all duration-300"
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="text-center">
                    <div className={`text-5xl font-bold ${timeLeft <= 10 ? 'text-red-500 animate-pulse' : ''}`}>
                      {formatTime(timeLeft)}
                    </div>
                    {isRunning && (
                      <div className="text-sm text-gray-500 mt-1">
                        {currentTps} taps/s
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Duration Presets */}
              <div className="flex gap-2 flex-wrap justify-center">
                {durations.map(d => (
                  <button
                    key={d.value}
                    onClick={() => {
                      setSelectedDuration(d.value);
                      setTimeLeft(d.value);
                      setIsRunning(false);
                    }}
                    disabled={isRunning}
                    className={`px-4 py-2 rounded-lg font-medium transition-all ${
                      selectedDuration === d.value
                        ? 'bg-blue-500 text-white'
                        : isDark ? 'bg-gray-700 text-gray-300' : 'bg-white text-gray-700'
                    } disabled:opacity-50`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </>
          )}

          {/* Goal Mode */}
          {mode === 'goal' && (
            <div className="w-full max-w-md">
              <div className="mb-4 text-center">
                <label className="text-sm font-medium mb-2 block">Target Taps</label>
                <input
                  type="number"
                  value={goalTaps}
                  onChange={(e) => setGoalTaps(Math.max(1, parseInt(e.target.value) || 1))}
                  disabled={isRunning}
                  className={`w-32 px-4 py-2 rounded-lg text-center font-bold text-xl ${
                    isDark ? 'bg-gray-700 text-white' : 'bg-white text-gray-900'
                  } disabled:opacity-50`}
                />
              </div>
              <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-4 mb-2">
                <div
                  className="bg-gradient-to-r from-purple-500 to-pink-500 h-4 rounded-full transition-all duration-300"
                  style={{ width: `${Math.min(progress, 100)}%` }}
                />
              </div>
              <div className="text-center text-sm text-gray-500">
                {taps} / {goalTaps} taps ({Math.round(progress)}%)
              </div>
            </div>
          )}

          {/* Tap Button */}
          <button
            onClick={handleTap}
            disabled={mode === 'timed' && timeLeft === 0}
            className={`relative w-64 h-64 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 shadow-2xl 
              hover:scale-105 active:scale-95 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed
              ${tapAnimation ? 'scale-110' : ''}`}
          >
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <div className="text-8xl font-bold text-white">{taps}</div>
              <div className="text-xl text-white/80 mt-2">TAP</div>
            </div>
          </button>

          {/* Stats Row */}
          {isRunning && (
            <div className="grid grid-cols-3 gap-4 w-full max-w-md">
              <div className={`${isDark ? 'bg-gray-800' : 'bg-white'} rounded-lg p-3 text-center shadow-lg`}>
                <div className="text-2xl font-bold text-blue-500">{currentTps}</div>
                <div className="text-xs text-gray-500">Current TPS</div>
              </div>
              <div className={`${isDark ? 'bg-gray-800' : 'bg-white'} rounded-lg p-3 text-center shadow-lg`}>
                <div className="text-2xl font-bold text-green-500">{avgTps}</div>
                <div className="text-xs text-gray-500">Avg TPS</div>
              </div>
              <div className={`${isDark ? 'bg-gray-800' : 'bg-white'} rounded-lg p-3 text-center shadow-lg`}>
                <div className="text-2xl font-bold text-purple-500">{bestTps}</div>
                <div className="text-xs text-gray-500">Best TPS</div>
              </div>
            </div>
          )}

          {/* Controls */}
          <div className="flex gap-4">
            <button
              onClick={resetCounter}
              className={`p-4 rounded-full ${isDark ? 'bg-gray-700' : 'bg-white'} shadow-lg hover:scale-110 transition-transform`}
            >
              <RotateCcw size={24} />
            </button>
            {taps > 0 && !isRunning && (
              <button
                onClick={shareResults}
                className="p-4 rounded-full bg-gradient-to-r from-green-500 to-emerald-500 text-white shadow-lg hover:scale-110 transition-transform"
              >
                <Share2 size={24} />
              </button>
            )}
          </div>
        </div>
      )}

      {/* History Tab */}
      {activeTab === 'history' && (
        <div className="p-6 pb-24">
          <h2 className="text-2xl font-bold mb-6">Session History</h2>
          {sessions.length === 0 ? (
            <div className="text-center text-gray-500 mt-12">
              <Award size={64} className="mx-auto mb-4 opacity-50" />
              <p>No sessions yet. Start tapping!</p>
            </div>
          ) : (
            <div className="space-y-3 max-w-2xl mx-auto">
              {sessions.map(session => (
                <div
                  key={session.id}
                  className={`${isDark ? 'bg-gray-800' : 'bg-white'} rounded-lg p-4 shadow-lg`}
                >
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <div className="text-sm text-gray-500">
                        {new Date(session.date).toLocaleDateString()} {new Date(session.date).toLocaleTimeString()}
                      </div>
                      <div className="text-xs text-gray-400 mt-1 capitalize">
                        {session.mode} mode
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-2xl font-bold text-blue-500">{session.taps}</div>
                      <div className="text-xs text-gray-500">taps</div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4 mt-3 pt-3 border-t border-gray-200 dark:border-gray-700">
                    <div>
                      <div className="text-sm text-gray-500">Duration</div>
                      <div className="font-semibold">{session.duration}s</div>
                    </div>
                    <div>
                      <div className="text-sm text-gray-500">Speed</div>
                      <div className="font-semibold text-green-500">{session.tps} taps/s</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Settings Tab */}
      {activeTab === 'settings' && (
        <div className="p-6 max-w-2xl mx-auto pb-24">
          <h2 className="text-2xl font-bold mb-6">Settings</h2>
          
          <div className={`${isDark ? 'bg-gray-800' : 'bg-white'} rounded-lg p-4 shadow-lg space-y-4`}>
            <div className="flex justify-between items-center">
              <div>
                <div className="font-semibold">Sound Effects</div>
                <div className="text-sm text-gray-500">Play tap sounds</div>
              </div>
              <button
                onClick={() => setSoundEnabled(!soundEnabled)}
                className={`w-14 h-8 rounded-full transition-colors ${
                  soundEnabled ? 'bg-blue-500' : 'bg-gray-300'
                }`}
              >
                <div className={`w-6 h-6 bg-white rounded-full shadow-md transform transition-transform ${
                  soundEnabled ? 'translate-x-7' : 'translate-x-1'
                } mt-1`} />
              </button>
            </div>

            <div className="flex justify-between items-center">
              <div>
                <div className="font-semibold">Haptic Feedback</div>
                <div className="text-sm text-gray-500">Vibrate on tap</div>
              </div>
              <button
                onClick={() => setHapticEnabled(!hapticEnabled)}
                className={`w-14 h-8 rounded-full transition-colors ${
                  hapticEnabled ? 'bg-blue-500' : 'bg-gray-300'
                }`}
              >
                <div className={`w-6 h-6 bg-white rounded-full shadow-md transform transition-transform ${
                  hapticEnabled ? 'translate-x-7' : 'translate-x-1'
                } mt-1`} />
              </button>
            </div>

            <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
              <button
                onClick={() => {
                  if (window.confirm('Clear all session history?')) {
                    setSessions([]);
                  }
                }}
                className="w-full py-3 bg-red-500 text-white rounded-lg font-semibold hover:bg-red-600 transition-colors"
              >
                Clear History
              </button>
            </div>
          </div>

          <div className={`${isDark ? 'bg-gray-800' : 'bg-white'} rounded-lg p-4 shadow-lg mt-6`}>
            <h3 className="font-semibold mb-2">Statistics</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">Total Sessions:</span>
                <span className="font-semibold">{sessions.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Total Taps:</span>
                <span className="font-semibold">{sessions.reduce((sum, s) => sum + s.taps, 0)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Average TPS:</span>
                <span className="font-semibold text-green-500">{avgTps}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Best TPS:</span>
                <span className="font-semibold text-blue-500">{bestTps}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Navigation */}
      <div className={`fixed bottom-0 left-0 right-0 ${isDark ? 'bg-gray-800' : 'bg-white'} shadow-lg border-t ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
        <div className="flex justify-around py-3">
          <button
            onClick={() => setActiveTab('home')}
            className={`flex flex-col items-center px-4 py-2 transition-colors ${
              activeTab === 'home' ? 'text-blue-500' : 'text-gray-400'
            }`}
          >
            <Play size={24} />
            <span className="text-xs mt-1">Home</span>
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`flex flex-col items-center px-4 py-2 transition-colors ${
              activeTab === 'history' ? 'text-blue-500' : 'text-gray-400'
            }`}
          >
            <TrendingUp size={24} />
            <span className="text-xs mt-1">History</span>
          </button>
          <button
            onClick={() => setActiveTab('settings')}
            className={`flex flex-col items-center px-4 py-2 transition-colors ${
              activeTab === 'settings' ? 'text-blue-500' : 'text-gray-400'
            }`}
          >
            <Settings size={24} />
            <span className="text-xs mt-1">Settings</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default App;