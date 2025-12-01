import { type Book, type InsertBook, type Chapter, type InsertChapter, type Question, type InsertQuestion, type Test, type InsertTest, type TestResult, type InsertTestResult, type Quiz, type InsertQuiz, type QuizQuestion, type InsertQuizQuestion, type TestQuestion, type InsertTestQuestion, type QuizResult, type InsertQuizResult, type GrammarTopic, type InsertGrammarTopic, type HandwrittenNote, type InsertHandwrittenNote, type User, type InsertUser, type AdminCredential, type InsertAdminCredential, type UpdateAdminCredential, type UserProgress, type InsertUserProgress, type EmailConfig, type InsertEmailConfig, type EmailOtp, type InsertEmailOtp } from "@shared/schema";
import { randomUUID } from "crypto";
import bcrypt from "bcryptjs";
// Database imports
import { db } from "./db";
import { books, chapters, questions, tests, testResults, quizzes, quizQuestions, testQuestions, quizResults, grammarTopics, handwrittenNotes, users, adminCredentials, userProgress, emailConfig, emailOtp } from "@shared/schema";
import { eq, and, asc } from "drizzle-orm";

export interface IStorage {
  
  // Books
  getBooks(): Promise<Book[]>;
  getBooksByClass(classNum: number): Promise<Book[]>;
  getBooksBySubject(subject: string): Promise<Book[]>;
  getBooksByClassAndSubject?(classNum: number, subject: string): Promise<Book[]>;
  getBook(id: string): Promise<Book | undefined>;
  createBook(book: InsertBook): Promise<Book>;
  updateBook?(id: string, updates: Partial<InsertBook>): Promise<Book>;
  deleteBook?(id: string): Promise<void>;
  
  // Chapters
  getChaptersByBook(bookId: string): Promise<Chapter[]>;
  getChapter(id: string): Promise<Chapter | undefined>;
  createChapter(chapter: InsertChapter): Promise<Chapter>;
  updateChapter?(id: string, updates: Partial<InsertChapter>): Promise<Chapter>;
  deleteChapter?(id: string): Promise<void>;
  
  // Questions
  getQuestionsByChapter(chapterId: string): Promise<Question[]>;
  getQuestionsByType(chapterId: string, type: string): Promise<Question[]>;
  createQuestion(question: InsertQuestion): Promise<Question>;
  updateQuestion?(id: string, updates: Partial<InsertQuestion>): Promise<Question>;
  deleteQuestion?(id: string): Promise<void>;
  
  // Tests
  getTests(): Promise<Test[]>;
  getTestsByClass(classNum: number): Promise<Test[]>;
  getTest(id: string): Promise<Test | undefined>;
  createTest(test: InsertTest): Promise<Test>;
  updateTest?(id: string, updates: Partial<InsertTest>): Promise<Test>;
  deleteTest?(id: string): Promise<void>;
  
  // Test Results
  getTestResults(): Promise<TestResult[]>;
  createTestResult(result: InsertTestResult): Promise<TestResult>;
  
  // Quizzes
  getQuizzes(): Promise<Quiz[]>;
  getQuizzesBySubject(subject: string): Promise<Quiz[]>;
  getQuiz(id: string): Promise<Quiz | undefined>;
  createQuiz(quiz: InsertQuiz): Promise<Quiz>;
  updateQuiz?(id: string, updates: Partial<InsertQuiz>): Promise<Quiz>;
  deleteQuiz?(id: string): Promise<void>;
  
  // Quiz Questions
  getQuizQuestions(quizId: string): Promise<QuizQuestion[]>;
  getQuizQuestion(id: string): Promise<QuizQuestion | undefined>;
  createQuizQuestion(question: InsertQuizQuestion): Promise<QuizQuestion>;
  updateQuizQuestion?(id: string, updates: Partial<InsertQuizQuestion>): Promise<QuizQuestion>;
  deleteQuizQuestion?(id: string): Promise<void>;
  
  // Test Questions
  getTestQuestions(testId: string): Promise<TestQuestion[]>;
  getTestQuestion(id: string): Promise<TestQuestion | undefined>;
  createTestQuestion(question: InsertTestQuestion): Promise<TestQuestion>;
  updateTestQuestion?(id: string, updates: Partial<InsertTestQuestion>): Promise<TestQuestion>;
  deleteTestQuestion?(id: string): Promise<void>;
  
  // Quiz Results
  getQuizResults(): Promise<QuizResult[]>;
  getQuizResultsByQuiz(quizId: string): Promise<QuizResult[]>;
  getQuizResultsByStudentAndQuiz(quizId: string, studentName: string): Promise<QuizResult[]>;
  createQuizResult(result: InsertQuizResult): Promise<QuizResult>;
  
  // Grammar
  getGrammarTopics(): Promise<GrammarTopic[]>;
  getGrammarTopic(id: string): Promise<GrammarTopic | undefined>;
  createGrammarTopic(topic: InsertGrammarTopic): Promise<GrammarTopic>;
  updateGrammarTopic(id: string, updates: Partial<InsertGrammarTopic>): Promise<GrammarTopic>;
  deleteGrammarTopic(id: string): Promise<void>;

  // Handwritten Notes
  getHandwrittenNotes(): Promise<HandwrittenNote[]>;
  getHandwrittenNotesByClass(classNum: number): Promise<HandwrittenNote[]>;
  getHandwrittenNotesBySubject(subject: string): Promise<HandwrittenNote[]>;
  getHandwrittenNotesByClassAndSubject?(classNum: number, subject: string): Promise<HandwrittenNote[]>;
  getHandwrittenNote(id: string): Promise<HandwrittenNote | undefined>;
  createHandwrittenNote(note: InsertHandwrittenNote): Promise<HandwrittenNote>;
  updateHandwrittenNote?(id: string, updates: Partial<InsertHandwrittenNote>): Promise<HandwrittenNote>;
  deleteHandwrittenNote?(id: string): Promise<void>;

  // Authentication
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  getUser(id: string): Promise<User | undefined>;
  getAllUsers(): Promise<User[]>;
  deleteUser(id: string): Promise<void>;
  
  // Admin Credentials
  getAdminCredentialByEmail(email: string): Promise<AdminCredential | undefined>;
  createAdminCredential(credential: InsertAdminCredential): Promise<AdminCredential>;
  updateAdminCredential(email: string, updates: UpdateAdminCredential): Promise<AdminCredential>;
  getAllAdminCredentials(): Promise<AdminCredential[]>;
  deleteAdminCredential(id: string): Promise<void>;

