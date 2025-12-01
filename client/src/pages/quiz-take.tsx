import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRoute } from 'wouter';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Clock, CheckCircle, XCircle, RotateCcw, Star, Trophy, Zap, Target } from 'lucide-react';
import type { Quiz } from '@shared/schema';

interface QuizQuestion {
  id: string;
  quizId: string;
  question: string;
  type: string;
  options: unknown;
  correctAnswer: string;
  explanation: string | null;
  marks: number | null;
  orderIndex: number;
}

interface QuizResult {
  result: {
    id: string;
    quizId: string;
    score: number;
    totalQuestions: number;
    percentage: number;
    completedAt: Date;
    studentName: string | null;
  };
  detailedResults: Array<{
    questionId: string;
    question: string;
    userAnswer: string;
    correctAnswer: string;
    isCorrect: boolean;
    explanation: string | null;
    marks: number;
  }>;
  summary: {
    totalQuestions: number;
    correctAnswers: number;
    percentage: number;
    grade: string;
  };
}

export default function QuizTake() {
  const [match, params] = useRoute('/quizzes/:id/take');
  const quizId = params?.id;
  
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [timeLeft, setTimeLeft] = useState(0);
  const [quizStarted, setQuizStarted] = useState(false);
  const [quizCompleted, setQuizCompleted] = useState(false);
  const [studentName, setStudentName] = useState('');
  const [showResults, setShowResults] = useState(false);
  const [quizResults, setQuizResults] = useState<QuizResult | null>(null);
  const [showInstantFeedback, setShowInstantFeedback] = useState(false);
  const [currentAnswerCorrect, setCurrentAnswerCorrect] = useState<boolean | null>(null);
  const [pointsEarned, setPointsEarned] = useState(0);
  const [streakCount, setStreakCount] = useState(0);
  const [randomizedQuestions, setRandomizedQuestions] = useState<QuizQuestion[]>([]);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch quiz details
  const { data: quiz } = useQuery<Quiz>({
    queryKey: ['/api/quizzes', quizId],
    enabled: !!quizId,
  });

  // Fetch quiz questions
  const { data: questions = [] } = useQuery<QuizQuestion[]>({
    queryKey: ['/api/quizzes', quizId, 'questions'],
    enabled: !!quizId,
  });

  // Submit quiz mutation
  const submitQuizMutation = useMutation({
    mutationFn: async (data: { quizId: string; answers: Record<string, string>; timeTaken: number; studentName: string; pointsEarned?: number; streakCount?: number }) => {
      const response = await fetch(`/api/quizzes/${data.quizId}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error('Failed to submit quiz');
      return response.json();
    },
    onSuccess: (result: QuizResult) => {
      setQuizResults(result);
      setShowResults(true);
      setQuizCompleted(true);
      // Invalidate quiz results cache so admin dashboard shows updated data
      queryClient.invalidateQueries({ queryKey: ["/api/quiz-results"] });
      toast({
        title: "Quiz Completed!",
        description: `You scored ${result.summary.percentage}% (${result.summary.grade})`,
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to submit quiz. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Randomize questions when quiz loads
  useEffect(() => {
    if (questions.length > 0 && quiz?.randomizeQuestions) {
      const shuffled = [...questions].sort(() => Math.random() - 0.5);
      setRandomizedQuestions(shuffled);
    } else {
      setRandomizedQuestions(questions);
    }
  }, [questions, quiz?.randomizeQuestions]);

  // Per-question timer effect for practice mode
  useEffect(() => {
    if (!quizStarted || quizCompleted || showInstantFeedback) {
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          // Auto-submit when question time is up - prevent infinite loop
          setTimeout(() => {
            if (currentQuestionIndex < randomizedQuestions.length - 1) {
              setCurrentQuestionIndex(prevIndex => prevIndex + 1);
              setShowInstantFeedback(false);
              setCurrentAnswerCorrect(null);
              setTimeLeft(quiz?.duration || 10);
            } else {
              // Submit quiz when it's the last question
              setQuizCompleted(true);
            }
          }, 0);
          return prev;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [quizStarted, quizCompleted, showInstantFeedback, currentQuestionIndex, randomizedQuestions.length, quiz?.duration]);

  if (!match || !quizId) {
    return <div>Quiz not found</div>;
  }

  const startQuiz = () => {
    if (!studentName.trim()) {
      toast({
        title: "Name Required",
        description: "Please enter your name before starting the quiz.",
        variant: "destructive",
      });
      return;
    }
    
    if (quiz) {
      setTimeLeft(quiz.duration || 10); // Per question duration in seconds
      setQuizStarted(true);
      setCurrentQuestionIndex(0);
      setAnswers({});
      setQuizCompleted(false);
      setShowResults(false);
      setQuizResults(null);
      setPointsEarned(0);
      setStreakCount(0);
    }
  };

  const handleAnswerChange = (questionId: string, answer: string) => {
    setAnswers(prev => ({
      ...prev,
      [questionId]: answer
    }));

    // For practice mode with instant feedback
    if (quiz?.showInstantFeedback) {
      const currentQuestion = randomizedQuestions[currentQuestionIndex];
      if (currentQuestion) {
        const isCorrect = answer === currentQuestion.correctAnswer;
        setCurrentAnswerCorrect(isCorrect);
        setShowInstantFeedback(true);
        
        if (isCorrect) {
          const points = quiz?.pointsPerQuestion || 10;
          setPointsEarned(prev => prev + points);
          setStreakCount(prev => prev + 1);
          // Removed popup message as requested by user
        } else {
          setStreakCount(0);
          // Removed popup message as requested by user
        }
      }
    }
  };

  const handleNextQuestion = () => {
    if (currentQuestionIndex < randomizedQuestions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
      setShowInstantFeedback(false);
      setCurrentAnswerCorrect(null);
      setTimeLeft(quiz?.duration || 10);
    } else {
      handleSubmitQuiz();
    }
  };

  const handleSubmitQuiz = () => {
    if (!quiz) return;

    const totalTimeSpent = randomizedQuestions.length * (quiz.duration || 10);
    submitQuizMutation.mutate({
      quizId: quiz.id,
      answers,
      timeTaken: totalTimeSpent,
      studentName,
      pointsEarned,
      streakCount,
    });
  };



  const getAnswerOptions = (options: unknown): string[] => {
    if (Array.isArray(options)) return options;
    if (typeof options === 'string') {
      try {
        const parsed = JSON.parse(options);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }
    return [];
  };

  // Show results page
  if (showResults && quizResults) {
    return (
      <div className="min-h-screen py-16 bg-muted/30">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <Card>
            <CardHeader className="text-center">
              <CardTitle className="text-2xl text-green-600 dark:text-green-400">Quiz Completed!</CardTitle>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
                <div className="text-center">
                  <div className="text-3xl font-bold text-green-600">{quizResults.summary.percentage}%</div>
                  <div className="text-sm text-muted-foreground">Score</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-blue-600">{quizResults.summary.grade}</div>
                  <div className="text-sm text-muted-foreground">Grade</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold">{quizResults.summary.correctAnswers}/{quizResults.summary.totalQuestions}</div>
                  <div className="text-sm text-muted-foreground">Correct</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-yellow-600">{(quizResults.summary as any).pointsEarned || 0}</div>
                  <div className="text-sm text-muted-foreground">Points</div>
                </div>
              </div>
              
              {/* Achievements Display */}
              {(quizResults.summary as any).badgesEarned && (quizResults.summary as any).badgesEarned.length > 0 && (
                <div className="mt-6 p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg border border-yellow-200 dark:border-yellow-800">
                  <h4 className="font-semibold text-yellow-800 dark:text-yellow-200 mb-2 flex items-center">
                    <Trophy className="w-4 h-4 mr-2" />
                    Badges Earned!
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {((quizResults.summary as any).badgesEarned || []).map((badge: string, index: number) => (
                      <Badge key={index} className="bg-yellow-200 text-yellow-800 hover:bg-yellow-300">
                        <Star className="w-3 h-3 mr-1" />
                        {badge}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
              
              {/* Streak Display */}
              {(quizResults.summary as any).streakCount > 0 && (
                <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                  <div className="flex items-center justify-center text-blue-800 dark:text-blue-200">
                    <Zap className="w-4 h-4 mr-2" />
                    <span className="font-semibold">Best Streak: {(quizResults.summary as any).streakCount} questions!</span>
                  </div>
                </div>
              )}
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <h3 className="text-lg font-semibold mb-4">Detailed Results:</h3>
                {quizResults.detailedResults.map((result, index) => (
                  <Card key={result.questionId} className="p-4">
                    <div className="flex items-start gap-3">
                      {result.isCorrect ? (
                        <CheckCircle className="w-5 h-5 text-green-500 mt-1 flex-shrink-0" />
                      ) : (
                        <XCircle className="w-5 h-5 text-red-500 mt-1 flex-shrink-0" />
                      )}
                      <div className="flex-1">
                        <p className="font-medium">{index + 1}. {result.question}</p>
                        <div className="mt-2 space-y-1 text-sm">
                          <p><span className="font-medium">Your Answer:</span> {result.userAnswer || 'Not answered'}</p>
                          <p><span className="font-medium">Correct Answer:</span> {result.correctAnswer}</p>
                          {result.explanation && (
                            <p className="text-blue-600 dark:text-blue-400">
                              <span className="font-medium">Explanation:</span> {result.explanation}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
              <div className="flex gap-3 mt-6">
                <Button onClick={() => window.history.back()} className="flex-1">
                  <RotateCcw className="w-4 h-4 mr-2" />
                  Back to Quizzes
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // Show quiz taking interface
  if (quizStarted && questions.length > 0) {
    const currentQuestion = questions[currentQuestionIndex];
    const progress = ((currentQuestionIndex + 1) / questions.length) * 100;
    const answerOptions = getAnswerOptions(currentQuestion.options);

    return (
      <div className="min-h-screen py-16 bg-muted/30">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Quiz Header */}
          <Card className="mb-6">
            <CardHeader>
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle>{quiz?.title}</CardTitle>
                  <p className="text-muted-foreground">{quiz?.subject} • {quiz?.difficulty}</p>
                  {/* Live Stats */}
                  {quiz?.showInstantFeedback && (
                    <div className="flex items-center gap-4 mt-2 text-sm">
                      <div className="flex items-center text-blue-600">
                        <Zap className="w-4 h-4 mr-1" />
                        {pointsEarned} points
                      </div>
                      {streakCount > 0 && (
                        <div className="flex items-center text-green-600">
                          <Star className="w-4 h-4 mr-1" />
                          {streakCount} streak
                        </div>
                      )}
                    </div>
                  )}
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                    {timeLeft}s
                  </div>
                  <p className="text-sm text-muted-foreground">Question Time</p>
                </div>
              </div>
              <div className="mt-4">
                <div className="flex justify-between text-sm text-muted-foreground mb-1">
                  <span>Question {currentQuestionIndex + 1} of {questions.length}</span>
                  <span>{progress.toFixed(0)}% Complete</span>
                </div>
                <Progress value={progress} className="h-2" />
              </div>
            </CardHeader>
          </Card>

          {/* Current Question */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">
                {currentQuestion.question}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {currentQuestion.type === 'mcq' && answerOptions.length > 0 ? (
                <RadioGroup
                  value={answers[currentQuestion.id] || ''}
                  onValueChange={(value) => handleAnswerChange(currentQuestion.id, value)}
                  className="space-y-3"
                >
                  {answerOptions.map((option, index) => (
                    <div key={index} className="flex items-center space-x-2">
                      <RadioGroupItem 
                        value={option} 
                        id={`option-${index}`}
                        data-testid={`option-${index}`}
                      />
                      <Label 
                        htmlFor={`option-${index}`} 
                        className="flex-1 cursor-pointer p-3 rounded border hover:bg-muted"
                      >
                        {option}
                      </Label>
                    </div>
                  ))}
                </RadioGroup>
              ) : currentQuestion.type === 'true_false' || currentQuestion.type === 'true-false' || currentQuestion.type === 'boolean' ? (
                <div>
                  <Label className="text-base font-medium mb-3 block">Choose your answer:</Label>
                  <RadioGroup
                    value={answers[currentQuestion.id] || ''}
                    onValueChange={(value) => handleAnswerChange(currentQuestion.id, value)}
                    className="space-y-3"
                  >
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem 
                        value="true" 
                        id="true-option"
                        data-testid="option-true"
                      />
                      <Label 
                        htmlFor="true-option" 
                        className="flex-1 cursor-pointer p-3 rounded border hover:bg-muted bg-green-50 hover:bg-green-100 dark:bg-green-900/20 dark:hover:bg-green-900/30"
                      >
                        ✓ True
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem 
                        value="false" 
                        id="false-option"
                        data-testid="option-false"
                      />
                      <Label 
                        htmlFor="false-option" 
                        className="flex-1 cursor-pointer p-3 rounded border hover:bg-muted bg-red-50 hover:bg-red-100 dark:bg-red-900/20 dark:hover:bg-red-900/30"
                      >
                        ✗ False
                      </Label>
                    </div>
                  </RadioGroup>
                </div>
              ) : (
                <div>
                  <Label htmlFor="answer">Your Answer:</Label>
                  <Input
                    id="answer"
                    value={answers[currentQuestion.id] || ''}
                    onChange={(e) => handleAnswerChange(currentQuestion.id, e.target.value)}
                    placeholder="Type your answer here..."
                    className="mt-2"
                    data-testid="text-answer-input"
                  />
                </div>
              )}

              <div className="flex justify-between mt-6">
                <Button
                  variant="outline"
                  onClick={() => {
                    setCurrentQuestionIndex(prev => Math.max(0, prev - 1));
                    setTimeLeft(quiz?.duration || 10);
                    setShowInstantFeedback(false);
                    setCurrentAnswerCorrect(null);
                  }}
                  disabled={currentQuestionIndex === 0}
                  data-testid="button-previous"
                >
                  Previous
                </Button>
                
                {currentQuestionIndex === questions.length - 1 ? (
                  <Button
                    onClick={handleSubmitQuiz}
                    disabled={submitQuizMutation.isPending}
                    data-testid="button-submit-quiz"
                  >
                    {submitQuizMutation.isPending ? 'Submitting...' : 'Submit Quiz'}
                  </Button>
                ) : (
                  <Button
                    onClick={() => {
                      setCurrentQuestionIndex(prev => Math.min(questions.length - 1, prev + 1));
                      setTimeLeft(quiz?.duration || 10);
                      setShowInstantFeedback(false);
                      setCurrentAnswerCorrect(null);
                    }}
                    data-testid="button-next"
                  >
                    Next
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // Show quiz start interface
  return (
    <div className="min-h-screen py-16 bg-muted/30">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8">
        <Card>
          <CardHeader className="text-center">
            <CardTitle className="text-2xl">{quiz?.title}</CardTitle>
            <p className="text-muted-foreground">{quiz?.description}</p>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {/* Quiz Info */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-center">
                <div>
                  <div className="text-2xl font-bold">{quiz?.duration}s</div>
                  <div className="text-sm text-muted-foreground">Per Question</div>
                </div>
                <div>
                  <div className="text-2xl font-bold">{quiz?.questionCount}</div>
                  <div className="text-sm text-muted-foreground">Questions</div>
                </div>
                <div>
                  <div className="text-2xl font-bold capitalize">{quiz?.difficulty}</div>
                  <div className="text-sm text-muted-foreground">Level</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-yellow-600">{quiz?.pointsPerQuestion || 10}</div>
                  <div className="text-sm text-muted-foreground">Points Each</div>
                </div>
              </div>
              
              {/* Gamification Features Preview */}
              {(quiz?.showInstantFeedback || quiz?.enableBadges || quiz?.enableStreaks) && (
                <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                  <h4 className="font-semibold text-blue-800 dark:text-blue-200 mb-2">🎮 Quiz Features</h4>
                  <div className="flex flex-wrap gap-2 text-sm">
                    {quiz.showInstantFeedback && (
                      <span className="text-blue-700 dark:text-blue-300">⚡ Instant feedback</span>
                    )}
                    {quiz.enableBadges && (
                      <span className="text-blue-700 dark:text-blue-300">🏆 Earn badges</span>
                    )}
                    {quiz.enableStreaks && (
                      <span className="text-blue-700 dark:text-blue-300">🔥 Build streaks</span>
                    )}
                  </div>
                  <div className="text-xs text-blue-600 dark:text-blue-400 mt-2">
                    Score {quiz.passingScore}% or higher to pass!
                  </div>
                </div>
              )}

              {/* Student Name Input */}
              <div>
                <Label htmlFor="student-name">Your Name</Label>
                <Input
                  id="student-name"
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  placeholder="Enter your name"
                  className="mt-2"
                  data-testid="input-student-name"
                />
              </div>

              {/* Start Button */}
              <Button 
                onClick={startQuiz}
                disabled={!studentName.trim() || questions.length === 0}
                className="w-full"
                size="lg"
                data-testid="button-start-quiz"
              >
                Start Quiz
              </Button>

              {questions.length === 0 && (
                <p className="text-center text-muted-foreground text-sm">
                  No questions available for this quiz.
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}