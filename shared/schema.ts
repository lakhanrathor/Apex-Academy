import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, jsonb, timestamp, boolean, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";


export const books = pgTable("books", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  subject: text("subject").notNull(),
  class: integer("class").notNull(),
  chapters: integer("chapters").notNull(),
  pdfUrl: text("pdf_url"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const chapters = pgTable("chapters", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  bookId: varchar("book_id").references(() => books.id).notNull(),
  title: text("title").notNull(),
  chapterNumber: integer("chapter_number").notNull(),
  content: text("content"),
});

export const questions = pgTable("questions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  chapterId: varchar("chapter_id").references(() => chapters.id).notNull(),
  type: text("type").notNull(), // 'short', 'long', 'mcq', 'solved_example'
  question: text("question").notNull(),
  answer: text("answer"),
  options: jsonb("options"), // For MCQ options
  marks: integer("marks").default(1),
});

export const tests = pgTable("tests", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  subject: text("subject").notNull(),
  class: integer("class").notNull(),
  duration: integer("duration").notNull(), // in minutes for entire test
  totalQuestions: integer("total_questions").notNull(),
  instructions: text("instructions"),
  questionTypes: jsonb("question_types"), // Array of preferred question types like ['mcq', 'short_answer', 'descriptive']
  maxAttempts: integer("max_attempts").default(1), // Usually 1 for exams
  negativeMarking: boolean("negative_marking").default(false),
  negativeMarkingRatio: integer("negative_marking_ratio").default(25), // 25% = 0.25 marks deducted
  passingPercentage: integer("passing_percentage").default(40),
  showResultsAfterSubmission: boolean("show_results_after_submission").default(true),
  showDetailedAnalytics: boolean("show_detailed_analytics").default(true),
  enableAutoSubmit: boolean("enable_auto_submit").default(true), // Auto submit when time runs out
  shuffleQuestions: boolean("shuffle_questions").default(false), // Optional question shuffling for tests
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

export const testResults = pgTable("test_results", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  testId: varchar("test_id").references(() => tests.id).notNull(),
  userId: varchar("user_id"),
  score: integer("score").notNull(),
  totalQuestions: integer("total_questions").notNull(),
  correctAnswers: integer("correct_answers").notNull(),
  incorrectAnswers: integer("incorrect_answers").notNull(),
  unansweredQuestions: integer("unanswered_questions").default(0),
  percentage: integer("percentage").notNull(),
  timeTaken: integer("time_taken"), // in minutes
  answers: jsonb("answers"), // Store user answers
  weakAreas: jsonb("weak_areas"), // Array of topics/subjects where user scored low
  accuracy: integer("accuracy"), // Percentage of attempted questions answered correctly
  isPassed: boolean("is_passed").default(false),
  attemptNumber: integer("attempt_number").default(1),
  completedAt: timestamp("completed_at").defaultNow(),
});

export const quizzes = pgTable("quizzes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  description: text("description"),
  subject: text("subject").notNull(),
  difficulty: text("difficulty").notNull(), // 'easy', 'medium', 'hard'
  duration: integer("duration").notNull(), // in seconds per question for quizzes
  questionCount: integer("question_count").notNull(),
  isActive: boolean("is_active").default(true),
  allowUnlimitedAttempts: boolean("allow_unlimited_attempts").default(true),
  maxAttempts: integer("max_attempts").default(3), // Limited attempts if not unlimited
  showInstantFeedback: boolean("show_instant_feedback").default(true),
  randomizeQuestions: boolean("randomize_questions").default(true),
  pointsPerQuestion: integer("points_per_question").default(10),
  passingScore: integer("passing_score").default(60), // Percentage for badges/achievements
  enableBadges: boolean("enable_badges").default(true),
  enableStreaks: boolean("enable_streaks").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

export const quizQuestions = pgTable("quiz_questions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  quizId: varchar("quiz_id").references(() => quizzes.id).notNull(),
  question: text("question").notNull(),
  type: text("type").notNull().default("mcq"), // 'mcq', 'true_false', 'short_answer'
  options: jsonb("options"), // For MCQ options: ["A", "B", "C", "D"]
  correctAnswer: text("correct_answer").notNull(),
  explanation: text("explanation"),
  marks: integer("marks").default(1),
  orderIndex: integer("order_index").notNull(),
});

