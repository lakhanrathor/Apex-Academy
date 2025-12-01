import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, BookOpen, Clock, Target } from "lucide-react";
import type { GrammarTopic } from "@shared/schema";

export default function GrammarLesson() {
  const params = useParams();
  const topicId = params.id;

  const { data: topic, isLoading } = useQuery<GrammarTopic>({
    queryKey: ["/api/grammar-topics", topicId],
    queryFn: async () => {
      const response = await fetch(`/api/grammar-topics/${topicId}`);
      if (!response.ok) throw new Error("Failed to fetch grammar topic");
      return response.json();
    },
    enabled: !!topicId,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <Skeleton className="h-12 w-48 mb-6" />
          <Card>
            <CardHeader>
              <Skeleton className="h-8 w-2/3" />
              <Skeleton className="h-4 w-full" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-48 w-full mb-6" />
              <Skeleton className="h-4 w-full mb-2" />
              <Skeleton className="h-4 w-3/4 mb-2" />
              <Skeleton className="h-4 w-2/3" />
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (!topic) {
    return (
      <div className="min-h-screen py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <Card>
            <CardContent className="p-8 text-center">
              <BookOpen className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium text-muted-foreground mb-2">
                Grammar Topic Not Found
              </h3>
              <p className="text-sm text-muted-foreground mb-4">
                The requested grammar lesson could not be found.
              </p>
              <Link href="/grammar">
                <Button>
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Back to Grammar
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen py-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-6">
          <Link href="/grammar">
            <Button variant="ghost" className="mb-4" data-testid="button-back-grammar">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Grammar Topics
            </Button>
          </Link>
          
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
            <BookOpen className="w-4 h-4" />
            <span>Grammar Lesson</span>
          </div>
          
          <h1 className="text-3xl font-bold text-foreground" data-testid="text-lesson-title">
            {topic.title}
          </h1>
          
          {topic.description && (
            <p className="text-lg text-muted-foreground mt-2" data-testid="text-lesson-description">
              {topic.description}
            </p>
          )}
        </div>

        {/* Main Lesson Content */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="w-5 h-5 text-primary" />
              Lesson Content
            </CardTitle>
          </CardHeader>
          <CardContent>
            {topic.content ? (
              <div className="prose prose-slate max-w-none" data-testid="content-lesson-explanation">
                <div className="bg-blue-50 border-l-4 border-blue-400 p-4 mb-6">
                  <div className="flex items-center mb-2">
                    <Clock className="w-5 h-5 text-blue-600 mr-2" />
                    <h4 className="text-blue-800 font-semibold">Lesson Started</h4>
                  </div>
                  <p className="text-blue-700 text-sm">
                    Lesson for "{topic.title}"
                  </p>
                </div>
                
                <div className="text-gray-700 leading-relaxed whitespace-pre-wrap">
                  {topic.content}
                </div>
              </div>
            ) : (
              <div className="text-center py-8">
                <BookOpen className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium text-muted-foreground mb-2">
                  No Content Available
                </h3>
                <p className="text-sm text-muted-foreground">
                  This lesson content has not been added yet. Please check back later.
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <div className="mt-6 flex gap-4">
          <Link href="/grammar">
            <Button variant="outline" data-testid="button-back-to-topics">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Topics
            </Button>
          </Link>
          
          <Button className="bg-green-600 hover:bg-green-700 text-white" data-testid="button-practice-now">
            <Target className="w-4 h-4 mr-2" />
            Practice This Topic
          </Button>
        </div>
      </div>
    </div>
  );
}