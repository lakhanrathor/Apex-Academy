import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, Edit, Trash2, BookOpen, FileText, HelpCircle, GraduationCap, FileUp, Download, Eye, Book as BookIcon, Clock, Pencil, Users, Settings, EyeOff, BarChart3, MessageSquare } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { subjects, classes } from "@/data/educational-content";
import { insertBookSchema, insertChapterSchema, insertQuestionSchema, insertTestSchema, insertQuizSchema, insertGrammarTopicSchema, insertHandwrittenNoteSchema, updateAdminCredentialSchema } from "@shared/schema";
import type { Book, Chapter, Question, Test, Quiz, GrammarTopic, HandwrittenNote, InsertBook, InsertChapter, InsertQuestion, InsertTest, InsertQuiz, InsertGrammarTopic, InsertHandwrittenNote } from "@shared/schema";
import { useAdminAuth } from "@/contexts/AdminAuthContext";
import { z } from "zod";

// Helper function to convert data URL to blob URL for better browser compatibility
const convertDataUrlToBlobUrl = (dataUrl: string): string => {
  if (!dataUrl.startsWith('data:')) return dataUrl;
  
  try {
    // Extract the base64 data and mime type
    const [header, data] = dataUrl.split(',');
    const mimeType = header.match(/data:([^;]+)/)?.[1] || 'application/octet-stream';
    
    // Convert base64 to binary
    const byteCharacters = atob(data);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    
    // Create blob and return blob URL
    const blob = new Blob([byteArray], { type: mimeType });
    return URL.createObjectURL(blob);
  } catch (error) {
    console.error('Failed to convert data URL to blob URL:', error);
    return dataUrl; // Fallback to original
  }
};

// Helper function to determine file type from URL or data URL
const getFileType = (fileUrl: string): string => {
  const url = fileUrl.toLowerCase();
  
  // Handle data URLs (base64 encoded files)
  if (url.startsWith('data:')) {
    if (url.startsWith('data:application/pdf')) return 'pdf';
    if (url.startsWith('data:application/vnd.openxmlformats-officedocument.wordprocessingml.document') || 
        url.startsWith('data:application/msword')) return 'docx';
    if (url.startsWith('data:text/')) return 'text';
    if (url.startsWith('data:image/')) return 'image';
    return 'unknown';
  }
  
  // Handle regular file URLs with extensions
  if (url.endsWith('.pdf')) return 'pdf';
  if (url.endsWith('.docx') || url.endsWith('.doc')) return 'docx';
  if (url.endsWith('.txt')) return 'text';
  if (url.endsWith('.jpg') || url.endsWith('.jpeg') || url.endsWith('.png') || url.endsWith('.gif')) return 'image';
  return 'unknown';
};

