import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BookOpen, FileText, HelpCircle, GraduationCap, Users, BarChart3 } from "lucide-react";
import { Link } from "wouter";

export default function Dashboard() {
  const { user, isLoggedIn } = useAuth();

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>Access Denied</CardTitle>
            <CardDescription>Please log in to access your dashboard.</CardDescription>
          </CardHeader>
          <CardContent>
            <Link href="/login">
              <Button className="w-full">Go to Login</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const dashboardCards = [
    {
      title: "My Books",
      description: "Access your digital textbooks and study materials",
      icon: BookOpen,
      href: "/books",
      color: "bg-blue-500",
    },
    {
      title: "Practice Tests",
      description: "Take mock tests and assess your knowledge",
      icon: FileText,
      href: "/tests",
      color: "bg-green-500",
    },
    {
      title: "Interactive Quizzes",
      description: "Quick quizzes to test your understanding",
      icon: HelpCircle,
      href: "/quizzes",
      color: "bg-purple-500",
    },
    {
      title: "Grammar Lessons",
      description: "Improve your language skills",
      icon: GraduationCap,
      href: "/grammar",
      color: "bg-orange-500",
    },
    {
      title: "Study Notes",
      description: "Handwritten notes and study materials",
      icon: Users,
      href: "/notes",
      color: "bg-pink-500",
    },
    {
      title: "Q&A Section",
      description: "Ask questions and get detailed answers",
      icon: BarChart3,
      href: "/qa",
      color: "bg-indigo-500",
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50 p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Welcome back, {user?.fullName}!
          </h1>
          <p className="text-gray-600">
            Continue your learning journey with Apex Career Academy
          </p>
        </div>

        {/* Dashboard Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {dashboardCards.map((card) => {
            const Icon = card.icon;
            return (
              <Link key={card.title} href={card.href}>
                <Card className="h-full hover:shadow-lg transition-all duration-300 cursor-pointer group hover:scale-105">
                  <CardHeader>
                    <div className="flex items-center space-x-4">
                      <div className={`p-3 rounded-xl ${card.color} text-white group-hover:scale-110 transition-transform`}>
                        <Icon className="w-6 h-6" />
                      </div>
                      <div>
                        <CardTitle className="text-lg">{card.title}</CardTitle>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <CardDescription className="text-sm">
                      {card.description}
                    </CardDescription>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>

        {/* Quick Stats */}
        <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Recent Activity</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-600">
                Track your learning progress and achievements
              </p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Study Streak</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-600">
                Keep up your daily learning streak
              </p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Upcoming Tests</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-gray-600">
                Stay prepared for your upcoming assessments
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}