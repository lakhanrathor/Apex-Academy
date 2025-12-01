import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Clock, HelpCircle, Lightbulb, Zap, Trophy, Star, RotateCcw } from "lucide-react";
import type { Quiz } from "@shared/schema";

interface QuizCardProps {
  quiz: Quiz;
  onStartQuiz: (quizId: string) => void;
}

export default function QuizCard({ quiz, onStartQuiz }: QuizCardProps) {
  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case "easy":
        return "bg-secondary/10 text-secondary";
      case "medium":
        return "bg-accent/10 text-accent";
      case "hard":
        return "bg-destructive/10 text-destructive";
      default:
        return "bg-primary/10 text-primary";
    }
  };

  const getDifficultyIcon = (difficulty: string) => {
    switch (difficulty) {
      case "easy":
        return <Lightbulb className="w-6 h-6 text-secondary" />;
      case "medium":
        return <HelpCircle className="w-6 h-6 text-accent" />;
      case "hard":
        return <HelpCircle className="w-6 h-6 text-destructive" />;
      default:
        return <Lightbulb className="w-6 h-6 text-primary" />;
    }
  };

  return (
    <Card className="shadow-sm hover:shadow-md transition-shadow" data-testid={`card-quiz-${quiz.id}`}>
      <CardHeader>
        <div className="flex items-center justify-between mb-4">
          <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
            {getDifficultyIcon(quiz.difficulty)}
          </div>
          <Badge className={getDifficultyColor(quiz.difficulty)} data-testid={`badge-difficulty-${quiz.difficulty}`}>
            {quiz.difficulty.charAt(0).toUpperCase() + quiz.difficulty.slice(1)}
          </Badge>
        </div>
        <h3 className="text-lg font-semibold mb-2" data-testid={`text-quiz-title-${quiz.id}`}>
          {quiz.title}
        </h3>
        <p className="text-muted-foreground text-sm mb-4" data-testid={`text-quiz-description-${quiz.id}`}>
          {quiz.description}
        </p>
      </CardHeader>
      <CardContent>
        <div className="space-y-3 mb-4">
          <div className="flex justify-between text-sm text-muted-foreground">
            <span className="flex items-center space-x-1" data-testid={`text-question-count-${quiz.id}`}>
              <HelpCircle className="w-4 h-4" />
              <span>{quiz.questionCount} Questions</span>
            </span>
            <span className="flex items-center space-x-1" data-testid={`text-duration-${quiz.id}`}>
              <Clock className="w-4 h-4" />
              <span>{quiz.duration}s per question</span>
            </span>
          </div>
          
          {/* Gamification Features */}
          <div className="flex flex-wrap gap-2">
            {quiz.showInstantFeedback && (
              <Badge variant="outline" className="text-xs" data-testid={`badge-instant-feedback-${quiz.id}`}>
                <Zap className="w-3 h-3 mr-1" />
                Instant Feedback
              </Badge>
            )}
            {quiz.enableBadges && (
              <Badge variant="outline" className="text-xs" data-testid={`badge-badges-${quiz.id}`}>
                <Trophy className="w-3 h-3 mr-1" />
                Badges
              </Badge>
            )}
            {quiz.enableStreaks && (
              <Badge variant="outline" className="text-xs" data-testid={`badge-streaks-${quiz.id}`}>
                <Star className="w-3 h-3 mr-1" />
                Streaks
              </Badge>
            )}
            {quiz.allowUnlimitedAttempts ? (
              <Badge variant="outline" className="text-xs" data-testid={`badge-unlimited-${quiz.id}`}>
                <RotateCcw className="w-3 h-3 mr-1" />
                Unlimited
              </Badge>
            ) : (
              <Badge variant="outline" className="text-xs" data-testid={`badge-attempts-${quiz.id}`}>
                <RotateCcw className="w-3 h-3 mr-1" />
                {quiz.maxAttempts} {quiz.maxAttempts === 1 ? 'attempt' : 'attempts'}
              </Badge>
            )}
          </div>
          
          <div className="text-xs text-muted-foreground flex items-center space-x-1">
            <Trophy className="w-3 h-3" />
            <span>{quiz.pointsPerQuestion} points per question • {quiz.passingScore}% to pass</span>
          </div>
        </div>
        
        <Button
          className="w-full"
          onClick={() => onStartQuiz(quiz.id)}
          data-testid={`button-start-quiz-${quiz.id}`}
        >
          Start Quiz
        </Button>
      </CardContent>
    </Card>
  );
}