export const testQuestions = pgTable("test_questions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  testId: varchar("test_id").references(() => tests.id).notNull(),
  question: text("question").notNull(),
  type: text("type").notNull().default("mcq"), // 'mcq', 'true_false', 'short_answer', 'numerical'
  options: jsonb("options"), // For MCQ options
  correctAnswer: text("correct_answer").notNull(),
  explanation: text("explanation"),
  marks: integer("marks").default(1),
  orderIndex: integer("order_index").notNull(),
});

export const quizResults = pgTable("quiz_results", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  quizId: varchar("quiz_id").references(() => quizzes.id).notNull(),
  userId: varchar("user_id"),
  studentName: text("student_name"), // For anonymous attempts
  score: integer("score").notNull(),
  totalQuestions: integer("total_questions").notNull(),
  correctAnswers: integer("correct_answers").notNull(),
  incorrectAnswers: integer("incorrect_answers").notNull(),
  percentage: integer("percentage").notNull(),
  timeTaken: integer("time_taken"), // in seconds
  answers: jsonb("answers"), // Store user answers with question IDs
  detailedAnswers: jsonb("detailed_answers"), // Store detailed answer analysis for instant feedback
  pointsEarned: integer("points_earned").default(0),
  streakCount: integer("streak_count").default(0),
  badgesEarned: jsonb("badges_earned"), // Array of badge names/IDs
  attemptNumber: integer("attempt_number").default(1),
  grade: text("grade"), // A+, A, B+, B, C, etc.
  isPassed: boolean("is_passed").default(false),
  completedAt: timestamp("completed_at").defaultNow(),
});

