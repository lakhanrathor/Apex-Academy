import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertBookSchema, insertChapterSchema, insertQuestionSchema, insertTestSchema, insertQuizSchema, insertQuizQuestionSchema, insertTestQuestionSchema, insertQuizResultSchema, insertGrammarTopicSchema, insertHandwrittenNoteSchema, insertUserSchema, loginUserSchema, loginAdminSchema, insertAdminCredentialSchema, updateAdminCredentialSchema, sendEmailOtpSchema, verifyEmailOtpSchema, insertEmailConfigSchema } from "@shared/schema";
import { emailService } from "./email-service";
import bcrypt from "bcryptjs";


export async function registerRoutes(app: Express): Promise<Server> {

  // Test route  
  app.get("/api/test", (req, res) => {
    console.log("Test route reached!");
    res.json({ message: "Test route working" });
  });

  // Authentication routes
  app.post("/api/auth/signup", async (req, res) => {
    try {
      const validation = insertUserSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ error: "Invalid input", details: validation.error });
      }

      const { email, password, fullName, phoneNumber, cityLocation } = validation.data;

      // Check if user already exists
      const existingUser = await storage.getUserByEmail(email);
      if (existingUser) {
        return res.status(409).json({ error: "User already exists with this email" });
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(password, 12);

      // Create user
      const user = await storage.createUser({
        fullName,
        email,
        password: hashedPassword,
        phoneNumber,
        cityLocation,
      });

      // Remove password from response
      const { password: _, ...userWithoutPassword } = user;
      res.status(201).json({ user: userWithoutPassword, message: "Account created successfully!" });
    } catch (error) {
      console.error("Signup error:", error);
      res.status(500).json({ error: "Failed to create account" });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const validation = loginUserSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ error: "Invalid input", details: validation.error });
      }

      const { email, password } = validation.data;

      // Find user by email
      const user = await storage.getUserByEmail(email);
      if (!user) {
        return res.status(401).json({ error: "Invalid email or password" });
      }

      // Verify password
      const isValid = await bcrypt.compare(password, user.password);
      if (!isValid) {
        return res.status(401).json({ error: "Invalid email or password" });
      }

      // Remove password from response
      const { password: _, ...userWithoutPassword } = user;
      res.json({ user: userWithoutPassword, message: "Login successful!" });
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ error: "Failed to login" });
    }
  });

  // Admin authentication routes
  app.post("/api/admin/login", async (req, res) => {
    try {
      const validation = loginAdminSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ error: "Invalid input", details: validation.error });
      }

      const { email, password } = validation.data;

      // Find admin credential by email
      const adminCredential = await storage.getAdminCredentialByEmail(email);
      if (!adminCredential || !adminCredential.isActive) {
        return res.status(401).json({ error: "Invalid credentials" });
      }

      // Verify password
      const isValid = await bcrypt.compare(password, adminCredential.password);
      if (!isValid) {
        return res.status(401).json({ error: "Invalid credentials" });
      }

      // Remove password from response
      const { password: _, ...adminWithoutPassword } = adminCredential;
      res.json(adminWithoutPassword);
    } catch (error) {
      console.error("Admin login error:", error);
      res.status(500).json({ error: "Failed to authenticate" });
    }
  });

  app.post("/api/admin/verify", async (req, res) => {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader) {
        return res.status(401).json({ error: "Authorization header required" });
      }

      const email = authHeader.replace('Bearer ', '');
      const adminCredential = await storage.getAdminCredentialByEmail(email);
      
      if (!adminCredential || !adminCredential.isActive) {
        return res.status(401).json({ error: "Invalid session" });
      }

      const { password: _, ...adminWithoutPassword } = adminCredential;
      res.json(adminWithoutPassword);
    } catch (error) {
      console.error("Admin verification error:", error);
      res.status(500).json({ error: "Verification failed" });
    }
  });

  // Email OTP routes
  app.post("/api/auth/send-email-otp", async (req, res) => {
    try {
      const validation = sendEmailOtpSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ error: "Invalid input", details: validation.error });
      }

      const { email } = validation.data;

      // Email service should already be configured from environment variables
      // If not configured, try to get from database
      if (!emailService.isConfigured()) {
        const emailConfig = await storage.getEmailConfig();
        if (!emailConfig) {
          return res.status(503).json({ error: "Email service not configured. Please contact administrator." });
        }
        emailService.setConfig(emailConfig);
      }

      // Generate OTP
      const otp = emailService.generateOTP();
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes from now

      // Save OTP to database
      await storage.createEmailOtp({
        email,
        otp,
        isUsed: false,
        expiresAt,
      });

      // Send email
      const success = await emailService.sendEmail({
        to: email,
        subject: "🎓 Your Email Verification Code - Apex Career Academy",
        html: emailService.generateOTPEmailHTML(otp, email),
      });

      if (!success) {
        return res.status(500).json({ error: "Failed to send email. Please try again." });
      }

      res.json({ 
        message: "Verification code sent successfully!", 
        email: email 
      });

    } catch (error) {
      console.error("Send email OTP error:", error);
      res.status(500).json({ error: "Failed to send verification code" });
    }
  });

  app.post("/api/auth/verify-email-otp", async (req, res) => {
    try {
      const validation = verifyEmailOtpSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ error: "Invalid input", details: validation.error });
      }

      const { email, otp } = validation.data;

      // Get OTP from database
      const emailOtp = await storage.getEmailOtp(email, otp);
      
      if (!emailOtp) {
        return res.status(400).json({ error: "Invalid or expired verification code" });
      }

      // Check if OTP is expired
      if (new Date() > emailOtp.expiresAt) {
        return res.status(400).json({ error: "Verification code has expired. Please request a new one." });
      }

      // Mark OTP as used
      await storage.markEmailOtpAsUsed(emailOtp.id);

      // Clean up expired OTPs (background task)
      storage.cleanupExpiredOtps().catch(err => 
        console.error("Failed to cleanup expired OTPs:", err)
      );

      res.json({ 
        message: "Email verified successfully!",
        email: email
      });

    } catch (error) {
      console.error("Verify email OTP error:", error);
      res.status(500).json({ error: "Failed to verify email" });
    }
  });

  // Admin profile update route
  app.put("/api/admin/profile", async (req, res) => {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader) {
        return res.status(401).json({ error: "Authorization header required" });
      }

      const email = authHeader.replace('Bearer ', '');
      const currentAdmin = await storage.getAdminCredentialByEmail(email);
      
      if (!currentAdmin || !currentAdmin.isActive) {
        return res.status(401).json({ error: "Invalid session" });
      }

      const validation = updateAdminCredentialSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ error: "Invalid input", details: validation.error });
      }

      const { currentPassword, newPassword, ...updates } = validation.data;

      // If currentPassword is provided, verify it
      if (currentPassword) {
        const isValid = await bcrypt.compare(currentPassword, currentAdmin.password);
        if (!isValid) {
          return res.status(401).json({ error: "Current password is incorrect" });
        }
      } else {
        // Current password is required for any changes
        return res.status(400).json({ error: "Current password is required" });
      }

      // Update admin credentials
      const updatedAdmin = await storage.updateAdminCredential(currentAdmin.email, {
        displayName: updates.displayName,
        email: updates.email,
        currentPassword,
        newPassword,
      });

      // Remove password from response
      const { password: _, ...adminWithoutPassword } = updatedAdmin;
      
      res.json({ 
        admin: adminWithoutPassword,
        message: "Profile updated successfully"
      });
    } catch (error) {
      console.error("Admin profile update error:", error);
      res.status(500).json({ error: "Failed to update profile" });
    }
  });

  // Books routes
  app.get("/api/books", async (req, res) => {
    try {
      const { class: classNum, subject } = req.query;
      let books;
      
      if (classNum && subject) {
        // Filter by both class and subject
        books = await storage.getBooksByClassAndSubject!(parseInt(classNum as string), subject as string);
      } else if (classNum) {
        // Filter by class only
        books = await storage.getBooksByClass(parseInt(classNum as string));
      } else if (subject) {
        // Filter by subject only
        books = await storage.getBooksBySubject(subject as string);
      } else {
        // No filters - get all books
        books = await storage.getBooks();
      }
      
      res.json(books);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch books" });
    }
  });

  app.get("/api/books/:id", async (req, res) => {
    try {
      const book = await storage.getBook(req.params.id);
      if (!book) {
        return res.status(404).json({ error: "Book not found" });
      }
      res.json(book);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch book" });
    }
  });

  // Chapters routes
  app.get("/api/books/:bookId/chapters", async (req, res) => {
    try {
      const chapters = await storage.getChaptersByBook(req.params.bookId);
      res.json(chapters);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch chapters" });
    }
  });

  // Questions routes
  app.get("/api/chapters/:chapterId/questions", async (req, res) => {
    try {
      const { type } = req.query;
      let questions;
      
      if (type) {
        questions = await storage.getQuestionsByType(req.params.chapterId, type as string);
      } else {
        questions = await storage.getQuestionsByChapter(req.params.chapterId);
      }
      
      res.json(questions);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch questions" });
    }
  });

  // Tests routes
  app.get("/api/tests", async (req, res) => {
    try {
      const { class: classNum } = req.query;
      let tests;
      
      if (classNum) {
        tests = await storage.getTestsByClass(parseInt(classNum as string));
      } else {
        tests = await storage.getTests();
      }
      
      res.json(tests);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch tests" });
    }
  });

  app.get("/api/tests/:id", async (req, res) => {
    try {
      const test = await storage.getTest(req.params.id);
      if (!test) {
        return res.status(404).json({ error: "Test not found" });
      }
      res.json(test);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch test" });
    }
  });

  // Test results routes
  app.get("/api/test-results", async (req, res) => {
    try {
      const results = await storage.getTestResults();
      res.json(results);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch test results" });
    }
  });

  app.post("/api/test-results", async (req, res) => {
    try {
      const result = await storage.createTestResult(req.body);
      res.status(201).json(result);
    } catch (error) {
      res.status(500).json({ error: "Failed to create test result" });
    }
  });

  // Quizzes routes
  app.get("/api/quizzes", async (req, res) => {
    try {
      const { subject } = req.query;
      let quizzes;
      
      if (subject) {
        quizzes = await storage.getQuizzesBySubject(subject as string);
      } else {
        quizzes = await storage.getQuizzes();
      }
      
      res.json(quizzes);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch quizzes" });
    }
  });

  app.get("/api/quizzes/:id", async (req, res) => {
    try {
      const quiz = await storage.getQuiz(req.params.id);
      if (!quiz) {
        return res.status(404).json({ error: "Quiz not found" });
      }
      res.json(quiz);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch quiz" });
    }
  });

  // Check quiz attempts for a student
  app.get("/api/quizzes/:quizId/attempts/:studentName", async (req, res) => {
    try {
      const { quizId, studentName } = req.params;
      
      // Get existing attempts for this student and quiz
      const attempts = await storage.getQuizResultsByStudentAndQuiz(quizId, studentName);
      
      res.json({
        attempts: attempts.length,
        latestAttempt: attempts[0] || null
      });
    } catch (error) {
      console.error("Failed to get quiz attempts:", error);
      res.status(500).json({ error: "Failed to get quiz attempts" });
    }
  });

  // Grammar routes
  app.get("/api/grammar-topics", async (req, res) => {
    try {
      const topics = await storage.getGrammarTopics();
      res.json(topics);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch grammar topics" });
    }
  });

  app.get("/api/grammar-topics/:id", async (req, res) => {
    try {
      const topic = await storage.getGrammarTopic(req.params.id);
      if (!topic) {
        return res.status(404).json({ error: "Grammar topic not found" });
      }
      res.json(topic);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch grammar topic" });
    }
  });

  // Admin middleware to protect admin routes
  const requireAdmin = async (req: any, res: any, next: any) => {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader) {
        return res.status(401).json({ error: "Authorization header required" });
      }

      // Expected format: "Bearer admin_email"
      const email = authHeader.replace('Bearer ', '');
      const adminCredential = await storage.getAdminCredentialByEmail(email);
      
      if (!adminCredential || !adminCredential.isActive) {
        return res.status(401).json({ error: "Invalid admin session" });
      }

      (req as any).admin = adminCredential;
      next();
    } catch (error) {
      console.error("Admin auth error:", error);
      return res.status(500).json({ error: "Authentication failed" });
    }
  };

  // Admin routes for managing content
  // Books admin routes
  app.put("/api/admin/books/:id", requireAdmin, async (req, res) => {
    try {
      if (!storage.updateBook) {
        return res.status(501).json({ error: "Update not supported" });
      }
      const validation = insertBookSchema.partial().safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ error: validation.error });
      }
      const book = await storage.updateBook(req.params.id, validation.data);
      res.json(book);
    } catch (error) {
      res.status(500).json({ error: "Failed to update book" });
    }
  });

  app.delete("/api/admin/books/:id", requireAdmin, async (req, res) => {
    try {
      if (!storage.deleteBook) {
        return res.status(501).json({ error: "Delete not supported" });
      }
      await storage.deleteBook(req.params.id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete book" });
    }
  });

  app.post("/api/admin/books", requireAdmin, async (req, res) => {
    try {
      const validation = insertBookSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ error: validation.error });
      }
      const book = await storage.createBook(validation.data);
      res.status(201).json(book);
    } catch (error) {
      res.status(500).json({ error: "Failed to create book" });
    }
  });

  // Chapters admin routes
  app.post("/api/admin/chapters", requireAdmin, async (req, res) => {
    try {
      const validation = insertChapterSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ error: validation.error });
      }
      const chapter = await storage.createChapter(validation.data);
      res.status(201).json(chapter);
    } catch (error) {
      res.status(500).json({ error: "Failed to create chapter" });
    }
  });

  app.put("/api/admin/chapters/:id", requireAdmin, async (req, res) => {
    try {
      if (!storage.updateChapter) {
        return res.status(501).json({ error: "Update not supported" });
      }
      const validation = insertChapterSchema.partial().safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ error: validation.error });
      }
      const chapter = await storage.updateChapter(req.params.id, validation.data);
      res.json(chapter);
    } catch (error) {
      res.status(500).json({ error: "Failed to update chapter" });
    }
  });

  app.delete("/api/admin/chapters/:id", requireAdmin, async (req, res) => {
    try {
      if (!storage.deleteChapter) {
        return res.status(501).json({ error: "Delete not supported" });
      }
      await storage.deleteChapter(req.params.id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete chapter" });
    }
  });

  // Questions admin routes
  app.post("/api/admin/questions", requireAdmin, async (req, res) => {
    try {
      const validation = insertQuestionSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ error: validation.error });
      }
      const question = await storage.createQuestion(validation.data);
      res.status(201).json(question);
    } catch (error) {
      res.status(500).json({ error: "Failed to create question" });
    }
  });

  app.put("/api/admin/questions/:id", requireAdmin, async (req, res) => {
    try {
      if (!storage.updateQuestion) {
        return res.status(501).json({ error: "Update not supported" });
      }
      const validation = insertQuestionSchema.partial().safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ error: validation.error });
      }
      const question = await storage.updateQuestion(req.params.id, validation.data);
      res.json(question);
    } catch (error) {
      res.status(500).json({ error: "Failed to update question" });
    }
  });

  app.delete("/api/admin/questions/:id", requireAdmin, async (req, res) => {
    try {
      if (!storage.deleteQuestion) {
        return res.status(501).json({ error: "Delete not supported" });
      }
      await storage.deleteQuestion(req.params.id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete question" });
    }
  });

  // Tests admin routes
  app.post("/api/admin/tests", requireAdmin, async (req, res) => {
    try {
      const validation = insertTestSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ error: validation.error });
      }
      const test = await storage.createTest(validation.data);
      res.status(201).json(test);
    } catch (error) {
      res.status(500).json({ error: "Failed to create test" });
    }
  });

  app.put("/api/admin/tests/:id", requireAdmin, async (req, res) => {
    try {
      if (!storage.updateTest) {
        return res.status(501).json({ error: "Update not supported" });
      }
      const validation = insertTestSchema.partial().safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ error: validation.error });
      }
      const test = await storage.updateTest(req.params.id, validation.data);
      res.json(test);
    } catch (error) {
      res.status(500).json({ error: "Failed to update test" });
    }
  });

  app.delete("/api/admin/tests/:id", requireAdmin, async (req, res) => {
    try {
      if (!storage.deleteTest) {
        return res.status(501).json({ error: "Delete not supported" });
      }
      await storage.deleteTest(req.params.id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete test" });
    }
  });

  // Quizzes admin routes
  app.put("/api/admin/quizzes/:id", requireAdmin, async (req, res) => {
    try {
      if (!storage.updateQuiz) {
        return res.status(501).json({ error: "Update not supported" });
      }
      const validation = insertQuizSchema.partial().safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ error: validation.error });
      }
      const quiz = await storage.updateQuiz(req.params.id, validation.data);
      res.json(quiz);
    } catch (error) {
      res.status(500).json({ error: "Failed to update quiz" });
    }
  });

  app.delete("/api/admin/quizzes/:id", requireAdmin, async (req, res) => {
    try {
      if (!storage.deleteQuiz) {
        return res.status(501).json({ error: "Delete not supported" });
      }
      await storage.deleteQuiz(req.params.id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete quiz" });
    }
  });

  // Grammar topics admin routes
  app.post("/api/admin/grammar-topics", requireAdmin, async (req, res) => {
    try {
      const validation = insertGrammarTopicSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ error: validation.error });
      }
      const topic = await storage.createGrammarTopic(validation.data);
      res.status(201).json(topic);
    } catch (error) {
      res.status(500).json({ error: "Failed to create grammar topic" });
    }
  });

  app.put("/api/admin/grammar-topics/:id", requireAdmin, async (req, res) => {
    try {
      if (!storage.updateGrammarTopic) {
        return res.status(501).json({ error: "Update not supported" });
      }
      const validation = insertGrammarTopicSchema.partial().safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ error: validation.error });
      }
      const topic = await storage.updateGrammarTopic(req.params.id, validation.data);
      res.json(topic);
    } catch (error) {
      res.status(500).json({ error: "Failed to update grammar topic" });
    }
  });

  app.delete("/api/admin/grammar-topics/:id", requireAdmin, async (req, res) => {
    try {
      if (!storage.deleteGrammarTopic) {
        return res.status(501).json({ error: "Delete not supported" });
      }
      await storage.deleteGrammarTopic(req.params.id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete grammar topic" });
    }
  });

  // Handwritten Notes routes
  app.get("/api/handwritten-notes", async (req, res) => {
    try {
      const { class: classNum, subject } = req.query;
      let notes;
      
      if (classNum && subject) {
        // Filter by both class and subject
        notes = await storage.getHandwrittenNotesByClassAndSubject!(parseInt(classNum as string), subject as string);
      } else if (classNum) {
        // Filter by class only
        notes = await storage.getHandwrittenNotesByClass(parseInt(classNum as string));
      } else if (subject) {
        // Filter by subject only
        notes = await storage.getHandwrittenNotesBySubject(subject as string);
      } else {
        // No filters - get all notes
        notes = await storage.getHandwrittenNotes();
      }
      
      res.json(notes);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch handwritten notes" });
    }
  });

  app.get("/api/handwritten-notes/:id", async (req, res) => {
    try {
      const note = await storage.getHandwrittenNote(req.params.id);
      if (!note) {
        return res.status(404).json({ error: "Handwritten note not found" });
      }
      res.json(note);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch handwritten note" });
    }
  });

  // Test Questions routes
  app.get("/api/tests/:testId/questions", async (req, res) => {
    try {
      const questions = await storage.getTestQuestions(req.params.testId);
      res.json(questions);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch test questions" });
    }
  });

  app.post("/api/tests/:testId/questions", requireAdmin, async (req, res) => {
    try {
      const validatedData = insertTestQuestionSchema.parse({
        ...req.body,
        testId: req.params.testId,
      });
      const question = await storage.createTestQuestion(validatedData);
      res.status(201).json(question);
    } catch (error) {
      res.status(500).json({ error: "Failed to create test question" });
    }
  });

  // Test submission with enhanced analytics
  app.post("/api/tests/:testId/submit", async (req, res) => {
    try {
      const { answers, timeTaken, userId } = req.body;
      const testId = req.params.testId;
      
      // Get test details
      const test = await storage.getTest(testId);
      if (!test) {
        return res.status(404).json({ error: "Test not found" });
      }
      
      // Get test questions
      const questions = await storage.getTestQuestions(testId);
      if (questions.length === 0) {
        return res.status(404).json({ error: "Test questions not found" });
      }
      
      // Helper function to normalize answers for case-insensitive comparison
      const normalizeAnswer = (answer: string): string => {
        if (!answer) return '';
        return answer
          .toLowerCase()
          .trim()
          .replace(/[.,;:!?'"]/g, '') // Remove common punctuation
          .replace(/\s+/g, ' '); // Normalize multiple spaces to single space
      };

      // Calculate detailed analytics
      let correctAnswers = 0;
      let totalMarks = 0;
      let scoredMarks = 0;
      const weakAreas: string[] = [];
      const subjectAnalysis: { [key: string]: { correct: number; total: number } } = {};
      
      questions.forEach(question => {
        const userAnswer = answers[question.id];
        const marks = question.marks || 1;
        totalMarks += marks;
        
        // Handle different question types and answer formats
        let isCorrect = false;
        if (question.type === 'mcq' && question.options) {
          // For MCQ, convert letter answer to actual option value
          const optionIndex = ['A', 'B', 'C', 'D'].indexOf(question.correctAnswer);
          const options = question.options as string[];
          const correctOptionValue = optionIndex >= 0 ? options[optionIndex] : question.correctAnswer;
          // Case-insensitive comparison for MCQ
          isCorrect = normalizeAnswer(userAnswer || '') === normalizeAnswer(correctOptionValue || '');
        } else {
          // For other question types, case-insensitive comparison
          isCorrect = normalizeAnswer(userAnswer || '') === normalizeAnswer(question.correctAnswer || '');
        }
        
        if (isCorrect) {
          correctAnswers++;
          scoredMarks += marks;
        } else {
          // Track weak areas based on question type or subject
          const area = question.type || 'general';
          if (!weakAreas.includes(area)) {
            weakAreas.push(area);
          }
        }
        
        // Subject-wise analysis
        const subject = test.subject;
        if (!subjectAnalysis[subject]) {
          subjectAnalysis[subject] = { correct: 0, total: 0 };
        }
        subjectAnalysis[subject].total++;
        if (isCorrect) {
          subjectAnalysis[subject].correct++;
        }
      });
      
      const incorrectAnswers = questions.length - correctAnswers;
      const unansweredQuestions = questions.filter(q => !answers[q.id]).length;
      const percentage = Math.round((scoredMarks / totalMarks) * 100);
      const accuracy = Math.round((correctAnswers / (questions.length - unansweredQuestions)) * 100) || 0;
      const isPassed = percentage >= (test.passingPercentage || 40);
      
      // Apply negative marking if enabled
      let finalScore = scoredMarks;
      if (test.negativeMarking) {
        const negativeMarks = incorrectAnswers * (totalMarks / questions.length) * ((test.negativeMarkingRatio || 25) / 100);
        finalScore = Math.max(0, scoredMarks - negativeMarks);
      }
      
      // Save test result with analytics
      const testResult = await storage.createTestResult({
        testId,
        userId: userId || null,
        score: Math.round(finalScore),
        totalQuestions: questions.length,
        correctAnswers,
        incorrectAnswers,
        unansweredQuestions,
        percentage: Math.round((finalScore / totalMarks) * 100),
        timeTaken: Math.round(timeTaken || test.duration),
        answers,
        weakAreas,
        accuracy,
        isPassed,
        attemptNumber: 1, // TODO: Calculate actual attempt number
      });
      
      // Return comprehensive analytics
      res.json({
        result: testResult,
        analytics: {
          totalMarks,
          scoredMarks: finalScore,
          percentage: testResult.percentage,
          accuracy,
          timeTaken: testResult.timeTaken,
          subjectAnalysis,
          weakAreas,
          negativeMarkingApplied: test.negativeMarking,
          isPassed,
          passingPercentage: test.passingPercentage
        }
      });
    } catch (error) {
      console.error("Test submission error:", error);
      res.status(500).json({ error: "Failed to submit test" });
    }
  });

  // Quiz attempt tracking
  app.get("/api/quizzes/:quizId/attempts", async (req, res) => {
    try {
      const { userId } = req.query;
      const quizId = req.params.quizId;
      
      let results;
      if (userId) {
        // Get user-specific attempts (when user auth is implemented)
        results = await storage.getQuizResultsByQuiz(quizId);
        results = results.filter(r => r.userId === userId);
      } else {
        // Get all attempts for this quiz
        results = await storage.getQuizResultsByQuiz(quizId);
      }
      
      res.json({
        attempts: results.length,
        results: results.sort((a, b) => {
          const dateA = a.completedAt ? new Date(a.completedAt).getTime() : 0;
          const dateB = b.completedAt ? new Date(b.completedAt).getTime() : 0;
          return dateB - dateA;
        })
      });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch quiz attempts" });
    }
  });

  // Admin route to create quizzes
  app.post("/api/admin/quizzes", requireAdmin, async (req, res) => {
    try {
      const validation = insertQuizSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ error: validation.error });
      }
      const quiz = await storage.createQuiz(validation.data);
      res.status(201).json(quiz);
    } catch (error) {
      res.status(500).json({ error: "Failed to create quiz" });
    }
  });

  // Handwritten Notes admin routes
  app.post("/api/admin/handwritten-notes", requireAdmin, async (req, res) => {
    try {
      const validation = insertHandwrittenNoteSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ error: validation.error });
      }
      const note = await storage.createHandwrittenNote(validation.data);
      res.status(201).json(note);
    } catch (error) {
      res.status(500).json({ error: "Failed to create handwritten note" });
    }
  });

  app.put("/api/admin/handwritten-notes/:id", requireAdmin, async (req, res) => {
    try {
      if (!storage.updateHandwrittenNote) {
        return res.status(501).json({ error: "Update not supported" });
      }
      const validation = insertHandwrittenNoteSchema.partial().safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ error: validation.error });
      }
      const note = await storage.updateHandwrittenNote(req.params.id, validation.data);
      res.json(note);
    } catch (error) {
      res.status(500).json({ error: "Failed to update handwritten note" });
    }
  });

  app.delete("/api/admin/handwritten-notes/:id", requireAdmin, async (req, res) => {
    try {
      if (!storage.deleteHandwrittenNote) {
        return res.status(501).json({ error: "Delete not supported" });
      }
      await storage.deleteHandwrittenNote(req.params.id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete handwritten note" });
    }
  });

  // Admin User routes
  app.get("/api/admin/users", requireAdmin, async (req, res) => {
    try {
      const users = await storage.getAllUsers();
      // Remove passwords from response for security
      const usersWithoutPasswords = users.map(user => {
        const { password, ...userWithoutPassword } = user;
        return userWithoutPassword;
      });
      res.json(usersWithoutPasswords);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch users" });
    }
  });

  app.delete("/api/admin/users/:id", requireAdmin, async (req, res) => {
    try {
      await storage.deleteUser(req.params.id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete user" });
    }
  });

  // Admin account management routes
  app.put("/api/admin/profile", requireAdmin, async (req, res) => {
    try {
      const validation = updateAdminCredentialSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ error: "Invalid input", details: validation.error });
      }

      const { displayName, email, currentPassword, newPassword } = validation.data;
      const currentAdmin = (req as any).admin;

      // Verify current password
      const isCurrentPasswordValid = await bcrypt.compare(currentPassword, currentAdmin.password);
      if (!isCurrentPasswordValid) {
        return res.status(401).json({ error: "Current password is incorrect" });
      }

      // Update admin credentials  
      const updatedAdmin = await storage.updateAdminCredential(currentAdmin.email, {
        displayName,
        email, 
        newPassword,
        currentPassword
      });
      
      // Remove password from response
      const { password: _, ...adminWithoutPassword } = updatedAdmin;
      res.json({ 
        admin: adminWithoutPassword, 
        message: "Account updated successfully" 
      });
    } catch (error) {
      console.error("Admin profile update error:", error);
      res.status(500).json({ error: "Failed to update profile" });
    }
  });

  // Gmail Configuration routes (Admin only)
  app.get("/api/admin/email-config", requireAdmin, async (req, res) => {
    try {
      const emailConfig = await storage.getEmailConfig();
      if (!emailConfig) {
        return res.json({ configured: false, message: "Email configuration not found" });
      }
      
      // Don't return the actual app password for security
      const { appPassword, ...safeConfig } = emailConfig;
      res.json({ ...safeConfig, configured: true, hasAppPassword: !!appPassword });
    } catch (error) {
      console.error("Get email config error:", error);
      res.status(500).json({ error: "Failed to get email configuration" });
    }
  });

  app.post("/api/admin/email-config", requireAdmin, async (req, res) => {
    try {
      const validation = insertEmailConfigSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ error: "Invalid input", details: validation.error });
      }

      const emailConfig = await storage.createEmailConfig(validation.data);
      
      // Configure the email service immediately
      emailService.setConfig(emailConfig);
      
      // Don't return the actual app password for security
      const { appPassword, ...safeConfig } = emailConfig;
      res.status(201).json({ 
        ...safeConfig, 
        hasAppPassword: !!appPassword,
        message: "Gmail configuration saved successfully!" 
      });
    } catch (error) {
      console.error("Create email config error:", error);
      res.status(500).json({ error: "Failed to save email configuration" });
    }
  });

  app.put("/api/admin/email-config", requireAdmin, async (req, res) => {
    try {
      const validation = insertEmailConfigSchema.safeParse(req.body);
      if (!validation.success) {
        return res.status(400).json({ error: "Invalid input", details: validation.error });
      }

      const emailConfig = await storage.updateEmailConfig(validation.data);
      
      // Configure the email service immediately
      emailService.setConfig(emailConfig);
      
      // Don't return the actual app password for security
      const { appPassword, ...safeConfig } = emailConfig;
      res.json({ 
        ...safeConfig, 
        hasAppPassword: !!appPassword,
        message: "Gmail configuration updated successfully!" 
      });
    } catch (error) {
      console.error("Update email config error:", error);
      res.status(500).json({ error: "Failed to update email configuration" });
    }
  });

  // Quiz Questions routes
  app.get("/api/quizzes/:quizId/questions", async (req, res) => {
    try {
      const questions = await storage.getQuizQuestions(req.params.quizId);
      res.json(questions);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch quiz questions" });
    }
  });

  app.post("/api/quizzes/:quizId/questions", async (req, res) => {
    try {
      const validatedData = insertQuizQuestionSchema.parse({
        ...req.body,
        quizId: req.params.quizId,
      });
      const question = await storage.createQuizQuestion(validatedData);
      res.status(201).json(question);
    } catch (error) {
      res.status(500).json({ error: "Failed to create quiz question" });
    }
  });

  // Test Questions routes
  app.get("/api/tests/:testId/questions", async (req, res) => {
    try {
      const questions = await storage.getTestQuestions(req.params.testId);
      res.json(questions);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch test questions" });
    }
  });

  app.post("/api/tests/:testId/questions", async (req, res) => {
    try {
      const validatedData = insertTestQuestionSchema.parse({
        ...req.body,
        testId: req.params.testId,
      });
      const question = await storage.createTestQuestion(validatedData);
      res.status(201).json(question);
    } catch (error) {
      console.error("Test question creation error:", error);
      res.status(500).json({ error: "Failed to create test question", details: (error as Error).message });
    }
  });

  app.put("/api/tests/:testId/questions/:questionId", requireAdmin, async (req, res) => {
    try {
      const validatedData = insertTestQuestionSchema.partial().parse(req.body);
      const question = await storage.updateTestQuestion!(req.params.questionId, validatedData);
      res.json(question);
    } catch (error) {
      res.status(500).json({ error: "Failed to update test question" });
    }
  });

  app.delete("/api/tests/:testId/questions/:questionId", requireAdmin, async (req, res) => {
    try {
      await storage.deleteTestQuestion!(req.params.questionId);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete test question" });
    }
  });

  // Quiz Taking API - Submit quiz answers and get instant results
  app.post("/api/quizzes/:quizId/submit", async (req, res) => {
    try {
      const { answers, timeTaken, studentName, pointsEarned, streakCount } = req.body;
      const quizId = req.params.quizId;
      
      // Get quiz details
      const quiz = await storage.getQuiz(quizId);
      if (!quiz) {
        return res.status(404).json({ error: "Quiz not found" });
      }
      
      // Get quiz questions to calculate score
      const questions = await storage.getQuizQuestions(quizId);
      if (questions.length === 0) {
        return res.status(404).json({ error: "Quiz questions not found" });
      }
      
      // Helper function to normalize answers for case-insensitive comparison
      const normalizeAnswer = (answer: string): string => {
        if (!answer) return '';
        return answer
          .toLowerCase()
          .trim()
          .replace(/[.,;:!?'"]/g, '') // Remove common punctuation
          .replace(/\s+/g, ' '); // Normalize multiple spaces to single space
      };

      // Calculate score and detailed results
      let correctAnswers = 0;
      const detailedAnswers: any[] = [];
      
      questions.forEach(question => {
        const userAnswer = answers[question.id];
        
        // Handle different question types and answer formats
        let isCorrect = false;
        let actualCorrectAnswer = question.correctAnswer;
        
        if (question.type === 'mcq' && question.options) {
          // For MCQ, convert letter answer to actual option value
          const optionIndex = ['A', 'B', 'C', 'D'].indexOf(question.correctAnswer);
          const options = question.options as string[];
          actualCorrectAnswer = optionIndex >= 0 ? options[optionIndex] : question.correctAnswer;
          // Case-insensitive comparison for MCQ
          isCorrect = normalizeAnswer(userAnswer || '') === normalizeAnswer(actualCorrectAnswer || '');
        } else {
          // For other question types, case-insensitive comparison
          isCorrect = normalizeAnswer(userAnswer || '') === normalizeAnswer(question.correctAnswer || '');
        }
        
        if (isCorrect) {
          correctAnswers++;
        }
        
        detailedAnswers.push({
          questionId: question.id,
          question: question.question,
          userAnswer: userAnswer || null,
          correctAnswer: actualCorrectAnswer,
          isCorrect,
          explanation: question.explanation,
          marks: question.marks || 1,
        });
      });
      
      const incorrectAnswers = questions.length - correctAnswers;
      const percentage = Math.round((correctAnswers / questions.length) * 100);
      const grade = percentage >= 90 ? "A+" : percentage >= 80 ? "A" : percentage >= 70 ? "B+" : percentage >= 60 ? "B" : percentage >= 50 ? "C" : "F";
      const isPassed = percentage >= (quiz.passingScore || 60);
      
      // Calculate badges earned
      const badgesEarned: string[] = [];
      if (quiz.enableBadges) {
        if (percentage === 100) badgesEarned.push("Perfect Score");
        if (percentage >= 90) badgesEarned.push("Excellence");
        if (streakCount && streakCount >= 5) badgesEarned.push("Streak Master");
        if (isPassed) badgesEarned.push("Quiz Master");
      }
      
      // Save result
      const quizResult = await storage.createQuizResult({
        quizId,
        userId: null,
        studentName: studentName || "Anonymous",
        score: correctAnswers,
        totalQuestions: questions.length,
        correctAnswers,
        incorrectAnswers,
        percentage,
        timeTaken: timeTaken || 0,
        answers: answers,
        detailedAnswers,
        pointsEarned: pointsEarned || correctAnswers * (quiz.pointsPerQuestion || 10),
        streakCount: streakCount || 0,
        badgesEarned,
        grade,
        isPassed,
      });
      
      // Return comprehensive results
      res.json({
        result: quizResult,
        detailedResults: detailedAnswers,
        summary: {
          totalQuestions: questions.length,
          correctAnswers,
          percentage,
          grade,
          isPassed,
          pointsEarned: quizResult.pointsEarned,
          badgesEarned,
          streakCount: quizResult.streakCount
        }
      });
    } catch (error) {
      console.error("Quiz submission error:", error);
      res.status(500).json({ error: "Failed to submit quiz" });
    }
  });

  // Quiz Results routes
  app.get("/api/quiz-results", async (req, res) => {
    try {
      const { quizId } = req.query;
      let results;
      
      if (quizId) {
        results = await storage.getQuizResultsByQuiz(quizId as string);
      } else {
        results = await storage.getQuizResults();
      }
      
      res.json(results);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch quiz results" });
    }
  });

  // Admin Quiz Management routes
  app.post("/api/admin/quizzes", requireAdmin, async (req, res) => {
    try {
      const validatedData = insertQuizSchema.parse(req.body);
      const quiz = await storage.createQuiz(validatedData);
      res.status(201).json(quiz);
    } catch (error) {
      res.status(500).json({ error: "Failed to create quiz" });
    }
  });

  app.put("/api/admin/quizzes/:id", requireAdmin, async (req, res) => {
    try {
      const validatedData = insertQuizSchema.partial().parse(req.body);
      const quiz = await storage.updateQuiz!(req.params.id, validatedData);
      res.json(quiz);
    } catch (error) {
      res.status(500).json({ error: "Failed to update quiz" });
    }
  });

  app.delete("/api/admin/quizzes/:id", requireAdmin, async (req, res) => {
    try {
      await storage.deleteQuiz!(req.params.id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete quiz" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
