import { db } from "./db";
import { books, chapters, questions, tests, quizzes, grammarTopics, handwrittenNotes } from "@shared/schema";

export async function seedDatabase() {
  try {
    console.log("Starting database seeding...");
    
    // Sample books data
    const sampleBooks = [
      {
        title: "Mathematics Class 10",
        subject: "Mathematics",
        class: 10,
        chapters: 15,
        pdfUrl: "/pdfs/math-class-10.pdf",
      },
      {
        title: "Science Class 10", 
        subject: "Science",
        class: 10,
        chapters: 16,
        pdfUrl: "/pdfs/science-class-10.pdf",
      },
      {
        title: "Social Science Class 10",
        subject: "Social Science", 
        class: 10,
        chapters: 22,
        pdfUrl: "/pdfs/social-science-class-10.pdf",
      },
      {
        title: "English Class 10",
        subject: "English",
        class: 10,
        chapters: 10,
        pdfUrl: "/pdfs/english-class-10.pdf",
      },
      {
        title: "Hindi Class 10",
        subject: "Hindi",
        class: 10,
        chapters: 12,
        pdfUrl: "/pdfs/hindi-class-10.pdf",
      },
      {
        title: "Mathematics Class 9",
        subject: "Mathematics",
        class: 9,
        chapters: 14,
        pdfUrl: "/pdfs/math-class-9.pdf",
      },
      {
        title: "Science Class 9",
        subject: "Science", 
        class: 9,
        chapters: 15,
        pdfUrl: "/pdfs/science-class-9.pdf",
      },
    ];

    const insertedBooks = await db.insert(books).values(sampleBooks).returning();
    console.log(`Inserted ${insertedBooks.length} books`);

    // Sample chapters for the first book (Math Class 10)
    const mathBookId = insertedBooks.find(b => b.title === "Mathematics Class 10")?.id;
    if (mathBookId) {
      const sampleChapters = [
        {
          bookId: mathBookId,
          title: "Real Numbers",
          chapterNumber: 1,
          content: "Introduction to real numbers and their properties",
        },
        {
          bookId: mathBookId,
          title: "Polynomials",
          chapterNumber: 2,
          content: "Understanding polynomials and their operations",
        },
        {
          bookId: mathBookId,
          title: "Pair of Linear Equations in Two Variables",
          chapterNumber: 3,
          content: "Solving linear equations in two variables",
        },
        {
          bookId: mathBookId,
          title: "Quadratic Equations",
          chapterNumber: 4,
          content: "Methods to solve quadratic equations",
        },
        {
          bookId: mathBookId,
          title: "Arithmetic Progressions",
          chapterNumber: 5,
          content: "Understanding sequences and arithmetic progressions",
        },
      ];

      const insertedChapters = await db.insert(chapters).values(sampleChapters).returning();
      console.log(`Inserted ${insertedChapters.length} chapters`);

      // Sample questions for the first chapter
      const firstChapterId = insertedChapters[0]?.id;
      if (firstChapterId) {
        const sampleQuestions = [
          {
            chapterId: firstChapterId,
            type: "short",
            question: "Define real numbers and give examples.",
            answer: "Real numbers are numbers that can be expressed on the number line, including rational and irrational numbers. Examples: 2, -3, 1/2, √2, π",
            options: null,
            marks: 2,
          },
          {
            chapterId: firstChapterId,
            type: "mcq",
            question: "Which of the following is an irrational number?",
            answer: "√2",
            options: ["1/2", "√4", "√2", "0.5"],
            marks: 1,
          },
          {
            chapterId: firstChapterId,
            type: "long",
            question: "Prove that √2 is an irrational number.",
            answer: "Assume √2 is rational. Then √2 = p/q where p, q are integers with no common factors. Squaring both sides: 2 = p²/q², so 2q² = p². This means p² is even, so p is even. Let p = 2k. Then 2q² = 4k², so q² = 2k², making q even too. This contradicts our assumption that p and q have no common factors.",
            options: null,
            marks: 5,
          },
        ];

        const insertedQuestions = await db.insert(questions).values(sampleQuestions).returning();
        console.log(`Inserted ${insertedQuestions.length} questions`);
      }
    }

    // Sample tests
    const sampleTests = [
      {
        title: "Mathematics Mock Test 1",
        subject: "Mathematics",
        class: 10,
        duration: 180,
        totalQuestions: 100,
        instructions: "Read all questions carefully. Use proper formulas and show your work.",
      },
      {
        title: "Science Mock Test 1",
        subject: "Science",
        class: 10,
        duration: 180,
        totalQuestions: 100,
        instructions: "Attempt all questions. Draw diagrams wherever necessary.",
      },
      {
        title: "Mathematics Practice Test",
        subject: "Mathematics", 
        class: 9,
        duration: 120,
        totalQuestions: 50,
        instructions: "Basic concepts test. Show your calculations clearly.",
      },
    ];

    const insertedTests = await db.insert(tests).values(sampleTests).returning();
    console.log(`Inserted ${insertedTests.length} tests`);

    // Sample quizzes
    const sampleQuizzes = [
      {
        title: "Basic Mathematics Quiz",
        description: "Test your fundamental math concepts",
        subject: "Mathematics",
        difficulty: "easy",
        duration: 5,
        questionCount: 10,
      },
      {
        title: "Science Facts Quiz",
        description: "Explore interesting science concepts",
        subject: "Science",
        difficulty: "medium",
        duration: 8,
        questionCount: 15,
      },
      {
        title: "English Grammar Quiz",
        description: "Test your grammar knowledge",
        subject: "English",
        difficulty: "easy",
        duration: 10,
        questionCount: 20,
      },
      {
        title: "Advanced Mathematics Quiz",
        description: "Challenge yourself with complex problems",
        subject: "Mathematics", 
        difficulty: "hard",
        duration: 15,
        questionCount: 25,
      },
    ];

    const insertedQuizzes = await db.insert(quizzes).values(sampleQuizzes).returning();
    console.log(`Inserted ${insertedQuizzes.length} quizzes`);

    // Sample grammar topics
    const sampleGrammarTopics = [
      {
        title: "Parts of Speech",
        description: "Learn about the eight parts of speech in English",
        content: "The eight parts of speech are: noun, pronoun, verb, adjective, adverb, preposition, conjunction, and interjection.",
        exercises: [
          {
            question: "Identify the noun in this sentence: 'The cat runs quickly.'",
            answer: "cat",
          },
          {
            question: "What is the verb in: 'She sings beautifully'?",
            answer: "sings",
          },
        ],
      },
      {
        title: "Tenses",
        description: "Understanding past, present, and future tenses",
        content: "Tenses indicate the time of action. There are three main tenses: present, past, and future, each with four aspects: simple, continuous, perfect, and perfect continuous.",
        exercises: [
          {
            question: "Convert to past tense: 'I eat breakfast'",
            answer: "I ate breakfast",
          },
        ],
      },
      {
        title: "Active & Passive Voice",
        description: "Learn to convert between active and passive voice",
        content: "Active voice: Subject performs the action. Passive voice: Subject receives the action. Example: Active - 'John wrote the letter.' Passive - 'The letter was written by John.'",
        exercises: [
          {
            question: "Convert to passive: 'The teacher explains the lesson'",
            answer: "The lesson is explained by the teacher",
          },
        ],
      },
    ];

    const insertedGrammarTopics = await db.insert(grammarTopics).values(sampleGrammarTopics).returning();
    console.log(`Inserted ${insertedGrammarTopics.length} grammar topics`);

    // Sample handwritten notes
    const sampleHandwrittenNotes = [
      {
        title: "Algebra Basics - Handwritten Notes",
        subject: "Mathematics",
        class: 9,
        description: "Clear handwritten notes on basic algebraic concepts and formulas",
        fileUrl: "/notes/algebra-basics.jpg",
        thumbnailUrl: "/notes/thumbs/algebra-basics-thumb.jpg",
        fileSize: 2048000, // 2MB
        uploadedBy: null,
      },
      {
        title: "Physics Laws - Summary Notes",
        subject: "Science",
        class: 10,
        description: "Handwritten summary of important physics laws and principles",
        fileUrl: "/notes/physics-laws.jpg",
        thumbnailUrl: "/notes/thumbs/physics-laws-thumb.jpg",
        fileSize: 1536000, // 1.5MB
        uploadedBy: null,
      },
      {
        title: "Grammar Rules - Quick Reference",
        subject: "English",
        class: 8,
        description: "Essential grammar rules with examples",
        fileUrl: "/notes/grammar-rules.jpg", 
        thumbnailUrl: "/notes/thumbs/grammar-rules-thumb.jpg",
        fileSize: 1024000, // 1MB
        uploadedBy: null,
      },
      {
        title: "History Timeline - Medieval India",
        subject: "Social Science",
        class: 10,
        description: "Timeline of important events in medieval Indian history",
        fileUrl: "/notes/history-timeline.jpg",
        thumbnailUrl: "/notes/thumbs/history-timeline-thumb.jpg",
        fileSize: 1800000, // 1.8MB
        uploadedBy: null,
      },
    ];

    const insertedHandwrittenNotes = await db.insert(handwrittenNotes).values(sampleHandwrittenNotes).returning();
    console.log(`Inserted ${insertedHandwrittenNotes.length} handwritten notes`);

    console.log("Database seeding completed successfully!");
    
    return {
      books: insertedBooks.length,
      tests: insertedTests.length,
      quizzes: insertedQuizzes.length,
      grammarTopics: insertedGrammarTopics.length,
      handwrittenNotes: insertedHandwrittenNotes.length,
    };
  } catch (error) {
    console.error("Error seeding database:", error);
    throw error;
  }
}