  // User Progress
  getUserProgress(userId: string): Promise<UserProgress | undefined>;
  createUserProgress(progress: InsertUserProgress): Promise<UserProgress>;
  updateUserProgress(userId: string, updates: Partial<InsertUserProgress>): Promise<UserProgress>;

  // Email Configuration
  getEmailConfig(): Promise<EmailConfig | undefined>;
  createEmailConfig(config: InsertEmailConfig): Promise<EmailConfig>;
  updateEmailConfig(config: InsertEmailConfig): Promise<EmailConfig>;

  // Email OTP
  createEmailOtp(otp: InsertEmailOtp): Promise<EmailOtp>;
  getEmailOtp(email: string, otp: string): Promise<EmailOtp | undefined>;
  markEmailOtpAsUsed(id: string): Promise<void>;
  cleanupExpiredOtps(): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  constructor() {
    this.initializeAdminCredentials();
  }

  private async initializeAdminCredentials() {
    try {
      // Check if default admin exists
      const existingAdmin = await this.getAdminCredentialByEmail("admin@apexcareeracademy.com");
      
      if (!existingAdmin) {
        // Create default admin credential with preset password
        const defaultPassword = "admin123";
        const hashedPassword = await bcrypt.hash(defaultPassword, 12);
        
        await this.createAdminCredential({
          displayName: "Administrator",
          email: "admin@apexcareeracademy.com",
          password: hashedPassword,
          isActive: true,
        });
      }
    } catch (error) {
      console.error("Failed to initialize admin credentials:", error);
    }
  }

  // Authentication Methods
  async getUserByEmail(email: string): Promise<User | undefined> {
    const result = await db().select().from(users).where(eq(users.email, email));
    return result[0];
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const result = await db().insert(users).values(insertUser).returning();
    return result[0];
  }

  async getUser(id: string): Promise<User | undefined> {
    const result = await db().select().from(users).where(eq(users.id, id));
    return result[0];
  }

  async getAllUsers(): Promise<User[]> {
    return await db().select().from(users);
  }

  async deleteUser(id: string): Promise<void> {
    await db().delete(users).where(eq(users.id, id));
  }

  // Admin Credentials
  async getAdminCredentialByEmail(email: string): Promise<AdminCredential | undefined> {
    const result = await db().select().from(adminCredentials).where(eq(adminCredentials.email, email));
    return result[0];
  }

  async createAdminCredential(credential: InsertAdminCredential): Promise<AdminCredential> {
    const result = await db().insert(adminCredentials).values(credential).returning();
    return result[0];
  }

  async updateAdminCredential(email: string, updates: UpdateAdminCredential): Promise<AdminCredential> {
    const { currentPassword, newPassword, ...otherUpdates } = updates;
    
    const updateData: any = { ...otherUpdates };
    if (newPassword) {
      updateData.password = await bcrypt.hash(newPassword, 12);
    }
    updateData.updatedAt = new Date();
    
    const result = await db().update(adminCredentials)
      .set(updateData)
      .where(eq(adminCredentials.email, email))
      .returning();
    return result[0];
  }

  async getAllAdminCredentials(): Promise<AdminCredential[]> {
    return await db().select().from(adminCredentials);
  }

  async deleteAdminCredential(id: string): Promise<void> {
    await db().delete(adminCredentials).where(eq(adminCredentials.id, id));
  }

  // User Progress Methods
  async getUserProgress(userId: string): Promise<UserProgress | undefined> {
    const result = await db().select().from(userProgress).where(eq(userProgress.userId, userId));
    return result[0];
  }

  async createUserProgress(insertUserProgress: InsertUserProgress): Promise<UserProgress> {
    const result = await db().insert(userProgress).values(insertUserProgress).returning();
    return result[0];
  }

  async updateUserProgress(userId: string, updates: Partial<InsertUserProgress>): Promise<UserProgress> {
    const updateData = { ...updates, updatedAt: new Date() };
    const result = await db().update(userProgress)
      .set(updateData)
      .where(eq(userProgress.userId, userId))
      .returning();
    return result[0];
  }

  // Database implementation for all content
  private memStorage = new MemStorage(); // Keep for initialization data only

  async getBooks(): Promise<Book[]> {
    const result = await db().select().from(books);
    if (result.length === 0) {
      // Initialize with sample data if empty
      await this.initializeSampleData();
      return await db().select().from(books);
    }
    return result;
  }

  async getBooksByClass(classNum: number): Promise<Book[]> {
    return await db().select().from(books).where(eq(books.class, classNum));
  }

  async getBooksBySubject(subject: string): Promise<Book[]> {
    return await db().select().from(books).where(eq(books.subject, subject));
  }

  async getBooksByClassAndSubject(classNum: number, subject: string): Promise<Book[]> {
    return await db().select().from(books).where(and(eq(books.class, classNum), eq(books.subject, subject)));
  }

  async getBook(id: string): Promise<Book | undefined> {
    const result = await db().select().from(books).where(eq(books.id, id));
    return result[0];
  }

  async createBook(insertBook: InsertBook): Promise<Book> {
    const result = await db().insert(books).values(insertBook).returning();
    return result[0];
  }

  async updateBook(id: string, updates: Partial<InsertBook>): Promise<Book> {
    const result = await db().update(books).set(updates).where(eq(books.id, id)).returning();
    return result[0];
  }

  async deleteBook(id: string): Promise<void> {
    await db().delete(books).where(eq(books.id, id));
  }

  private async initializeSampleData() {
    try {
      // Initialize books, chapters, questions if database is empty
      const memData = new MemStorage();
      const sampleBooks = await memData.getBooks();
      const sampleChapters = await memData.getChaptersByBook('book-1');
      const sampleQuestions = await memData.getQuestionsByChapter('chapter-1');
      const sampleTests = await memData.getTests();
      const sampleQuizzes = await memData.getQuizzes();
      const sampleGrammar = await memData.getGrammarTopics();
      
      // Insert books
      for (const book of sampleBooks) {
        const { id, createdAt, ...bookData } = book;
        await db().insert(books).values(bookData).onConflictDoNothing();
      }
      
      // Insert chapters
      for (const chapter of sampleChapters) {
        const { id, ...chapterData } = chapter;
        await db().insert(chapters).values(chapterData).onConflictDoNothing();
      }
      
      // Insert questions
      for (const question of sampleQuestions) {
        const { id, ...questionData } = question;
        await db().insert(questions).values(questionData).onConflictDoNothing();
      }
      
      // Insert tests
      for (const test of sampleTests) {
        const { id, createdAt, ...testData } = test;
        await db().insert(tests).values(testData).onConflictDoNothing();
      }
      
      // Insert quizzes
      for (const quiz of sampleQuizzes) {
        const { id, createdAt, ...quizData } = quiz;
        await db().insert(quizzes).values(quizData).onConflictDoNothing();
      }
      
      // Insert grammar topics
      for (const topic of sampleGrammar) {
        const { id, createdAt, ...topicData } = topic;
        await db().insert(grammarTopics).values(topicData).onConflictDoNothing();
      }
    } catch (error) {
      console.error('Error initializing sample data:', error);
    }
  }

