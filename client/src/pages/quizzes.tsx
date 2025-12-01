import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import QuizCard from "@/components/quiz-card";
import { subjects } from "@/data/educational-content";
import { useToast } from "@/hooks/use-toast";
import { Brain, Sparkles, Target, Trophy, Zap, GamepadIcon } from "lucide-react";
import type { Quiz } from "@shared/schema";

export default function Quizzes() {
  const [selectedSubject, setSelectedSubject] = useState<string>("all");
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const { data: quizzes, isLoading } = useQuery<Quiz[]>({
    queryKey: ["/api/quizzes", selectedSubject !== "all" ? selectedSubject : null],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (selectedSubject !== "all") params.append("subject", selectedSubject);
      
      const response = await fetch(`/api/quizzes?${params}`);
      if (!response.ok) throw new Error("Failed to fetch quizzes");
      return response.json();
    },
  });

  const handleStartQuiz = async (quizId: string) => {
    const quiz = quizzes?.find(q => q.id === quizId);
    if (!quiz) return;

    // Check if quiz allows unlimited attempts
    if (quiz.allowUnlimitedAttempts) {
      toast({
        title: "Starting Quiz",
        description: `Opening "${quiz.title}" - ${quiz.duration}s per question, ${quiz.questionCount} questions.`,
      });
      setLocation(`/quizzes/${quizId}/take`);
      return;
    }

    // For limited attempts, check existing attempts
    try {
      // Using a simple student name for now - in a real app this would come from authentication
      const studentName = "Lakha"; // This should come from logged-in user
      
      const response = await fetch(`/api/quizzes/${quizId}/attempts/${studentName}`);
      if (!response.ok) {
        throw new Error("Failed to check attempts");
      }
      
      const { attempts } = await response.json();
      
      if (attempts >= quiz.maxAttempts) {
        toast({
          title: "Maximum Attempts Reached",
          description: `You have already attempted this quiz ${attempts} time(s). Maximum attempts allowed: ${quiz.maxAttempts}.`,
          variant: "destructive",
        });
        return;
      }

      toast({
        title: "Starting Quiz",
        description: `Opening "${quiz.title}" - ${quiz.duration}s per question, ${quiz.questionCount} questions. Attempt ${attempts + 1} of ${quiz.maxAttempts}.`,
      });
      setLocation(`/quizzes/${quizId}/take`);
    } catch (error) {
      console.error("Error checking attempts:", error);
      toast({
        title: "Error",
        description: "Could not verify attempt limit. Please try again.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="min-h-screen py-16 bg-gradient-to-br from-pink-50 via-purple-50 to-blue-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16 slide-up">
          <div className="inline-flex items-center gap-2 bg-gradient-to-r from-pink-100 to-purple-100 rounded-full px-6 py-2 mb-6">
            <GamepadIcon className="w-5 h-5 text-pink-600" />
            <span className="text-pink-600 font-medium">Gamified Learning</span>
          </div>
          <h1 className="text-4xl lg:text-5xl font-bold bg-gradient-to-r from-pink-600 via-purple-600 to-blue-600 bg-clip-text text-transparent mb-4" data-testid="text-quizzes-title">
            🎮 Interactive Quizzes
          </h1>
          <p className="text-lg text-gray-600 max-w-3xl mx-auto leading-relaxed" data-testid="text-quizzes-subtitle">
            Challenge yourself with fun, gamified quizzes designed to make learning exciting and engaging | मजेदार प्रश्नोत्तरी के साथ सीखें
          </p>
        </div>

        {/* Enhanced Subject Filter */}
        <div className="bg-white/60 backdrop-blur-sm rounded-2xl p-8 shadow-xl border border-white/20 mb-12">
          <h3 className="text-lg font-semibold text-gray-800 mb-6 flex items-center justify-center gap-2">
            <Target className="w-5 h-5 text-purple-600" />
            Choose Your Challenge
          </h3>
          <div className="flex flex-wrap justify-center gap-3">
            <Button
              variant={selectedSubject === "all" ? "default" : "outline"}
              onClick={() => setSelectedSubject("all")}
              className={selectedSubject === "all" ? "bg-gradient-to-r from-pink-500 to-purple-500 hover:from-pink-600 hover:to-purple-600 shadow-lg" : "hover:bg-pink-50 hover:border-pink-300"}
              data-testid="button-filter-all-subjects"
            >
              🌟 All Subjects
            </Button>
            {subjects.map((subject, index) => {
              const icons = ['🧮', '⚗️', '📚', '🗺️', '🇮🇳', '📜'];
              return (
                <Button
                  key={subject}
                  variant={selectedSubject === subject ? "default" : "outline"}
                  onClick={() => setSelectedSubject(subject)}
                  className={selectedSubject === subject ? "bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600 shadow-lg" : "hover:bg-purple-50 hover:border-purple-300"}
                  data-testid={`button-filter-${subject.toLowerCase().replace(/\s+/g, '-')}`}
                >
                  {icons[index]} {subject}
                </Button>
              )
            })}
          </div>
        </div>

        {/* Quizzes Grid */}
        {isLoading ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="bg-card rounded-xl p-6 border border-border">
                <div className="flex items-center justify-between mb-4">
                  <Skeleton className="w-12 h-12 rounded-lg" />
                  <Skeleton className="w-16 h-6 rounded-md" />
                </div>
                <Skeleton className="h-6 w-full mb-2" />
                <Skeleton className="h-4 w-2/3 mb-4" />
                <div className="flex justify-between mb-4">
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-4 w-20" />
                </div>
                <Skeleton className="h-10 w-full" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {quizzes?.map((quiz) => (
              <QuizCard
                key={quiz.id}
                quiz={quiz}
                onStartQuiz={handleStartQuiz}
              />
            ))}
          </div>
        )}

        {!isLoading && quizzes?.length === 0 && (
          <div className="text-center py-16">
            <div className="w-24 h-24 bg-gradient-to-br from-pink-100 to-purple-100 rounded-full flex items-center justify-center mx-auto mb-6 animate-pulse">
              <span className="text-4xl">🎯</span>
            </div>
            <h3 className="text-xl font-bold text-gray-700 mb-3" data-testid="text-no-quizzes">
              No quizzes found for this subject
            </h3>
            <p className="text-gray-600 mb-6 max-w-md mx-auto" data-testid="text-no-quizzes-description">
              Try selecting a different subject or check back later for exciting new quiz challenges!
            </p>
            <Button 
              onClick={() => setSelectedSubject("all")} 
              className="bg-gradient-to-r from-pink-500 to-purple-500 hover:from-pink-600 hover:to-purple-600"
            >
              <Trophy className="w-4 h-4 mr-2" />
              Explore All Quizzes
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
