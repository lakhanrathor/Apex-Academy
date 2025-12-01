import { Link } from "wouter";
import { BookOpen, Sparkles, Heart, Star, Globe } from "lucide-react";

export default function Footer() {
  return (
    <footer className="bg-gradient-to-br from-gray-900 via-purple-900 to-blue-900 text-white py-16 relative overflow-hidden">
      <div className="absolute inset-0 opacity-10">
        <div className="absolute top-10 left-10 animate-pulse">
          <Star className="w-8 h-8 text-yellow-300" />
        </div>
        <div className="absolute bottom-20 right-20 animate-pulse" style={{animationDelay: '1s'}}>
          <Sparkles className="w-12 h-12 text-pink-300" />
        </div>
        <div className="absolute top-32 right-32 animate-pulse" style={{animationDelay: '2s'}}>
          <Globe className="w-6 h-6 text-blue-300" />
        </div>
      </div>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
          <div>
            <div className="flex items-center space-x-3 mb-6">
              <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl flex items-center justify-center shadow-lg relative">
                <BookOpen className="w-6 h-6 text-white" />
                <Sparkles className="w-3 h-3 text-yellow-300 absolute -top-1 -right-1 animate-pulse" />
              </div>
              <div>
                <h3 className="text-lg font-bold bg-gradient-to-r from-yellow-200 to-pink-200 bg-clip-text text-transparent">Apex Career Academy Sohaya</h3>
                <p className="text-sm text-gray-300">एपेक्स कैरियर अकादमी सोहया</p>
              </div>
            </div>
            <p className="text-gray-300 mb-6 leading-relaxed">
              🚀 Empowering the next generation of learners in Madhya Pradesh with cutting-edge educational technology and personalized learning experiences.
            </p>
            <div className="flex items-center gap-2 text-pink-300">
              <Heart className="w-4 h-4" />
              <span className="text-sm font-medium">Made with love for students</span>
            </div>
          </div>

          <div>
            <h4 className="font-bold mb-6 text-white flex items-center gap-2">
              <Star className="w-4 h-4 text-yellow-400" />
              Quick Links
            </h4>
            <ul className="space-y-3">
              <li><Link href="/" className="text-gray-300 hover:text-white hover:translate-x-1 transition-all duration-300 flex items-center gap-2 group" data-testid="link-footer-home">
                <span className="w-1 h-1 bg-purple-400 rounded-full group-hover:bg-yellow-400 transition-colors"></span>
                🏠 Home
              </Link></li>
              <li><Link href="/books" className="text-gray-300 hover:text-white hover:translate-x-1 transition-all duration-300 flex items-center gap-2 group" data-testid="link-footer-books">
                <span className="w-1 h-1 bg-purple-400 rounded-full group-hover:bg-yellow-400 transition-colors"></span>
                📚 Digital Books
              </Link></li>
              <li><Link href="/qa" className="text-gray-300 hover:text-white hover:translate-x-1 transition-all duration-300 flex items-center gap-2 group" data-testid="link-footer-qa">
                <span className="w-1 h-1 bg-purple-400 rounded-full group-hover:bg-yellow-400 transition-colors"></span>
                🧠 Q&A Practice
              </Link></li>
              <li><Link href="/tests" className="text-gray-300 hover:text-white hover:translate-x-1 transition-all duration-300 flex items-center gap-2 group" data-testid="link-footer-tests">
                <span className="w-1 h-1 bg-purple-400 rounded-full group-hover:bg-yellow-400 transition-colors"></span>
                🎯 Mock Tests
              </Link></li>
              <li><Link href="/quizzes" className="text-gray-300 hover:text-white hover:translate-x-1 transition-all duration-300 flex items-center gap-2 group" data-testid="link-footer-quizzes">
                <span className="w-1 h-1 bg-purple-400 rounded-full group-hover:bg-yellow-400 transition-colors"></span>
                🎮 Quizzes
              </Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold mb-4">Support</h4>
            <ul className="space-y-2 text-sm opacity-80">
              <li><a href="#" className="hover:opacity-100 transition-opacity" data-testid="link-help-center">Help Center</a></li>
              <li><a href="#" className="hover:opacity-100 transition-opacity" data-testid="link-technical-support">Technical Support</a></li>
              <li><a href="#" className="hover:opacity-100 transition-opacity" data-testid="link-user-guide">User Guide</a></li>
              <li><a href="#" className="hover:opacity-100 transition-opacity" data-testid="link-faq">FAQ</a></li>
              <li><a href="#" className="hover:opacity-100 transition-opacity" data-testid="link-contact">Contact Us</a></li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold mb-4">Government</h4>
            <ul className="space-y-2 text-sm opacity-80">
              <li><a href="#" className="hover:opacity-100 transition-opacity" data-testid="link-mp-government">MP Government</a></li>
              <li><a href="#" className="hover:opacity-100 transition-opacity" data-testid="link-education-department">Education Department</a></li>
              <li><a href="#" className="hover:opacity-100 transition-opacity" data-testid="link-mpbse">MPBSE</a></li>
              <li><a href="#" className="hover:opacity-100 transition-opacity" data-testid="link-privacy-policy">Privacy Policy</a></li>
              <li><a href="#" className="hover:opacity-100 transition-opacity" data-testid="link-terms">Terms of Use</a></li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/20 pt-8 mt-12">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <p className="text-gray-400 mb-4 md:mb-0 flex items-center gap-2">
              <Heart className="w-4 h-4 text-red-400" />
              © 2024 Government of Madhya Pradesh. All rights reserved.
            </p>
            <div className="flex items-center space-x-2">
              <span className="text-gray-400">Powered by</span>
              <span className="bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent font-bold">Apex Career Academy Sohaya</span>
              <Sparkles className="w-4 h-4 text-yellow-400 animate-pulse" />
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