  async getChaptersByBook(bookId: string): Promise<Chapter[]> {
    return await db().select().from(chapters).where(eq(chapters.bookId, bookId));
  }

  async getChapter(id: string): Promise<Chapter | undefined> {
    const result = await db().select().from(chapters).where(eq(chapters.id, id));
    return result[0];
  }

  async createChapter(insertChapter: InsertChapter): Promise<Chapter> {
    const result = await db().insert(chapters).values(insertChapter).returning();
    return result[0];
  }

  async updateChapter(id: string, updates: Partial<InsertChapter>): Promise<Chapter> {
    const result = await db().update(chapters).set(updates).where(eq(chapters.id, id)).returning();
    return result[0];
  }

  async deleteChapter(id: string): Promise<void> {
    await db().delete(chapters).where(eq(chapters.id, id));
  }

  async getQuestionsByChapter(chapterId: string): Promise<Question[]> {
    return await db().select().from(questions).where(eq(questions.chapterId, chapterId));
  }

  async getQuestionsByType(chapterId: string, type: string): Promise<Question[]> {
    return await db().select().from(questions).where(and(eq(questions.chapterId, chapterId), eq(questions.type, type)));
  }

  async createQuestion(insertQuestion: InsertQuestion): Promise<Question> {
    const result = await db().insert(questions).values(insertQuestion).returning();
    return result[0];
  }

  async updateQuestion(id: string, updates: Partial<InsertQuestion>): Promise<Question> {
    const result = await db().update(questions).set(updates).where(eq(questions.id, id)).returning();
    return result[0];
  }

  async deleteQuestion(id: string): Promise<void> {
    await db().delete(questions).where(eq(questions.id, id));
  }

  async getTests(): Promise<Test[]> {
    return await db().select().from(tests);
  }

  async getTestsByClass(classNum: number): Promise<Test[]> {
    return await db().select().from(tests).where(eq(tests.class, classNum));
  }

  async getTest(id: string): Promise<Test | undefined> {
    const result = await db().select().from(tests).where(eq(tests.id, id));
    return result[0];
  }

  async createTest(insertTest: InsertTest): Promise<Test> {
    const result = await db().insert(tests).values(insertTest).returning();
    return result[0];
  }

  async updateTest(id: string, updates: Partial<InsertTest>): Promise<Test> {
    const result = await db().update(tests).set(updates).where(eq(tests.id, id)).returning();
    return result[0];
  }

  async deleteTest(id: string): Promise<void> {
    await db().delete(tests).where(eq(tests.id, id));
  }

  async getTestResults(): Promise<TestResult[]> {
    return await db().select().from(testResults);
  }

  async createTestResult(insertTestResult: InsertTestResult): Promise<TestResult> {
    const result = await db().insert(testResults).values(insertTestResult).returning();
    return result[0];
  }

  async getQuizzes(): Promise<Quiz[]> {
    return await db().select().from(quizzes);
  }

  async getQuizzesBySubject(subject: string): Promise<Quiz[]> {
    return await db().select().from(quizzes).where(eq(quizzes.subject, subject));
  }

  async getQuiz(id: string): Promise<Quiz | undefined> {
    const result = await db().select().from(quizzes).where(eq(quizzes.id, id));
    return result[0];
  }

  async createQuiz(insertQuiz: InsertQuiz): Promise<Quiz> {
    const result = await db().insert(quizzes).values(insertQuiz).returning();
    return result[0];
  }

  async updateQuiz(id: string, updates: Partial<InsertQuiz>): Promise<Quiz> {
    const result = await db().update(quizzes).set(updates).where(eq(quizzes.id, id)).returning();
    return result[0];
  }

  async deleteQuiz(id: string): Promise<void> {
    await db().delete(quizzes).where(eq(quizzes.id, id));
  }

  async getQuizQuestions(quizId: string): Promise<QuizQuestion[]> {
    return await db().select().from(quizQuestions).where(eq(quizQuestions.quizId, quizId)).orderBy(asc(quizQuestions.orderIndex));
  }

  async getQuizQuestion(id: string): Promise<QuizQuestion | undefined> {
    const result = await db().select().from(quizQuestions).where(eq(quizQuestions.id, id));
    return result[0];
  }

  async createQuizQuestion(insertQuizQuestion: InsertQuizQuestion): Promise<QuizQuestion> {
    const result = await db().insert(quizQuestions).values(insertQuizQuestion).returning();
    return result[0];
  }

  async updateQuizQuestion(id: string, updates: Partial<InsertQuizQuestion>): Promise<QuizQuestion> {
    const result = await db().update(quizQuestions).set(updates).where(eq(quizQuestions.id, id)).returning();
    return result[0];
  }

  async deleteQuizQuestion(id: string): Promise<void> {
    await db().delete(quizQuestions).where(eq(quizQuestions.id, id));
  }

  async getTestQuestions(testId: string): Promise<TestQuestion[]> {
    return await db().select().from(testQuestions).where(eq(testQuestions.testId, testId)).orderBy(asc(testQuestions.orderIndex));
  }

  async getTestQuestion(id: string): Promise<TestQuestion | undefined> {
    const result = await db().select().from(testQuestions).where(eq(testQuestions.id, id));
    return result[0];
  }

  async createTestQuestion(insertTestQuestion: InsertTestQuestion): Promise<TestQuestion> {
    const result = await db().insert(testQuestions).values(insertTestQuestion).returning();
    return result[0];
  }

  async updateTestQuestion(id: string, updates: Partial<InsertTestQuestion>): Promise<TestQuestion> {
    const result = await db().update(testQuestions).set(updates).where(eq(testQuestions.id, id)).returning();
    return result[0];
  }

  async deleteTestQuestion(id: string): Promise<void> {
    await db().delete(testQuestions).where(eq(testQuestions.id, id));
  }

  async getQuizResults(): Promise<QuizResult[]> {
    return await db().select().from(quizResults);
  }