export const grammarTopics = pgTable("grammar_topics", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  description: text("description"),
  content: text("content"),
  exercises: jsonb("exercises"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const handwrittenNotes = pgTable("handwritten_notes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  subject: text("subject").notNull(),
  class: integer("class").notNull(),
  description: text("description"),
  fileUrl: text("file_url").notNull(), // URL to the uploaded note file
  thumbnailUrl: text("thumbnail_url"), // Optional thumbnail for preview
  fileSize: integer("file_size"), // File size in bytes
  uploadedBy: varchar("uploaded_by"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Session storage table for authentication
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// Users table for authentication
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  fullName: text("full_name").notNull(),
  email: varchar("email").unique().notNull(),
  password: text("password").notNull(),
  phoneNumber: text("phone_number").notNull(),
  cityLocation: text("city_location"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Admin credentials table for preset password authentication
export const adminCredentials = pgTable("admin_credentials", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  displayName: text("display_name").notNull().default("Administrator"),
  email: text("email").notNull().default("admin@apexcareeracademy.com"),
  password: text("password").notNull(),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// User progress table for tracking streaks and achievements
export const userProgress = pgTable("user_progress", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id),
  totalQuizzesCompleted: integer("total_quizzes_completed").default(0),
  totalTestsCompleted: integer("total_tests_completed").default(0),
  currentStreak: integer("current_streak").default(0),
  longestStreak: integer("longest_streak").default(0),
  totalPointsEarned: integer("total_points_earned").default(0),
  achievementsUnlocked: jsonb("achievements_unlocked"), // Array of achievement IDs
  lastActivityDate: timestamp("last_activity_date"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Gmail configuration table for storing email settings
export const emailConfig = pgTable("email_config", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  senderEmail: text("sender_email").notNull(),
  appPassword: text("app_password").notNull(), // Gmail app password
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Email OTP table for storing verification codes
export const emailOtp = pgTable("email_otp", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull(),
  otp: text("otp").notNull(),
  isUsed: boolean("is_used").default(false),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});


export const insertBookSchema = createInsertSchema(books).omit({
  id: true,
  createdAt: true,
});

export const insertChapterSchema = createInsertSchema(chapters).omit({
  id: true,
});

export const insertQuestionSchema = createInsertSchema(questions).omit({
  id: true,
});

export const insertTestSchema = createInsertSchema(tests).omit({
  id: true,
  createdAt: true,
}).extend({
  questionTypes: z.array(z.string()).optional(),
});

export const insertTestResultSchema = createInsertSchema(testResults).omit({
  id: true,
  completedAt: true,
}).extend({
  weakAreas: z.array(z.string()).optional(),
});

export const insertQuizSchema = createInsertSchema(quizzes).omit({
  id: true,
  createdAt: true,
}).extend({
  badgesEarned: z.array(z.string()).optional(),
});

export const insertGrammarTopicSchema = createInsertSchema(grammarTopics).omit({
  id: true,
  createdAt: true,
});

export const insertHandwrittenNoteSchema = createInsertSchema(handwrittenNotes).omit({
  id: true,
  createdAt: true,
});

export const insertQuizQuestionSchema = createInsertSchema(quizQuestions).omit({
  id: true,
});

export const insertTestQuestionSchema = createInsertSchema(testQuestions).omit({
  id: true,
});

export const insertQuizResultSchema = createInsertSchema(quizResults).omit({
  id: true,
  completedAt: true,
}).extend({
  badgesEarned: z.array(z.string()).optional(),
});

export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  phoneNumber: z.string().min(1, "Phone number is required"),
  cityLocation: z.string().optional(),
});

export const insertAdminCredentialSchema = createInsertSchema(adminCredentials).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const loginUserSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const loginAdminSchema = z.object({
  email: z.string(),
  password: z.string().min(1),
});

export const updateAdminCredentialSchema = z.object({
  displayName: z.string().optional(),
  email: z.string().optional(),
  currentPassword: z.string(),
  newPassword: z.string().optional(),
});

export type InsertBook = z.infer<typeof insertBookSchema>;
export type Book = typeof books.$inferSelect;
export type InsertChapter = z.infer<typeof insertChapterSchema>;
export type Chapter = typeof chapters.$inferSelect;
export type InsertQuestion = z.infer<typeof insertQuestionSchema>;
export type Question = typeof questions.$inferSelect;
export type InsertTest = z.infer<typeof insertTestSchema>;
export type Test = typeof tests.$inferSelect;
export type InsertTestResult = z.infer<typeof insertTestResultSchema>;
export type TestResult = typeof testResults.$inferSelect;
export type InsertQuiz = z.infer<typeof insertQuizSchema>;
export type Quiz = typeof quizzes.$inferSelect;
export type InsertGrammarTopic = z.infer<typeof insertGrammarTopicSchema>;
export type GrammarTopic = typeof grammarTopics.$inferSelect;
export type InsertHandwrittenNote = z.infer<typeof insertHandwrittenNoteSchema>;
export type HandwrittenNote = typeof handwrittenNotes.$inferSelect;
export type InsertQuizQuestion = z.infer<typeof insertQuizQuestionSchema>;
export type QuizQuestion = typeof quizQuestions.$inferSelect;
export type InsertTestQuestion = z.infer<typeof insertTestQuestionSchema>;
export type TestQuestion = typeof testQuestions.$inferSelect;
export type InsertQuizResult = z.infer<typeof insertQuizResultSchema>;
export type QuizResult = typeof quizResults.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertAdminCredential = z.infer<typeof insertAdminCredentialSchema>;
export type AdminCredential = typeof adminCredentials.$inferSelect;
export type LoginUser = z.infer<typeof loginUserSchema>;
export type LoginAdmin = z.infer<typeof loginAdminSchema>;
export type UpdateAdminCredential = z.infer<typeof updateAdminCredentialSchema>;

export const insertUserProgressSchema = createInsertSchema(userProgress).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  achievementsUnlocked: z.array(z.string()).optional(),
});

export const insertEmailConfigSchema = createInsertSchema(emailConfig).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertEmailOtpSchema = createInsertSchema(emailOtp).omit({
  id: true,
  createdAt: true,
});

export const sendEmailOtpSchema = z.object({
  email: z.string().email(),
});

export const verifyEmailOtpSchema = z.object({
  email: z.string().email(),
  otp: z.string().min(6).max(6),
});

export type InsertUserProgress = z.infer<typeof insertUserProgressSchema>;
export type UserProgress = typeof userProgress.$inferSelect;
export type InsertEmailConfig = z.infer<typeof insertEmailConfigSchema>;
export type EmailConfig = typeof emailConfig.$inferSelect;
export type InsertEmailOtp = z.infer<typeof insertEmailOtpSchema>;
export type EmailOtp = typeof emailOtp.$inferSelect;
export type SendEmailOtp = z.infer<typeof sendEmailOtpSchema>;
export type VerifyEmailOtp = z.infer<typeof verifyEmailOtpSchema>;
