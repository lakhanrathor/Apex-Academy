import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { BookOpen, PlayCircle, PenTool, Target, Download } from "lucide-react";
import { grammarTopics } from "@/data/educational-content";
import { useToast } from "@/hooks/use-toast";
import type { GrammarTopic, Quiz, Test, HandwrittenNote } from "@shared/schema";

export default function Grammar() {
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  const { data: topics, isLoading: topicsLoading } = useQuery<GrammarTopic[]>({
    queryKey: ["/api/grammar-topics"],
  });

  // Set the first topic as selected when topics are loaded
  if (topics && topics.length > 0 && !selectedTopicId) {
    setSelectedTopicId(topics[0].id);
  }

  const { data: selectedTopic, isLoading: topicLoading } = useQuery<GrammarTopic>({
    queryKey: ["/api/grammar-topics", selectedTopicId],
    queryFn: async () => {
      const response = await fetch(`/api/grammar-topics/${selectedTopicId}`);
      if (!response.ok) throw new Error("Failed to fetch grammar topic");
      return response.json();
    },
    enabled: !!selectedTopicId,
  });

  // Fetch all content types to find related content
  const { data: quizzes } = useQuery<Quiz[]>({
    queryKey: ["/api/quizzes"],
  });

  const { data: tests } = useQuery<Test[]>({
    queryKey: ["/api/tests"],
  });

  const { data: notes } = useQuery<HandwrittenNote[]>({
    queryKey: ["/api/handwritten-notes"],
  });

  // Find related content for the selected topic
  const findRelatedContent = (topicTitle: string) => {
    const keywords = topicTitle.toLowerCase().split(' ');
    
    const relatedQuiz = quizzes?.find(quiz => 
      keywords.some(keyword => 
        quiz.title.toLowerCase().includes(keyword) || 
        quiz.subject.toLowerCase().includes(keyword) ||
        quiz.subject.toLowerCase().includes('grammar') ||
        quiz.subject.toLowerCase().includes('english')
      )
    );

    const relatedTest = tests?.find(test => 
      keywords.some(keyword => 
        test.title.toLowerCase().includes(keyword) || 
        test.subject.toLowerCase().includes(keyword) ||
        test.subject.toLowerCase().includes('grammar') ||
        test.subject.toLowerCase().includes('english')
      )
    );

    const relatedNote = notes?.find(note => 
      keywords.some(keyword => 
        note.title.toLowerCase().includes(keyword) || 
        note.subject.toLowerCase().includes(keyword) ||
        note.subject.toLowerCase().includes('grammar') ||
        note.subject.toLowerCase().includes('english')
      )
    );

    return { relatedQuiz, relatedTest, relatedNote };
  };

  const handlePractice = (topicTitle: string) => {
    const { relatedTest } = findRelatedContent(topicTitle);
    
    if (relatedTest) {
      setLocation('/tests');
      toast({
        title: "Practice Found!",
        description: `Found test: "${relatedTest.title}" - redirecting to Tests section`,
      });
    } else {
      setLocation('/qa');
      toast({
        title: "Practice Session",
        description: `Check Q&A section for practice questions on "${topicTitle}"`,
      });
    }
  };

  const handleQuiz = (topicTitle: string) => {
    const { relatedQuiz } = findRelatedContent(topicTitle);
    
    if (relatedQuiz) {
      setLocation(`/quizzes/${relatedQuiz.id}/take`);
      toast({
        title: "Quiz Found!",
        description: `Starting quiz: "${relatedQuiz.title}"`,
      });
    } else {
      setLocation('/quizzes');
      toast({
        title: "Quiz Section",
        description: `No specific quiz found for "${topicTitle}" - check available quizzes`,
      });
    }
  };

  const handleNotes = (topicTitle: string) => {
    const { relatedNote } = findRelatedContent(topicTitle);
    
    if (relatedNote) {
      setLocation('/notes');
      toast({
        title: "Notes Found!",
        description: `Found notes: "${relatedNote.title}" - redirecting to Notes section`,
      });
    } else {
      setLocation('/notes');
      toast({
        title: "Notes Section",
        description: `Check Notes section for study materials on "${topicTitle}"`,
      });
    }
  };

  return (
    <div className="min-h-screen py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h1 className="text-3xl font-bold text-foreground mb-4" data-testid="text-grammar-title">
            English Grammar Hub
          </h1>
          <p className="text-lg text-muted-foreground" data-testid="text-grammar-subtitle">
            Comprehensive grammar lessons and practice | व्याकरण सीखें
          </p>
        </div>

        <div className="grid lg:grid-cols-4 gap-6">
          {/* Sidebar */}
          <div className="lg:col-span-1">
            <Card className="sticky top-24">
              <CardHeader>
                <h3 className="text-lg font-semibold" data-testid="text-grammar-topics">Grammar Topics</h3>
              </CardHeader>
              <CardContent className="space-y-2">
                {topicsLoading ? (
                  Array.from({ length: 8 }).map((_, i) => (
                    <Skeleton key={i} className="h-12 w-full" />
                  ))
                ) : (
                  topics?.map((topic) => (
                    <Button
                      key={topic.id}
                      variant={selectedTopicId === topic.id ? "default" : "outline"}
                      className="w-full text-left justify-start text-sm h-auto p-3"
                      onClick={() => setSelectedTopicId(topic.id)}
                      data-testid={`button-topic-${topic.id}`}
                    >
                      {topic.title}
                    </Button>
                  ))
                )}
              </CardContent>
            </Card>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3">
            {topicLoading ? (
              <Card>
                <CardContent className="p-8">
                  <Skeleton className="h-48 w-full mb-6 rounded-lg" />
                  <Skeleton className="h-8 w-2/3 mb-4" />
                  <Skeleton className="h-4 w-full mb-2" />
                  <Skeleton className="h-4 w-3/4 mb-6" />
                  <div className="grid md:grid-cols-2 gap-4">
                    {Array.from({ length: 4 }).map((_, i) => (
                      <Skeleton key={i} className="h-32 w-full" />
                    ))}
                  </div>
                </CardContent>
              </Card>
            ) : selectedTopic ? (
              <Card>
                <CardContent className="p-8">
                  <img 
                    src="https://images.unsplash.com/photo-1513475382585-d06e58bcb0e0?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&w=800&h=400" 
                    alt="Online English learning" 
                    className="rounded-lg w-full h-48 object-cover mb-6"
                    data-testid="img-grammar-topic"
                  />
                  <h2 className="text-2xl font-semibold mb-4" data-testid={`text-topic-title-${selectedTopic.id}`}>
                    {selectedTopic.title}
                  </h2>
                  <p className="text-muted-foreground mb-6" data-testid={`text-topic-description-${selectedTopic.id}`}>
                    {selectedTopic.description}
                  </p>
                  
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="bg-muted/50 rounded-lg p-4" data-testid="card-learn">
                      <h4 className="font-medium mb-2 flex items-center">
                        <BookOpen className="w-5 h-5 mr-2 text-primary" />
                        📖 Learn
                      </h4>
                      <p className="text-sm text-muted-foreground mb-3">Interactive lessons with examples</p>
                      <Link href={`/grammar/${selectedTopic.id}`}>
                        <Button
                          className="bg-primary text-primary-foreground hover:bg-primary/90 w-full"
                          data-testid="button-start-lesson"
                        >
                          Start Lesson
                        </Button>
                      </Link>
                    </div>

                    <div className="bg-muted/50 rounded-lg p-4" data-testid="card-practice">
                      <h4 className="font-medium mb-2 flex items-center">
                        <PenTool className="w-5 h-5 mr-2 text-secondary" />
                        ✏️ Practice
                      </h4>
                      <p className="text-sm text-muted-foreground mb-3">Exercises and worksheets</p>
                      <Button
                        className="bg-secondary text-secondary-foreground hover:bg-secondary/90 w-full"
                        onClick={() => handlePractice(selectedTopic.title)}
                        data-testid="button-start-practice"
                      >
                        Practice Now
                      </Button>
                    </div>

                    <div className="bg-muted/50 rounded-lg p-4" data-testid="card-quiz">
                      <h4 className="font-medium mb-2 flex items-center">
                        <Target className="w-5 h-5 mr-2 text-accent" />
                        🎯 Quiz
                      </h4>
                      <p className="text-sm text-muted-foreground mb-3">Test your understanding</p>
                      <Button
                        className="bg-accent text-accent-foreground hover:bg-accent/90 w-full"
                        onClick={() => handleQuiz(selectedTopic.title)}
                        data-testid="button-take-quiz"
                      >
                        Take Quiz
                      </Button>
                    </div>

                    <div className="bg-muted/50 rounded-lg p-4" data-testid="card-notes">
                      <h4 className="font-medium mb-2 flex items-center">
                        <Download className="w-5 h-5 mr-2 text-primary" />
                        📝 Notes
                      </h4>
                      <p className="text-sm text-muted-foreground mb-3">Download study materials</p>
                      <Button
                        className="bg-primary text-primary-foreground hover:bg-primary/90 w-full"
                        onClick={() => handleNotes(selectedTopic.title)}
                        data-testid="button-download-notes"
                      >
                        Download
                      </Button>
                    </div>
                  </div>

                  {selectedTopic.content && (
                    <div className="mt-8 p-6 bg-muted/30 rounded-lg" data-testid="card-content">
                      <h4 className="font-semibold mb-3">Content Overview</h4>
                      <p className="text-sm text-muted-foreground" data-testid={`text-topic-content-${selectedTopic.id}`}>
                        {selectedTopic.content}
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent className="p-8 text-center">
                  <BookOpen className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-muted-foreground mb-2" data-testid="text-select-topic">
                    Select a Grammar Topic
                  </h3>
                  <p className="text-sm text-muted-foreground" data-testid="text-select-topic-description">
                    Choose a topic from the sidebar to start learning English grammar.
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
