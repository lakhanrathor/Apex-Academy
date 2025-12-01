import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { BookOpen, HelpCircle, FileText, CheckCircle, Lightbulb, Brain, Zap, Star, Trophy, Target, Sparkles, Rocket, ArrowLeft, ArrowRight, RotateCcw } from "lucide-react";
import { questionTypes } from "@/data/educational-content";
import type { Book, Chapter, Question } from "@shared/schema";

export default function QA() {
  const [selectedSubject, setSelectedSubject] = useState<string>("");
  const [selectedBook, setSelectedBook] = useState<string>("");
  const [selectedChapter, setSelectedChapter] = useState<string>("");
  const [practiceMode, setPracticeMode] = useState<string | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState<number>(0);

  const { data: books, isLoading: booksLoading } = useQuery<Book[]>({
    queryKey: ["/api/books"],
  });

  // Get unique subjects from books
  const subjects = Array.from(new Set(books?.map(book => book.subject) || []));
  
  // Filter books by selected subject
  const filteredBooks = books?.filter(book => 
    !selectedSubject || book.subject === selectedSubject
  ) || [];

  const { data: chapters, isLoading: chaptersLoading } = useQuery<Chapter[]>({
    queryKey: ["/api/books", selectedBook, "chapters"],
    queryFn: async () => {
      const response = await fetch(`/api/books/${selectedBook}/chapters`);
      if (!response.ok) throw new Error("Failed to fetch chapters");
      return response.json();
    },
    enabled: !!selectedBook,
  });

  const { data: questions, isLoading: questionsLoading } = useQuery<Question[]>({
    queryKey: ["/api/chapters", selectedChapter, "questions"],
    queryFn: async () => {
      const response = await fetch(`/api/chapters/${selectedChapter}/questions`);
      if (!response.ok) throw new Error("Failed to fetch questions");
      return response.json();
    },
    enabled: !!selectedChapter,
  });

  // Reset selections when subject changes
  const handleSubjectChange = (subject: string) => {
    setSelectedSubject(subject);
    setSelectedBook("");
    setSelectedChapter("");
    setPracticeMode(null);
  };

  // Reset chapter when book changes
  const handleBookChange = (bookId: string) => {
    setSelectedBook(bookId);
    setSelectedChapter("");
    setPracticeMode(null);
  };

  const getQuestionsByType = (type: string) => {
    if (!questions) return [];
    
    return questions.filter(q => {
      // If it's an MCQ, only show in MCQ section
      if (type === 'mcq') {
        return q.type === 'mcq';
      }
      
      // If it's questions_list, show questions without answers
      if (type === 'questions_list') {
        return !q.answer || q.answer.trim() === '';
      }
      
      // For short/long answers, categorize by marks regardless of stored type
      // (as long as it's not MCQ and has an answer)
      if (q.type === 'mcq' || !q.answer || q.answer.trim() === '') {
        return false;
      }
      
      const marks = q.marks || 1;
      if (type === 'short') {
        return marks <= 2;
      }
      
      if (type === 'long') {
        return marks >= 3;
      }
      
      return false;
    });
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "short":
        return <FileText className="w-5 h-5 mr-2 text-primary" />;
      case "long":
        return <BookOpen className="w-5 h-5 mr-2 text-secondary" />;
      case "mcq":
        return <CheckCircle className="w-5 h-5 mr-2 text-accent" />;
      case "questions_list":
        return <FileText className="w-5 h-5 mr-2 text-primary" />;
      default:
        return <HelpCircle className="w-5 h-5 mr-2 text-muted-foreground" />;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case "short":
        return "bg-primary text-primary-foreground hover:bg-primary/90";
      case "long":
        return "bg-secondary text-secondary-foreground hover:bg-secondary/90";
      case "mcq":
        return "bg-accent text-accent-foreground hover:bg-accent/90";
      case "questions_list":
        return "bg-primary text-primary-foreground hover:bg-primary/90";
      default:
        return "bg-primary text-primary-foreground hover:bg-primary/90";
    }
  };

  const selectedChapterData = chapters?.find(ch => ch.id === selectedChapter);
  const selectedBookData = books?.find(b => b.id === selectedBook);

  const startPractice = (type: string) => {
    const questionsOfType = getQuestionsByType(type);
    if (questionsOfType.length > 0) {
      setPracticeMode(type);
      setCurrentQuestionIndex(0);
    }
  };

  const exitPractice = () => {
    setPracticeMode(null);
    setCurrentQuestionIndex(0);
  };

  const nextQuestion = () => {
    const questionsOfType = getQuestionsByType(practiceMode!);
    if (currentQuestionIndex < questionsOfType.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    }
  };

  const prevQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
    }
  };

  if (practiceMode) {
    const practiceQuestions = getQuestionsByType(practiceMode);
    
    if (practiceQuestions.length === 0) {
      return (
        <div className="min-h-screen py-16 bg-gradient-to-br from-cyan-50 via-blue-50 to-purple-50 flex items-center justify-center">
          <Card className="max-w-md mx-auto text-center p-8">
            <h3 className="text-xl font-bold mb-4">No questions available</h3>
            <Button onClick={exitPractice}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Chapters
            </Button>
          </Card>
        </div>
      );
    }

    const typeConfig = {
      short: { gradient: 'from-blue-500 to-cyan-500', icon: '📋' },
      long: { gradient: 'from-purple-500 to-pink-500', icon: '📖' },
      mcq: { gradient: 'from-green-500 to-emerald-500', icon: '✅' },
      questions_list: { gradient: 'from-yellow-500 to-orange-500', icon: '📋' }
    };
    const config = typeConfig[practiceMode as keyof typeof typeConfig] || typeConfig.short;

    // For questions_list mode, show 5 questions per slide
    if (practiceMode === 'questions_list') {
      const questionsPerSlide = 5;
      const totalSlides = Math.ceil(practiceQuestions.length / questionsPerSlide);
      const currentSlide = Math.floor(currentQuestionIndex / questionsPerSlide);
      const slideStartIndex = currentSlide * questionsPerSlide;
      const slideEndIndex = Math.min(slideStartIndex + questionsPerSlide, practiceQuestions.length);
      const currentSlideQuestions = practiceQuestions.slice(slideStartIndex, slideEndIndex);

      const nextSlide = () => {
        if (currentSlide < totalSlides - 1) {
          setCurrentQuestionIndex((currentSlide + 1) * questionsPerSlide);
        }
      };

      const prevSlide = () => {
        if (currentSlide > 0) {
          setCurrentQuestionIndex((currentSlide - 1) * questionsPerSlide);
        }
      };

      return (
        <div className="min-h-screen py-16 bg-gradient-to-br from-cyan-50 via-blue-50 to-purple-50">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            {/* Header */}
            <div className="flex items-center justify-between mb-8">
              <Button 
                variant="outline" 
                onClick={exitPractice}
                className="flex items-center gap-2"
                data-testid="button-back-to-chapters"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to Chapters
              </Button>
              <div className={`px-4 py-2 rounded-full bg-gradient-to-r ${config.gradient} text-white font-medium`}>
                {config.icon} Questions List
              </div>
            </div>

            {/* Questions List Card */}
            <Card className="enhanced-card mb-6">
              <div className={`bg-gradient-to-r ${config.gradient} p-6 text-white`}>
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold" data-testid="text-practice-title">
                    Questions {slideStartIndex + 1}-{slideEndIndex} of {practiceQuestions.length}
                  </h2>
                  <div className="text-white/80">
                    Chapter {selectedChapterData?.chapterNumber} • {selectedChapterData?.title}
                  </div>
                </div>
              </div>
              <CardContent className="p-8">
                <div className="space-y-8">
                  {currentSlideQuestions.map((question, index) => {
                    const questionNumber = slideStartIndex + index + 1;
                    return (
                      <div key={question.id} className="border-b border-gray-200 pb-6 last:border-b-0 last:pb-0">
                        <div className="flex items-start gap-4">
                          <div className="flex-shrink-0 w-8 h-8 bg-gradient-to-r from-yellow-500 to-orange-500 text-white rounded-full flex items-center justify-center font-bold text-sm">
                            {questionNumber}
                          </div>
                          <div className="flex-1">
                            <h3 className="text-lg font-semibold mb-3 text-gray-800" data-testid={`text-question-${questionNumber}`}>
                              {String(question.question)}
                            </h3>
                            
                            {question.type === 'mcq' && question.options && Array.isArray(question.options) && (
                              <div className="space-y-2 mb-4">
                                <h4 className="font-medium text-gray-700 text-sm">Options:</h4>
                                {(question.options as string[]).map((option: string, optionIndex: number) => (
                                  <div key={optionIndex} className="p-2 bg-gray-50 rounded-lg border text-sm">
                                    <span className="font-medium">{String.fromCharCode(65 + optionIndex)}.)</span> {option}
                                  </div>
                                ))}
                              </div>
                            )}
                            
                            {question.answer && question.answer.trim() !== '' && (
                              <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-3">
                                <h4 className="font-semibold text-green-800 mb-2 flex items-center gap-2 text-sm">
                                  <CheckCircle className="w-4 h-4" />
                                  Answer:
                                </h4>
                                <div className="text-green-700 text-sm" data-testid={`text-answer-${questionNumber}`}>
                                  {question.answer}
                                </div>
                              </div>
                            )}
                            
                            {question.marks && (
                              <div className="text-xs text-gray-600 flex items-center gap-2">
                                <Trophy className="w-3 h-3" />
                                Marks: {question.marks}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            {/* Slide Navigation */}
            <div className="flex items-center justify-between">
              <Button 
                variant="outline" 
                onClick={prevSlide}
                disabled={currentSlide === 0}
                className="flex items-center gap-2"
                data-testid="button-prev-slide"
              >
                <ArrowLeft className="w-4 h-4" />
                Previous
              </Button>
              
              <div className="text-gray-600">
                Slide {currentSlide + 1} / {totalSlides}
              </div>
              
              <Button 
                variant="outline" 
                onClick={nextSlide}
                disabled={currentSlide === totalSlides - 1}
                className="flex items-center gap-2"
                data-testid="button-next-slide"
              >
                Next
                <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      );
    }

    // For other modes, keep the original single question display
    const currentQuestion = practiceQuestions[currentQuestionIndex];

    return (
      <div className="min-h-screen py-16 bg-gradient-to-br from-cyan-50 via-blue-50 to-purple-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <Button 
              variant="outline" 
              onClick={exitPractice}
              className="flex items-center gap-2"
              data-testid="button-back-to-chapters"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Chapters
            </Button>
            <div className={`px-4 py-2 rounded-full bg-gradient-to-r ${config.gradient} text-white font-medium`}>
              {config.icon} {practiceMode === 'short' ? 'Short Answer' : practiceMode === 'long' ? 'Long Answer' : 'Multiple Choice'}
            </div>
          </div>

          {/* Question Card */}
          <Card className="enhanced-card mb-6">
            <div className={`bg-gradient-to-r ${config.gradient} p-6 text-white`}>
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold" data-testid="text-practice-title">
                  Question {currentQuestionIndex + 1} of {practiceQuestions.length}
                </h2>
                <div className="text-white/80">
                  Chapter {selectedChapterData?.chapterNumber} • {selectedChapterData?.title}
                </div>
              </div>
            </div>
            <CardContent className="p-8">
              <div className="space-y-6">
                <div>
                  <h3 className="text-lg font-semibold mb-4 text-gray-800" data-testid="text-current-question">
                    {String(currentQuestion.question)}
                  </h3>
                </div>
                
                {currentQuestion.type === 'mcq' && currentQuestion.options && Array.isArray(currentQuestion.options) && (
                  <div className="space-y-3">
                    <h4 className="font-medium text-gray-700">Options:</h4>
                    {(currentQuestion.options as string[]).map((option: string, index: number) => (
                      <div key={index} className="p-3 bg-gray-50 rounded-lg border">
                        <span className="font-medium">{String.fromCharCode(65 + index)}.)</span> {option}
                      </div>
                    ))}
                  </div>
                )}
                
                {currentQuestion.answer && currentQuestion.answer.trim() !== '' && (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-6">
                    <h4 className="font-semibold text-green-800 mb-3 flex items-center gap-2">
                      <CheckCircle className="w-5 h-5" />
                      Answer:
                    </h4>
                    <div className="text-green-700" data-testid="text-answer">
                      {currentQuestion.answer}
                    </div>
                  </div>
                )}
                
                {(!currentQuestion.answer || currentQuestion.answer.trim() === '') && (
                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
                    <h4 className="font-semibold text-yellow-800 mb-3 flex items-center gap-2">
                      <FileText className="w-5 h-5" />
                      Status:
                    </h4>
                    <div className="text-yellow-700" data-testid="text-no-answer">
                      This question doesn't have an answer yet. You can add an answer through the Admin panel.
                    </div>
                  </div>
                )}
                
                {currentQuestion.marks && (
                  <div className="text-sm text-gray-600 flex items-center gap-2">
                    <Trophy className="w-4 h-4" />
                    Marks: {currentQuestion.marks}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Navigation */}
          <div className="flex items-center justify-between">
            <Button 
              variant="outline" 
              onClick={prevQuestion}
              disabled={currentQuestionIndex === 0}
              className="flex items-center gap-2"
              data-testid="button-prev-question"
            >
              <ArrowLeft className="w-4 h-4" />
              Previous
            </Button>
            
            <div className="text-gray-600">
              {currentQuestionIndex + 1} / {practiceQuestions.length}
            </div>
            
            <Button 
              variant="outline" 
              onClick={nextQuestion}
              disabled={currentQuestionIndex === practiceQuestions.length - 1}
              className="flex items-center gap-2"
              data-testid="button-next-question"
            >
              Next
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen py-16 bg-gradient-to-br from-cyan-50 via-blue-50 to-purple-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16 slide-up">
          <div className="inline-flex items-center gap-2 bg-gradient-to-r from-cyan-100 to-blue-100 rounded-full px-6 py-2 mb-6">
            <Brain className="w-5 h-5 text-cyan-600" />
            <span className="text-cyan-600 font-medium">Master Every Chapter</span>
          </div>
          <h1 className="text-4xl lg:text-5xl font-bold bg-gradient-to-r from-cyan-600 via-blue-600 to-purple-600 bg-clip-text text-transparent mb-4" data-testid="text-qa-title">
            🧠 Chapter-wise Q&A Practice
          </h1>
          <p className="text-lg text-gray-600 max-w-3xl mx-auto leading-relaxed" data-testid="text-qa-subtitle">
            Dive deep into every chapter with organized practice questions designed to boost your understanding | अध्यायवार प्रश्न अभ्यास के साथ मास्टरी हासिल करें
          </p>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Enhanced Sidebar */}
          <div className="lg:col-span-1">
            <Card className="sticky top-24 enhanced-card overflow-hidden">
              <div className="bg-gradient-to-br from-cyan-500 to-blue-500 p-6 text-white">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                    <BookOpen className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold" data-testid="text-select-chapter">📖 Select Learning Path</h3>
                    <p className="text-white/80 text-sm">Choose subject and chapter</p>
                  </div>
                </div>
              </div>
              <CardContent className="p-4 space-y-4">
                {/* Subject Selection */}
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700">📚 Subject</label>
                  <select 
                    value={selectedSubject}
                    onChange={(e) => handleSubjectChange(e.target.value)}
                    className="w-full p-3 border rounded-xl bg-white focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
                    data-testid="select-subject"
                  >
                    <option value="">Select a Subject</option>
                    {subjects.map(subject => (
                      <option key={subject} value={subject}>{subject}</option>
                    ))}
                  </select>
                </div>

                {/* Book Selection */}
                {selectedSubject && (
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700">📖 Book</label>
                    <select 
                      value={selectedBook}
                      onChange={(e) => handleBookChange(e.target.value)}
                      className="w-full p-3 border rounded-xl bg-white focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
                      data-testid="select-book"
                    >
                      <option value="">Select a Book</option>
                      {filteredBooks.map(book => (
                        <option key={book.id} value={book.id}>{book.title}</option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Chapter Selection */}
                {selectedBook && (
                  <div className="space-y-3">
                    <label className="text-sm font-medium text-gray-700">📄 Chapters</label>
                    {chaptersLoading ? (
                      Array.from({ length: 4 }).map((_, i) => (
                        <Skeleton key={i} className="h-14 w-full rounded-xl" />
                      ))
                    ) : (
                      chapters?.map((chapter, index) => {
                        const isSelected = selectedChapter === chapter.id;
                        return (
                          <Button
                            key={chapter.id}
                            variant={isSelected ? "default" : "outline"}
                            className={`w-full text-left justify-start h-auto p-4 rounded-xl transition-all duration-300 hover:scale-102 ${
                              isSelected 
                                ? "bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-600 hover:to-blue-600 text-white shadow-lg" 
                                : "hover:bg-cyan-50 hover:border-cyan-300"
                            }`}
                            onClick={() => setSelectedChapter(chapter.id)}
                            data-testid={`button-chapter-${chapter.id}`}
                            style={{animationDelay: `${index * 0.1}s`}}
                          >
                            <div className="flex items-center gap-3">
                              <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold ${
                                isSelected ? "bg-white/20" : "bg-cyan-100 text-cyan-600"
                              }`}>
                                {chapter.chapterNumber}
                              </div>
                              <div>
                                <div className="font-semibold">Chapter {chapter.chapterNumber}</div>
                                <div className={`text-sm ${isSelected ? "text-white/90" : "text-gray-600"}`}>{chapter.title}</div>
                              </div>
                            </div>
                          </Button>
                        )
                      })
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Enhanced Main Content */}
          <div className="lg:col-span-2">
            <Card className="enhanced-card overflow-hidden">
              <div className="bg-gradient-to-r from-purple-500 via-blue-500 to-cyan-500 p-6 text-white relative">
                <div className="absolute top-4 right-4 opacity-20">
                  <Sparkles className="w-16 h-16" />
                </div>
                <div className="relative z-10">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h2 className="text-2xl font-bold" data-testid="text-current-chapter">
                        {selectedChapterData ? `📚 Chapter ${selectedChapterData.chapterNumber}` : "📋 Select a chapter"}
                      </h2>
                      <p className="text-white/90 text-lg">
                        {selectedChapterData ? selectedChapterData.title : "Choose from the sidebar to start practicing"}
                      </p>
                    </div>
                    {selectedBookData && (
                      <Badge className="bg-white/20 text-white border-white/30" data-testid="badge-current-subject">
                        📖 {selectedBookData.subject}
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
              <CardContent className="p-8">
                {questionsLoading ? (
                  <div className="grid md:grid-cols-2 gap-6">
                    {Array.from({ length: 4 }).map((_, i) => (
                      <Skeleton key={i} className="h-40 w-full rounded-2xl" />
                    ))}
                  </div>
                ) : selectedChapter ? (
                  <div className="grid md:grid-cols-2 gap-6">
                    {questionTypes.map((type, index) => {
                      const questionsOfType = getQuestionsByType(type.value);
                      const typeConfig = {
                        short: { gradient: 'from-blue-500 to-cyan-500', icon: '📋', emoji: FileText },
                        long: { gradient: 'from-purple-500 to-pink-500', icon: '📖', emoji: BookOpen },
                        mcq: { gradient: 'from-green-500 to-emerald-500', icon: '✅', emoji: CheckCircle },
                        solved_example: { gradient: 'from-yellow-500 to-orange-500', icon: '💡', emoji: Lightbulb }
                      };
                      const config = typeConfig[type.value as keyof typeof typeConfig] || typeConfig.short;
                      
                      return (
                        <div key={type.value} className="enhanced-card scale-hover group overflow-hidden" data-testid={`card-question-type-${type.value}`} style={{animationDelay: `${index * 0.1}s`}}>
                          <div className={`bg-gradient-to-br ${config.gradient} p-6 text-white relative`}>
                            <div className="absolute top-2 right-2 opacity-20">
                              {React.createElement(config.emoji, { className: "w-12 h-12" })}
                            </div>
                            <div className="relative z-10">
                              <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center text-xl mb-4 group-hover:scale-110 transition-transform duration-300">
                                {config.icon}
                              </div>
                              <h4 className="font-bold text-lg mb-2">{type.label}</h4>
                              <div className="text-white/90 text-sm">
                                {questionsOfType.length} Questions Available
                              </div>
                            </div>
                          </div>
                          <div className="p-6">
                            <p className="text-gray-600 mb-4 leading-relaxed" data-testid={`text-question-type-description-${type.value}`}>
                              {type.value === "short" && "🚀 Quick revision questions (1-2 marks each)"}
                              {type.value === "long" && "🎯 Detailed problems (3-5 marks each)"}
                              {type.value === "mcq" && "⚡ Multiple choice questions"}
                              {type.value === "solved_example" && "🧠 Step-by-step solutions"}
                            </p>
                            <Button
                              className={`w-full bg-gradient-to-r ${config.gradient} hover:opacity-90 text-white shadow-lg hover:shadow-xl transition-all duration-300 group`}
                              data-testid={`button-practice-${type.value}`}
                              onClick={() => startPractice(type.value)}
                              disabled={questionsOfType.length === 0}
                            >
                              {type.value === "solved_example" ? (
                                <>
                                  <Lightbulb className="w-4 h-4 mr-2 group-hover:animate-pulse" />
                                  View Solutions
                                </>
                              ) : (
                                <>
                                  <Rocket className="w-4 h-4 mr-2 group-hover:animate-bounce" />
                                  Start Practice
                                </>
                              )}
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-16">
                    <div className="w-24 h-24 bg-gradient-to-br from-blue-100 to-purple-100 rounded-full flex items-center justify-center mx-auto mb-6 animate-pulse">
                      <span className="text-4xl">📋</span>
                    </div>
                    <h3 className="text-xl font-bold text-gray-700 mb-3" data-testid="text-select-chapter">
                      Select a Chapter to Practice
                    </h3>
                    <p className="text-gray-600 mb-6 max-w-md mx-auto" data-testid="text-select-chapter-description">
                      Choose a subject and book from the sidebar, then select a chapter to start practicing questions.
                    </p>
                  </div>
                )}

                {!questionsLoading && selectedChapterData && questions?.length === 0 && (
                  <div className="text-center py-16">
                    <div className="w-24 h-24 bg-gradient-to-br from-blue-100 to-purple-100 rounded-full flex items-center justify-center mx-auto mb-6 animate-pulse">
                      <span className="text-4xl">📋</span>
                    </div>
                    <h3 className="text-xl font-bold text-gray-700 mb-3" data-testid="text-no-questions">
                      No Questions Yet!
                    </h3>
                    <p className="text-gray-600 mb-6 max-w-md mx-auto" data-testid="text-no-questions-description">
                      This chapter doesn't have any questions yet. You can add questions through the Admin panel.
                    </p>
                    <Button className="bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600">
                      <Star className="w-4 h-4 mr-2" />
                      Explore Other Chapters
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
