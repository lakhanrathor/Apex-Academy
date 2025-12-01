import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Menu, X, BookOpen, Sparkles, Globe, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";

export default function Header() {
  const [location, setLocation] = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [language, setLanguage] = useState<"en" | "hi">("en");
  const { user, isLoggedIn, logout } = useAuth();
  const { toast } = useToast();

  // Helper function to handle navigation with authentication check
  const handleNavigation = (path: string) => {
    if (!isLoggedIn && path !== "/" && path !== "/signup" && path !== "/login" && path !== "/admin") {
      toast({
        title: "Please Login First",
        description: "You need to login to access this section. Redirecting you to login page...",
        variant: "destructive",
        duration: 3000,
      });
      setLocation("/login");
      return;
    }
    setLocation(path);
  };

  // Navigation items for non-logged in users
  const guestNavItems = [
    { path: "/", label: "Home", labelHi: "होम" },
    { path: "/books", label: "Books", labelHi: "पुस्तकें" },
    { path: "/qa", label: "Q&A", labelHi: "प्रश्न-उत्तर" },
    { path: "/tests", label: "Tests", labelHi: "परीक्षा" },
    { path: "/quizzes", label: "Quizzes", labelHi: "प्रश्नोत्तरी" },
    { path: "/grammar", label: "Grammar", labelHi: "व्याकरण" },
    { path: "/notes", label: "Notes", labelHi: "नोट्स" },
    { path: "/admin", label: "Admin", labelHi: "एडमिन" },
  ];

  // Navigation items for logged in users (same as guest)
  const loggedInNavItems = [
    { path: "/", label: "Home", labelHi: "होम" },
    { path: "/books", label: "Books", labelHi: "पुस्तकें" },
    { path: "/qa", label: "Q&A", labelHi: "प्रश्न-उत्तर" },
    { path: "/tests", label: "Tests", labelHi: "परीक्षा" },
    { path: "/quizzes", label: "Quizzes", labelHi: "प्रश्नोत्तरी" },
    { path: "/grammar", label: "Grammar", labelHi: "व्याकरण" },
    { path: "/notes", label: "Notes", labelHi: "नोट्स" },
    { path: "/admin", label: "Admin", labelHi: "एडमिन" },
  ];

  const toggleLanguage = () => {
    setLanguage(prev => prev === "en" ? "hi" : "en");
  };

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(prev => !prev);
  };

  const handleLogout = () => {
    logout();
    setIsMobileMenuOpen(false);
  };

  const navItems = isLoggedIn ? loggedInNavItems : guestNavItems;

  return (
    <header className="glass-card border-b border-white/20 sticky top-0 z-50 shadow-xl backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center space-x-4">
            <Link href="/" className="flex items-center space-x-3 group" data-testid="link-home">
              <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform duration-300">
                <BookOpen className="w-6 h-6 text-white" />
                <Sparkles className="w-3 h-3 text-yellow-300 absolute -top-1 -right-1 animate-pulse" />
              </div>
              <div className="hidden sm:block">
                <h1 className="text-lg font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                  {language === "en" ? "Apex Career Academy Sohaya" : "एपेक्स कैरियर अकादमी सोहया"}
                </h1>
              </div>
            </Link>
          </div>
          
          <nav className="hidden md:flex items-center space-x-8">
            {navItems.map((item) => {
              const isActive = location === item.path;
              return (
                <button 
                  key={item.path} 
                  onClick={() => handleNavigation(item.path)}
                  data-testid={`button-${item.label.toLowerCase().replace(/\s+/g, '-')}`}
                  className={`relative px-3 py-2 rounded-lg transition-all duration-300 font-medium ${
                    isActive
                      ? "text-purple-600 bg-gradient-to-r from-purple-50 to-pink-50 shadow-sm scale-105" 
                      : "text-gray-600 hover:text-purple-600 hover:bg-purple-50/50 hover:scale-105"
                  }`}
                >
                  {language === "en" ? item.label : item.labelHi}
                  {isActive && (
                    <div className="absolute -bottom-1 left-1/2 transform -translate-x-1/2 w-1 h-1 bg-purple-600 rounded-full"></div>
                  )}
                </button>
              )
            })}
          </nav>
          
          <div className="flex items-center space-x-4">
            {isLoggedIn && (
              <>
                <div className="flex items-center space-x-2 bg-green-50 px-3 py-1 rounded-lg border border-green-200">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                  <span className="text-sm font-medium text-gray-700">
                    Hi, {user?.fullName.split(' ')[0]}!
                  </span>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleLogout}
                  className="text-sm bg-red-50 border-red-200 hover:bg-red-100 hover:border-red-300 text-red-600 hover:text-red-700"
                  data-testid="button-logout"
                >
                  <LogOut className="w-4 h-4 mr-1" />
                  Logout
                </Button>
              </>
            )}
            
            <Button
              variant="outline"
              size="sm"
              onClick={toggleLanguage}
              className="text-sm bg-gradient-to-r from-blue-50 to-purple-50 border-purple-200 hover:from-purple-50 hover:to-pink-50 hover:border-purple-300 transition-all duration-300 group"
              data-testid="button-language-toggle"
            >
              <Globe className="w-4 h-4 mr-1 group-hover:rotate-12 transition-transform" />
              {language === "en" ? "EN | हिं" : "हिं | EN"}
            </Button>
            
            {!isLoggedIn && (
              <Link href="/signup" data-testid="link-get-started">
                <Button 
                  className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white px-6 py-2 rounded-lg shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
                >
                  {language === "en" ? "Get Started" : "शुरू करें"}
                </Button>
              </Link>
            )}
            
            <Button
              variant="ghost"
              size="sm"
              className="md:hidden p-2"
              onClick={toggleMobileMenu}
              data-testid="button-mobile-menu"
            >
              {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </Button>
          </div>
        </div>

        {/* Mobile Menu */}
        {isMobileMenuOpen && (
          <div className="md:hidden border-t border-border bg-card">
            <div className="px-2 pt-2 pb-3 space-y-1">
              {navItems.map((item) => (
                <button 
                  key={item.path} 
                  onClick={() => {
                    handleNavigation(item.path);
                    setIsMobileMenuOpen(false);
                  }}
                  data-testid={`button-mobile-${item.label.toLowerCase().replace(/\s+/g, '-')}`}
                  className={`w-full text-left block px-3 py-2 rounded-md text-base font-medium transition-colors ${
                    location === item.path
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  {language === "en" ? item.label : item.labelHi}
                </button>
              ))}
              {isLoggedIn && (
                <div className="px-3 py-2 border-t border-border">
                  <div className="text-sm text-muted-foreground mb-2">
                    Hi, {user?.fullName}!
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleLogout}
                    className="w-full text-red-600 hover:text-red-700 hover:bg-red-50"
                  >
                    <LogOut className="w-4 h-4 mr-1" />
                    Logout
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
