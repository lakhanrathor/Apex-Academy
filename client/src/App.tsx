import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import Header from "@/components/header";
import Footer from "@/components/footer";
import Home from "@/pages/home";
import Books from "@/pages/books";
import QA from "@/pages/qa";
import Tests from "@/pages/tests";
import Quizzes from "@/pages/quizzes";
import QuizTake from "@/pages/quiz-take";
import Grammar from "@/pages/grammar";
import GrammarLesson from "@/pages/grammar-lesson";
import Notes from "@/pages/notes";
import Admin from "@/pages/admin";
import Signup from "@/pages/signup";
import Login from "@/pages/login";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/books" component={Books} />
      <Route path="/qa" component={QA} />
      <Route path="/tests" component={Tests} />
      <Route path="/quizzes" component={Quizzes} />
      <Route path="/quizzes/:id/take" component={QuizTake} />
      <Route path="/grammar" component={Grammar} />
      <Route path="/grammar/:id" component={GrammarLesson} />
      <Route path="/notes" component={Notes} />
      <Route path="/admin" component={Admin} />
      <Route path="/signup" component={Signup} />
      <Route path="/login" component={Login} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <div className="min-h-screen bg-background">
          <AppContent />
        </div>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

function AppContent() {
  return (
    <AuthProvider>
      <Header />
      <main>
        <Router />
      </main>
      <Footer />
    </AuthProvider>
  );
}

export default App;