  async getQuizResultsByQuiz(quizId: string): Promise<QuizResult[]> {
    return await db().select().from(quizResults).where(eq(quizResults.quizId, quizId));
  }

  async getQuizResultsByStudentAndQuiz(quizId: string, studentName: string): Promise<QuizResult[]> {
    return await db().select().from(quizResults)
      .where(and(eq(quizResults.quizId, quizId), eq(quizResults.studentName, studentName)))
      .orderBy(asc(quizResults.attemptNumber));
  }

  async createQuizResult(insertQuizResult: InsertQuizResult): Promise<QuizResult> {
    const result = await db().insert(quizResults).values(insertQuizResult).returning();
    return result[0];
  }

  async getGrammarTopics(): Promise<GrammarTopic[]> {
    return await db().select().from(grammarTopics);
  }

  async getGrammarTopic(id: string): Promise<GrammarTopic | undefined> {
    const result = await db().select().from(grammarTopics).where(eq(grammarTopics.id, id));
    return result[0];
  }

  async createGrammarTopic(insertGrammarTopic: InsertGrammarTopic): Promise<GrammarTopic> {
    const result = await db().insert(grammarTopics).values(insertGrammarTopic).returning();
    return result[0];
  }

  async updateGrammarTopic(id: string, updates: Partial<InsertGrammarTopic>): Promise<GrammarTopic> {
    const result = await db().update(grammarTopics).set(updates).where(eq(grammarTopics.id, id)).returning();
    return result[0];
  }

  async deleteGrammarTopic(id: string): Promise<void> {
    await db().delete(grammarTopics).where(eq(grammarTopics.id, id));
  }

  async getHandwrittenNotes(): Promise<HandwrittenNote[]> {
    return await db().select().from(handwrittenNotes);
  }

  async getHandwrittenNotesByClass(classNum: number): Promise<HandwrittenNote[]> {
    return await db().select().from(handwrittenNotes).where(eq(handwrittenNotes.class, classNum));
  }

  async getHandwrittenNotesBySubject(subject: string): Promise<HandwrittenNote[]> {
    return await db().select().from(handwrittenNotes).where(eq(handwrittenNotes.subject, subject));
  }

  async getHandwrittenNotesByClassAndSubject(classNum: number, subject: string): Promise<HandwrittenNote[]> {
    return await db().select().from(handwrittenNotes).where(and(eq(handwrittenNotes.class, classNum), eq(handwrittenNotes.subject, subject)));
  }

  async getHandwrittenNote(id: string): Promise<HandwrittenNote | undefined> {
    const result = await db().select().from(handwrittenNotes).where(eq(handwrittenNotes.id, id));
    return result[0];
  }

  async createHandwrittenNote(insertHandwrittenNote: InsertHandwrittenNote): Promise<HandwrittenNote> {
    const result = await db().insert(handwrittenNotes).values(insertHandwrittenNote).returning();
    return result[0];
  }

  async updateHandwrittenNote(id: string, updates: Partial<InsertHandwrittenNote>): Promise<HandwrittenNote> {
    const result = await db().update(handwrittenNotes).set(updates).where(eq(handwrittenNotes.id, id)).returning();
    return result[0];
  }

  async deleteHandwrittenNote(id: string): Promise<void> {
    await db().delete(handwrittenNotes).where(eq(handwrittenNotes.id, id));
  }

  // Email Configuration Methods
  async getEmailConfig(): Promise<EmailConfig | undefined> {
    const result = await db().select().from(emailConfig).where(eq(emailConfig.isActive, true));
    return result[0];
  }

  async createEmailConfig(config: InsertEmailConfig): Promise<EmailConfig> {
    // Deactivate existing configs first
    await db().update(emailConfig).set({ isActive: false });
    
    const result = await db().insert(emailConfig).values(config).returning();
    return result[0];
  }

  async updateEmailConfig(config: InsertEmailConfig): Promise<EmailConfig> {
    // Deactivate existing configs first
    await db().update(emailConfig).set({ isActive: false });
    
    const result = await db().insert(emailConfig).values({
      ...config,
      isActive: true,
      updatedAt: new Date()
    }).returning();
    return result[0];
  }

  // Email OTP Methods
  async createEmailOtp(otp: InsertEmailOtp): Promise<EmailOtp> {
    // Clean up any existing unused OTPs for this email
    await db().update(emailOtp)
      .set({ isUsed: true })
      .where(and(
        eq(emailOtp.email, otp.email),
        eq(emailOtp.isUsed, false)
      ));

    const result = await db().insert(emailOtp).values(otp).returning();
    return result[0];
  }

  async getEmailOtp(email: string, otpCode: string): Promise<EmailOtp | undefined> {
    const result = await db().select().from(emailOtp)
      .where(and(
        eq(emailOtp.email, email),
        eq(emailOtp.otp, otpCode),
        eq(emailOtp.isUsed, false)
      ));
    return result[0];
  }

  async markEmailOtpAsUsed(id: string): Promise<void> {
    await db().update(emailOtp)
      .set({ isUsed: true })
      .where(eq(emailOtp.id, id));
  }

  async cleanupExpiredOtps(): Promise<void> {
    await db().delete(emailOtp)
      .where(eq(emailOtp.isUsed, true));
    
    // Delete expired OTPs
    const now = new Date();
    await db().delete(emailOtp)
      .where(eq(emailOtp.expiresAt, now));
  }
}

export class MemStorage implements IStorage {
  private books: Map<string, Book>;
  private chapters: Map<string, Chapter>;
  private questions: Map<string, Question>;
  private tests: Map<string, Test>;
  private testResults: Map<string, TestResult>;
  private quizzes: Map<string, Quiz>;
  private quizQuestions: Map<string, QuizQuestion>;
  private testQuestions: Map<string, TestQuestion>;
  private quizResults: Map<string, QuizResult>;
  private grammarTopics: Map<string, GrammarTopic>;
  private handwrittenNotes: Map<string, HandwrittenNote>;
  private users: Map<string, User>;
  private adminCredentials: Map<string, AdminCredential>;
  private userProgressMap: Map<string, UserProgress>;

  constructor() {
    this.books = new Map();
    this.chapters = new Map();
    this.questions = new Map();
    this.tests = new Map();
    this.testResults = new Map();
    this.quizzes = new Map();
    this.quizQuestions = new Map();
    this.testQuestions = new Map();
    this.quizResults = new Map();
    this.grammarTopics = new Map();
    this.handwrittenNotes = new Map();
    this.users = new Map();
    this.adminCredentials = new Map();
    this.userProgressMap = new Map();
    this.initializeData();
    this.initializeAdminCredentials();
  }

