import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import ClassSelector from "@/components/class-selector";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { BookOpen, TestTube, HelpCircle, Star, Zap, Trophy, Target, Sparkles, Rocket, Award, Brain, FileText } from "lucide-react";

export default function Home() {
  const [selectedClass, setSelectedClass] = useState<number>();
  const [, setLocation] = useLocation();
  const { isLoggedIn } = useAuth();
  const { toast } = useToast();

  // Helper function to handle navigation with authentication check
  const handleNavigation = (path: string) => {
    if (!isLoggedIn) {
      toast({
        title: "Please Login First",
        description: "You need to login to access this feature. Redirecting you to login page...",
        variant: "destructive",
        duration: 3000,
      });
      setLocation("/login");
      return;
    }
    setLocation(path);
  };

  return (
    <div className="min-h-screen">
      {/* Enhanced Hero Section */}
      <section className="hero-bg text-primary-foreground py-16 lg:py-24 relative overflow-hidden">
        {/* Floating Elements */}
        <div className="absolute top-10 left-10 floating-animation">
          <Star className="w-6 h-6 text-yellow-300 opacity-70" />
        </div>
        <div className="absolute top-20 right-20 floating-animation" style={{animationDelay: '1s'}}>
          <Sparkles className="w-8 h-8 text-pink-300 opacity-60" />
        </div>
        <div className="absolute bottom-20 left-16 floating-animation" style={{animationDelay: '2s'}}>
          <Zap className="w-7 h-7 text-cyan-300 opacity-65" />
        </div>
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="text-center lg:text-left slide-up">
              <div className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-sm rounded-full px-4 py-2 mb-6 border border-white/30">
                <Trophy className="w-5 h-5 text-yellow-300" />
                <span className="text-sm font-medium">India's Premier Learning Platform</span>
              </div>
              <h1 className="text-4xl lg:text-6xl font-bold mb-6 leading-tight bg-gradient-to-r from-white to-yellow-200 bg-clip-text text-transparent" data-testid="text-hero-title">
                Welcome to Apex Career Academy Sohaya
              </h1>
              <p className="text-xl lg:text-2xl mb-2 opacity-90 font-semibold" data-testid="text-hero-subtitle-hindi">
एपेक्स कैरियर अकादमी सोहया में आपका स्वागत है
              </p>
              <p className="text-lg mb-8 opacity-80 leading-relaxed" data-testid="text-hero-description">
                🚀 Transform your learning journey with interactive books, smart tests, and personalized practice for Classes 6-12
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
                <Button 
                  size="lg" 
                  className="btn-fun group relative overflow-hidden" 
                  data-testid="button-start-learning"
                  onClick={() => handleNavigation("/books")}
                >
                  <Rocket className="w-5 h-5 mr-2 group-hover:animate-bounce" />
                  Start Learning
                  <div className="absolute inset-0 shimmer opacity-30"></div>
                </Button>
                <Button 
                  size="lg" 
                  variant="outline" 
                  className="border-2 border-white/40 bg-white/10 text-white hover:bg-white hover:text-purple-600 transition-all duration-300 backdrop-blur-sm" 
                  data-testid="button-browse-books"
                  onClick={() => handleNavigation("/books")}
                >
                  <BookOpen className="w-5 h-5 mr-2" />
                  Browse Books
                </Button>
              </div>
              
              {/* Achievement Stats */}
              <div className="grid grid-cols-3 gap-4 mt-8 pt-8 border-t border-white/20">
                <div className="text-center">
                  <div className="text-2xl font-bold text-yellow-300">50K+</div>
                  <div className="text-sm opacity-80">Happy Students</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-300">1000+</div>
                  <div className="text-sm opacity-80">Practice Questions</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-pink-300">95%</div>
                  <div className="text-sm opacity-80">Success Rate</div>
                </div>
              </div>
            </div>
            <div className="relative bounce-in">
              <div className="absolute -inset-4 bg-gradient-to-r from-pink-400 to-purple-400 rounded-2xl blur-2xl opacity-30 animate-pulse"></div>
              <img 
                src="https://images.unsplash.com/photo-1577896851231-70ef18881754?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&w=800&h=600" 
                alt="Indian students studying together" 
                className="relative rounded-2xl shadow-2xl w-full h-auto transform hover:scale-105 transition-transform duration-500"
                data-testid="img-hero-students"
              />
              {/* Floating Achievement Badge */}
              <div className="absolute -top-4 -right-4 achievement-badge">
                <Award className="w-6 h-6" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Enhanced Class Selection Section */}
      <section className="py-20 bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16 slide-up">
            <div className="inline-flex items-center gap-2 bg-gradient-to-r from-purple-100 to-pink-100 rounded-full px-6 py-2 mb-6">
              <Target className="w-5 h-5 text-purple-600" />
              <span className="text-purple-600 font-medium">Perfect for Every Grade</span>
            </div>
            <h2 className="text-4xl font-bold bg-gradient-to-r from-purple-600 via-blue-600 to-pink-600 bg-clip-text text-transparent mb-4" data-testid="text-choose-class-title">
              Choose Your Class
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto" data-testid="text-choose-class-subtitle">
              Select your grade level to unlock personalized learning content | अपनी कक्षा चुनें और सीखना शुरू करें
            </p>
          </div>
          
          <div className="mb-16">
            <ClassSelector selectedClass={selectedClass} onClassSelect={setSelectedClass} />
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            <div className="enhanced-card scale-hover group overflow-hidden" data-testid="card-digital-books">
              <div className="relative overflow-hidden">
                <img 
                  src="https://images.unsplash.com/photo-1481627834876-b7833e8f5570?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&w=400&h=250" 
                  alt="Students reading in library" 
                  className="rounded-t-xl w-full h-48 object-cover group-hover:scale-110 transition-transform duration-500"
                  data-testid="img-digital-books"
                />
                <div className="absolute top-4 right-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-blue-500 rounded-full flex items-center justify-center text-white shadow-lg">
                    <BookOpen className="w-6 h-6" />
                  </div>
                </div>
              </div>
              <div className="p-6">
                <h3 className="text-xl font-bold mb-3 group-hover:text-purple-600 transition-colors" data-testid="text-digital-books-title">
                  📚 Digital Books
                </h3>
                <p className="text-gray-600 mb-4 leading-relaxed" data-testid="text-digital-books-description">
                  Explore interactive textbooks and reference materials with multimedia content
                </p>
                <Button 
                  className="w-full bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600 text-white shadow-lg hover:shadow-xl transition-all duration-300 group" 
                  data-testid="button-browse-books-card"
                  onClick={() => handleNavigation("/books")}
                >
                  Browse Books
                  <BookOpen className="w-4 h-4 ml-2 group-hover:scale-110 transition-transform" />
                </Button>
              </div>
            </div>

            <div className="enhanced-card scale-hover group overflow-hidden" data-testid="card-practice-tests">
              <div className="relative overflow-hidden">
                <img 
                  src="https://images.unsplash.com/photo-1434030216411-0b793f4b4173?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&w=400&h=250" 
                  alt="Online test interface" 
                  className="rounded-t-xl w-full h-48 object-cover group-hover:scale-110 transition-transform duration-500"
                  data-testid="img-practice-tests"
                />
                <div className="absolute top-4 right-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-500 rounded-full flex items-center justify-center text-white shadow-lg">
                    <Target className="w-6 h-6" />
                  </div>
                </div>
              </div>
              <div className="p-6">
                <h3 className="text-xl font-bold mb-3 group-hover:text-green-600 transition-colors" data-testid="text-practice-tests-title">
                  🎯 Practice Tests
                </h3>
                <p className="text-gray-600 mb-4 leading-relaxed" data-testid="text-practice-tests-description">
                  Challenge yourself with smart mock tests and track your performance
                </p>
                <Button 
                  className="w-full bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white shadow-lg hover:shadow-xl transition-all duration-300 group" 
                  data-testid="button-start-testing"
                  onClick={() => handleNavigation("/tests")}
                >
                  Start Testing
                  <Zap className="w-4 h-4 ml-2 group-hover:scale-110 transition-transform" />
                </Button>
              </div>
            </div>

            <div className="enhanced-card scale-hover group overflow-hidden" data-testid="card-qa-practice">
              <div className="relative overflow-hidden">
                <img 
                  src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&w=400&h=250" 
                  alt="Learning materials and notebooks" 
                  className="rounded-t-xl w-full h-48 object-cover group-hover:scale-110 transition-transform duration-500"
                  data-testid="img-qa-practice"
                />
                <div className="absolute top-4 right-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-red-500 rounded-full flex items-center justify-center text-white shadow-lg">
                    <Brain className="w-6 h-6" />
                  </div>
                </div>
              </div>
              <div className="p-6">
                <h3 className="text-xl font-bold mb-3 group-hover:text-orange-600 transition-colors" data-testid="text-qa-practice-title">
                  🧠 Q&A Practice
                </h3>
                <p className="text-gray-600 mb-4 leading-relaxed" data-testid="text-qa-practice-description">
                  Master concepts with chapter-wise questions and detailed solutions
                </p>
                <Button 
                  className="w-full bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white shadow-lg hover:shadow-xl transition-all duration-300 group" 
                  data-testid="button-practice-now"
                  onClick={() => handleNavigation("/qa")}
                >
                  Practice Now
                  <Brain className="w-4 h-4 ml-2 group-hover:scale-110 transition-transform" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
