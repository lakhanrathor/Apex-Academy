import { useEffect, useState } from "react";
import { Clock } from "lucide-react";

interface TestTimerProps {
  duration: number; // in minutes
  onTimeUp: () => void;
  isRunning: boolean;
}

export default function TestTimer({ duration, onTimeUp, isRunning }: TestTimerProps) {
  const [timeLeft, setTimeLeft] = useState(duration * 60); // convert to seconds

  useEffect(() => {
    if (!isRunning) return;

    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          onTimeUp();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isRunning, onTimeUp]);

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  };

  const getTimeColor = () => {
    if (timeLeft < 300) return "text-destructive"; // Less than 5 minutes
    if (timeLeft < 900) return "text-accent"; // Less than 15 minutes
    return "text-primary";
  };

  return (
    <div className={`flex items-center space-x-2 font-mono text-lg font-bold ${getTimeColor()}`} data-testid="timer-display">
      <Clock className="w-5 h-5" />
      <span>{formatTime(timeLeft)}</span>
    </div>
  );
}