  private async initializeAdminCredentials() {
    // Create default admin credential with preset password
    const defaultPassword = "admin123"; // This will be changeable from admin panel
    const hashedPassword = await bcrypt.hash(defaultPassword, 12);
    
    const defaultAdmin: AdminCredential = {
      id: randomUUID(),
      displayName: "Administrator",
      email: "admin@apexcareeracademy.com",
      password: hashedPassword,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    
    this.adminCredentials.set(defaultAdmin.id, defaultAdmin);
  }

  private initializeData() {
    // Initialize with sample educational data
    const sampleBooks: Book[] = [
      {
        id: "book-1",
        title: "Mathematics Class 10",
        subject: "Mathematics",
        class: 10,
        chapters: 15,
        pdfUrl: "/pdfs/math-class-10.pdf",
        createdAt: new Date(),
      },
      {
        id: "book-2",
        title: "Science Class 10",
        subject: "Science",
        class: 10,
        chapters: 16,
        pdfUrl: "/pdfs/science-class-10.pdf",
        createdAt: new Date(),
      },
      {
        id: "book-3",
        title: "Social Science Class 10",
        subject: "Social Science",
        class: 10,
        chapters: 22,
        pdfUrl: "/pdfs/social-science-class-10.pdf",
        createdAt: new Date(),
      },
      {
        id: "book-4",
        title: "English Class 10",
        subject: "English",
        class: 10,
        chapters: 10,
        pdfUrl: "/pdfs/english-class-10.pdf",
        createdAt: new Date(),
      },
    ];

    const sampleChapters: Chapter[] = [
      {
        id: "chapter-1",
        bookId: "book-1",
        title: "Real Numbers",
        chapterNumber: 1,
        content: "Introduction to real numbers and their properties",
      },
      {
        id: "chapter-2",
        bookId: "book-1",
        title: "Polynomials",
        chapterNumber: 2,
        content: "Understanding polynomials and their operations",
      },
      {
        id: "chapter-3",
        bookId: "book-1",
        title: "Pair of Linear Equations in Two Variables",
        chapterNumber: 3,
        content: "Solving linear equations in two variables",
      },
    ];

    const sampleQuestions: Question[] = [
      {
        id: "q-1",
        chapterId: "chapter-1",
        type: "short",
        question: "Define real numbers and give examples.",
        answer: "Real numbers are numbers that can be expressed on the number line, including rational and irrational numbers.",
        options: null,
        marks: 2,
      },
      {
        id: "q-2",
        chapterId: "chapter-1",
        type: "mcq",
        question: "Which of the following is an irrational number?",
        answer: "√2",
        options: ["1/2", "√4", "√2", "0.5"],
        marks: 1,
      },
    ];

    const sampleTests: Test[] = [
      {
        id: "test-1",
        title: "Mathematics Mock Test 1",
        subject: "Mathematics",
        class: 10,
        duration: 180,
        totalQuestions: 100,
        instructions: "Read all questions carefully. Use proper formulas and show your work.",
        questionTypes: ["mcq", "short_answer"],
        maxAttempts: 1,
        negativeMarking: true,
        negativeMarkingRatio: 25,
        passingPercentage: 40,
        showResultsAfterSubmission: true,
        showDetailedAnalytics: true,
        enableAutoSubmit: true,
        shuffleQuestions: false,
        isActive: true,
        createdAt: new Date(),
      },
    ];

    const sampleQuizzes: Quiz[] = [
      {
        id: "quiz-1",
        title: "Basic Mathematics Quiz",
        description: "Test your fundamental math concepts",
        subject: "Mathematics",
        difficulty: "easy",
        duration: 60, // 60 seconds per question
        questionCount: 10,
        allowUnlimitedAttempts: true,
        maxAttempts: 3,
        showInstantFeedback: true,
        randomizeQuestions: true,
        pointsPerQuestion: 10,
        passingScore: 60,
        enableBadges: true,
        enableStreaks: true,
        isActive: true,
        createdAt: new Date(),
      },
      {
        id: "quiz-2",
        title: "Science Facts Quiz",
        description: "Explore interesting science concepts",
        subject: "Science",
        difficulty: "medium",
        duration: 90, // 90 seconds per question
        questionCount: 15,
        allowUnlimitedAttempts: true,
        maxAttempts: 3,
        showInstantFeedback: true,
        randomizeQuestions: true,
        pointsPerQuestion: 15,
        passingScore: 70,
        enableBadges: true,
        enableStreaks: true,
        isActive: true,
        createdAt: new Date(),
      },
    ];

    const sampleGrammarTopics: GrammarTopic[] = [
      {
        id: "grammar-1",
        title: "Parts of Speech",
        description: "Learn about the eight parts of speech in English",
        content: "The eight parts of speech are: noun, pronoun, verb, adjective, adverb, preposition, conjunction, and interjection.",
        exercises: [
          {
            question: "Identify the noun in this sentence: 'The cat runs quickly.'",
            answer: "cat",
          },
        ],
        createdAt: new Date(),
      },
    ];

    // Store the sample data
    sampleBooks.forEach(book => this.books.set(book.id, book));
    sampleChapters.forEach(chapter => this.chapters.set(chapter.id, chapter));
    sampleQuestions.forEach(question => this.questions.set(question.id, question));
    sampleTests.forEach(test => this.tests.set(test.id, test));
    sampleQuizzes.forEach(quiz => this.quizzes.set(quiz.id, quiz));
    sampleGrammarTopics.forEach(topic => this.grammarTopics.set(topic.id, topic));
  }


  async getBooks(): Promise<Book[]> {
    return Array.from(this.books.values());
  }

  async getBooksByClass(classNum: number): Promise<Book[]> {
    return Array.from(this.books.values()).filter(book => book.class === classNum);
  }

  async getBooksBySubject(subject: string): Promise<Book[]> {
    return Array.from(this.books.values()).filter(book => book.subject === subject);
  }

  async getBooksByClassAndSubject(classNum: number, subject: string): Promise<Book[]> {
    return Array.from(this.books.values()).filter(book => book.class === classNum && book.subject === subject);
  }

  async getBook(id: string): Promise<Book | undefined> {
    return this.books.get(id);
  }

  async createBook(insertBook: InsertBook): Promise<Book> {
    const id = randomUUID();
    const book: Book = { 
      ...insertBook, 
      id, 
      createdAt: new Date(),
      pdfUrl: insertBook.pdfUrl ?? null
    };
    this.books.set(id, book);
    return book;
  }

  async updateBook(id: string, updates: Partial<InsertBook>): Promise<Book> {
    const existingBook = this.books.get(id);
    if (!existingBook) {
      throw new Error("Book not found");
    }
    const updatedBook: Book = { 
      ...existingBook, 
      ...updates,
      pdfUrl: updates.pdfUrl !== undefined ? updates.pdfUrl : existingBook.pdfUrl
    };
    this.books.set(id, updatedBook);
    return updatedBook;
  }

  async deleteBook(id: string): Promise<void> {
    this.books.delete(id);
  }

  async getChaptersByBook(bookId: string): Promise<Chapter[]> {
    return Array.from(this.chapters.values()).filter(chapter => chapter.bookId === bookId);
  }

  async getChapter(id: string): Promise<Chapter | undefined> {
    return this.chapters.get(id);
  }

  async createChapter(insertChapter: InsertChapter): Promise<Chapter> {
    const id = randomUUID();
    const chapter: Chapter = { 
      ...insertChapter, 
      id,
      content: insertChapter.content ?? null
    };
    this.chapters.set(id, chapter);
    return chapter;
  }

  async getQuestionsByChapter(chapterId: string): Promise<Question[]> {
    return Array.from(this.questions.values()).filter(question => question.chapterId === chapterId);
  }

  async getQuestionsByType(chapterId: string, type: string): Promise<Question[]> {
    return Array.from(this.questions.values()).filter(
      question => question.chapterId === chapterId && question.type === type
    );
  }

  async createQuestion(insertQuestion: InsertQuestion): Promise<Question> {
    const id = randomUUID();
    const question: Question = { 
      ...insertQuestion, 
      id,
      answer: insertQuestion.answer ?? null,
      options: insertQuestion.options ?? null,
      marks: insertQuestion.marks ?? null
    };
    this.questions.set(id, question);
    return question;
  }

  async getTests(): Promise<Test[]> {
    return Array.from(this.tests.values());
  }

  async getTestsByClass(classNum: number): Promise<Test[]> {
    return Array.from(this.tests.values()).filter(test => test.class === classNum);
  }

  async getTest(id: string): Promise<Test | undefined> {
    return this.tests.get(id);
  }

  async createTest(insertTest: InsertTest): Promise<Test> {
    const id = randomUUID();
    const test: Test = { 
      ...insertTest, 
      id, 
      createdAt: new Date(),
      instructions: insertTest.instructions ?? null,
      questionTypes: insertTest.questionTypes ?? null,
      maxAttempts: insertTest.maxAttempts ?? 1,
      negativeMarking: insertTest.negativeMarking ?? false,
      negativeMarkingRatio: insertTest.negativeMarkingRatio ?? 25,
      passingPercentage: insertTest.passingPercentage ?? 40,
      showResultsAfterSubmission: insertTest.showResultsAfterSubmission ?? true,
      showDetailedAnalytics: insertTest.showDetailedAnalytics ?? true,
      enableAutoSubmit: insertTest.enableAutoSubmit ?? true,
      shuffleQuestions: insertTest.shuffleQuestions ?? false,
      isActive: insertTest.isActive ?? true,
    };
    this.tests.set(id, test);
    return test;
  }

  async getTestResults(): Promise<TestResult[]> {
    return Array.from(this.testResults.values());
  }


  async createTestResult(insertTestResult: InsertTestResult): Promise<TestResult> {
    const id = randomUUID();
    const testResult: TestResult = { 
      ...insertTestResult, 
      id, 
      completedAt: new Date(),
      userId: insertTestResult.userId ?? null,
      timeTaken: insertTestResult.timeTaken ?? null,
      answers: insertTestResult.answers ?? null,
      unansweredQuestions: insertTestResult.unansweredQuestions ?? 0,
      weakAreas: insertTestResult.weakAreas ?? null,
      accuracy: insertTestResult.accuracy ?? null,
      isPassed: insertTestResult.isPassed ?? false,
      attemptNumber: insertTestResult.attemptNumber ?? 1,
    };
    this.testResults.set(id, testResult);
    return testResult;
  }

  async getQuizzes(): Promise<Quiz[]> {
    return Array.from(this.quizzes.values());
  }

  async getQuizzesBySubject(subject: string): Promise<Quiz[]> {
    return Array.from(this.quizzes.values()).filter(quiz => quiz.subject === subject);
  }

  async getQuiz(id: string): Promise<Quiz | undefined> {
    return this.quizzes.get(id);
  }

  async createQuiz(insertQuiz: InsertQuiz): Promise<Quiz> {
    const id = randomUUID();
    const quiz: Quiz = { 
      ...insertQuiz, 
      id, 
      createdAt: new Date(),
      description: insertQuiz.description ?? null,
      isActive: insertQuiz.isActive ?? true,
      allowUnlimitedAttempts: insertQuiz.allowUnlimitedAttempts ?? true,
      maxAttempts: insertQuiz.maxAttempts ?? 3,
      showInstantFeedback: insertQuiz.showInstantFeedback ?? true,
      randomizeQuestions: insertQuiz.randomizeQuestions ?? true,
      pointsPerQuestion: insertQuiz.pointsPerQuestion ?? 10,
      passingScore: insertQuiz.passingScore ?? 60,
      enableBadges: insertQuiz.enableBadges ?? true,
      enableStreaks: insertQuiz.enableStreaks ?? true,
    };
    this.quizzes.set(id, quiz);
    return quiz;
  }

  async getGrammarTopics(): Promise<GrammarTopic[]> {
    return Array.from(this.grammarTopics.values());
  }

  async getGrammarTopic(id: string): Promise<GrammarTopic | undefined> {
    return this.grammarTopics.get(id);
  }

  async createGrammarTopic(insertGrammarTopic: InsertGrammarTopic): Promise<GrammarTopic> {
    const id = randomUUID();
    const grammarTopic: GrammarTopic = { 
      ...insertGrammarTopic, 
      id, 
      createdAt: new Date(),
      content: insertGrammarTopic.content ?? null,
      description: insertGrammarTopic.description ?? null,
      exercises: insertGrammarTopic.exercises ?? null
    };
    this.grammarTopics.set(id, grammarTopic);
    return grammarTopic;
  }

  async updateGrammarTopic(id: string, updates: Partial<InsertGrammarTopic>): Promise<GrammarTopic> {
    const topic = this.grammarTopics.get(id);
    if (!topic) throw new Error("Grammar topic not found");
    
    const updated: GrammarTopic = { ...topic, ...updates };
    this.grammarTopics.set(id, updated);
    return updated;
  }

  async deleteGrammarTopic(id: string): Promise<void> {
    this.grammarTopics.delete(id);
  }

  async getHandwrittenNotes(): Promise<HandwrittenNote[]> {
    return Array.from(this.handwrittenNotes.values());
  }

  async getHandwrittenNotesByClass(classNum: number): Promise<HandwrittenNote[]> {
    return Array.from(this.handwrittenNotes.values()).filter(note => note.class === classNum);
  }

  async getHandwrittenNotesBySubject(subject: string): Promise<HandwrittenNote[]> {
    return Array.from(this.handwrittenNotes.values()).filter(note => note.subject === subject);
  }

  async getHandwrittenNotesByClassAndSubject(classNum: number, subject: string): Promise<HandwrittenNote[]> {
    return Array.from(this.handwrittenNotes.values()).filter(note => note.class === classNum && note.subject === subject);
  }

  async getHandwrittenNote(id: string): Promise<HandwrittenNote | undefined> {
    return this.handwrittenNotes.get(id);
  }

  async createHandwrittenNote(insertHandwrittenNote: InsertHandwrittenNote): Promise<HandwrittenNote> {
    const id = randomUUID();
    const note: HandwrittenNote = { 
      ...insertHandwrittenNote, 
      id, 
      createdAt: new Date(),
      description: insertHandwrittenNote.description ?? null,
      thumbnailUrl: insertHandwrittenNote.thumbnailUrl ?? null,
      fileSize: insertHandwrittenNote.fileSize ?? null,
      uploadedBy: insertHandwrittenNote.uploadedBy ?? null
    };
    this.handwrittenNotes.set(id, note);
    return note;
  }

  async updateHandwrittenNote(id: string, updates: Partial<InsertHandwrittenNote>): Promise<HandwrittenNote> {
    const existingNote = this.handwrittenNotes.get(id);
    if (!existingNote) {
      throw new Error("Note not found");
    }
    const updatedNote: HandwrittenNote = { ...existingNote, ...updates };
    this.handwrittenNotes.set(id, updatedNote);
    return updatedNote;
  }

  async deleteHandwrittenNote(id: string): Promise<void> {
    this.handwrittenNotes.delete(id);
  }

  // Quiz Questions Methods
  async getQuizQuestions(quizId: string): Promise<QuizQuestion[]> {
    return Array.from(this.quizQuestions.values())
      .filter(question => question.quizId === quizId)
      .sort((a, b) => a.orderIndex - b.orderIndex);
  }

  async getQuizQuestion(id: string): Promise<QuizQuestion | undefined> {
    return this.quizQuestions.get(id);
  }

  async createQuizQuestion(insertQuizQuestion: InsertQuizQuestion): Promise<QuizQuestion> {
    const id = randomUUID();
    const question: QuizQuestion = { 
      ...insertQuizQuestion, 
      id,
      type: insertQuizQuestion.type ?? "mcq",
      options: insertQuizQuestion.options ?? null,
      marks: insertQuizQuestion.marks ?? null,
      explanation: insertQuizQuestion.explanation ?? null
    };
    this.quizQuestions.set(id, question);
    return question;
  }

  async updateQuizQuestion(id: string, updates: Partial<InsertQuizQuestion>): Promise<QuizQuestion> {
    const question = this.quizQuestions.get(id);
    if (!question) throw new Error("Quiz question not found");
    
    const updated: QuizQuestion = { ...question, ...updates };
    this.quizQuestions.set(id, updated);
    return updated;
  }

  async deleteQuizQuestion(id: string): Promise<void> {
    this.quizQuestions.delete(id);
  }

  // Test Questions Methods
  async getTestQuestions(testId: string): Promise<TestQuestion[]> {
    return Array.from(this.testQuestions.values())
      .filter(question => question.testId === testId)
      .sort((a, b) => a.orderIndex - b.orderIndex);
  }

  async getTestQuestion(id: string): Promise<TestQuestion | undefined> {
    return this.testQuestions.get(id);
  }

  async createTestQuestion(insertTestQuestion: InsertTestQuestion): Promise<TestQuestion> {
    const id = randomUUID();
    const question: TestQuestion = { 
      ...insertTestQuestion, 
      id,
      type: insertTestQuestion.type ?? "mcq",
      options: insertTestQuestion.options ?? null,
      marks: insertTestQuestion.marks ?? null,
      explanation: insertTestQuestion.explanation ?? null
    };
    this.testQuestions.set(id, question);
    return question;
  }

  async updateTestQuestion(id: string, updates: Partial<InsertTestQuestion>): Promise<TestQuestion> {
    const question = this.testQuestions.get(id);
    if (!question) throw new Error("Test question not found");
    
    const updated: TestQuestion = { ...question, ...updates };
    this.testQuestions.set(id, updated);
    return updated;
  }

  async deleteTestQuestion(id: string): Promise<void> {
    this.testQuestions.delete(id);
  }

  // Quiz Results Methods
  async getQuizResults(): Promise<QuizResult[]> {
    return Array.from(this.quizResults.values());
  }


  async getQuizResultsByQuiz(quizId: string): Promise<QuizResult[]> {
    return Array.from(this.quizResults.values()).filter(result => result.quizId === quizId);
  }

  async getQuizResultsByStudentAndQuiz(quizId: string, studentName: string): Promise<QuizResult[]> {
    return Array.from(this.quizResults.values())
      .filter(result => result.quizId === quizId && result.studentName === studentName)
      .sort((a, b) => (a.attemptNumber || 0) - (b.attemptNumber || 0));
  }

  async createQuizResult(insertQuizResult: InsertQuizResult): Promise<QuizResult> {
    const id = randomUUID();
    const result: QuizResult = { 
      ...insertQuizResult, 
      id, 
      completedAt: new Date(),
      userId: insertQuizResult.userId ?? null,
      timeTaken: insertQuizResult.timeTaken ?? null,
      answers: insertQuizResult.answers ?? null,
      detailedAnswers: insertQuizResult.detailedAnswers ?? null,
      studentName: insertQuizResult.studentName ?? null,
      pointsEarned: insertQuizResult.pointsEarned ?? 0,
      streakCount: insertQuizResult.streakCount ?? 0,
      badgesEarned: insertQuizResult.badgesEarned ?? null,
      attemptNumber: insertQuizResult.attemptNumber ?? 1,
      grade: insertQuizResult.grade ?? null,
      isPassed: insertQuizResult.isPassed ?? false
    };
    this.quizResults.set(id, result);
    return result;
  }

  // Authentication Methods
  async getUserByEmail(email: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.email === email);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = {
      ...insertUser,
      id,
      createdAt: new Date(),
      updatedAt: new Date(),
      phoneNumber: insertUser.phoneNumber ?? null,
      cityLocation: insertUser.cityLocation ?? null,
    };
    this.users.set(id, user);
    return user;
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getAllUsers(): Promise<User[]> {
    return Array.from(this.users.values());
  }

  async deleteUser(id: string): Promise<void> {
    this.users.delete(id);
  }

  // Admin Credentials Methods
  async getAdminCredentialByEmail(email: string): Promise<AdminCredential | undefined> {
    return Array.from(this.adminCredentials.values()).find(cred => cred.email === email);
  }

  async createAdminCredential(insertCredential: InsertAdminCredential): Promise<AdminCredential> {
    const id = randomUUID();
    const credential: AdminCredential = {
      ...insertCredential,
      id,
      createdAt: new Date(),
      updatedAt: new Date(),
      isActive: insertCredential.isActive ?? null,
      email: insertCredential.email ?? '',
      displayName: insertCredential.displayName ?? '',
    };
    this.adminCredentials.set(id, credential);
    return credential;
  }

  async updateAdminCredential(email: string, updates: UpdateAdminCredential): Promise<AdminCredential> {
    const existingCredential = await this.getAdminCredentialByEmail(email);
    if (!existingCredential) {
      throw new Error("Admin credential not found");
    }

    const updatedCredential: AdminCredential = {
      ...existingCredential,
      displayName: updates.displayName ?? existingCredential.displayName,
      email: updates.email ?? existingCredential.email,
      password: updates.newPassword ? updates.newPassword : existingCredential.password,
      updatedAt: new Date(),
    };

    this.adminCredentials.set(existingCredential.id, updatedCredential);
    return updatedCredential;
  }

  async getAllAdminCredentials(): Promise<AdminCredential[]> {
    return Array.from(this.adminCredentials.values());
  }

  async deleteAdminCredential(id: string): Promise<void> {
    this.adminCredentials.delete(id);
  }

  // User Progress Methods
  async getUserProgress(userId: string): Promise<UserProgress | undefined> {
    return this.userProgressMap.get(userId);
  }

  async createUserProgress(insertUserProgress: InsertUserProgress): Promise<UserProgress> {
    const id = randomUUID();
    const progress: UserProgress = {
      ...insertUserProgress,
      id,
      createdAt: new Date(),
      updatedAt: new Date(),
      totalQuizzesCompleted: insertUserProgress.totalQuizzesCompleted ?? 0,
      totalTestsCompleted: insertUserProgress.totalTestsCompleted ?? 0,
      currentStreak: insertUserProgress.currentStreak ?? 0,
      longestStreak: insertUserProgress.longestStreak ?? 0,
      totalPointsEarned: insertUserProgress.totalPointsEarned ?? 0,
      achievementsUnlocked: insertUserProgress.achievementsUnlocked ?? null,
      lastActivityDate: insertUserProgress.lastActivityDate ?? null,
      userId: insertUserProgress.userId ?? null,
    };
    this.userProgressMap.set(progress.userId || id, progress);
    return progress;
  }

  async updateUserProgress(userId: string, updates: Partial<InsertUserProgress>): Promise<UserProgress> {
    const existing = this.userProgressMap.get(userId);
    if (!existing) {
      throw new Error("User progress not found");
    }

    const updated: UserProgress = {
      ...existing,
      ...updates,
      updatedAt: new Date(),
    };
    this.userProgressMap.set(userId, updated);
    return updated;
  }

  // Email Configuration Methods (MemStorage - in-memory implementation)
  private emailConfigStore: EmailConfig | null = null;
  private emailOtpMap: Map<string, EmailOtp> = new Map();

  async getEmailConfig(): Promise<EmailConfig | undefined> {
    return this.emailConfigStore || undefined;
  }

  async createEmailConfig(config: InsertEmailConfig): Promise<EmailConfig> {
    const id = randomUUID();
    const emailConfig: EmailConfig = {
      ...config,
      id,
      createdAt: new Date(),
      updatedAt: new Date(),
      isActive: config.isActive ?? true,
    };
    this.emailConfigStore = emailConfig;
    return emailConfig;
  }

  async updateEmailConfig(config: InsertEmailConfig): Promise<EmailConfig> {
    const id = this.emailConfigStore?.id || randomUUID();
    const emailConfig: EmailConfig = {
      ...config,
      id,
      createdAt: this.emailConfigStore?.createdAt || new Date(),
      updatedAt: new Date(),
      isActive: config.isActive ?? true,
    };
    this.emailConfigStore = emailConfig;
    return emailConfig;
  }

  // Email OTP Methods (MemStorage - in-memory implementation)
  async createEmailOtp(otp: InsertEmailOtp): Promise<EmailOtp> {
    // Clean up existing OTPs for this email
    this.emailOtpMap.forEach((existingOtp, key) => {
      if (existingOtp.email === otp.email && !existingOtp.isUsed) {
        this.emailOtpMap.delete(key);
      }
    });

    const id = randomUUID();
    const emailOtp: EmailOtp = {
      ...otp,
      id,
      createdAt: new Date(),
      isUsed: otp.isUsed ?? false,
    };
    this.emailOtpMap.set(id, emailOtp);
    return emailOtp;
  }

  async getEmailOtp(email: string, otpCode: string): Promise<EmailOtp | undefined> {
    let foundOtp: EmailOtp | undefined = undefined;
    this.emailOtpMap.forEach((otp) => {
      if (otp.email === email && otp.otp === otpCode && !otp.isUsed) {
        foundOtp = otp;
      }
    });
    return foundOtp;
  }

  async markEmailOtpAsUsed(id: string): Promise<void> {
    const otp = this.emailOtpMap.get(id);
    if (otp) {
      otp.isUsed = true;
      this.emailOtpMap.set(id, otp);
    }
  }

  async cleanupExpiredOtps(): Promise<void> {
    const now = new Date();
    const toDelete: string[] = [];
    this.emailOtpMap.forEach((otp, id) => {
      if (otp.isUsed || otp.expiresAt < now) {
        toDelete.push(id);
      }
    });
    toDelete.forEach(id => this.emailOtpMap.delete(id));
  }
}

export const storage = new DatabaseStorage();
