import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Progress } from "@/components/ui/progress";
import { AlertDialog, AlertDialogAction, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Clock, FileText, BarChart3, Calendar, Trophy, Target, Zap, Star, Sparkles, Rocket, Award, Brain, AlertTriangle, CheckCircle, XCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import TestTimer from "@/components/test-timer";
import type { Test, TestResult } from "@shared/schema";

interface TestQuestion {
  id: string;
  testId: string;
  question: string;
  type: string;
  options: unknown;
  correctAnswer: string;
  explanation: string | null;
  marks: number | null;
  orderIndex: number;
}

interface TestSubmissionResult {
  result: TestResult;
  analytics: {
    totalMarks: number;
    scoredMarks: number;
    percentage: number;
    accuracy: number;
    timeTaken: number;
    subjectAnalysis: { [key: string]: { correct: number; total: number } };
    weakAreas: string[];
    negativeMarkingApplied: boolean;
    isPassed: boolean;
    passingPercentage: number;
  };
}

export default function Tests() {
  const [activeTest, setActiveTest] = useState<Test | null>(null);
  const [isTestRunning, setIsTestRunning] = useState(false);
  const [testQuestions, setTestQuestions] = useState<TestQuestion[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [showConfirmSubmit, setShowConfirmSubmit] = useState(false);
  const [testResults, setTestResults] = useState<TestSubmissionResult | null>(null);
  const [showResults, setShowResults] = useState(false);
  const [testStartTime, setTestStartTime] = useState<number>(0);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: tests, isLoading: testsLoading } = useQuery<Test[]>({
    queryKey: ["/api/tests"],
  });

  const { data: allTestResults, isLoading: resultsLoading } = useQuery<TestResult[]>({
    queryKey: ["/api/test-results"],
  });

  // Fetch test questions
  const { data: testQuestionsData } = useQuery<TestQuestion[]>({
    queryKey: ["/api/tests", activeTest?.id, "questions"],
    enabled: !!activeTest?.id,
  });

  // Submit test mutation
  const submitTestMutation = useMutation({
    mutationFn: async (data: { testId: string; answers: Record<string, string>; timeTaken: number; userId?: string }) => {
      const response = await fetch(`/api/tests/${data.testId}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error("Failed to submit test");
      return response.json();
    },
    onSuccess: (result: TestSubmissionResult) => {
      setTestResults(result);
      setShowResults(true);
      setIsTestRunning(false);
      queryClient.invalidateQueries({ queryKey: ["/api/test-results"] });
      toast({
        title: "Test Completed! 📊",
        description: `You scored ${result.analytics.percentage}% with ${result.analytics.accuracy}% accuracy`,
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to submit test. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Load test questions when test starts
  useEffect(() => {
    if (testQuestionsData && activeTest) {
      // Shuffle questions if enabled
      let questions = [...testQuestionsData];
      if (activeTest.shuffleQuestions) {
        questions = questions.sort(() => Math.random() - 0.5);
      }
      setTestQuestions(questions);
    }
  }, [testQuestionsData, activeTest]);

  const startTest = (test: Test) => {
    setActiveTest(test);
    setCurrentQuestionIndex(0);
    setAnswers({});
    setTestStartTime(Date.now());
    setIsTestRunning(true);
    setShowResults(false);
    setTestResults(null);
    toast({
      title: "Test Started 📝",
      description: `You have ${test.duration} minutes to complete this test. Good luck!`,
    });
  };

  const handleTimeUp = () => {
    if (activeTest && isTestRunning) {
      handleSubmitTest(true); // Auto-submit when time is up
    }
  };

  const handleAnswerChange = (questionId: string, answer: string) => {
    setAnswers(prev => ({
      ...prev,
      [questionId]: answer
    }));
  };

  const handleSubmitTest = (autoSubmit = false) => {
    if (!activeTest) return;

    const timeTaken = Math.floor((Date.now() - testStartTime) / 60000); // Convert to minutes
    
    if (autoSubmit) {
      toast({
        title: "Time's Up! ⏰",
        description: "Your test has been automatically submitted.",
        variant: "destructive",
      });
    }

    submitTestMutation.mutate({
      testId: activeTest.id,
      answers,
      timeTaken,
      userId: undefined // TODO: Add user authentication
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

  const formatDate = (date: string | Date) => {
    return new Date(date).toLocaleDateString("en-IN");
  };

  // Show test results with detailed analytics
  if (showResults && testResults) {
    return (
      <div className="min-h-screen py-16 bg-muted/30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <Card>
            <CardHeader className="text-center">
              <CardTitle className={`text-2xl ${testResults.analytics.isPassed ? 'text-green-600' : 'text-orange-600'}`}>
                {testResults.analytics.isPassed ? '🎉 Test Completed - Passed!' : '📊 Test Completed'}
              </CardTitle>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
                <div className="text-center">
                  <div className="text-3xl font-bold text-blue-600">{testResults.analytics.percentage}%</div>
                  <div className="text-sm text-muted-foreground">Final Score</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-green-600">{testResults.analytics.accuracy}%</div>
                  <div className="text-sm text-muted-foreground">Accuracy</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold">{testResults.result.correctAnswers}/{testResults.result.totalQuestions}</div>
                  <div className="text-sm text-muted-foreground">Correct</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-orange-600">{testResults.analytics.timeTaken}min</div>
                  <div className="text-sm text-muted-foreground">Time Taken</div>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {/* Performance Analysis */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg flex items-center">
                        <BarChart3 className="w-5 h-5 mr-2" />
                        Performance Breakdown
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        <div className="flex justify-between items-center">
                          <span>Total Marks:</span>
                          <span className="font-semibold">{testResults.analytics.totalMarks}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span>Scored Marks:</span>
                          <span className="font-semibold text-green-600">{testResults.analytics.scoredMarks}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span>Passing Score:</span>
                          <span className="font-semibold">{testResults.analytics.passingPercentage}%</span>
                        </div>
                        {testResults.analytics.negativeMarkingApplied && (
                          <div className="p-2 bg-yellow-50 rounded border border-yellow-200">
                            <span className="text-sm text-yellow-800">⚠️ Negative marking was applied</span>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg flex items-center">
                        <Target className="w-5 h-5 mr-2" />
                        Areas to Improve
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      {testResults.analytics.weakAreas.length > 0 ? (
                        <div className="space-y-2">
                          {testResults.analytics.weakAreas.map((area, index) => (
                            <Badge key={index} variant="outline" className="mr-2">
                              {area}
                            </Badge>
                          ))}
                          <p className="text-sm text-muted-foreground mt-3">
                            Focus on these areas for better performance in future tests.
                          </p>
                        </div>
                      ) : (
                        <div className="text-center py-4">
                          <Trophy className="w-8 h-8 text-yellow-500 mx-auto mb-2" />
                          <p className="text-sm text-green-600 font-semibold">Excellent! No weak areas identified.</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>

                <div className="flex gap-3">
                  <Button 
                    onClick={() => {
                      setActiveTest(null);
                      setIsTestRunning(false);
                      setShowResults(false);
                      setTestResults(null);
                    }}
                    className="flex-1"
                  >
                    Back to Tests
                  </Button>
                  {activeTest && !testResults.analytics.isPassed && (
                    <Button 
                      onClick={() => startTest(activeTest)}
                      variant="outline"
                      className="flex-1"
                    >
                      Retake Test
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // Show test-taking interface
  if (activeTest && isTestRunning && testQuestions.length > 0) {
    const currentQuestion = testQuestions[currentQuestionIndex];
    const progress = ((currentQuestionIndex + 1) / testQuestions.length) * 100;
    const answerOptions = getAnswerOptions(currentQuestion.options);
    const isLastQuestion = currentQuestionIndex === testQuestions.length - 1;
    const answeredQuestions = Object.keys(answers).length;

    return (
      <div className="min-h-screen bg-background">
        {/* Test Header */}
        <div className="bg-card border-b border-border p-4 sticky top-0 z-10">
          <div className="max-w-7xl mx-auto flex justify-between items-center">
            <div>
              <h1 className="text-xl font-bold" data-testid="text-active-test-title">{activeTest.title}</h1>
              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                <span>Question {currentQuestionIndex + 1} of {testQuestions.length}</span>
                <span>{answeredQuestions} answered</span>
                {activeTest.negativeMarking && (
                  <Badge variant="outline" className="text-xs">
                    <AlertTriangle className="w-3 h-3 mr-1" />
                    Negative marking: -{(activeTest.negativeMarkingRatio || 25) / 100} marks
                  </Badge>
                )}
              </div>
            </div>
            <div className="flex items-center gap-4">
              <TestTimer
                duration={activeTest.duration}
                onTimeUp={handleTimeUp}
                isRunning={isTestRunning}
              />
              <Button
                onClick={() => setShowConfirmSubmit(true)}
                variant="outline"
                size="sm"
              >
                Submit Test
              </Button>
            </div>
          </div>
          
          {/* Progress Bar */}
          <div className="mt-4">
            <div className="flex justify-between text-sm text-muted-foreground mb-1">
              <span>Progress</span>
              <span>{progress.toFixed(0)}% Complete</span>
            </div>
            <Progress value={progress} className="h-2" />
          </div>
        </div>
        
        <div className="max-w-4xl mx-auto p-6">
          {/* Current Question */}
          <Card>
            <CardHeader>
              <div className="flex justify-between items-start">
                <CardTitle className="text-lg">
                  Q{currentQuestionIndex + 1}. {currentQuestion.question}
                </CardTitle>
                <Badge variant="secondary">
                  {currentQuestion.marks || 1} mark{(currentQuestion.marks || 1) > 1 ? 's' : ''}
                </Badge>
              </div>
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
              ) : currentQuestion.type === 'true_false' ? (
                <div>
                  <Label className="text-sm font-medium text-gray-700 mb-3 block">Choose your answer:</Label>
                  <RadioGroup
                    value={answers[currentQuestion.id] || ''}
                    onValueChange={(value) => handleAnswerChange(currentQuestion.id, value)}
                    className="space-y-3"
                  >
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem 
                        value="True" 
                        id="true-option"
                        data-testid="option-true"
                      />
                      <Label 
                        htmlFor="true-option" 
                        className="flex-1 cursor-pointer p-4 rounded border hover:bg-green-50 transition-colors flex items-center gap-3"
                      >
                        <CheckCircle className="w-5 h-5 text-green-600" />
                        <span className="font-medium">True</span>
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem 
                        value="False" 
                        id="false-option"
                        data-testid="option-false"
                      />
                      <Label 
                        htmlFor="false-option" 
                        className="flex-1 cursor-pointer p-4 rounded border hover:bg-red-50 transition-colors flex items-center gap-3"
                      >
                        <XCircle className="w-5 h-5 text-red-600" />
                        <span className="font-medium">False</span>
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

              {/* Navigation */}
              <div className="flex justify-between mt-6">
                <Button
                  variant="outline"
                  onClick={() => setCurrentQuestionIndex(prev => Math.max(0, prev - 1))}
                  disabled={currentQuestionIndex === 0}
                  data-testid="button-previous"
                >
                  Previous
                </Button>
                
                {isLastQuestion ? (
                  <Button
                    onClick={() => setShowConfirmSubmit(true)}
                    className="bg-green-600 hover:bg-green-700"
                    data-testid="button-submit-test"
                  >
                    Submit Test
                  </Button>
                ) : (
                  <Button
                    onClick={() => setCurrentQuestionIndex(prev => Math.min(testQuestions.length - 1, prev + 1))}
                    data-testid="button-next"
                  >
                    Next
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Submit Confirmation Dialog */}
        <AlertDialog open={showConfirmSubmit} onOpenChange={setShowConfirmSubmit}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Submit Test?</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to submit your test? You have answered {answeredQuestions} out of {testQuestions.length} questions.
                {answeredQuestions < testQuestions.length && (
                  <span className="block mt-2 text-orange-600 font-semibold">
                    ⚠️ You have {testQuestions.length - answeredQuestions} unanswered questions.
                  </span>
                )}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <Button variant="outline" onClick={() => setShowConfirmSubmit(false)}>
                Continue Test
              </Button>
              <AlertDialogAction onClick={() => {
                setShowConfirmSubmit(false);
                handleSubmitTest();
              }}>
                Submit Test
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    );
  }

  return (
    <div className="min-h-screen py-16 bg-gradient-to-br from-orange-50 via-red-50 to-pink-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16 slide-up">
          <div className="inline-flex items-center gap-2 bg-gradient-to-r from-orange-100 to-red-100 rounded-full px-6 py-2 mb-6">
            <Trophy className="w-5 h-5 text-orange-600" />
            <span className="text-orange-600 font-medium">Challenge Yourself</span>
          </div>
          <h1 className="text-4xl lg:text-5xl font-bold bg-gradient-to-r from-orange-600 via-red-600 to-pink-600 bg-clip-text text-transparent mb-4" data-testid="text-tests-title">
            🏆 Test Series & Mock Exams
          </h1>
          <p className="text-lg text-gray-600 max-w-3xl mx-auto leading-relaxed" data-testid="text-tests-subtitle">
            Test your knowledge with timed exams, get instant results, and track your progress with detailed performance analysis | परीक्षा के लिए तैयार हों और सफलता पाएं
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-8 mb-16">
          <Card className="enhanced-card scale-hover group overflow-hidden" data-testid="card-mock-tests">
            <div className="relative overflow-hidden">
              <img 
                src="https://images.unsplash.com/photo-1434030216411-0b793f4b4173?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&w=600&h=300" 
                alt="Students taking exam" 
                className="w-full h-48 object-cover group-hover:scale-110 transition-transform duration-500"
                data-testid="img-mock-tests"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent"></div>
              <div className="absolute bottom-4 left-4 text-white">
                <div className="flex items-center gap-2">
                  <Target className="w-6 h-6" />
                  <span className="font-bold text-lg">Mock Tests</span>
                </div>
              </div>
            </div>
            <CardContent className="p-8">
              <h3 className="text-2xl font-bold mb-4 flex items-center gap-2" data-testid="text-mock-tests-title">
                🎯 Subject-wise Mock Tests
                <Sparkles className="w-6 h-6 text-yellow-500 animate-pulse" />
              </h3>
              <p className="text-gray-600 mb-6 leading-relaxed" data-testid="text-mock-tests-description">
                🚀 Challenge yourself with complete mock tests for each subject featuring real exam patterns, time limits, and instant scoring
              </p>
              <div className="bg-gradient-to-r from-orange-50 to-red-50 rounded-2xl p-6 mb-6">
                <h4 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                  <Award className="w-5 h-5 text-orange-600" />
                  Test Features
                </h4>
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-blue-600" />
                      <span className="font-medium text-gray-700">Duration:</span>
                    </div>
                    <span className="font-bold text-blue-600">3 hours</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-green-600" />
                      <span className="font-medium text-gray-700">Questions:</span>
                    </div>
                    <span className="font-bold text-green-600">100 questions</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <BarChart3 className="w-4 h-4 text-purple-600" />
                      <span className="font-medium text-gray-700">Marking:</span>
                    </div>
                    <span className="font-bold text-purple-600">+4 / -1</span>
                  </div>
                </div>
              </div>
              
              <div className="space-y-4">
                {testsLoading ? (
                  Array.from({ length: 3 }).map((_, i) => (
                    <Skeleton key={i} className="h-16 w-full rounded-xl" />
                  ))
                ) : (
                  tests?.slice(0, 3).map((test, index) => {
                    const gradients = [
                      'from-blue-500 to-cyan-500',
                      'from-purple-500 to-pink-500', 
                      'from-green-500 to-emerald-500'
                    ];
                    return (
                      <Button
                        key={test.id}
                        className={`w-full justify-between h-auto p-4 rounded-xl bg-gradient-to-r ${gradients[index]} hover:opacity-90 text-white shadow-lg hover:shadow-xl transition-all duration-300 group`}
                        onClick={() => startTest(test)}
                        data-testid={`button-start-test-${test.id}`}
                      >
                        <div className="text-left flex items-center gap-3">
                          <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                            <Brain className="w-5 h-5" />
                          </div>
                          <div>
                            <div className="font-bold">{test.title}</div>
                            <div className="text-white/90 text-sm">{test.subject} • Class {test.class}</div>
                          </div>
                        </div>
                        <div className="text-right flex items-center gap-2">
                          <div className="text-sm">
                            <Clock className="w-4 h-4 inline mr-1" />
                            {test.duration} min
                          </div>
                          <Rocket className="w-5 h-5 group-hover:animate-bounce" />
                        </div>
                      </Button>
                    )
                  })
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="enhanced-card scale-hover group overflow-hidden" data-testid="card-previous-papers">
            <div className="relative overflow-hidden">
              <img 
                src="https://images.unsplash.com/photo-1434626881859-194d67b2b86f?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&w=600&h=300" 
                alt="Sample answer sheets" 
                className="w-full h-48 object-cover group-hover:scale-110 transition-transform duration-500"
                data-testid="img-previous-papers"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent"></div>
              <div className="absolute bottom-4 left-4 text-white">
                <div className="flex items-center gap-2">
                  <Calendar className="w-6 h-6" />
                  <span className="font-bold text-lg">Previous Papers</span>
                </div>
              </div>
            </div>
            <CardContent className="p-8">
              <h3 className="text-2xl font-bold mb-4 flex items-center gap-2" data-testid="text-previous-papers-title">
                📅 Previous Year Papers
                <Star className="w-6 h-6 text-yellow-500 animate-pulse" />
              </h3>
              <p className="text-gray-600 mb-6 leading-relaxed" data-testid="text-previous-papers-description">
                💯 Master the exam patterns by practicing with actual board exam papers from previous years, complete with detailed solutions
              </p>
              <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-2xl p-6 mb-6">
                <h4 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-green-600" />
                  Paper Features
                </h4>
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-blue-600" />
                      <span className="font-medium text-gray-700">Years Available:</span>
                    </div>
                    <span className="font-bold text-blue-600">2019-2024</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <Zap className="w-4 h-4 text-green-600" />
                      <span className="font-medium text-gray-700">Solutions:</span>
                    </div>
                    <span className="font-bold text-green-600">Step-by-step</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <BarChart3 className="w-4 h-4 text-purple-600" />
                      <span className="font-medium text-gray-700">Analysis:</span>
                    </div>
                    <span className="font-bold text-purple-600">AI-Powered</span>
                  </div>
                </div>
              </div>
              <Button className="w-full bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white shadow-lg hover:shadow-xl transition-all duration-300 group" data-testid="button-browse-papers">
                <FileText className="w-4 h-4 mr-2 group-hover:scale-110 transition-transform" />
                Explore Previous Papers
                <Sparkles className="w-4 h-4 ml-2 group-hover:animate-pulse" />
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Enhanced Recent Test Results */}
        <Card className="enhanced-card overflow-hidden" data-testid="card-test-results">
          <div className="bg-gradient-to-r from-indigo-500 to-purple-500 p-6 text-white">
            <h3 className="text-2xl font-bold flex items-center gap-3" data-testid="text-recent-results-title">
              <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                <BarChart3 className="w-6 h-6" />
              </div>
              📈 Performance Dashboard
            </h3>
            <p className="text-white/90 mt-2">Track your progress and celebrate your achievements</p>
          </div>
          <CardContent>
            {resultsLoading ? (
              <div className="space-y-4">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : allTestResults && allTestResults.length > 0 ? (
              <div className="overflow-x-auto">
                <Table className="border-separate border-spacing-y-2">
                  <TableHeader>
                    <TableRow className="border-none">
                      <TableHead className="bg-gray-50 rounded-l-lg font-bold text-gray-700">Test Name</TableHead>
                      <TableHead className="bg-gray-50 font-bold text-gray-700">Date</TableHead>
                      <TableHead className="bg-gray-50 font-bold text-gray-700">Score</TableHead>
                      <TableHead className="bg-gray-50 font-bold text-gray-700">Performance</TableHead>
                      <TableHead className="bg-gray-50 rounded-r-lg font-bold text-gray-700">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {allTestResults.slice(0, 5).map((result: TestResult, index: number) => {
                      const percentage = result.percentage;
                      const getPerformanceConfig = (perc: number) => {
                        if (perc >= 90) return { color: 'from-emerald-500 to-green-500', icon: '🏆', label: 'Excellent' };
                        if (perc >= 75) return { color: 'from-blue-500 to-cyan-500', icon: '🎆', label: 'Great' };
                        if (perc >= 50) return { color: 'from-yellow-500 to-orange-500', icon: '👍', label: 'Good' };
                        return { color: 'from-red-500 to-pink-500', icon: '💪', label: 'Keep Trying' };
                      };
                      const config = getPerformanceConfig(percentage);
                      
                      return (
                        <TableRow key={result.id} className="bg-white hover:bg-gray-50 border border-gray-100 rounded-lg shadow-sm hover:shadow-md transition-all" data-testid={`row-result-${result.id}`}>
                          <TableCell className="font-semibold text-gray-800 rounded-l-lg" data-testid={`text-result-test-${result.id}`}>
                            📝 {tests?.find(t => t.id === result.testId)?.title || "Test Challenge"}
                          </TableCell>
                          <TableCell className="text-gray-600" data-testid={`text-result-date-${result.id}`}>
                            {formatDate(result.completedAt!)}
                          </TableCell>
                          <TableCell className="font-bold text-indigo-600" data-testid={`text-result-score-${result.id}`}>
                            {result.score}/{result.totalQuestions}
                          </TableCell>
                          <TableCell>
                            <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gradient-to-r ${config.color} text-white text-sm font-medium`} data-testid={`badge-result-percentage-${result.id}`}>
                              <span>{config.icon}</span>
                              <span>{result.percentage}% {config.label}</span>
                            </div>
                          </TableCell>
                          <TableCell className="rounded-r-lg">
                            <Button variant="outline" size="sm" className="hover:bg-indigo-50 hover:border-indigo-300 hover:text-indigo-600 transition-all group" data-testid={`button-view-details-${result.id}`}>
                              <BarChart3 className="w-4 h-4 mr-2 group-hover:scale-110 transition-transform" />
                              View Analysis
                            </Button>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="text-center py-16">
                <div className="w-24 h-24 bg-gradient-to-br from-purple-100 to-indigo-100 rounded-full flex items-center justify-center mx-auto mb-6 animate-pulse">
                  <span className="text-4xl">📈</span>
                </div>
                <h3 className="text-xl font-bold text-gray-700 mb-3" data-testid="text-no-results">
                  Your journey starts here!
                </h3>
                <p className="text-gray-600 mb-6 max-w-md mx-auto" data-testid="text-no-results-description">
                  Take your first test to unlock your performance dashboard and track your amazing progress!
                </p>
                <Button className="bg-gradient-to-r from-purple-500 to-indigo-500 hover:from-purple-600 hover:to-indigo-600">
                  <Rocket className="w-4 h-4 mr-2" />
                  Start Your First Test
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
