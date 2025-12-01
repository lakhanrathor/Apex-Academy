import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { BookOpen, Download, Star, Sparkles, Target, Zap, Trophy, Globe, Heart } from "lucide-react";
import { subjects } from "@/data/educational-content";
import type { Book } from "@shared/schema";

export default function Books() {
  const [selectedSubject, setSelectedSubject] = useState<string>("all");
  const [selectedClass, setSelectedClass] = useState<number | null>(null);

  const { data: books, isLoading } = useQuery<Book[]>({
    queryKey: ["/api/books", selectedClass, selectedSubject !== "all" ? selectedSubject : null],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (selectedClass) params.append("class", selectedClass.toString());
      if (selectedSubject !== "all") params.append("subject", selectedSubject);
      
      const response = await fetch(`/api/books?${params}`);
      if (!response.ok) throw new Error("Failed to fetch books");
      return response.json();
    },
  });

  const handleViewBook = (book: Book) => {
    if (book.pdfUrl) {
      // Use Mozilla PDF.js viewer for better browser compatibility
      const pdfViewerUrl = `https://mozilla.github.io/pdf.js/web/viewer.html?file=${encodeURIComponent(book.pdfUrl)}`;
      window.open(pdfViewerUrl, "_blank");
    }
  };

  const handleDownloadBook = (book: Book) => {
    if (book.pdfUrl) {
      const link = document.createElement("a");
      link.href = book.pdfUrl;
      link.download = `${book.title}.pdf`;
      link.click();
    }
  };

  const getSubjectGradient = (subject: string) => {
    const gradients = {
      Mathematics: "from-primary to-secondary",
      Science: "from-accent to-secondary",
      "Social Science": "from-secondary to-primary",
      English: "from-primary via-accent to-secondary",
      Hindi: "from-accent to-primary",
      Sanskrit: "from-secondary to-accent",
    };
    return gradients[subject as keyof typeof gradients] || "from-primary to-secondary";
  };

  return (
    <div className="min-h-screen py-16 bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16 slide-up">
          <div className="inline-flex items-center gap-2 bg-gradient-to-r from-blue-100 to-purple-100 rounded-full px-6 py-2 mb-6">
            <BookOpen className="w-5 h-5 text-blue-600" />
            <span className="text-blue-600 font-medium">Comprehensive Library</span>
          </div>
          <h1 className="text-4xl lg:text-5xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent mb-4" data-testid="text-books-title">
            📚 Digital Books Library
          </h1>
          <p className="text-lg text-gray-600 max-w-3xl mx-auto leading-relaxed" data-testid="text-books-subtitle">
            Dive into our vast collection of interactive textbooks and study materials with rich multimedia content | विषयवार पाठ्यपुस्तकों का खजाना
          </p>
        </div>

        {/* Enhanced Filters */}
        <div className="mb-12">
          <div className="bg-white/60 backdrop-blur-sm rounded-2xl p-8 shadow-xl border border-white/20 mb-8">
            <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <Target className="w-5 h-5 text-purple-600" />
              Filter by Subject
            </h3>
            <div className="flex flex-wrap justify-center gap-3 mb-6">
              <Button
                variant={selectedSubject === "all" ? "default" : "outline"}
                onClick={() => setSelectedSubject("all")}
                className={selectedSubject === "all" ? "bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600" : "hover:bg-purple-50 hover:border-purple-300"}
                data-testid="button-filter-all-subjects"
              >
                🌟 All Subjects
              </Button>
              {subjects.map((subject, index) => {
                const icons = ['🔢', '🧪', '📖', '🌍', '🇮🇳', '🕉️'];
                return (
                  <Button
                    key={subject}
                    variant={selectedSubject === subject ? "default" : "outline"}
                    onClick={() => setSelectedSubject(subject)}
                    className={selectedSubject === subject ? "bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600" : "hover:bg-blue-50 hover:border-blue-300"}
                    data-testid={`button-filter-${subject.toLowerCase().replace(/\s+/g, '-')}`}
                  >
                    {icons[index]} {subject}
                  </Button>
                )
              })}
            </div>

            <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <Trophy className="w-5 h-5 text-orange-600" />
              Select Class Level
            </h3>
            <div className="flex flex-wrap justify-center gap-2">
              <Button
                variant={selectedClass === null ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedClass(null)}
                className={selectedClass === null ? "bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600" : "hover:bg-orange-50 hover:border-orange-300"}
                data-testid="button-filter-all-classes"
              >
                All Classes
              </Button>
              {[6, 7, 8, 9, 10, 11, 12].map((classNum) => (
                <Button
                  key={classNum}
                  variant={selectedClass === classNum ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedClass(classNum)}
                  className={selectedClass === classNum ? "bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600" : "hover:bg-green-50 hover:border-green-300"}
                  data-testid={`button-filter-class-${classNum}`}
                >
                  Class {classNum}
                </Button>
              ))}
            </div>
          </div>
        </div>

        {/* Books Grid */}
        {isLoading ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="bg-card rounded-xl border border-border overflow-hidden">
                <Skeleton className="h-32 w-full" />
                <div className="p-6">
                  <Skeleton className="h-4 w-full mb-2" />
                  <Skeleton className="h-4 w-2/3 mb-4" />
                  <div className="flex gap-2">
                    <Skeleton className="h-8 flex-1" />
                    <Skeleton className="h-8 w-20" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
            {books?.map((book, index) => {
              const subjectIcons = { Mathematics: '🔢', Science: '🧪', English: '📖', 'Social Science': '🌍', Hindi: '🇮🇳', Sanskrit: '🕉️' };
              const gradients = {
                Mathematics: 'from-purple-500 to-blue-500',
                Science: 'from-green-500 to-emerald-500', 
                English: 'from-orange-500 to-red-500',
                'Social Science': 'from-pink-500 to-purple-500',
                Hindi: 'from-blue-500 to-cyan-500',
                Sanskrit: 'from-yellow-500 to-orange-500'
              };
              return (
                <Card key={book.id} className="enhanced-card scale-hover group overflow-hidden" data-testid={`card-book-${book.id}`} style={{animationDelay: `${index * 0.1}s`}}>
                  <div className={`bg-gradient-to-br ${gradients[book.subject as keyof typeof gradients] || 'from-purple-500 to-blue-500'} p-6 text-center relative overflow-hidden`}>
                    <div className="absolute top-2 right-2 opacity-20">
                      <Sparkles className="w-12 h-12 text-white" />
                    </div>
                    <div className="relative z-10">
                      <div className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-2xl mx-auto mb-4 flex items-center justify-center text-2xl group-hover:scale-110 transition-transform duration-300">
                        {subjectIcons[book.subject as keyof typeof subjectIcons] || '📚'}
                      </div>
                      <h3 className="text-lg font-bold text-white mb-2 group-hover:scale-105 transition-transform duration-300" data-testid={`text-book-title-${book.id}`}>
                        {book.title}
                      </h3>
                      <div className="flex items-center justify-center gap-2 text-white/90 text-sm">
                        <BookOpen className="w-4 h-4" />
                        <span data-testid={`text-book-chapters-${book.id}`}>{book.chapters} Chapters</span>
                      </div>
                    </div>
                  </div>
                  <CardContent className="p-6">
                    <div className="flex justify-between items-center mb-4">
                      <div className="flex items-center gap-2">
                        <Star className="w-4 h-4 text-yellow-500" />
                        <span className="text-sm font-medium text-gray-600">NCERT Textbook</span>
                      </div>
                      <Badge className="bg-gradient-to-r from-purple-100 to-pink-100 text-purple-700 border-0 hover:from-purple-200 hover:to-pink-200" data-testid={`badge-class-${book.id}`}>
                        Class {book.class}
                      </Badge>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        className="flex-1 bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600 text-white shadow-lg hover:shadow-xl transition-all duration-300 group"
                        onClick={() => handleViewBook(book)}
                        data-testid={`button-view-book-${book.id}`}
                      >
                        <BookOpen className="w-4 h-4 mr-2 group-hover:scale-110 transition-transform" />
                        Read Now
                      </Button>
                      <Button
                        variant="outline"
                        size="icon"
                        className="hover:bg-green-50 hover:border-green-300 hover:text-green-600 transition-all duration-300 hover:scale-110"
                        onClick={() => handleDownloadBook(book)}
                        data-testid={`button-download-book-${book.id}`}
                      >
                        <Download className="w-4 h-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}

        {!isLoading && books?.length === 0 && (
          <div className="text-center py-12">
            <BookOpen className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium text-muted-foreground mb-2" data-testid="text-no-books">
              No books found
            </h3>
            <p className="text-sm text-muted-foreground" data-testid="text-no-books-description">
              Try adjusting your filters to find more books.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