export default function AdminDashboard() {
  const { admin } = useAdminAuth();
  const [selectedTab, setSelectedTab] = useState("books");
  const [editingBook, setEditingBook] = useState<Book | null>(null);
  const [editingChapter, setEditingChapter] = useState<Chapter | null>(null);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [editingNote, setEditingNote] = useState<HandwrittenNote | null>(null);
  const [addNoteDialogOpen, setAddNoteDialogOpen] = useState(false);
  const [editingTest, setEditingTest] = useState<Test | null>(null);
  const [addTestDialogOpen, setAddTestDialogOpen] = useState(false);
  const [editingQuiz, setEditingQuiz] = useState<Quiz | null>(null);
  const [addQuizDialogOpen, setAddQuizDialogOpen] = useState(false);
  const [selectedQuizForQuestions, setSelectedQuizForQuestions] = useState<string>("");
  const [editingQuizQuestion, setEditingQuizQuestion] = useState<any>(null);
  const [addQuizQuestionDialogOpen, setAddQuizQuestionDialogOpen] = useState(false);
  const [selectedTestForQuestions, setSelectedTestForQuestions] = useState<string>("");
  const [editingTestQuestion, setEditingTestQuestion] = useState<any>(null);
  const [addTestQuestionDialogOpen, setAddTestQuestionDialogOpen] = useState(false);
  const [selectedBookForChapters, setSelectedBookForChapters] = useState<string>("");
  const [selectedChapterForQuestions, setSelectedChapterForQuestions] = useState<string>("");
  const [editingGrammarTopic, setEditingGrammarTopic] = useState<GrammarTopic | null>(null);
  const [addGrammarTopicDialogOpen, setAddGrammarTopicDialogOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Helper function for admin API calls with authorization
  const adminFetch = async (url: string, options: RequestInit = {}) => {
    const headers = {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${admin?.email}`,
      ...options.headers,
    };
    return fetch(url, { ...options, headers });
  };

  const { data: books, isLoading: booksLoading } = useQuery<Book[]>({
    queryKey: ["/api/books"],
  });

  const { data: chapters, isLoading: chaptersLoading } = useQuery<Chapter[]>({
    queryKey: ["/api/books", selectedBookForChapters, "chapters"],
    queryFn: async () => {
      if (!selectedBookForChapters) return [];
      const response = await fetch(`/api/books/${selectedBookForChapters}/chapters`);
      if (!response.ok) throw new Error("Failed to fetch chapters");
      return response.json();
    },
    enabled: !!selectedBookForChapters,
  });

  const { data: questions, isLoading: questionsLoading } = useQuery<Question[]>({
    queryKey: ["/api/chapters", selectedChapterForQuestions, "questions"],
    queryFn: async () => {
      if (!selectedChapterForQuestions) return [];
      const response = await fetch(`/api/chapters/${selectedChapterForQuestions}/questions`);
      if (!response.ok) throw new Error("Failed to fetch questions");
      return response.json();
    },
    enabled: !!selectedChapterForQuestions,
  });

  const { data: tests, isLoading: testsLoading } = useQuery<Test[]>({
    queryKey: ["/api/tests"],
  });

  const { data: quizzes, isLoading: quizzesLoading } = useQuery<Quiz[]>({
    queryKey: ["/api/quizzes"],
  });

  const { data: grammarTopics, isLoading: grammarLoading } = useQuery<GrammarTopic[]>({
    queryKey: ["/api/grammar-topics"],
  });

  const { data: handwrittenNotes, isLoading: notesLoading } = useQuery<HandwrittenNote[]>({
    queryKey: ["/api/handwritten-notes"],
  });

  // Fetch test and quiz results for admin dashboard
  const { data: allTestResults, isLoading: testResultsLoading } = useQuery<any[]>({
    queryKey: ["/api/test-results"],
  });

  const { data: allQuizResults, isLoading: quizResultsLoading } = useQuery<any[]>({
    queryKey: ["/api/quiz-results"],
  });

  // Fetch quiz questions when a quiz is selected
  const { data: quizQuestions, isLoading: quizQuestionsLoading } = useQuery({
    queryKey: ["/api/quizzes", selectedQuizForQuestions, "questions"],
    queryFn: async () => {
      if (!selectedQuizForQuestions) return [];
      const response = await fetch(`/api/quizzes/${selectedQuizForQuestions}/questions`);
      if (!response.ok) throw new Error("Failed to fetch quiz questions");
      return response.json();
    },
    enabled: !!selectedQuizForQuestions,
  });

  // Fetch test questions when a test is selected
  const { data: testQuestions, isLoading: testQuestionsLoading } = useQuery({
    queryKey: ["/api/tests", selectedTestForQuestions, "questions"],
    queryFn: async () => {
      if (!selectedTestForQuestions) return [];
      const response = await fetch(`/api/tests/${selectedTestForQuestions}/questions`);
      if (!response.ok) throw new Error("Failed to fetch test questions");
      return response.json();
    },
    enabled: !!selectedTestForQuestions,
  });

  // Fetch quiz results
  const { data: quizResults } = useQuery({
    queryKey: ["/api/quiz-results"],
  });

  // Book mutations
  const createBookMutation = useMutation({
    mutationFn: async (data: InsertBook) => {
      const response = await adminFetch("/api/admin/books", {
        method: "POST",
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error("Failed to create book");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/books"] });
      // Also invalidate all filtered book queries
      queryClient.invalidateQueries({ predicate: query => query.queryKey[0] === "/api/books" });
      toast({ title: "Book created successfully" });
    },
  });

  const updateBookMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<InsertBook> }) => {
      const response = await fetch(`/api/admin/books/${id}`, {
        method: "PUT",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${admin?.email}`,
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error("Failed to update book");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/books"] });
      // Also invalidate all filtered book queries
      queryClient.invalidateQueries({ predicate: query => query.queryKey[0] === "/api/books" });
      toast({ title: "Book updated successfully" });
      setEditingBook(null);
    },
  });

  const deleteBookMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await fetch(`/api/admin/books/${id}`, {
        method: "DELETE",
        headers: {
          "Authorization": `Bearer ${admin?.email}`,
        },
      });
      if (!response.ok) throw new Error("Failed to delete book");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/books"] });
      // Also invalidate all filtered book queries
      queryClient.invalidateQueries({ predicate: query => query.queryKey[0] === "/api/books" });
      toast({ title: "Book deleted successfully" });
    },
  });

  // Chapter mutations
  const createChapterMutation = useMutation({
    mutationFn: async (data: InsertChapter) => {
      const response = await fetch("/api/admin/chapters", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${admin?.email}`,
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error("Failed to create chapter");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/books", selectedBookForChapters, "chapters"] });
      toast({ title: "Chapter created successfully" });
    },
  });

  const updateChapterMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<InsertChapter> }) => {
      const response = await fetch(`/api/admin/chapters/${id}`, {
        method: "PUT",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${admin?.email}`,
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error("Failed to update chapter");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/books", selectedBookForChapters, "chapters"] });
      toast({ title: "Chapter updated successfully" });
      setEditingChapter(null);
    },
  });

  const deleteChapterMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await fetch(`/api/admin/chapters/${id}`, {
        method: "DELETE",
        headers: {
          "Authorization": `Bearer ${admin?.email}`,
        },
      });
      if (!response.ok) throw new Error("Failed to delete chapter");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/books", selectedBookForChapters, "chapters"] });
      toast({ title: "Chapter deleted successfully" });
    },
  });

  // Question mutations
  const createQuestionMutation = useMutation({
    mutationFn: async (data: InsertQuestion) => {
      const response = await fetch("/api/admin/questions", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${admin?.email}`,
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error("Failed to create question");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/chapters", selectedChapterForQuestions, "questions"] });
      toast({ title: "Question created successfully" });
    },
  });

  const updateQuestionMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<InsertQuestion> }) => {
      const response = await fetch(`/api/admin/questions/${id}`, {
        method: "PUT",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${admin?.email}`,
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error("Failed to update question");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/chapters", selectedChapterForQuestions, "questions"] });
      toast({ title: "Question updated successfully" });
      setEditingQuestion(null);
    },
  });

  const deleteQuestionMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await fetch(`/api/admin/questions/${id}`, {
        method: "DELETE",
        headers: {
          "Authorization": `Bearer ${admin?.email}`,
        },
      });
      if (!response.ok) throw new Error("Failed to delete question");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/chapters", selectedChapterForQuestions, "questions"] });
      toast({ title: "Question deleted successfully" });
    },
  });

  // Handwritten Notes mutations
  const createNoteMutation = useMutation({
    mutationFn: async (data: InsertHandwrittenNote) => {
      return adminFetch("/api/admin/handwritten-notes", {
        method: "POST",
        body: JSON.stringify(data),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/handwritten-notes"] });
      toast({ title: "Handwritten note created successfully" });
      setAddNoteDialogOpen(false); // Close the dialog after successful creation
    },
  });

  const updateNoteMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<InsertHandwrittenNote> }) => {
      return adminFetch(`/api/admin/handwritten-notes/${id}`, {
        method: "PUT",
        body: JSON.stringify(data),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/handwritten-notes"] });
      toast({ title: "Handwritten note updated successfully" });
      setEditingNote(null);
    },
  });

  const deleteNoteMutation = useMutation({
    mutationFn: async (id: string) => {
      return adminFetch(`/api/admin/handwritten-notes/${id}`, {
        method: "DELETE",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/handwritten-notes"] });
      toast({ title: "Handwritten note deleted successfully" });
    },
  });

  // Test mutations
  const createTestMutation = useMutation({
    mutationFn: async (data: InsertTest) => {
      const response = await fetch("/api/admin/tests", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${admin?.email}`,
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error("Failed to create test");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tests"] });
      toast({ title: "Test created successfully" });
      setAddTestDialogOpen(false);
    },
  });

  const updateTestMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<InsertTest> }) => {
      const response = await fetch(`/api/admin/tests/${id}`, {
        method: "PUT",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${admin?.email}`,
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error("Failed to update test");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tests"] });
      toast({ title: "Test updated successfully" });
      setEditingTest(null);
    },
  });

  const deleteTestMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await fetch(`/api/admin/tests/${id}`, {
        method: "DELETE",
        headers: {
          "Authorization": `Bearer ${admin?.email}`,
        },
      });
      if (!response.ok) throw new Error("Failed to delete test");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tests"] });
      toast({ title: "Test deleted successfully" });
    },
  });

  // Quiz mutations
  const createQuizMutation = useMutation({
    mutationFn: async (data: InsertQuiz) => {
      const response = await fetch("/api/admin/quizzes", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${admin?.email}`,
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error("Failed to create quiz");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/quizzes"] });
      toast({ title: "Quiz created successfully" });
      setAddQuizDialogOpen(false);
    },
  });

  const updateQuizMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<InsertQuiz> }) => {
      const response = await fetch(`/api/admin/quizzes/${id}`, {
        method: "PUT",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${admin?.email}`,
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error("Failed to update quiz");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/quizzes"] });
      toast({ title: "Quiz updated successfully" });
      setEditingQuiz(null);
    },
  });

  const deleteQuizMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await fetch(`/api/admin/quizzes/${id}`, {
        method: "DELETE",
        headers: {
          "Authorization": `Bearer ${admin?.email}`,
        },
      });
      if (!response.ok) throw new Error("Failed to delete quiz");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/quizzes"] });
      toast({ title: "Quiz deleted successfully" });
    },
  });

  // Quiz Question mutations
  const createQuizQuestionMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await fetch(`/api/quizzes/${data.quizId}/questions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error("Failed to create quiz question");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/quizzes", selectedQuizForQuestions, "questions"] });
      toast({ title: "Quiz question created successfully" });
      setAddQuizQuestionDialogOpen(false);
    },
  });

  // Test Question mutations
  const createTestQuestionMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await adminFetch(`/api/tests/${data.testId}/questions`, {
        method: "POST",
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        const errorText = await response.text();
        console.error("Test question creation failed:", errorText);
        throw new Error("Failed to create test question");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tests", selectedTestForQuestions, "questions"] });
      toast({ title: "Test question created successfully" });
      setAddTestQuestionDialogOpen(false);
    },
  });

  const updateTestQuestionMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const response = await adminFetch(`/api/tests/${selectedTestForQuestions}/questions/${id}`, {
        method: "PUT",
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error("Failed to update test question");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tests", selectedTestForQuestions, "questions"] });
      toast({ title: "Test question updated successfully" });
    },
  });

  const deleteTestQuestionMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await adminFetch(`/api/tests/${selectedTestForQuestions}/questions/${id}`, {
        method: "DELETE",
      });
      if (!response.ok) throw new Error("Failed to delete test question");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tests", selectedTestForQuestions, "questions"] });
      toast({ title: "Test question deleted successfully" });
    },
  });

  // Grammar Topic mutations
  const createGrammarTopicMutation = useMutation({
    mutationFn: async (data: InsertGrammarTopic) => {
      const response = await adminFetch("/api/admin/grammar-topics", {
        method: "POST",
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error("Failed to create grammar topic");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/grammar-topics"] });
      toast({ title: "Grammar topic created successfully" });
      setAddGrammarTopicDialogOpen(false);
    },
  });

  const updateGrammarTopicMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<InsertGrammarTopic> }) => {
      const response = await adminFetch(`/api/admin/grammar-topics/${id}`, {
        method: "PUT",
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error("Failed to update grammar topic");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/grammar-topics"] });
      toast({ title: "Grammar topic updated successfully" });
      setEditingGrammarTopic(null);
    },
  });

  const deleteGrammarTopicMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await adminFetch(`/api/admin/grammar-topics/${id}`, {
        method: "DELETE",
      });
      if (!response.ok) throw new Error("Failed to delete grammar topic");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/grammar-topics"] });
      toast({ title: "Grammar topic deleted successfully" });
    },
  });

  const QuizForm = ({ quiz, onSubmit }: { quiz?: Quiz; onSubmit: (data: InsertQuiz) => void }) => {
    const form = useForm<InsertQuiz>({
      resolver: zodResolver(insertQuizSchema),
      defaultValues: quiz ? {
        title: quiz.title,
        subject: quiz.subject,
        description: quiz.description || "",
        difficulty: quiz.difficulty,
        duration: quiz.duration,
        questionCount: quiz.questionCount,
        isActive: quiz.isActive ?? true,
        maxAttempts: quiz.maxAttempts ?? 3,
        allowUnlimitedAttempts: quiz.allowUnlimitedAttempts ?? true,
        showInstantFeedback: quiz.showInstantFeedback ?? true,
        randomizeQuestions: quiz.randomizeQuestions ?? true,
        pointsPerQuestion: quiz.pointsPerQuestion ?? 10,
        passingScore: quiz.passingScore ?? 60,
        enableBadges: quiz.enableBadges ?? true,
        enableStreaks: quiz.enableStreaks ?? true,
      } : {
        title: "",
        subject: "",
        description: "",
        difficulty: "easy",
        duration: 10,
        questionCount: 5,
        isActive: true,
        maxAttempts: 3,
        allowUnlimitedAttempts: true,
        showInstantFeedback: true,
        randomizeQuestions: true,
        pointsPerQuestion: 10,
        passingScore: 60,
        enableBadges: true,
        enableStreaks: true,
      },
    });

    return (
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="title"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Quiz Title</FormLabel>
                <FormControl>
                  <Input {...field} data-testid="input-quiz-title" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="grid grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="subject"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Subject</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger data-testid="select-quiz-subject">
                        <SelectValue placeholder="Select subject" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {subjects.map((subject) => (
                        <SelectItem key={subject} value={subject}>
                          {subject}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          <FormField
            control={form.control}
            name="description"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Description</FormLabel>
                <FormControl>
                  <Textarea {...field} data-testid="textarea-quiz-description" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="difficulty"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Difficulty</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger data-testid="select-quiz-difficulty">
                      <SelectValue placeholder="Select difficulty" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="easy">Easy</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="hard">Hard</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="grid grid-cols-3 gap-4">
            <FormField
              control={form.control}
              name="duration"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Total Duration (min)</FormLabel>
                  <FormControl>
                    <Input type="number" {...field} value={field.value || ''} min="1" max="60" onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : undefined)} data-testid="input-quiz-duration" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="questionCount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Question Count</FormLabel>
                  <FormControl>
                    <Input type="number" {...field} value={field.value || ''} min="3" max="20" onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : undefined)} data-testid="input-quiz-question-count" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="maxAttempts"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Max Attempts</FormLabel>
                  <FormControl>
                    <Input type="number" {...field} value={field.value || ''} min="1" max="10" onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : undefined)} data-testid="input-quiz-max-attempts" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          
          {/* Gamification Settings */}
          <div className="space-y-4 p-4 bg-green-50 rounded-lg">
            <h4 className="font-semibold text-green-800 flex items-center gap-2">
              <GraduationCap className="w-4 h-4" />
              Gamification & Learning Settings
            </h4>
            
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="pointsPerQuestion"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Points per Question</FormLabel>
                    <FormControl>
                      <Input type="number" {...field} value={field.value || ''} min="1" max="100" onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : undefined)} data-testid="input-quiz-points-per-question" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="passingScore"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Passing Score (%)</FormLabel>
                    <FormControl>
                      <Input type="number" {...field} value={field.value || ''} min="0" max="100" onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : undefined)} data-testid="input-quiz-passing-score" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            
            <div className="grid grid-cols-1 gap-4">
              <FormField
                control={form.control}
                name="showInstantFeedback"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
                    <div className="space-y-0.5">
                      <FormLabel className="text-base">Show Instant Feedback</FormLabel>
                      <div className="text-sm text-muted-foreground">
                        Show correct/incorrect feedback immediately after each question
                      </div>
                    </div>
                    <FormControl>
                      <input
                        type="checkbox"
                        checked={field.value}
                        onChange={field.onChange}
                        data-testid="checkbox-quiz-show-instant-feedback"
                        className="w-4 h-4"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="randomizeQuestions"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
                    <div className="space-y-0.5">
                      <FormLabel className="text-base">Randomize Questions</FormLabel>
                      <div className="text-sm text-muted-foreground">
                        Shuffle question order for each attempt
                      </div>
                    </div>
                    <FormControl>
                      <input
                        type="checkbox"
                        checked={field.value}
                        onChange={field.onChange}
                        data-testid="checkbox-quiz-randomize-questions"
                        className="w-4 h-4"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="allowUnlimitedAttempts"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
                    <div className="space-y-0.5">
                      <FormLabel className="text-base">Allow Unlimited Attempts</FormLabel>
                      <div className="text-sm text-muted-foreground">
                        Allow students to retake the quiz multiple times
                      </div>
                    </div>
                    <FormControl>
                      <input
                        type="checkbox"
                        checked={field.value}
                        onChange={field.onChange}
                        data-testid="checkbox-quiz-allow-unlimited-attempts"
                        className="w-4 h-4"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="isActive"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
                    <div className="space-y-0.5">
                      <FormLabel className="text-base">Active Status</FormLabel>
                      <div className="text-sm text-muted-foreground">
                        Make this quiz available to students
                      </div>
                    </div>
                    <FormControl>
                      <input
                        type="checkbox"
                        checked={field.value}
                        onChange={field.onChange}
                        data-testid="checkbox-quiz-active"
                        className="w-4 h-4"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>
          </div>
          
          <Button type="submit" data-testid="button-submit-quiz">
            {quiz ? "Update" : "Create"} Quiz
          </Button>
        </form>
      </Form>
    );
  };

  const QuizQuestionForm = ({ question, onSubmit }: { question?: any; onSubmit: (data: any) => void }) => {
    const form = useForm({
      resolver: zodResolver(z.object({
        question: z.string().min(1, "Question is required"),
        type: z.string().min(1, "Type is required"),
        options: z.array(z.string()).optional(),
        correctAnswer: z.string().min(1, "Correct answer is required"),
        explanation: z.string().optional(),
        marks: z.number().min(1, "Marks must be at least 1"),
        orderIndex: z.number().min(0, "Order index required"),
      })),
      defaultValues: question ? {
        question: question.question,
        type: question.type,
        options: question.options || [],
        correctAnswer: question.correctAnswer,
        explanation: question.explanation || "",
        marks: question.marks || 1,
        orderIndex: question.orderIndex || 0,
      } : {
        question: "",
        type: "mcq",
        options: ["", "", "", ""],
        correctAnswer: "",
        explanation: "",
        marks: 1,
        orderIndex: 0,
      },
    });

    const questionType = form.watch("type");

    return (
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="question"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Question</FormLabel>
                <FormControl>
                  <Textarea {...field} data-testid="textarea-quiz-question" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="type"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Type</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger data-testid="select-quiz-question-type">
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="mcq">Multiple Choice</SelectItem>
                    <SelectItem value="text">Text Answer</SelectItem>
                    <SelectItem value="true_false">True/False</SelectItem>
                    <SelectItem value="numerical">Numerical</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          {questionType === "mcq" && (
            <div className="space-y-2">
              <label className="text-sm font-medium">Options</label>
              {[0, 1, 2, 3].map((index) => (
                <FormField
                  key={index}
                  control={form.control}
                  name={`options.${index}` as any}
                  render={({ field }) => (
                    <FormItem>
                      <FormControl>
                        <Input {...field} placeholder={`Option ${index + 1}`} data-testid={`input-option-${index}`} />
                      </FormControl>
                    </FormItem>
                  )}
                />
              ))}
            </div>
          )}
          {questionType === "mcq" && (
            <FormField
              control={form.control}
              name="correctAnswer"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Correct Answer</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger data-testid="select-mcq-correct-answer">
                        <SelectValue placeholder="Select correct option" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="A">Option A</SelectItem>
                      <SelectItem value="B">Option B</SelectItem>
                      <SelectItem value="C">Option C</SelectItem>
                      <SelectItem value="D">Option D</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}
          {questionType === "text" && (
            <FormField
              control={form.control}
              name="correctAnswer"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Expected Answer</FormLabel>
                  <FormControl>
                    <Textarea {...field} placeholder="Enter the expected text answer" data-testid="textarea-text-correct-answer" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}
          {questionType === "true_false" && (
            <FormField
              control={form.control}
              name="correctAnswer"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Correct Answer</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger data-testid="select-true-false-correct-answer">
                        <SelectValue placeholder="Select correct answer" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="True">True</SelectItem>
                      <SelectItem value="False">False</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}
          {questionType === "numerical" && (
            <FormField
              control={form.control}
              name="correctAnswer"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Numerical Answer</FormLabel>
                  <FormControl>
                    <Input type="number" {...field} placeholder="Enter the numerical answer" data-testid="input-numerical-correct-answer" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}
          <FormField
            control={form.control}
            name="explanation"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Explanation (Optional)</FormLabel>
                <FormControl>
                  <Textarea {...field} data-testid="textarea-explanation" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="grid grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="marks"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Marks</FormLabel>
                  <FormControl>
                    <Input type="number" {...field} onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : '')} data-testid="input-marks" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="orderIndex"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Order</FormLabel>
                  <FormControl>
                    <Input type="number" {...field} onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : '')} data-testid="input-order" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          <Button type="submit" data-testid="button-submit-quiz-question">
            {question ? "Update" : "Create"} Question
          </Button>
        </form>
      </Form>
    );
  };

  const BookForm = ({ book, onSubmit }: { book?: Book; onSubmit: (data: InsertBook) => void }) => {
    const form = useForm<InsertBook>({
      resolver: zodResolver(insertBookSchema),
      defaultValues: book ? {
        title: book.title,
        subject: book.subject,
        class: book.class,
        chapters: book.chapters,
        pdfUrl: book.pdfUrl || "",
      } : {
        title: "",
        subject: "",
        class: 6,
        chapters: 1,
        pdfUrl: "",
      },
    });

    return (
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="title"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Title</FormLabel>
                <FormControl>
                  <Input {...field} data-testid="input-book-title" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="subject"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Subject</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger data-testid="select-book-subject">
                      <SelectValue placeholder="Select subject" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {subjects.map((subject) => (
                      <SelectItem key={subject} value={subject}>
                        {subject}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="class"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Class</FormLabel>
                <Select onValueChange={(value) => field.onChange(parseInt(value))} value={field.value?.toString()}>
                  <FormControl>
                    <SelectTrigger data-testid="select-book-class">
                      <SelectValue placeholder="Select class" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {[6, 7, 8, 9, 10, 11, 12].map((classNum) => (
                      <SelectItem key={classNum} value={classNum.toString()}>
                        Class {classNum}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="chapters"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Number of Chapters</FormLabel>
                <FormControl>
                  <Input type="number" {...field} onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : '')} data-testid="input-book-chapters" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="pdfUrl"
            render={({ field }) => (
              <FormItem>
                <FormLabel>PDF URL (Optional)</FormLabel>
                <FormControl>
                  <Input {...field} data-testid="input-book-pdf-url" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button type="submit" data-testid="button-submit-book">
            {book ? "Update" : "Create"} Book
          </Button>
        </form>
      </Form>
    );
  };

  const ChapterForm = ({ chapter, onSubmit }: { chapter?: Chapter; onSubmit: (data: InsertChapter) => void }) => {
    const form = useForm<InsertChapter>({
      resolver: zodResolver(insertChapterSchema),
      defaultValues: chapter ? {
        bookId: chapter.bookId,
        title: chapter.title,
        chapterNumber: chapter.chapterNumber,
        content: chapter.content || "",
      } : {
        bookId: selectedBookForChapters,
        title: "",
        chapterNumber: 1,
        content: "",
      },
    });

    return (
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="title"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Title</FormLabel>
                <FormControl>
                  <Input {...field} data-testid="input-chapter-title" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="chapterNumber"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Chapter Number</FormLabel>
                <FormControl>
                  <Input type="number" {...field} onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : '')} data-testid="input-chapter-number" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="content"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Content (Optional)</FormLabel>
                <FormControl>
                  <Textarea {...field} data-testid="textarea-chapter-content" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button type="submit" data-testid="button-submit-chapter">
            {chapter ? "Update" : "Create"} Chapter
          </Button>
        </form>
      </Form>
    );
  };

  const QuestionForm = ({ question, onSubmit }: { question?: Question; onSubmit: (data: InsertQuestion) => void }) => {
    const form = useForm<InsertQuestion>({
      resolver: zodResolver(insertQuestionSchema.extend({
        options: z.array(z.string()).optional(),
      })),
      defaultValues: question ? {
        chapterId: question.chapterId,
        type: question.type,
        question: question.question,
        answer: question.answer || "",
        options: question.options as string[] || ["", "", "", ""],
        marks: question.marks || 1,
      } : {
        chapterId: selectedChapterForQuestions,
        type: "mcq",
        question: "",
        answer: "",
        options: ["", "", "", ""],
        marks: 1,
      },
    });

    const questionType = form.watch("type");

    return (
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="type"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Type</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger data-testid="select-question-type">
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="mcq">MCQ (Multiple Choice)</SelectItem>
                    <SelectItem value="text">Text Question</SelectItem>
                    <SelectItem value="true_false">True/False</SelectItem>
                    <SelectItem value="numerical">Numerical</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="question"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Question</FormLabel>
                <FormControl>
                  <Textarea {...field} data-testid="textarea-question-text" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          {questionType === "mcq" && (
            <>
              <div className="space-y-2">
                <FormLabel>Options</FormLabel>
                {[0, 1, 2, 3].map((index) => (
                  <FormField
                    key={index}
                    control={form.control}
                    name="options"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <Input
                            placeholder={`Option ${String.fromCharCode(65 + index)}`}
                            value={field.value?.[index] || ""}
                            onChange={(e) => {
                              const newOptions = [...(field.value || ["", "", "", ""])];
                              newOptions[index] = e.target.value;
                              field.onChange(newOptions);
                            }}
                            data-testid={`input-mcq-option-${index}`}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                ))}
              </div>
              <FormField
                control={form.control}
                name="answer"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Correct Answer</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-correct-answer">
                          <SelectValue placeholder="Select correct option" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="A">Option A</SelectItem>
                        <SelectItem value="B">Option B</SelectItem>
                        <SelectItem value="C">Option C</SelectItem>
                        <SelectItem value="D">Option D</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </>
          )}
          {questionType === "text" && (
            <FormField
              control={form.control}
              name="answer"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Answer</FormLabel>
                  <FormControl>
                    <Textarea {...field} placeholder="Enter the expected answer" data-testid="textarea-text-answer" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}
          {questionType === "true_false" && (
            <FormField
              control={form.control}
              name="answer"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Correct Answer</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger data-testid="select-true-false-answer">
                        <SelectValue placeholder="Select correct answer" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="True">True</SelectItem>
                      <SelectItem value="False">False</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}
          {questionType === "numerical" && (
            <FormField
              control={form.control}
              name="answer"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Numerical Answer</FormLabel>
                  <FormControl>
                    <Input type="number" {...field} placeholder="Enter the numerical answer" data-testid="input-numerical-answer" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}
          <FormField
            control={form.control}
            name="marks"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Marks</FormLabel>
                <FormControl>
                  <Input type="number" {...field} onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : '')} data-testid="input-question-marks" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button type="submit" data-testid="button-submit-question">
            {question ? "Update" : "Create"} Question
          </Button>
        </form>
      </Form>
    );
  };

  const TestForm = ({ test, onSubmit }: { test?: Test; onSubmit: (data: InsertTest) => void }) => {
    const form = useForm<InsertTest>({
      resolver: zodResolver(insertTestSchema),
      defaultValues: test ? {
        title: test.title,
        subject: test.subject,
        class: test.class,
        duration: test.duration,
        totalQuestions: test.totalQuestions,
        instructions: test.instructions || "",
        passingPercentage: test.passingPercentage || 60,
        negativeMarking: test.negativeMarking ?? false,
        negativeMarkingValue: test.negativeMarkingValue ?? 0.25,
        randomizeQuestions: test.randomizeQuestions ?? false,
        showResultsImmediately: test.showResultsImmediately ?? false,
        allowReview: test.allowReview ?? true,
        maxAttempts: test.maxAttempts || 1,
        isActive: test.isActive ?? true,
      } : {
        title: "",
        subject: "",
        class: 6,
        duration: 60,
        totalQuestions: 10,
        instructions: "",
        passingPercentage: 60,
        negativeMarking: false,
        negativeMarkingValue: 0.25,
        randomizeQuestions: false,
        showResultsImmediately: false,
        allowReview: true,
        maxAttempts: 1,
        isActive: true,
      },
    });

    return (
      <div className="max-h-[70vh] overflow-y-auto">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 p-1">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Test Title</FormLabel>
                  <FormControl>
                    <Input 
                      {...field} 
                      placeholder="Enter test title" 
                      data-testid="input-test-title"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="subject"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Subject</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger data-testid="select-test-subject">
                        <SelectValue placeholder="Select subject" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {subjects.map((subject) => (
                        <SelectItem key={subject} value={subject}>
                          {subject}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="class"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Class</FormLabel>
                  <Select onValueChange={(value) => field.onChange(parseInt(value))} value={field.value.toString()}>
                    <FormControl>
                      <SelectTrigger data-testid="select-test-class">
                        <SelectValue placeholder="Select class" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {classes.map((cls) => (
                        <SelectItem key={cls} value={cls.toString()}>
                          Class {cls}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="duration"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Duration (minutes)</FormLabel>
                    <FormControl>
                      <Input 
                        {...field} 
                        type="number"
                        min="1"
                        placeholder="60" 
                        data-testid="input-test-duration"
                        onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="totalQuestions"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Total Questions</FormLabel>
                    <FormControl>
                      <Input 
                        {...field} 
                        type="number"
                        min="1"
                        placeholder="10" 
                        data-testid="input-test-total-questions"
                        onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="instructions"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Instructions (Optional)</FormLabel>
                  <FormControl>
                    <Textarea 
                      {...field} 
                      placeholder="Enter test instructions..."
                      rows={4}
                      data-testid="textarea-test-instructions"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            {/* Advanced Test Settings */}
            <div className="space-y-4 p-4 bg-gray-50 rounded-lg">
              <h4 className="font-semibold text-gray-800 flex items-center gap-2">
                <Settings className="w-4 h-4" />
                Advanced Test Settings
              </h4>
              
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="passingPercentage"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Passing Percentage (%)</FormLabel>
                      <FormControl>
                        <Input 
                          {...field} 
                          type="number"
                          min="0"
                          max="100"
                          placeholder="60" 
                          data-testid="input-test-passing-percentage"
                          onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="maxAttempts"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Max Attempts</FormLabel>
                      <FormControl>
                        <Input 
                          {...field} 
                          type="number"
                          min="1"
                          max="10"
                          placeholder="1" 
                          data-testid="input-test-max-attempts"
                          onChange={(e) => field.onChange(parseInt(e.target.value) || 1)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              
              <div className="grid grid-cols-1 gap-4">
                <FormField
                  control={form.control}
                  name="negativeMarking"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">Negative Marking</FormLabel>
                        <div className="text-sm text-muted-foreground">
                          Enable negative marking for wrong answers
                        </div>
                      </div>
                      <FormControl>
                        <input
                          type="checkbox"
                          checked={field.value}
                          onChange={field.onChange}
                          data-testid="checkbox-test-negative-marking"
                          className="w-4 h-4"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
                
                {form.watch("negativeMarking") && (
                  <FormField
                    control={form.control}
                    name="negativeMarkingValue"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Negative Marking Value (per wrong answer)</FormLabel>
                        <FormControl>
                          <Input 
                            {...field} 
                            type="number"
                            step="0.25"
                            min="0"
                            max="2"
                            placeholder="0.25" 
                            data-testid="input-test-negative-marking-value"
                            onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}
                
                <FormField
                  control={form.control}
                  name="randomizeQuestions"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">Randomize Questions</FormLabel>
                        <div className="text-sm text-muted-foreground">
                          Shuffle question order for each student
                        </div>
                      </div>
                      <FormControl>
                        <input
                          type="checkbox"
                          checked={field.value}
                          onChange={field.onChange}
                          data-testid="checkbox-test-randomize"
                          className="w-4 h-4"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="showResultsImmediately"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">Show Results Immediately</FormLabel>
                        <div className="text-sm text-muted-foreground">
                          Display results right after test completion
                        </div>
                      </div>
                      <FormControl>
                        <input
                          type="checkbox"
                          checked={field.value}
                          onChange={field.onChange}
                          data-testid="checkbox-test-show-results"
                          className="w-4 h-4"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="allowReview"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">Allow Review</FormLabel>
                        <div className="text-sm text-muted-foreground">
                          Allow students to review their answers after completion
                        </div>
                      </div>
                      <FormControl>
                        <input
                          type="checkbox"
                          checked={field.value}
                          onChange={field.onChange}
                          data-testid="checkbox-test-allow-review"
                          className="w-4 h-4"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="isActive"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">Active Status</FormLabel>
                        <div className="text-sm text-muted-foreground">
                          Make this test available to students
                        </div>
                      </div>
                      <FormControl>
                        <input
                          type="checkbox"
                          checked={field.value}
                          onChange={field.onChange}
                          data-testid="checkbox-test-active"
                          className="w-4 h-4"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>
            </div>
            
            <div className="pt-4 border-t">
              <Button type="submit" className="w-full" data-testid="button-submit-test">
                {test ? "Update" : "Create"} Test
              </Button>
            </div>
          </form>
        </Form>
      </div>
    );
  };

  const HandwrittenNoteForm = ({ note, onSubmit }: { note?: HandwrittenNote; onSubmit: (data: InsertHandwrittenNote) => void }) => {
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [filePreview, setFilePreview] = useState<string>("");
    const [uploadMethod, setUploadMethod] = useState<"file" | "url">("file");

    const form = useForm<InsertHandwrittenNote>({
      resolver: zodResolver(insertHandwrittenNoteSchema),
      defaultValues: note ? {
        title: note.title,
        subject: note.subject,
        class: note.class,
        description: note.description || "",
        fileUrl: note.fileUrl,
        thumbnailUrl: note.thumbnailUrl || "",
        fileSize: note.fileSize || null,
        uploadedBy: note.uploadedBy || null,
      } : {
        title: "",
        subject: "",
        class: 6,
        description: "",
        fileUrl: "",
        thumbnailUrl: "",
        fileSize: null,
        uploadedBy: null,
      },
    });

    const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (file) {
        // Check if file is PDF or image
        const allowedTypes = ["application/pdf", "image/jpeg", "image/jpg", "image/png", "image/gif"];
        if (!allowedTypes.includes(file.type)) {
          toast({ 
            title: "Invalid file type", 
            description: "Please select a PDF or image file (JPG, PNG, GIF)", 
            variant: "destructive" 
          });
          return;
        }

        // Check file size (max 10MB)
        if (file.size > 10 * 1024 * 1024) {
          toast({ 
            title: "File too large", 
            description: "Please select a file smaller than 10MB", 
            variant: "destructive" 
          });
          return;
        }

        setSelectedFile(file);
        form.setValue("fileSize", file.size);

        // Convert file to data URL so it can actually be viewed
        const reader = new FileReader();
        reader.onload = (e) => {
          const dataUrl = e.target?.result as string;
          
          // Set preview for images
          if (file.type.startsWith("image/")) {
            setFilePreview(dataUrl);
          } else {
            setFilePreview("");
          }
          
          // Set the data URL as the file URL so it can be viewed
          form.setValue("fileUrl", dataUrl);
        };
        reader.readAsDataURL(file);
      }
    };

    const handleSubmit = (data: InsertHandwrittenNote) => {
      if (uploadMethod === "file" && !selectedFile && !note) {
        toast({ 
          title: "No file selected", 
          description: "Please select a file to upload", 
          variant: "destructive" 
        });
        return;
      }
      onSubmit(data);
    };

    return (
      <div className="max-h-[80vh] overflow-y-auto">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4 p-1">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Title</FormLabel>
                    <FormControl>
                      <Input {...field} data-testid="input-note-title" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="subject"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Subject</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-note-subject">
                          <SelectValue placeholder="Select subject" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {subjects.map((subject) => (
                          <SelectItem key={subject} value={subject}>
                            {subject}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="class"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Class</FormLabel>
                  <FormControl>
                    <Input type="number" min="6" max="12" {...field} onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : 6)} data-testid="input-note-class" value={field.value || 6} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description (Optional)</FormLabel>
                  <FormControl>
                    <Textarea 
                      {...field} 
                      rows={3}
                      data-testid="textarea-note-description" 
                      placeholder="Brief description of the notes content"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Upload Method Selection */}
            <div className="space-y-4">
              <div>
                <h4 className="font-medium mb-3">Upload Method</h4>
                <div className="flex gap-4">
                  <Button
                    type="button"
                    variant={uploadMethod === "file" ? "default" : "outline"}
                    onClick={() => setUploadMethod("file")}
                    className="flex-1"
                    data-testid="button-upload-file"
                  >
                    <FileUp className="w-4 h-4 mr-2" />
                    Upload File
                  </Button>
                  <Button
                    type="button"
                    variant={uploadMethod === "url" ? "default" : "outline"}
                    onClick={() => setUploadMethod("url")}
                    className="flex-1"
                    data-testid="button-upload-url"
                  >
                    Link URL
                  </Button>
                </div>
              </div>

              {uploadMethod === "file" ? (
                <div className="space-y-4">
                  <div>
                    <label htmlFor="file-upload" className="block text-sm font-medium mb-2">
                      Select PDF or Image File
                    </label>
                    <input
                      id="file-upload"
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png,.gif"
                      onChange={handleFileSelect}
                      className="block w-full text-sm text-muted-foreground file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-primary file:text-primary-foreground hover:file:bg-primary/90"
                      data-testid="input-file-upload"
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Supported formats: PDF, JPG, PNG, GIF (Max 10MB)
                    </p>
                  </div>

                  {selectedFile && (
                    <div className="p-4 bg-muted rounded-lg">
                      <div className="flex items-center gap-3">
                        <FileText className="w-8 h-8 text-primary" />
                        <div className="flex-1">
                          <p className="font-medium text-sm">{selectedFile.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {(selectedFile.size / 1024).toFixed(1)} KB • {selectedFile.type}
                          </p>
                        </div>
                      </div>
                      {filePreview && (
                        <div className="mt-3">
                          <img 
                            src={filePreview} 
                            alt="Preview" 
                            className="max-w-full h-32 object-cover rounded border"
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4">
                  <FormField
                    control={form.control}
                    name="fileUrl"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>File URL</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="https://example.com/handwritten-note.pdf" data-testid="input-note-file-url" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="thumbnailUrl"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Thumbnail URL (Optional)</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="https://example.com/thumbnail.jpg" data-testid="input-note-thumbnail-url" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              )}
            </div>

            <div className="pt-4 border-t">
              <Button type="submit" className="w-full" data-testid="button-submit-note">
                {note ? "Update" : "Create"} Note
              </Button>
            </div>
          </form>
        </Form>
      </div>
    );
  };

  const GrammarForm = ({ grammarTopic, onSubmit }: { grammarTopic?: GrammarTopic; onSubmit: (data: InsertGrammarTopic) => void }) => {
    const form = useForm<InsertGrammarTopic>({
      resolver: zodResolver(insertGrammarTopicSchema),
      defaultValues: grammarTopic ? {
        title: grammarTopic.title,
        description: grammarTopic.description || "",
        content: grammarTopic.content || "",
        exercises: grammarTopic.exercises || null,
      } : {
        title: "",
        description: "",
        content: "",
        exercises: null,
      },
    });

    return (
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="title"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Topic Title</FormLabel>
                <FormControl>
                  <Input {...field} placeholder="e.g., Present Tense, Noun Types" data-testid="input-grammar-title" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="description"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Description</FormLabel>
                <FormControl>
                  <Textarea {...field} placeholder="Brief description of the grammar topic" data-testid="textarea-grammar-description" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="content"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Content</FormLabel>
                <FormControl>
                  <Textarea 
                    {...field} 
                    placeholder="Detailed content explaining the grammar topic with examples" 
                    rows={8}
                    data-testid="textarea-grammar-content" 
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button type="submit" data-testid="button-submit-grammar">
            {grammarTopic ? "Update" : "Create"} Grammar Topic
          </Button>
        </form>
      </Form>
    );
  };

  return (
      <div className="space-y-8">
        <div className="text-center mb-12">
          <h1 className="text-3xl font-bold text-foreground mb-4" data-testid="text-admin-title">
            Admin Panel
          </h1>
          <p className="text-lg text-muted-foreground" data-testid="text-admin-subtitle">
            Manage books, chapters, questions, and educational content
          </p>
        </div>

        <Tabs value={selectedTab} onValueChange={setSelectedTab} className="w-full">
          <TabsList className="grid w-full grid-cols-10">
            <TabsTrigger value="books" className="flex items-center gap-2" data-testid="tab-books">
              <BookOpen className="w-4 h-4" />
              Books
            </TabsTrigger>
            <TabsTrigger value="chapters" className="flex items-center gap-2" data-testid="tab-chapters">
              <FileText className="w-4 h-4" />
              Chapters
            </TabsTrigger>
            <TabsTrigger value="questions" className="flex items-center gap-2" data-testid="tab-questions">
              <HelpCircle className="w-4 h-4" />
              Questions
            </TabsTrigger>
            <TabsTrigger value="notes" className="flex items-center gap-2" data-testid="tab-notes">
              <FileUp className="w-4 h-4" />
              Notes
            </TabsTrigger>
            <TabsTrigger value="grammar" className="flex items-center gap-2" data-testid="tab-grammar">
              <MessageSquare className="w-4 h-4" />
              Grammar
            </TabsTrigger>
            <TabsTrigger value="tests" className="flex items-center gap-2" data-testid="tab-tests">
              <GraduationCap className="w-4 h-4" />
              Tests
            </TabsTrigger>
            <TabsTrigger value="quizzes" className="flex items-center gap-2" data-testid="tab-quizzes">
              Quiz
            </TabsTrigger>
            <TabsTrigger value="results" className="flex items-center gap-2" data-testid="tab-results">
              <BarChart3 className="w-4 h-4" />
              Results
            </TabsTrigger>
            <TabsTrigger value="users" className="flex items-center gap-2" data-testid="tab-users">
              <Users className="w-4 h-4" />
              Users
            </TabsTrigger>
            <TabsTrigger value="settings" className="flex items-center gap-2" data-testid="tab-settings">
              <Settings className="w-4 h-4" />
              Settings
            </TabsTrigger>
          </TabsList>

          <TabsContent value="books" className="space-y-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <h3 className="text-lg font-semibold">Books Management</h3>
                <Dialog>
                  <DialogTrigger asChild>
                    <Button data-testid="button-add-book">
                      <Plus className="w-4 h-4 mr-2" />
                      Add Book
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="dialog-content">
                    <DialogHeader>
                      <DialogTitle>Add New Book</DialogTitle>
                    </DialogHeader>
                    <BookForm onSubmit={(data) => createBookMutation.mutate(data)} />
                  </DialogContent>
                </Dialog>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Title</TableHead>
                        <TableHead>Subject</TableHead>
                        <TableHead>Class</TableHead>
                        <TableHead>Chapters</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {books?.map((book) => (
                        <TableRow key={book.id} data-testid={`row-book-${book.id}`}>
                          <TableCell className="font-medium">{book.title}</TableCell>
                          <TableCell>{book.subject}</TableCell>
                          <TableCell>
                            <Badge variant="outline">Class {book.class}</Badge>
                          </TableCell>
                          <TableCell>{book.chapters}</TableCell>
                          <TableCell>
                            <div className="flex gap-2">
                              <Dialog>
                                <DialogTrigger asChild>
                                  <Button variant="outline" size="sm" data-testid={`button-edit-book-${book.id}`}>
                                    <Edit className="w-4 h-4" />
                                  </Button>
                                </DialogTrigger>
                                <DialogContent className="dialog-content">
                                  <DialogHeader>
                                    <DialogTitle>Edit Book</DialogTitle>
                                  </DialogHeader>
                                  <BookForm
                                    book={book}
                                    onSubmit={(data) => updateBookMutation.mutate({ id: book.id, data })}
                                  />
                                </DialogContent>
                              </Dialog>
                              <Button
                                variant="destructive"
                                size="sm"
                                onClick={() => deleteBookMutation.mutate(book.id)}
                                data-testid={`button-delete-book-${book.id}`}
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="chapters" className="space-y-4">
            <Card>
              <CardHeader>
                <h3 className="text-lg font-semibold">Chapters Management</h3>
                <div className="flex items-center gap-4">
                  <Select value={selectedBookForChapters} onValueChange={setSelectedBookForChapters}>
                    <SelectTrigger className="w-80" data-testid="select-book-for-chapters">
                      <SelectValue placeholder="Select a book" />
                    </SelectTrigger>
                    <SelectContent>
                      {books?.map((book) => (
                        <SelectItem key={book.id} value={book.id}>
                          {book.title} - Class {book.class}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {selectedBookForChapters && (
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button data-testid="button-add-chapter">
                          <Plus className="w-4 h-4 mr-2" />
                          Add Chapter
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="dialog-content">
                        <DialogHeader>
                          <DialogTitle>Add New Chapter</DialogTitle>
                        </DialogHeader>
                        <ChapterForm onSubmit={(data) => createChapterMutation.mutate(data)} />
                      </DialogContent>
                    </Dialog>
                  )}
                </div>
              </CardHeader>
              {selectedBookForChapters && (
                <CardContent>
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Chapter #</TableHead>
                          <TableHead>Title</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {chapters?.map((chapter) => (
                          <TableRow key={chapter.id} data-testid={`row-chapter-${chapter.id}`}>
                            <TableCell>{chapter.chapterNumber}</TableCell>
                            <TableCell className="font-medium">{chapter.title}</TableCell>
                            <TableCell>
                              <div className="flex gap-2">
                                <Dialog>
                                  <DialogTrigger asChild>
                                    <Button variant="outline" size="sm" data-testid={`button-edit-chapter-${chapter.id}`}>
                                      <Edit className="w-4 h-4" />
                                    </Button>
                                  </DialogTrigger>
                                  <DialogContent className="dialog-content">
                                    <DialogHeader>
                                      <DialogTitle>Edit Chapter</DialogTitle>
                                    </DialogHeader>
                                    <ChapterForm
                                      chapter={chapter}
                                      onSubmit={(data) => updateChapterMutation.mutate({ id: chapter.id, data })}
                                    />
                                  </DialogContent>
                                </Dialog>
                                <Button
                                  variant="destructive"
                                  size="sm"
                                  onClick={() => deleteChapterMutation.mutate(chapter.id)}
                                  data-testid={`button-delete-chapter-${chapter.id}`}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
              )}
            </Card>
          </TabsContent>

          <TabsContent value="questions" className="space-y-4">
            <Card>
              <CardHeader>
                <h3 className="text-lg font-semibold">Questions Management</h3>
                <div className="flex items-center gap-4">
                  <Select value={selectedChapterForQuestions} onValueChange={setSelectedChapterForQuestions}>
                    <SelectTrigger className="w-80" data-testid="select-chapter-for-questions">
                      <SelectValue placeholder="Select a chapter" />
                    </SelectTrigger>
                    <SelectContent>
                      {books?.map((book) => 
                        book.id === selectedBookForChapters && chapters?.map((chapter) => (
                          <SelectItem key={chapter.id} value={chapter.id}>
                            Ch {chapter.chapterNumber}: {chapter.title}
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                  {selectedChapterForQuestions && (
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button data-testid="button-add-question">
                          <Plus className="w-4 h-4 mr-2" />
                          Add Question
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Add New Question</DialogTitle>
                        </DialogHeader>
                        <QuestionForm onSubmit={(data) => createQuestionMutation.mutate(data)} />
                      </DialogContent>
                    </Dialog>
                  )}
                </div>
              </CardHeader>
              {selectedChapterForQuestions && (
                <CardContent>
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Type</TableHead>
                          <TableHead>Question</TableHead>
                          <TableHead>Marks</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {questions?.map((question) => (
                          <TableRow key={question.id} data-testid={`row-question-${question.id}`}>
                            <TableCell>
                              <Badge variant="outline">{question.type}</Badge>
                            </TableCell>
                            <TableCell className="font-medium max-w-xs truncate">
                              {question.question}
                            </TableCell>
                            <TableCell>{question.marks}</TableCell>
                            <TableCell>
                              <div className="flex gap-2">
                                <Dialog>
                                  <DialogTrigger asChild>
                                    <Button variant="outline" size="sm" data-testid={`button-edit-question-${question.id}`}>
                                      <Edit className="w-4 h-4" />
                                    </Button>
                                  </DialogTrigger>
                                  <DialogContent>
                                    <DialogHeader>
                                      <DialogTitle>Edit Question</DialogTitle>
                                    </DialogHeader>
                                    <QuestionForm
                                      question={question}
                                      onSubmit={(data) => updateQuestionMutation.mutate({ id: question.id, data })}
                                    />
                                  </DialogContent>
                                </Dialog>
                                <Button
                                  variant="destructive"
                                  size="sm"
                                  onClick={() => deleteQuestionMutation.mutate(question.id)}
                                  data-testid={`button-delete-question-${question.id}`}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
              )}
            </Card>
          </TabsContent>

          <TabsContent value="notes" className="space-y-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <h3 className="text-lg font-semibold">Handwritten Notes Management</h3>
                <Dialog open={addNoteDialogOpen} onOpenChange={setAddNoteDialogOpen}>
                  <DialogTrigger asChild>
                    <Button data-testid="button-add-note">
                      <Plus className="w-4 h-4 mr-2" />
                      Add Note
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden">
                    <DialogHeader>
                      <DialogTitle>Add New Handwritten Note</DialogTitle>
                    </DialogHeader>
                    <HandwrittenNoteForm onSubmit={(data) => createNoteMutation.mutate(data)} />
                  </DialogContent>
                </Dialog>
              </CardHeader>
              <CardContent>
                {notesLoading ? (
                  <p className="text-muted-foreground">Loading notes...</p>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Title</TableHead>
                          <TableHead>Subject</TableHead>
                          <TableHead>Class</TableHead>
                          <TableHead>File Size</TableHead>
                          <TableHead>Preview</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {handwrittenNotes?.map((note) => (
                          <TableRow key={note.id} data-testid={`row-note-${note.id}`}>
                            <TableCell className="font-medium">
                              {note.title}
                            </TableCell>
                            <TableCell>
                              <Badge variant="secondary">{note.subject}</Badge>
                            </TableCell>
                            <TableCell>
                              <Badge>{note.class}</Badge>
                            </TableCell>
                            <TableCell>
                              {note.fileSize ? `${(note.fileSize / 1024).toFixed(1)} KB` : "—"}
                            </TableCell>
                            <TableCell>
                              {note.fileUrl && (
                                <Dialog>
                                  <DialogTrigger asChild>
                                    <Button variant="outline" size="sm" data-testid={`button-preview-note-${note.id}`}>
                                      <Eye className="w-4 h-4" />
                                    </Button>
                                  </DialogTrigger>
                                  <DialogContent className="max-w-2xl">
                                    <DialogHeader>
                                      <DialogTitle>{note.title}</DialogTitle>
                                    </DialogHeader>
                                    <div className="space-y-4">
                                      {getFileType(note.fileUrl) === 'pdf' ? (
                                        <div className="space-y-4">
                                          <div className="bg-muted rounded-lg p-6 text-center">
                                            <FileText className="w-16 h-16 mx-auto mb-4 text-primary" />
                                            <h4 className="font-medium mb-2">PDF Document</h4>
                                            <p className="text-sm text-muted-foreground mb-4">Click below to view or download the PDF</p>
                                            <div className="flex gap-2 justify-center">
                                              <Button 
                                                onClick={() => {
                                                  if (note.fileUrl.startsWith('data:')) {
                                                    // For data URLs, open blob URL directly
                                                    const blobUrl = convertDataUrlToBlobUrl(note.fileUrl);
                                                    window.open(blobUrl, '_blank');
                                                  } else {
                                                    // For regular URLs, use PDF.js viewer
                                                    const pdfViewerUrl = `https://mozilla.github.io/pdf.js/web/viewer.html?file=${encodeURIComponent(note.fileUrl)}`;
                                                    window.open(pdfViewerUrl, '_blank');
                                                  }
                                                }}
                                                size="sm"
                                                data-testid={`button-view-pdf-${note.id}`}
                                              >
                                                <Eye className="w-4 h-4 mr-2" />
                                                View PDF
                                              </Button>
                                              <Button 
                                                onClick={() => {
                                                  const link = document.createElement('a');
                                                  link.href = note.fileUrl;
                                                  link.download = `${note.title}.pdf`;
                                                  link.click();
                                                }}
                                                variant="outline"
                                                size="sm"
                                                data-testid={`button-download-pdf-${note.id}`}
                                              >
                                                <Download className="w-4 h-4 mr-2" />
                                                Download
                                              </Button>
                                            </div>
                                          </div>
                                          {/* Display PDF preview with PDF.js */}
                                          <div className="w-full h-96 border rounded-lg overflow-hidden bg-muted">
                                            {note.fileUrl.startsWith('data:') ? (
                                              // For data URLs, create a blob and use it directly in iframe
                                              <iframe
                                                src={convertDataUrlToBlobUrl(note.fileUrl)}
                                                title={`PDF Preview: ${note.title}`}
                                                width="100%"
                                                height="100%"
                                                className="rounded-lg border-0"
                                                onError={() => {
                                                  console.log('PDF iframe failed to load, showing fallback message');
                                                }}
                                                style={{ backgroundColor: '#f9fafb' }}
                                                allow="fullscreen"
                                              />
                                            ) : (
                                              // For regular URLs, use PDF.js viewer
                                              <iframe
                                                src={`https://mozilla.github.io/pdf.js/web/viewer.html?file=${encodeURIComponent(note.fileUrl)}`}
                                                title={`PDF Preview: ${note.title}`}
                                                width="100%"
                                                height="100%"
                                                className="rounded-lg border-0"
                                                onError={() => {
                                                  console.log('PDF iframe failed to load, showing fallback message');
                                                }}
                                                style={{ backgroundColor: '#f9fafb' }}
                                                allow="fullscreen"
                                              />
                                            )}
                                          </div>
                                        </div>
                                      ) : (
                                        <img 
                                          src={note.fileUrl} 
                                          alt={note.title}
                                          className="w-full rounded-lg border"
                                          onError={(e) => {
                                            e.currentTarget.style.display = 'none';
                                          }}
                                        />
                                      )}
                                      {note.description && (
                                        <p className="text-muted-foreground">{note.description}</p>
                                      )}
                                    </div>
                                  </DialogContent>
                                </Dialog>
                              )}
                            </TableCell>
                            <TableCell>
                              <div className="flex gap-2">
                                <Dialog>
                                  <DialogTrigger asChild>
                                    <Button variant="outline" size="sm" data-testid={`button-edit-note-${note.id}`}>
                                      <Edit className="w-4 h-4" />
                                    </Button>
                                  </DialogTrigger>
                                  <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden">
                                    <DialogHeader>
                                      <DialogTitle>Edit Handwritten Note</DialogTitle>
                                    </DialogHeader>
                                    <HandwrittenNoteForm
                                      note={note}
                                      onSubmit={(data) => updateNoteMutation.mutate({ id: note.id, data })}
                                    />
                                  </DialogContent>
                                </Dialog>
                                <Button
                                  variant="destructive"
                                  size="sm"
                                  onClick={() => deleteNoteMutation.mutate(note.id)}
                                  data-testid={`button-delete-note-${note.id}`}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                                {note.fileUrl && (
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => window.open(note.fileUrl, '_blank')}
                                    data-testid={`button-download-note-${note.id}`}
                                  >
                                    <Download className="w-4 h-4" />
                                  </Button>
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                    {handwrittenNotes?.length === 0 && (
                      <div className="text-center py-8">
                        <p className="text-muted-foreground mb-4">No handwritten notes yet</p>
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button data-testid="button-add-first-note">
                              <Plus className="w-4 h-4 mr-2" />
                              Add Your First Note
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden">
                            <DialogHeader>
                              <DialogTitle>Add New Handwritten Note</DialogTitle>
                            </DialogHeader>
                            <HandwrittenNoteForm onSubmit={(data) => createNoteMutation.mutate(data)} />
                          </DialogContent>
                        </Dialog>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="grammar" className="space-y-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <h3 className="text-lg font-semibold">Grammar Topics Management</h3>
                <Dialog open={addGrammarTopicDialogOpen} onOpenChange={setAddGrammarTopicDialogOpen}>
                  <DialogTrigger asChild>
                    <Button data-testid="button-add-grammar-topic">
                      <Plus className="w-4 h-4 mr-2" />
                      Add Grammar Topic
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="dialog-content max-w-2xl">
                    <DialogHeader>
                      <DialogTitle>Add New Grammar Topic</DialogTitle>
                    </DialogHeader>
                    <GrammarForm onSubmit={(data) => createGrammarTopicMutation.mutate(data)} />
                  </DialogContent>
                </Dialog>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Title</TableHead>
                        <TableHead>Description</TableHead>
                        <TableHead>Content Preview</TableHead>
                        <TableHead>Created</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {grammarLoading ? (
                        Array.from({ length: 3 }).map((_, i) => (
                          <TableRow key={i}>
                            <TableCell><div className="h-4 bg-muted rounded animate-pulse" /></TableCell>
                            <TableCell><div className="h-4 bg-muted rounded animate-pulse" /></TableCell>
                            <TableCell><div className="h-4 bg-muted rounded animate-pulse" /></TableCell>
                            <TableCell><div className="h-4 bg-muted rounded animate-pulse" /></TableCell>
                            <TableCell><div className="h-4 bg-muted rounded animate-pulse" /></TableCell>
                          </TableRow>
                        ))
                      ) : grammarTopics && grammarTopics.length > 0 ? (
                        grammarTopics.map((topic) => (
                          <TableRow key={topic.id}>
                            <TableCell className="font-medium" data-testid={`text-grammar-title-${topic.id}`}>
                              {topic.title}
                            </TableCell>
                            <TableCell className="text-muted-foreground max-w-xs">
                              <div className="truncate" title={topic.description || ""}>
                                {topic.description || "No description"}
                              </div>
                            </TableCell>
                            <TableCell className="text-muted-foreground max-w-xs">
                              <div className="truncate" title={topic.content || ""}>
                                {topic.content ? `${topic.content.substring(0, 60)}...` : "No content"}
                              </div>
                            </TableCell>
                            <TableCell className="text-muted-foreground text-sm">
                              {topic.createdAt ? new Date(topic.createdAt).toLocaleDateString() : "N/A"}
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex items-center justify-end gap-2">
                                <Dialog>
                                  <DialogTrigger asChild>
                                    <Button variant="outline" size="sm" onClick={() => setEditingGrammarTopic(topic)} data-testid={`button-edit-grammar-${topic.id}`}>
                                      <Edit className="w-4 h-4" />
                                    </Button>
                                  </DialogTrigger>
                                  <DialogContent className="dialog-content max-w-2xl">
                                    <DialogHeader>
                                      <DialogTitle>Edit Grammar Topic</DialogTitle>
                                    </DialogHeader>
                                    <GrammarForm 
                                      grammarTopic={editingGrammarTopic || undefined} 
                                      onSubmit={(data) => updateGrammarTopicMutation.mutate({ id: topic.id, data })} 
                                    />
                                  </DialogContent>
                                </Dialog>
                                <Button 
                                  variant="outline" 
                                  size="sm" 
                                  onClick={() => {
                                    if (confirm(`Are you sure you want to delete "${topic.title}"?`)) {
                                      deleteGrammarTopicMutation.mutate(topic.id);
                                    }
                                  }}
                                  data-testid={`button-delete-grammar-${topic.id}`}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                            No grammar topics found. Create your first grammar topic to get started.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="tests" className="space-y-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <h3 className="text-lg font-semibold">Tests Management</h3>
                <Dialog open={addTestDialogOpen} onOpenChange={setAddTestDialogOpen}>
                  <DialogTrigger asChild>
                    <Button data-testid="button-add-test">
                      <Plus className="w-4 h-4 mr-2" />
                      Add Test
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden">
                    <DialogHeader>
                      <DialogTitle>Add New Test</DialogTitle>
                    </DialogHeader>
                    <TestForm onSubmit={(data) => createTestMutation.mutate(data)} />
                  </DialogContent>
                </Dialog>
              </CardHeader>
              <CardContent>
                {testsLoading ? (
                  <p className="text-muted-foreground">Loading tests...</p>
                ) : tests && tests.length > 0 ? (
                  <div className="space-y-4">
                    {tests.map((test) => (
                      <Card key={test.id} className="p-4">
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <h4 className="font-semibold text-lg" data-testid={`text-test-title-${test.id}`}>
                              {test.title}
                            </h4>
                            <div className="flex flex-wrap gap-4 mt-2 text-sm text-muted-foreground">
                              <span data-testid={`text-test-subject-${test.id}`}>
                                <BookIcon className="w-4 h-4 inline mr-1" />
                                {test.subject}
                              </span>
                              <span data-testid={`text-test-class-${test.id}`}>
                                <GraduationCap className="w-4 h-4 inline mr-1" />
                                Class {test.class}
                              </span>
                              <span data-testid={`text-test-duration-${test.id}`}>
                                <Clock className="w-4 h-4 inline mr-1" />
                                {test.duration} minutes
                              </span>
                              <span data-testid={`text-test-questions-${test.id}`}>
                                <FileText className="w-4 h-4 inline mr-1" />
                                {test.totalQuestions} questions
                              </span>
                            </div>
                            {test.instructions && (
                              <p className="text-sm text-muted-foreground mt-2" data-testid={`text-test-instructions-${test.id}`}>
                                {test.instructions}
                              </p>
                            )}
                          </div>
                          <div className="flex gap-2 ml-4">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setSelectedTestForQuestions(test.id)}
                              data-testid={`button-manage-test-questions-${test.id}`}
                            >
                              <HelpCircle className="w-4 h-4 mr-1" />
                              Questions
                            </Button>
                            <Dialog>
                              <DialogTrigger asChild>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => setEditingTest(test)}
                                  data-testid={`button-edit-test-${test.id}`}
                                >
                                  <Pencil className="w-4 h-4" />
                                </Button>
                              </DialogTrigger>
                              <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden">
                                <DialogHeader>
                                  <DialogTitle>Edit Test</DialogTitle>
                                </DialogHeader>
                                <TestForm
                                  test={editingTest || test}
                                  onSubmit={(data) => updateTestMutation.mutate({ id: test.id, data })}
                                />
                              </DialogContent>
                            </Dialog>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => deleteTestMutation.mutate(test.id)}
                              disabled={deleteTestMutation.isPending}
                              data-testid={`button-delete-test-${test.id}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <FileText className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                    <p className="text-muted-foreground mb-4">No tests found</p>
                    <Button
                      onClick={() => setAddTestDialogOpen(true)}
                      data-testid="button-add-first-test"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Add Your First Test
                    </Button>
                  </div>
                )}

                {/* Test Questions Management */}
                {selectedTestForQuestions && (
                  <Card className="mt-6">
                    <CardHeader>
                      <div className="flex justify-between items-center">
                        <h4 className="font-medium">
                          Test Questions - {tests?.find(t => t.id === selectedTestForQuestions)?.title}
                        </h4>
                        <div className="flex gap-2">
                          <Dialog open={addTestQuestionDialogOpen} onOpenChange={setAddTestQuestionDialogOpen}>
                            <DialogTrigger asChild>
                              <Button size="sm" data-testid="button-add-test-question">
                                <Plus className="w-4 h-4 mr-2" />
                                Add Question
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                              <DialogHeader>
                                <DialogTitle>Add Test Question</DialogTitle>
                              </DialogHeader>
                              <QuestionForm
                                onSubmit={(data) => createTestQuestionMutation.mutate({
                                  ...data,
                                  correctAnswer: data.answer, // Map answer to correctAnswer for test questions schema
                                  testId: selectedTestForQuestions,
                                  orderIndex: testQuestions?.length || 0,
                                })}
                              />
                            </DialogContent>
                          </Dialog>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setSelectedTestForQuestions("")}
                          >
                            Close
                          </Button>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      {testQuestionsLoading ? (
                        <div className="space-y-4">
                          {Array.from({ length: 3 }).map((_, i) => (
                            <div key={i} className="h-16 bg-muted rounded animate-pulse" />
                          ))}
                        </div>
                      ) : testQuestions && testQuestions.length > 0 ? (
                        <div className="space-y-4">
                          {testQuestions.map((question: any, index: number) => (
                            <Card key={question.id} className="p-4">
                              <div className="flex items-start justify-between">
                                <div className="flex-1">
                                  <div className="flex items-center gap-2 mb-2">
                                    <span className="text-sm font-medium">Q{index + 1}.</span>
                                    <Badge variant="outline">{question.type}</Badge>
                                    <Badge variant="secondary">{question.marks} marks</Badge>
                                  </div>
                                  <p className="text-sm mb-2" data-testid={`text-test-question-${question.id}`}>
                                    {question.question}
                                  </p>
                                  <p className="text-xs text-green-600" data-testid={`text-test-answer-${question.id}`}>
                                    Answer: {question.correctAnswer}
                                  </p>
                                </div>
                                <div className="flex gap-2 ml-4">
                                  <Dialog>
                                    <DialogTrigger asChild>
                                      <Button variant="outline" size="sm">
                                        <Pencil className="w-4 h-4" />
                                      </Button>
                                    </DialogTrigger>
                                    <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                                      <DialogHeader>
                                        <DialogTitle>Edit Test Question</DialogTitle>
                                      </DialogHeader>
                                      <QuestionForm
                                        question={question}
                                        onSubmit={(data) => updateTestQuestionMutation.mutate({ id: question.id, data })}
                                      />
                                    </DialogContent>
                                  </Dialog>
                                  <Button 
                                    variant="outline" 
                                    size="sm"
                                    onClick={() => deleteTestQuestionMutation.mutate(question.id)}
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </div>
                              </div>
                            </Card>
                          ))}
                        </div>
                      ) : (
                        <div className="text-center py-8">
                          <HelpCircle className="w-8 h-8 mx-auto text-muted-foreground mb-4" />
                          <p className="text-muted-foreground mb-4">No questions found for this test</p>
                          <Button
                            onClick={() => setAddTestQuestionDialogOpen(true)}
                            size="sm"
                          >
                            <Plus className="w-4 h-4 mr-2" />
                            Add First Question
                          </Button>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="quizzes" className="space-y-4">
            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-semibold">Quizzes Management</h3>
                  <Dialog open={addQuizDialogOpen} onOpenChange={setAddQuizDialogOpen}>
                    <DialogTrigger asChild>
                      <Button data-testid="button-add-quiz">
                        <Plus className="w-4 h-4 mr-2" />
                        Add Quiz
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                      <DialogHeader>
                        <DialogTitle>Create New Quiz</DialogTitle>
                      </DialogHeader>
                      <QuizForm onSubmit={(data) => createQuizMutation.mutate(data)} />
                    </DialogContent>
                  </Dialog>
                </div>
              </CardHeader>
              <CardContent>
                {quizzesLoading ? (
                  <div className="space-y-4">
                    {Array.from({ length: 3 }).map((_, i) => (
                      <div key={i} className="h-24 bg-muted rounded animate-pulse" />
                    ))}
                  </div>
                ) : quizzes && quizzes.length > 0 ? (
                  <div className="space-y-4">
                    {quizzes.map((quiz) => (
                      <Card key={quiz.id} className="p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <h4 className="font-medium" data-testid={`text-quiz-title-${quiz.id}`}>
                                {quiz.title}
                              </h4>
                              <Badge variant={quiz.isActive ? "default" : "secondary"}>
                                {quiz.isActive ? "Active" : "Inactive"}
                              </Badge>
                              <Badge variant="outline">
                                {quiz.difficulty}
                              </Badge>
                            </div>
                            <p className="text-sm text-muted-foreground mb-2" data-testid={`text-quiz-description-${quiz.id}`}>
                              {quiz.description}
                            </p>
                            <div className="flex items-center gap-4 text-sm text-muted-foreground">
                              <span data-testid={`text-quiz-subject-${quiz.id}`}>
                                <BookIcon className="w-4 h-4 inline mr-1" />
                                {quiz.subject}
                              </span>
                              <span data-testid={`text-quiz-duration-${quiz.id}`}>
                                <Clock className="w-4 h-4 inline mr-1" />
                                {quiz.duration} minutes
                              </span>
                              <span data-testid={`text-quiz-questions-${quiz.id}`}>
                                <HelpCircle className="w-4 h-4 inline mr-1" />
                                {quiz.questionCount} questions
                              </span>
                            </div>
                          </div>
                          <div className="flex gap-2 ml-4">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setSelectedQuizForQuestions(quiz.id)}
                              data-testid={`button-manage-questions-${quiz.id}`}
                            >
                              <HelpCircle className="w-4 h-4 mr-1" />
                              Questions
                            </Button>
                            <Dialog>
                              <DialogTrigger asChild>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => setEditingQuiz(quiz)}
                                  data-testid={`button-edit-quiz-${quiz.id}`}
                                >
                                  <Pencil className="w-4 h-4" />
                                </Button>
                              </DialogTrigger>
                              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                                <DialogHeader>
                                  <DialogTitle>Edit Quiz</DialogTitle>
                                </DialogHeader>
                                <QuizForm
                                  quiz={editingQuiz || quiz}
                                  onSubmit={(data) => updateQuizMutation.mutate({ id: quiz.id, data })}
                                />
                              </DialogContent>
                            </Dialog>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => deleteQuizMutation.mutate(quiz.id)}
                              disabled={deleteQuizMutation.isPending}
                              data-testid={`button-delete-quiz-${quiz.id}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <HelpCircle className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                    <p className="text-muted-foreground mb-4">No quizzes found</p>
                    <Button
                      onClick={() => setAddQuizDialogOpen(true)}
                      data-testid="button-add-first-quiz"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Add Your First Quiz
                    </Button>
                  </div>
                )}

                {/* Quiz Questions Management */}
                {selectedQuizForQuestions && (
                  <Card className="mt-6">
                    <CardHeader>
                      <div className="flex justify-between items-center">
                        <h4 className="font-medium">
                          Quiz Questions - {quizzes?.find(q => q.id === selectedQuizForQuestions)?.title}
                        </h4>
                        <div className="flex gap-2">
                          <Dialog open={addQuizQuestionDialogOpen} onOpenChange={setAddQuizQuestionDialogOpen}>
                            <DialogTrigger asChild>
                              <Button size="sm" data-testid="button-add-quiz-question">
                                <Plus className="w-4 h-4 mr-2" />
                                Add Question
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                              <DialogHeader>
                                <DialogTitle>Add Quiz Question</DialogTitle>
                              </DialogHeader>
                              <QuizQuestionForm
                                onSubmit={(data) => createQuizQuestionMutation.mutate({
                                  ...data,
                                  quizId: selectedQuizForQuestions,
                                })}
                              />
                            </DialogContent>
                          </Dialog>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setSelectedQuizForQuestions("")}
                          >
                            Close
                          </Button>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      {quizQuestionsLoading ? (
                        <div className="space-y-4">
                          {Array.from({ length: 3 }).map((_, i) => (
                            <div key={i} className="h-16 bg-muted rounded animate-pulse" />
                          ))}
                        </div>
                      ) : quizQuestions && quizQuestions.length > 0 ? (
                        <div className="space-y-4">
                          {quizQuestions.map((question: any, index: number) => (
                            <Card key={question.id} className="p-4">
                              <div className="flex items-start justify-between">
                                <div className="flex-1">
                                  <div className="flex items-center gap-2 mb-2">
                                    <span className="text-sm font-medium">Q{index + 1}.</span>
                                    <Badge variant="outline">{question.type}</Badge>
                                    <Badge variant="secondary">{question.marks} marks</Badge>
                                  </div>
                                  <p className="text-sm mb-2" data-testid={`text-question-${question.id}`}>
                                    {question.question}
                                  </p>
                                  <p className="text-xs text-green-600" data-testid={`text-answer-${question.id}`}>
                                    Answer: {question.correctAnswer}
                                  </p>
                                </div>
                                <div className="flex gap-2 ml-4">
                                  <Button variant="outline" size="sm">
                                    <Pencil className="w-4 h-4" />
                                  </Button>
                                  <Button variant="outline" size="sm">
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </div>
                              </div>
                            </Card>
                          ))}
                        </div>
                      ) : (
                        <div className="text-center py-8">
                          <HelpCircle className="w-8 h-8 mx-auto text-muted-foreground mb-4" />
                          <p className="text-muted-foreground mb-4">No questions found for this quiz</p>
                          <Button
                            onClick={() => setAddQuizQuestionDialogOpen(true)}
                            size="sm"
                          >
                            <Plus className="w-4 h-4 mr-2" />
                            Add First Question
                          </Button>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )}

                {/* Quiz Results Analytics */}
                {quizResults && quizResults.length > 0 && (
                  <Card className="mt-6">
                    <CardHeader>
                      <h4 className="font-medium">Recent Quiz Results</h4>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {quizResults.slice(0, 5).map((result: any) => (
                          <div key={result.id} className="flex justify-between items-center p-2 bg-muted rounded">
                            <div>
                              <span className="text-sm font-medium">{result.studentName || "Anonymous"}</span>
                              <span className="text-xs text-muted-foreground ml-2">
                                Quiz: {quizzes?.find(q => q.id === result.quizId)?.title}
                              </span>
                            </div>
                            <div className="text-right">
                              <div className="text-sm font-medium">{result.percentage}%</div>
                              <div className="text-xs text-muted-foreground">
                                {result.score}/{result.totalQuestions}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="users" className="space-y-4">
            <Card>
              <CardHeader>
                <h3 className="text-lg font-semibold">Users Management</h3>
              </CardHeader>
              <CardContent>
                <UsersTable />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="settings" className="space-y-4">
            <Card>
              <CardHeader>
                <h3 className="text-lg font-semibold flex items-center gap-2">
                  <Settings className="w-5 h-5" />
                  Admin Settings
                </h3>
              </CardHeader>
              <CardContent>
                <AdminAccountSettings />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="results" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Quiz Results Section */}
              <Card>
                <CardHeader>
                  <div className="flex justify-between items-center">
                    <h3 className="text-lg font-semibold flex items-center gap-2">
                      <BarChart3 className="w-5 h-5" />
                      Quiz Results
                    </h3>
                    <Badge variant="outline">
                      {allQuizResults?.length || 0} total attempts
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  {quizResultsLoading ? (
                    <div className="space-y-4">
                      {Array.from({ length: 3 }).map((_, i) => (
                        <div key={i} className="h-20 bg-muted rounded animate-pulse" />
                      ))}
                    </div>
                  ) : allQuizResults && allQuizResults.length > 0 ? (
                    <div className="space-y-4 max-h-96 overflow-y-auto">
                      {allQuizResults.map((result: any) => (
                        <Card key={result.id} className="p-4">
                          <div className="flex justify-between items-start">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-2">
                                <h5 className="font-medium text-sm" data-testid={`text-quiz-result-student-${result.id}`}>
                                  {result.studentName || 'Anonymous'}
                                </h5>
                                <Badge variant={
                                  result.percentage >= 80 ? "default" : 
                                  result.percentage >= 60 ? "secondary" : "destructive"
                                }>
                                  {result.percentage}%
                                </Badge>
                              </div>
                              <div className="text-sm text-muted-foreground space-y-1">
                                <div className="flex items-center gap-4">
                                  <span data-testid={`text-quiz-score-${result.id}`}>
                                    Score: {result.score}/{result.totalQuestions}
                                  </span>
                                  <span data-testid={`text-quiz-time-${result.id}`}>
                                    Time: {Math.floor((result.timeTaken || 0) / 60)}:{String((result.timeTaken || 0) % 60).padStart(2, '0')}
                                  </span>
                                </div>
                                <p className="text-xs text-muted-foreground" data-testid={`text-quiz-date-${result.id}`}>
                                  Completed: {new Date(result.completedAt).toLocaleDateString('en-IN', {
                                    year: 'numeric',
                                    month: 'short',
                                    day: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit'
                                  })}
                                </p>
                              </div>
                            </div>
                            <div className="text-right">
                              <Badge variant="outline" className="text-xs">
                                Quiz ID: {result.quizId}
                              </Badge>
                            </div>
                          </div>
                        </Card>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <BarChart3 className="w-8 h-8 mx-auto text-muted-foreground mb-4" />
                      <p className="text-muted-foreground">No quiz results found</p>
                      <p className="text-xs text-muted-foreground mt-2">
                        Results will appear here when students complete quizzes
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Test Results Section */}
              <Card>
                <CardHeader>
                  <div className="flex justify-between items-center">
                    <h3 className="text-lg font-semibold flex items-center gap-2">
                      <GraduationCap className="w-5 h-5" />
                      Test Results
                    </h3>
                    <Badge variant="outline">
                      {allTestResults?.length || 0} total attempts
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  {testResultsLoading ? (
                    <div className="space-y-4">
                      {Array.from({ length: 3 }).map((_, i) => (
                        <div key={i} className="h-20 bg-muted rounded animate-pulse" />
                      ))}
                    </div>
                  ) : allTestResults && allTestResults.length > 0 ? (
                    <div className="space-y-4 max-h-96 overflow-y-auto">
                      {allTestResults.map((result: any) => (
                        <Card key={result.id} className="p-4">
                          <div className="flex justify-between items-start">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-2">
                                <h5 className="font-medium text-sm" data-testid={`text-test-result-user-${result.id}`}>
                                  {result.userId || 'Anonymous User'}
                                </h5>
                                <Badge variant={
                                  result.percentage >= 80 ? "default" : 
                                  result.percentage >= 60 ? "secondary" : "destructive"
                                }>
                                  {result.percentage}%
                                </Badge>
                              </div>
                              <div className="text-sm text-muted-foreground space-y-1">
                                <div className="flex items-center gap-4">
                                  <span data-testid={`text-test-score-${result.id}`}>
                                    Score: {result.score}/{result.totalQuestions}
                                  </span>
                                  {result.timeTaken && (
                                    <span data-testid={`text-test-time-${result.id}`}>
                                      Time: {result.timeTaken} mins
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs text-muted-foreground" data-testid={`text-test-date-${result.id}`}>
                                  Completed: {new Date(result.completedAt).toLocaleDateString('en-IN', {
                                    year: 'numeric',
                                    month: 'short',
                                    day: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit'
                                  })}
                                </p>
                              </div>
                            </div>
                            <div className="text-right">
                              <Badge variant="outline" className="text-xs">
                                Test ID: {result.testId}
                              </Badge>
                            </div>
                          </div>
                        </Card>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <GraduationCap className="w-8 h-8 mx-auto text-muted-foreground mb-4" />
                      <p className="text-muted-foreground">No test results found</p>
                      <p className="text-xs text-muted-foreground mt-2">
                        Results will appear here when students complete tests
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Performance Summary */}
            <Card>
              <CardHeader>
                <h3 className="text-lg font-semibold flex items-center gap-2">
                  <BarChart3 className="w-5 h-5" />
                  Performance Summary
                </h3>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="text-center p-4 bg-muted/50 rounded-lg">
                    <div className="text-2xl font-bold text-blue-600">
                      {((allQuizResults?.length || 0) + (allTestResults?.length || 0))}
                    </div>
                    <div className="text-sm text-muted-foreground">Total Attempts</div>
                  </div>
                  <div className="text-center p-4 bg-muted/50 rounded-lg">
                    <div className="text-2xl font-bold text-green-600">
                      {(() => {
                        const quizAvg = allQuizResults?.length > 0 
                          ? Math.round(allQuizResults.reduce((sum: number, r: any) => sum + r.percentage, 0) / allQuizResults.length)
                          : 0;
                        const testAvg = allTestResults?.length > 0 
                          ? Math.round(allTestResults.reduce((sum: number, r: any) => sum + r.percentage, 0) / allTestResults.length)
                          : 0;
                        return allQuizResults?.length > 0 || allTestResults?.length > 0 
                          ? Math.round((quizAvg + testAvg) / 2) + '%'
                          : '0%';
                      })()}
                    </div>
                    <div className="text-sm text-muted-foreground">Avg Performance</div>
                  </div>
                  <div className="text-center p-4 bg-muted/50 rounded-lg">
                    <div className="text-2xl font-bold text-orange-600">
                      {(allQuizResults?.length || 0)}
                    </div>
                    <div className="text-sm text-muted-foreground">Quiz Attempts</div>
                  </div>
                  <div className="text-center p-4 bg-muted/50 rounded-lg">
                    <div className="text-2xl font-bold text-purple-600">
                      {(allTestResults?.length || 0)}
                    </div>
                    <div className="text-sm text-muted-foreground">Test Attempts</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

        </Tabs>
      </div>
  );
}

function UsersTable() {
  const { admin } = useAdminAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Helper function for admin API calls with authorization
  const adminFetch = async (url: string, options: RequestInit = {}) => {
    const headers = {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${admin?.email}`,
      ...options.headers,
    };
    return fetch(url, { ...options, headers });
  };

  const { data: users, isLoading } = useQuery({
    queryKey: ["/api/admin/users"],
    queryFn: async () => {
      const response = await adminFetch("/api/admin/users");
      if (!response.ok) throw new Error("Failed to fetch users");
      return response.json();
    },
    retry: false,
    enabled: !!admin?.email,
  });

  // Helper function to mask phone number for privacy
  const maskPhoneNumber = (phoneNumber: string | null | undefined) => {
    if (!phoneNumber) return "N/A";
    const phone = phoneNumber.toString();
    if (phone.length <= 4) return phone;
    const half = Math.ceil(phone.length / 2);
    return phone.substring(0, half) + "•".repeat(phone.length - half);
  };

  const deleteUserMutation = useMutation({
    mutationFn: async (userId: string) => {
      const response = await adminFetch(`/api/admin/users/${userId}`, {
        method: "DELETE",
      });
      if (!response.ok) throw new Error("Failed to delete user");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      toast({
        title: "User Deleted",
        description: "User has been successfully removed from the system.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete user",
        variant: "destructive",
      });
    },
  });

  const handleDeleteUser = (user: any) => {
    if (confirm(`Are you sure you want to delete ${user.fullName}? This action cannot be undone.`)) {
      deleteUserMutation.mutate(user.id);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-16 bg-muted rounded animate-pulse" />
        ))}
      </div>
    );
  }

  if (!users || users.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        No users found.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="text-sm text-muted-foreground mb-4">
        Total Users: {users.length}
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Email</TableHead>
            <TableHead>Phone</TableHead>
            <TableHead>Location</TableHead>
            <TableHead>Joined</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {users.map((user: any) => (
            <TableRow key={user.id}>
              <TableCell className="font-medium">{user.fullName}</TableCell>
              <TableCell className="text-muted-foreground">{user.email}</TableCell>
              <TableCell className="font-mono text-sm">
                {maskPhoneNumber(user.phoneNumber)}
              </TableCell>
              <TableCell className="text-muted-foreground">
                {user.cityLocation || "N/A"}
              </TableCell>
              <TableCell className="text-muted-foreground text-sm">
                {user.createdAt ? new Date(user.createdAt).toLocaleDateString() : "N/A"}
              </TableCell>
              <TableCell className="text-right">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleDeleteUser(user)}
                  disabled={deleteUserMutation.isPending}
                  className="text-red-600 hover:text-red-700 hover:bg-red-50"
                  data-testid={`button-delete-user-${user.id}`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function AdminAccountSettings() {
  const { admin, updateAdmin } = useAdminAuth();
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const { toast } = useToast();

  // Helper function for admin API calls with authorization
  const adminFetch = async (url: string, options: RequestInit = {}) => {
    const headers = {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${admin?.email}`,
      ...options.headers,
    };
    return fetch(url, { ...options, headers });
  };

  const form = useForm({
    resolver: zodResolver(updateAdminCredentialSchema),
    defaultValues: {
      displayName: admin?.displayName || "",
      email: admin?.email || "",
      currentPassword: "",
      newPassword: "",
    },
  });

  const updateProfileMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await adminFetch("/api/admin/profile", {
        method: "PUT",
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to update profile");
      }
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Success",
        description: data.message || "Profile updated successfully",
      });
      // Update the admin data in context and localStorage
      updateAdmin(data.admin);
      form.reset({
        displayName: data.admin.displayName,
        email: data.admin.email,
        currentPassword: "",
        newPassword: "",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update profile",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: any) => {
    updateProfileMutation.mutate(data);
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div className="space-y-2">
        <h4 className="text-lg font-medium">Account Management</h4>
        <p className="text-sm text-muted-foreground">
          Update your admin credentials and account information. You'll need to enter your current password to make changes.
        </p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <FormField
            control={form.control}
            name="displayName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Display Name</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    placeholder="Administrator"
                    data-testid="input-display-name"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email Address</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    type="email"
                    placeholder="admin@example.com"
                    data-testid="input-email"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="space-y-4 pt-4 border-t">
            <h5 className="font-medium">Password Change</h5>
            
            <FormField
              control={form.control}
              name="currentPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Current Password</FormLabel>
                  <FormControl>
                    <div className="relative">
                      <Input
                        {...field}
                        type={showCurrentPassword ? "text" : "password"}
                        placeholder="Enter current password"
                        data-testid="input-current-password"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                        onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                        data-testid="button-toggle-current-password"
                      >
                        {showCurrentPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="newPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>New Password (Optional)</FormLabel>
                  <FormControl>
                    <div className="relative">
                      <Input
                        {...field}
                        type={showNewPassword ? "text" : "password"}
                        placeholder="Enter new password (leave blank to keep current)"
                        data-testid="input-new-password"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                        data-testid="button-toggle-new-password"
                      >
                        {showNewPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="flex justify-end">
            <Button 
              type="submit" 
              disabled={updateProfileMutation.isPending}
              data-testid="button-save-changes"
              className="bg-purple-600 hover:bg-purple-700"
            >
              {updateProfileMutation.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}