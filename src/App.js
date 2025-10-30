import React, { useState, useEffect, useRef } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  Clock,
  TrendingUp,
  Calendar,
} from "lucide-react";

export default function FocusTimer() {
  const [minutes, setMinutes] = useState(25);
  const [seconds, setSeconds] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [totalSeconds, setTotalSeconds] = useState(25 * 60);
  const [inputValue, setInputValue] = useState("25");
  const [focusHistory, setFocusHistory] = useState([]);
  const [stats, setStats] = useState({ today: 0, week: 0, month: 0 });
  const [isLoading, setIsLoading] = useState(true);

  const intervalRef = useRef(null);
  const startTimeRef = useRef(null);
  const accumulatedSecondsRef = useRef(0);

  // Load history from storage
  useEffect(() => {
    loadHistory();
  }, []);

  // Calculate stats whenever history changes
  useEffect(() => {
    calculateStats();
  }, [focusHistory]);

  const loadHistory = async () => {
    try {
      const result = await window.storage.get("focus-history");
      if (result && result.value) {
        const history = JSON.parse(result.value);
        setFocusHistory(history);
      }
    } catch (error) {
      console.log("No history found, starting fresh");
    } finally {
      setIsLoading(false);
    }
  };

  const saveHistory = async (newHistory) => {
    try {
      await window.storage.set("focus-history", JSON.stringify(newHistory));
    } catch (error) {
      console.error("Failed to save history:", error);
    }
  };

  const calculateStats = () => {
    const now = new Date();
    const today = now.toDateString();

    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay());
    startOfWeek.setHours(0, 0, 0, 0);

    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    let todayTotal = 0;
    let weekTotal = 0;
    let monthTotal = 0;

    focusHistory.forEach((entry) => {
      const entryDate = new Date(entry.date);
      const entryDateString = entryDate.toDateString();

      if (entryDateString === today) {
        todayTotal += entry.seconds;
      }
      if (entryDate >= startOfWeek) {
        weekTotal += entry.seconds;
      }
      if (entryDate >= startOfMonth) {
        monthTotal += entry.seconds;
      }
    });

    setStats({
      today: Math.floor(todayTotal / 60),
      week: Math.floor(weekTotal / 60),
      month: Math.floor(monthTotal / 60),
    });
  };

  const addToHistory = async (secondsCompleted) => {
    if (secondsCompleted < 60) return;

    const newEntry = {
      date: new Date().toISOString(),
      seconds: secondsCompleted,
      duration: Math.floor(secondsCompleted / 60),
    };

    const newHistory = [...focusHistory, newEntry];
    setFocusHistory(newHistory);
    await saveHistory(newHistory);
  };

  useEffect(() => {
    if (isRunning) {
      startTimeRef.current = Date.now();

      intervalRef.current = setInterval(() => {
        const elapsed = Math.floor((Date.now() - startTimeRef.current) / 1000);
        const totalRemaining =
          totalSeconds - accumulatedSecondsRef.current - elapsed;

        if (totalRemaining <= 0) {
          setMinutes(0);
          setSeconds(0);
          setIsRunning(false);

          addToHistory(totalSeconds);

          try {
            const audio = new Audio(
              "data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBSuBzvLZiTcIGWi77eefTRAMUKfj8LZjHAY4ktfyzHksBSR3x/DdkEAKFF606+uoVRQKRp/g8r5sIQUrgc7y2Yk3CBlou+3nn00QDFCn4/C2YxwGOJLX8sx5LAUkd8fw3ZBBChVetOvrqFUUCkef4PK+bCEFK4DO8tmJNwgZZ7zs5p9OEAtQp+PwtmMcBjiS1/LMeSwFJHfH8N2QQAoVXrTo66hVFApHn+Dyvmwhb"
            );
            audio.play().catch(() => {});
          } catch (e) {}

          clearInterval(intervalRef.current);
          accumulatedSecondsRef.current = 0;
          return;
        }

        setMinutes(Math.floor(totalRemaining / 60));
        setSeconds(totalRemaining % 60);
      }, 100);
    } else {
      if (intervalRef.current) {
        const elapsed = Math.floor((Date.now() - startTimeRef.current) / 1000);
        accumulatedSecondsRef.current += elapsed;
        clearInterval(intervalRef.current);
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isRunning, totalSeconds]);

  const handleStart = () => {
    setIsRunning(true);
  };

  const handlePause = () => {
    setIsRunning(false);
  };

  const handleReset = () => {
    setIsRunning(false);
    const newTotal = parseInt(inputValue) * 60;
    setTotalSeconds(newTotal);
    setMinutes(parseInt(inputValue));
    setSeconds(0);
    accumulatedSecondsRef.current = 0;
    clearInterval(intervalRef.current);
  };

  const handleInputChange = (e) => {
    const value = e.target.value;
    if (value === "" || (parseInt(value) >= 1 && parseInt(value) <= 180)) {
      setInputValue(value);
    }
  };

  const handleInputSubmit = () => {
    if (inputValue && parseInt(inputValue) >= 1) {
      const mins = parseInt(inputValue);
      setMinutes(mins);
      setSeconds(0);
      setTotalSeconds(mins * 60);
      accumulatedSecondsRef.current = 0;
      setIsRunning(false);
    }
  };

  const formatTime = (mins, secs) => {
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  };

  const formatDuration = (minutes) => {
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  };

  const progress =
    ((totalSeconds - (minutes * 60 + seconds)) / totalSeconds) * 100;
  const coffeeLevel = 100 - progress;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50 flex items-center justify-center">
        <div className="text-amber-800 text-lg">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50 p-4">
      <div className="max-w-6xl mx-auto py-8">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-amber-900 mb-2">
            ☕ Boost Focus Timer
          </h1>
          <p className="text-amber-700">
            Stay focused, one cup at a time with Shahriar
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6 mb-8">
          {/* Main Timer Card */}
          <div className="md:col-span-2 bg-white rounded-3xl shadow-xl p-8">
            <div className="flex flex-col items-center">
              {/* Coffee Cup */}
              <div className="relative w-80 h-96 mb-8">
                {/* Cup SVG */}
                <svg viewBox="0 0 200 280" className="w-full h-full">
                  {/* Steam */}
                  <g
                    opacity={coffeeLevel > 10 ? "0.6" : "0"}
                    className="transition-opacity duration-500"
                  >
                    <path
                      d="M 60 20 Q 65 10, 70 20 T 80 20"
                      stroke="#8B4513"
                      strokeWidth="2"
                      fill="none"
                      opacity="0.4"
                    >
                      <animate
                        attributeName="d"
                        values="M 60 20 Q 65 10, 70 20 T 80 20;M 60 20 Q 65 30, 70 20 T 80 20;M 60 20 Q 65 10, 70 20 T 80 20"
                        dur="2s"
                        repeatCount="indefinite"
                      />
                    </path>
                    <path
                      d="M 85 15 Q 90 5, 95 15 T 105 15"
                      stroke="#8B4513"
                      strokeWidth="2"
                      fill="none"
                      opacity="0.3"
                    >
                      <animate
                        attributeName="d"
                        values="M 85 15 Q 90 5, 95 15 T 105 15;M 85 15 Q 90 25, 95 15 T 105 15;M 85 15 Q 90 5, 95 15 T 105 15"
                        dur="2.3s"
                        repeatCount="indefinite"
                      />
                    </path>
                    <path
                      d="M 110 18 Q 115 8, 120 18 T 130 18"
                      stroke="#8B4513"
                      strokeWidth="2"
                      fill="none"
                      opacity="0.4"
                    >
                      <animate
                        attributeName="d"
                        values="M 110 18 Q 115 8, 120 18 T 130 18;M 110 18 Q 115 28, 120 18 T 130 18;M 110 18 Q 115 8, 120 18 T 130 18"
                        dur="1.8s"
                        repeatCount="indefinite"
                      />
                    </path>
                  </g>

                  {/* Cup Body - More rounded like a coffee mug */}
                  <path
                    d="M 35 65 Q 30 100, 35 140 L 45 230 Q 50 245, 65 245 L 135 245 Q 150 245, 155 230 L 165 140 Q 170 100, 165 65 Z"
                    fill="#fff"
                    stroke="#8B4513"
                    strokeWidth="3"
                  />

                  {/* Cup Handle */}
                  <path
                    d="M 165 110 Q 195 110, 200 145 Q 200 180, 165 185"
                    fill="none"
                    stroke="#8B4513"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />

                  {/* Coffee Liquid - clips to cup shape */}
                  <defs>
                    <clipPath id="cupClip">
                      <path d="M 36 66 Q 31 100, 36 140 L 46 229 Q 51 243, 66 243 L 134 243 Q 149 243, 154 229 L 164 140 Q 169 100, 164 66 Z" />
                    </clipPath>
                    <linearGradient
                      id="coffeeGradient"
                      x1="0%"
                      y1="0%"
                      x2="0%"
                      y2="100%"
                    >
                      <stop offset="0%" stopColor="#6F4E37" />
                      <stop offset="100%" stopColor="#3E2723" />
                    </linearGradient>
                  </defs>

                  <g clipPath="url(#cupClip)">
                    <rect
                      x="30"
                      y={65 + (180 * (100 - coffeeLevel)) / 100}
                      width="140"
                      height={(180 * coffeeLevel) / 100}
                      fill="url(#coffeeGradient)"
                      className="transition-all duration-300"
                    />

                    {/* Coffee surface shine */}
                    <ellipse
                      cx="100"
                      cy={65 + (180 * (100 - coffeeLevel)) / 100}
                      rx="65"
                      ry="10"
                      fill="#8B6F47"
                      opacity="0.6"
                      className="transition-all duration-300"
                    />
                  </g>

                  {/* Cup Top Rim - Oval shape */}
                  <ellipse
                    cx="100"
                    cy="65"
                    rx="67"
                    ry="12"
                    fill="#E8D4B8"
                    stroke="#8B4513"
                    strokeWidth="2.5"
                  />

                  {/* Inner shadow of rim */}
                  <ellipse
                    cx="100"
                    cy="65"
                    rx="63"
                    ry="9"
                    fill="none"
                    stroke="#A0826D"
                    strokeWidth="1"
                    opacity="0.3"
                  />
                </svg>

                {/* Timer Display */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="text-center mt-16">
                    <div className="text-6xl font-bold text-amber-900 mb-2">
                      {formatTime(minutes, seconds)}
                    </div>
                    <div className="text-amber-700 text-sm">
                      {isRunning ? "☕ Focus Time" : "Ready to focus"}
                    </div>
                  </div>
                </div>
              </div>

              {/* Controls */}
              <div className="flex gap-4 mb-6">
                {!isRunning ? (
                  <button
                    onClick={handleStart}
                    className="bg-gradient-to-r from-amber-600 to-orange-600 text-white px-8 py-4 rounded-full font-semibold hover:from-amber-700 hover:to-orange-700 transition-all shadow-lg hover:shadow-xl flex items-center gap-2"
                  >
                    <Play size={24} fill="white" />
                    Start
                  </button>
                ) : (
                  <button
                    onClick={handlePause}
                    className="bg-gradient-to-r from-orange-500 to-red-500 text-white px-8 py-4 rounded-full font-semibold hover:from-orange-600 hover:to-red-600 transition-all shadow-lg hover:shadow-xl flex items-center gap-2"
                  >
                    <Pause size={24} fill="white" />
                    Pause
                  </button>
                )}
                <button
                  onClick={handleReset}
                  className="bg-amber-100 text-amber-800 px-8 py-4 rounded-full font-semibold hover:bg-amber-200 transition-all shadow-lg hover:shadow-xl flex items-center gap-2"
                >
                  <RotateCcw size={24} />
                  Reset
                </button>
              </div>

              {/* Input */}
              <div className="flex items-center gap-3">
                <Clock size={20} className="text-amber-600" />
                <input
                  type="number"
                  value={inputValue}
                  onChange={handleInputChange}
                  onKeyPress={(e) => e.key === "Enter" && handleInputSubmit()}
                  className="w-20 px-3 py-2 border-2 border-amber-200 rounded-lg text-center font-semibold focus:border-amber-500 focus:outline-none"
                  min="1"
                  max="180"
                  disabled={isRunning}
                />
                <span className="text-amber-800">minutes</span>
                <button
                  onClick={handleInputSubmit}
                  disabled={isRunning}
                  className="bg-amber-200 text-amber-800 px-4 py-2 rounded-lg font-semibold hover:bg-amber-300 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Set
                </button>
              </div>
            </div>
          </div>

          {/* Stats Card */}
          <div className="bg-white rounded-3xl shadow-xl p-8">
            <h2 className="text-2xl font-bold text-amber-900 mb-6 flex items-center gap-2">
              <TrendingUp className="text-amber-600" />
              Statistics
            </h2>

            <div className="space-y-6">
              <div className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-2xl p-5">
                <div className="text-sm text-amber-700 mb-1">Today</div>
                <div className="text-3xl font-bold text-amber-800">
                  {formatDuration(stats.today)}
                </div>
              </div>

              <div className="bg-gradient-to-br from-orange-50 to-red-50 rounded-2xl p-5">
                <div className="text-sm text-amber-700 mb-1">This Week</div>
                <div className="text-3xl font-bold text-orange-700">
                  {formatDuration(stats.week)}
                </div>
              </div>

              <div className="bg-gradient-to-br from-yellow-50 to-amber-50 rounded-2xl p-5">
                <div className="text-sm text-amber-700 mb-1">This Month</div>
                <div className="text-3xl font-bold text-yellow-700">
                  {formatDuration(stats.month)}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* History */}
        <div className="bg-white rounded-3xl shadow-xl p-8">
          <h2 className="text-2xl font-bold text-amber-900 mb-6 flex items-center gap-2">
            <Calendar className="text-amber-600" />
            Focus History
          </h2>

          {focusHistory.length === 0 ? (
            <div className="text-center py-12 text-amber-600">
              <div className="text-6xl mb-4">☕</div>
              <p>No focus sessions yet. Start your first session!</p>
            </div>
          ) : (
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {[...focusHistory].reverse().map((entry, index) => {
                const date = new Date(entry.date);
                const isToday =
                  date.toDateString() === new Date().toDateString();

                return (
                  <div
                    key={focusHistory.length - 1 - index}
                    className="flex items-center justify-between p-4 bg-amber-50 rounded-xl hover:bg-amber-100 transition-colors"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-gradient-to-br from-amber-600 to-orange-600 rounded-full flex items-center justify-center text-white font-bold text-lg">
                        ☕
                      </div>
                      <div>
                        <div className="font-semibold text-amber-900">
                          {entry.duration} minute
                          {entry.duration !== 1 ? "s" : ""} focus
                        </div>
                        <div className="text-sm text-amber-700">
                          {isToday
                            ? "Today"
                            : date.toLocaleDateString("en-US", {
                                month: "short",
                                day: "numeric",
                                year:
                                  date.getFullYear() !==
                                  new Date().getFullYear()
                                    ? "numeric"
                                    : undefined,
                              })}{" "}
                          at{" "}
                          {date.toLocaleTimeString("en-US", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </div>
                      </div>
                    </div>
                    <div className="text-amber-600 font-semibold text-xl">
                      ✓
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
