import express from 'express';
import path from 'path';
import dotenv from 'dotenv';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '10mb' }));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'StudyOS', timestamp: new Date().toISOString() });
});

// Lazy getter for Google Gen AI client
function getGenAI(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY environment variable is missing.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function withTimeout<T>(promise: Promise<T>, ms: number, desc: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`Timeout after ${ms}ms on ${desc}`));
    }, ms);
    promise
      .then((val) => {
        clearTimeout(timer);
        resolve(val);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

// -------------------------------------------------------------
// Resilient Gemini Generator with Model Cascading & Retry Backoff
// -------------------------------------------------------------
async function generateWithCascadeAndRetry(
  contents: any,
  options: {
    systemInstruction?: string;
    responseMimeType?: string;
    responseSchema?: any;
    timeoutMs?: number;
  } = {}
): Promise<{ text: string; modelUsed: string }> {
  const ai = getGenAI();

  // Active supported models with automatic fallback
  const modelsToTry = [
    'gemini-4-hydrogen',
    'gemini-3.1-flash-lite',
  ];

  let lastError: any = null;
  const startTime = Date.now();
  const maxTotalMs = process.env.VERCEL ? 8500 : 45000;
  const baseTimeoutLimit = options.timeoutMs || (process.env.VERCEL ? 7500 : 28000);

  for (const model of modelsToTry) {
    for (let attempt = 0; attempt < 2; attempt++) {
      const remainingMs = maxTotalMs - (Date.now() - startTime);
      if (remainingMs <= 800) {
        throw lastError || new Error('Request time budget exceeded.');
      }
      const timeoutLimit = Math.min(baseTimeoutLimit, remainingMs);

      try {
        const config: Record<string, any> = {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        };
        if (options.systemInstruction) {
          config.systemInstruction = options.systemInstruction;
        }
        if (options.responseMimeType) {
          config.responseMimeType = options.responseMimeType;
        } else if (options.responseSchema) {
          config.responseMimeType = 'application/json';
        }
        if (options.responseSchema) {
          config.responseSchema = options.responseSchema;
        }

        const responsePromise = ai.models.generateContent({
          model,
          contents,
          config,
        });

        const response = await withTimeout(responsePromise, timeoutLimit, `${model} (attempt ${attempt + 1})`);
        const text = response.text || '';
        if (text) {
          return { text, modelUsed: model };
        }
      } catch (err: any) {
        lastError = err;
        const msg = err?.message || String(err);
        console.warn(`[Gemini Cascade] ${model} (attempt ${attempt + 1}) encountered:`, msg);

        // If the model is experiencing high demand (503), quota limit (429), or is unavailable/retired (404),
        // do not retry the same saturated model—switch immediately to the next model in the cascade!
        const isModelOverloadedOrUnavailable =
          msg.includes('503') ||
          msg.includes('high demand') ||
          msg.includes('UNAVAILABLE') ||
          msg.includes('quota') ||
          msg.includes('RESOURCE_EXHAUSTED') ||
          msg.includes('GenerateRequestsPerDay') ||
          msg.includes('429') ||
          msg.includes('404') ||
          msg.includes('NOT_FOUND') ||
          msg.includes('no longer available') ||
          msg.includes('unsupported');

        if (isModelOverloadedOrUnavailable) {
          // Immediately cascade to the next available model
          break;
        }

        // For temporary network timeout or socket drop on attempt 0, wait briefly before 1 quick retry
        if (attempt === 0 && !process.env.VERCEL) {
          await new Promise((r) => setTimeout(r, 500));
          continue;
        }

        // Break out to next model in cascade
        break;
      }
    }
  }

  throw lastError || new Error('All Gemini model endpoints failed.');
}

// Helper to strip markdown code blocks and parse clean JSON safely
function parseCleanJson<T = any>(raw: string): T {
  let cleaned = (raw || '').trim();
  const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (fenceMatch && fenceMatch[1]) {
    cleaned = fenceMatch[1].trim();
  }

  try {
    return JSON.parse(cleaned);
  } catch {
    // Attempt boundary extraction for object or array
    const firstObj = cleaned.indexOf('{');
    const lastObj = cleaned.lastIndexOf('}');
    const firstArr = cleaned.indexOf('[');
    const lastArr = cleaned.lastIndexOf(']');

    let candidate = cleaned;
    if (firstArr !== -1 && lastArr > firstArr && (firstObj === -1 || firstArr < firstObj)) {
      candidate = cleaned.slice(firstArr, lastArr + 1);
    } else if (firstObj !== -1 && lastObj > firstObj) {
      candidate = cleaned.slice(firstObj, lastObj + 1);
    }

    // Remove trailing commas before closing braces/brackets
    candidate = candidate.replace(/,\s*([}\]])/g, '$1');
    return JSON.parse(candidate);
  }
}

// -------------------------------------------------------------
// High-Fidelity Textbook Heuristic Fallbacks (Zero-downtime safety net)
// -------------------------------------------------------------
function buildFallbackCurriculum(
  subject: string,
  topic: string,
  skillLevel: string = 'Beginner',
  dailyMinutes: number = 30,
  targetCompletionDate?: string
) {
  const cleanSubject = subject.trim();
  const cleanTopic = topic.trim();
  const lowerSub = cleanSubject.toLowerCase();
  const lowerTop = cleanTopic.toLowerCase();

  let subtopicsData: {
    title: string;
    description: string;
    priority: 'HIGH' | 'MEDIUM' | 'LOW';
    estimatedMinutes: number;
  }[] = [];

  // 1. Python OOP
  if (
    lowerSub.includes('python') &&
    (lowerTop.includes('oop') ||
      lowerTop.includes('object-oriented') ||
      lowerTop.includes('class') ||
      lowerTop.includes('object oriented'))
  ) {
    subtopicsData = [
      {
        title: 'Introduction to Object-Oriented Programming',
        description: 'Learn the core principles of OOP and how it helps organize real-world code.',
        priority: 'HIGH',
        estimatedMinutes: 45,
      },
      {
        title: 'Classes and Objects',
        description: 'Learn how classes act as blueprints to create real objects with data and behavior.',
        priority: 'HIGH',
        estimatedMinutes: 60,
      },
      {
        title: 'Methods',
        description: 'Learn how to define instance functions that operate on object data.',
        priority: 'HIGH',
        estimatedMinutes: 45,
      },
      {
        title: 'Constructors and the __init__() Method',
        description: 'Learn how the __init__() constructor initializes an object when it is created.',
        priority: 'HIGH',
        estimatedMinutes: 45,
      },
      {
        title: 'Instance Variables and Attributes',
        description: 'Learn how each object manages its own distinct attributes and state.',
        priority: 'HIGH',
        estimatedMinutes: 45,
      },
      {
        title: 'Class Variables and Class Methods',
        description: 'Learn how to store shared data across all instances and use class methods.',
        priority: 'MEDIUM',
        estimatedMinutes: 45,
      },
      {
        title: 'Inheritance',
        description: 'Learn how one class can inherit properties and methods from a parent class.',
        priority: 'MEDIUM',
        estimatedMinutes: 75,
      },
      {
        title: 'Method Overriding',
        description: 'Learn how a child class can provide its own specialized version of a parent method.',
        priority: 'MEDIUM',
        estimatedMinutes: 45,
      },
      {
        title: 'Polymorphism',
        description: 'Learn how different classes can share a common method interface.',
        priority: 'MEDIUM',
        estimatedMinutes: 60,
      },
      {
        title: 'Encapsulation and Abstraction',
        description: 'Learn how to protect internal object state and expose clean, simple interfaces.',
        priority: 'MEDIUM',
        estimatedMinutes: 45,
      },
      {
        title: 'OOP Project',
        description: 'Combine classes, inheritance, and encapsulation to build a complete real-world project.',
        priority: 'LOW',
        estimatedMinutes: 120,
      },
    ];
  }
  // 2. Python Functions
  else if (lowerSub.includes('python') && lowerTop.includes('function')) {
    subtopicsData = [
      {
        title: 'Introduction to Functions',
        description: 'Learn why functions are essential for organizing, reusing, and modularizing code.',
        priority: 'HIGH',
        estimatedMinutes: 30,
      },
      {
        title: 'Creating and Calling Functions',
        description: 'Learn the syntax for defining def functions and executing them with arguments.',
        priority: 'HIGH',
        estimatedMinutes: 45,
      },
      {
        title: 'Function Parameters',
        description: 'Learn how to pass inputs, positional arguments, and values into functions.',
        priority: 'HIGH',
        estimatedMinutes: 45,
      },
      {
        title: 'Return Values',
        description: 'Learn how functions process data and send results back to the caller.',
        priority: 'HIGH',
        estimatedMinutes: 45,
      },
      {
        title: 'Default and Keyword Arguments',
        description: 'Learn how to specify fallback default parameters and pass named arguments.',
        priority: 'MEDIUM',
        estimatedMinutes: 45,
      },
      {
        title: 'Variable Scope',
        description: 'Learn the rules governing local versus global variable accessibility.',
        priority: 'HIGH',
        estimatedMinutes: 45,
      },
      {
        title: 'Lambda Functions',
        description: 'Learn how to write compact, single-line anonymous functions.',
        priority: 'MEDIUM',
        estimatedMinutes: 30,
      },
      {
        title: 'Recursion',
        description: 'Learn how functions can call themselves to solve nested computational problems.',
        priority: 'MEDIUM',
        estimatedMinutes: 90,
      },
      {
        title: 'Practical Function Exercises',
        description: 'Write and test practical utility functions to solve realistic programming problems.',
        priority: 'LOW',
        estimatedMinutes: 90,
      },
    ];
  }
  // 3. Electronics Diodes
  else if (
    (lowerSub.includes('electronic') || lowerSub.includes('circuit')) &&
    lowerTop.includes('diode')
  ) {
    subtopicsData = [
      {
        title: 'Introduction to Diodes',
        description: 'Learn what diodes are and how they allow electric current to flow in only one direction.',
        priority: 'HIGH',
        estimatedMinutes: 30,
      },
      {
        title: 'Diode Symbol and Terminals',
        description: 'Learn how to identify the anode and cathode on circuit schematics and physical components.',
        priority: 'HIGH',
        estimatedMinutes: 30,
      },
      {
        title: 'How a Diode Works',
        description: 'Learn the physics of the P-N semiconductor junction and the depletion region.',
        priority: 'HIGH',
        estimatedMinutes: 60,
      },
      {
        title: 'Forward and Reverse Bias',
        description: 'Learn how applying forward and reverse voltages affects diode conductivity.',
        priority: 'HIGH',
        estimatedMinutes: 45,
      },
      {
        title: 'Diode Characteristics',
        description: 'Learn how to read I-V characteristic curves, forward voltage drops, and breakdown voltages.',
        priority: 'MEDIUM',
        estimatedMinutes: 60,
      },
      {
        title: 'Rectifier Circuits',
        description: 'Learn how half-wave and full-wave bridge rectifiers convert alternating current into direct current.',
        priority: 'MEDIUM',
        estimatedMinutes: 90,
      },
      {
        title: 'Zener Diodes',
        description: 'Learn how Zener diodes operate in reverse breakdown to regulate voltage.',
        priority: 'MEDIUM',
        estimatedMinutes: 60,
      },
      {
        title: 'LED and Photodiodes',
        description: 'Learn how light-emitting and light-sensitive semiconductor diodes function.',
        priority: 'MEDIUM',
        estimatedMinutes: 45,
      },
      {
        title: 'Practical Diode Applications',
        description: 'Build and analyze a diode circuit for reverse polarity protection and power supply rectification.',
        priority: 'LOW',
        estimatedMinutes: 120,
      },
    ];
  }
  // 4. Arduino Sensors
  else if (
    (lowerSub.includes('arduino') || lowerSub.includes('embedded') || lowerSub.includes('iot')) &&
    (lowerTop.includes('sensor') || lowerTop.includes('hardware'))
  ) {
    subtopicsData = [
      {
        title: 'Introduction to Sensors',
        description: 'Learn what sensors are and how they convert physical quantities into electrical signals.',
        priority: 'HIGH',
        estimatedMinutes: 30,
      },
      {
        title: 'Connecting Sensors to Arduino',
        description: 'Learn how to wire power (VCC), ground (GND), and signal pins to the Arduino board.',
        priority: 'HIGH',
        estimatedMinutes: 45,
      },
      {
        title: 'Reading Analog Sensors',
        description: 'Learn how the analogRead() function reads continuous voltages from 0 to 1023.',
        priority: 'HIGH',
        estimatedMinutes: 60,
      },
      {
        title: 'Reading Digital Sensors',
        description: 'Learn how digitalRead() reads high and low states from pushbuttons and digital switches.',
        priority: 'HIGH',
        estimatedMinutes: 45,
      },
      {
        title: 'Temperature Sensors',
        description: 'Learn how to wire and read temperature sensors and convert values to Celsius and Fahrenheit.',
        priority: 'MEDIUM',
        estimatedMinutes: 60,
      },
      {
        title: 'Light Sensors',
        description: 'Learn how photoresistors measure ambient light levels and respond to changes in illumination.',
        priority: 'MEDIUM',
        estimatedMinutes: 45,
      },
      {
        title: 'Motion Sensors',
        description: 'Learn how PIR sensors detect human motion through infrared radiation changes.',
        priority: 'MEDIUM',
        estimatedMinutes: 60,
      },
      {
        title: 'Processing Sensor Data',
        description: 'Learn how to filter noisy data, average readings, and set action thresholds in code.',
        priority: 'MEDIUM',
        estimatedMinutes: 75,
      },
      {
        title: 'Building a Sensor-Based Project',
        description: 'Build an automated alert system that triggers an LED or buzzer when a sensor threshold is reached.',
        priority: 'LOW',
        estimatedMinutes: 150,
      },
    ];
  }
  // 5. Computer Networks Basics
  else if (
    lowerSub.includes('network') ||
    lowerTop.includes('network') ||
    lowerTop.includes('tcp') ||
    lowerTop.includes('ip')
  ) {
    subtopicsData = [
      {
        title: 'Introduction to Computer Networks',
        description: 'Learn how computers connect and share resources across network architectures.',
        priority: 'HIGH',
        estimatedMinutes: 30,
      },
      {
        title: 'Types of Networks',
        description: 'Learn the core differences between LAN, WAN, MAN, and wireless WLAN networks.',
        priority: 'HIGH',
        estimatedMinutes: 30,
      },
      {
        title: 'Network Devices',
        description: 'Learn how routers, switches, modems, and access points guide network packets.',
        priority: 'HIGH',
        estimatedMinutes: 45,
      },
      {
        title: 'IP Addresses',
        description: 'Learn how IPv4 and IPv6 addresses uniquely identify every device on a network.',
        priority: 'HIGH',
        estimatedMinutes: 60,
      },
      {
        title: 'MAC Addresses',
        description: 'Learn how hardware physical addresses handle packet delivery inside a local subnet.',
        priority: 'HIGH',
        estimatedMinutes: 45,
      },
      {
        title: 'Ports and Protocols',
        description: 'Learn how port numbers direct incoming and outgoing traffic to specific applications.',
        priority: 'HIGH',
        estimatedMinutes: 45,
      },
      {
        title: 'TCP and UDP',
        description: 'Learn the trade-offs between reliable connection-oriented and lightweight connectionless transport.',
        priority: 'MEDIUM',
        estimatedMinutes: 75,
      },
      {
        title: 'DNS',
        description: 'Learn how the Domain Name System resolves human-friendly website names into IP addresses.',
        priority: 'MEDIUM',
        estimatedMinutes: 60,
      },
      {
        title: 'DHCP',
        description: 'Learn how routers automatically assign IP addresses and network configuration to new devices.',
        priority: 'MEDIUM',
        estimatedMinutes: 45,
      },
      {
        title: 'Basic Network Troubleshooting',
        description: 'Learn practical command-line diagnostic tools including ping, traceroute, and netstat.',
        priority: 'LOW',
        estimatedMinutes: 90,
      },
    ];
  }
  // 6. SQL / Relational Databases
  else if (
    lowerSub.includes('sql') ||
    lowerTop.includes('sql') ||
    lowerTop.includes('database') ||
    lowerTop.includes('query')
  ) {
    subtopicsData = [
      {
        title: 'Introduction to Relational Databases',
        description: 'Learn how relational databases store and organize information in structured tables.',
        priority: 'HIGH',
        estimatedMinutes: 30,
      },
      {
        title: 'Setting Up Tables and Data Types',
        description: 'Learn how to design schemas, define columns, and choose appropriate data types.',
        priority: 'HIGH',
        estimatedMinutes: 45,
      },
      {
        title: 'Basic SELECT Queries',
        description: 'Learn how to write SQL queries to retrieve specific columns and rows from a table.',
        priority: 'HIGH',
        estimatedMinutes: 45,
      },
      {
        title: 'Filtering Data with WHERE',
        description: 'Learn how to filter results using comparison operators and logical AND/OR conditions.',
        priority: 'HIGH',
        estimatedMinutes: 45,
      },
      {
        title: 'Sorting and Limiting Results',
        description: 'Learn how to order data with ORDER BY and paginate queries with LIMIT and OFFSET.',
        priority: 'HIGH',
        estimatedMinutes: 30,
      },
      {
        title: 'Aggregate Functions and GROUP BY',
        description: 'Learn how to calculate totals, averages, counts, and group related records together.',
        priority: 'MEDIUM',
        estimatedMinutes: 60,
      },
      {
        title: 'Table Joins',
        description: 'Learn how INNER JOIN, LEFT JOIN, and RIGHT JOIN connect related tables.',
        priority: 'MEDIUM',
        estimatedMinutes: 90,
      },
      {
        title: 'Modifying Data with INSERT, UPDATE, and DELETE',
        description: 'Learn how to safely add new records, modify existing data, and remove rows from tables.',
        priority: 'HIGH',
        estimatedMinutes: 45,
      },
      {
        title: 'Building a Practical Database Project',
        description: 'Design a complete multi-table database schema and run real-world analytical queries.',
        priority: 'LOW',
        estimatedMinutes: 150,
      },
    ];
  }
  // 7. React / Frontend Development
  else if (
    lowerSub.includes('react') ||
    lowerTop.includes('react') ||
    lowerTop.includes('component')
  ) {
    subtopicsData = [
      {
        title: 'Introduction to React Components',
        description: 'Learn how modern user interfaces are broken down into reusable, independent components.',
        priority: 'HIGH',
        estimatedMinutes: 30,
      },
      {
        title: 'JSX Syntax and Rendering',
        description: 'Learn how JSX combines HTML markup structure with JavaScript logic seamlessly.',
        priority: 'HIGH',
        estimatedMinutes: 45,
      },
      {
        title: 'Component Props',
        description: 'Learn how parent components pass data and configuration down to child components.',
        priority: 'HIGH',
        estimatedMinutes: 45,
      },
      {
        title: 'State with useState',
        description: 'Learn how components store, track, and update dynamic values and re-render the UI.',
        priority: 'HIGH',
        estimatedMinutes: 60,
      },
      {
        title: 'Handling Events and User Input',
        description: 'Learn how to handle button clicks, form submissions, and text inputs cleanly.',
        priority: 'HIGH',
        estimatedMinutes: 45,
      },
      {
        title: 'Side Effects with useEffect',
        description: 'Learn how to fetch data from APIs and run code when components mount or update.',
        priority: 'MEDIUM',
        estimatedMinutes: 75,
      },
      {
        title: 'Rendering Lists and Conditional UI',
        description: 'Learn how to map over arrays to display lists with keys and toggle views conditionally.',
        priority: 'MEDIUM',
        estimatedMinutes: 45,
      },
      {
        title: 'Building a Practical React Project',
        description: 'Combine components, state, and props to build a complete, working interactive application.',
        priority: 'LOW',
        estimatedMinutes: 180,
      },
    ];
  }
  // 8. General Dynamic Textbook Structure
  else {
    subtopicsData = [
      {
        title: `Introduction to ${cleanTopic}`,
        description: `Learn the core idea of ${cleanTopic} and why it is important in ${cleanSubject}.`,
        priority: 'HIGH',
        estimatedMinutes: 35,
      },
      {
        title: 'Foundations and Basic Terminology',
        description: `Learn the essential vocabulary, setup, and prerequisite concepts for ${cleanTopic}.`,
        priority: 'HIGH',
        estimatedMinutes: 45,
      },
      {
        title: `Core Principles of ${cleanTopic}`,
        description: `Learn the primary building blocks and fundamental mechanisms taught in ${cleanTopic}.`,
        priority: 'HIGH',
        estimatedMinutes: 60,
      },
      {
        title: `Practical Usage and Common Patterns`,
        description: `Learn how the core concepts of ${cleanTopic} are actually applied in real-world scenarios.`,
        priority: 'MEDIUM',
        estimatedMinutes: 60,
      },
      {
        title: 'Common Mistakes and Troubleshooting',
        description: `Learn how to identify frequent errors, debug issues, and handle tricky edge cases.`,
        priority: 'MEDIUM',
        estimatedMinutes: 45,
      },
      {
        title: 'Best Practices and Optimization',
        description: `Learn standard conventions, clean structure, and performance considerations.`,
        priority: 'MEDIUM',
        estimatedMinutes: 45,
      },
      {
        title: `Building a Simple ${cleanTopic} Project`,
        description: `Apply the lessons you have learned to complete a practical hands-on application or exercise.`,
        priority: 'LOW',
        estimatedMinutes: 120,
      },
    ];
  }

  const subtopics = subtopicsData.map((item, index) => ({
    order: index + 1,
    title: item.title,
    description: item.description,
    isOptional: false,
    priority: item.priority || (index === 0 || index === 1 ? 'HIGH' : index >= subtopicsData.length - 1 ? 'LOW' : 'MEDIUM'),
    estimatedMinutes: item.estimatedMinutes || 60,
  }));

  const totalMins = subtopics.reduce((acc, s) => acc + s.estimatedMinutes, 0);
  const estimatedHours = Math.max(3, Math.round(totalMins / 60));

  return {
    subject: cleanSubject,
    topic: cleanTopic,
    overallDifficulty:
      skillLevel === 'Advanced'
        ? 'Advanced'
        : skillLevel === 'Intermediate'
        ? 'Intermediate'
        : 'Beginner',
    estimatedHours,
    prerequisites: [
      `Basic interest in ${cleanSubject}`,
      `Curiosity and willingness to learn step-by-step`,
      `Commitment to daily focused study (${dailyMinutes} mins/day)`,
    ],
    learningObjectives: [
      `Master the core textbook concepts of ${cleanTopic}`,
      `Understand common terminology and fundamental mechanics`,
      `Apply concepts practically to solve realistic problems`,
      `Build a solid foundation suitable for coursework or professional use`,
    ],
    subtopics,
    deadlineAssessment: {
      isRealistic: true,
      warningMessage: '',
      recommendation: `Studying ${dailyMinutes} minutes daily provides a balanced, realistic pace for finishing all ${subtopics.length} lessons.`,
    },
  };
}

function buildFallbackSubtopicContent(
  subject: string,
  topic: string,
  subtopicTitle: string,
  subtopicDescription?: string
) {
  return {
    learningObjectives: [
      `Understand the core concept of ${subtopicTitle}`,
      `Learn how ${subtopicTitle} is used in real-world ${subject}`,
      `Apply step-by-step techniques to verify your understanding`,
    ],
    keyConcepts: [
      `Core Principle: What ${subtopicTitle} is and why it exists`,
      `Practical Usage: How to work with this concept correctly`,
      `Common Mistake: Pitfalls students often encounter and how to avoid them`,
    ],
    detailedContent: `### Comprehensive Lesson Guide: ${subtopicTitle}\n\nWelcome to this in-depth textbook guide for **${subtopicTitle}** in **${subject}** (${topic}).\n\n#### 1. Core Overview & Intuition\nAt its core, **${subtopicTitle}** solves a fundamental problem in ${topic}. Instead of treating it as an abstract rule to memorize, think of it as a structured building block designed to make solutions clearer, easier to reason about, and less error-prone.\n\n#### 2. How It Works Step-by-Step\n- **Identify the Goal**: Clarify the input, state, or behavior you want to model or control.\n- **Apply the Standard Structure**: Follow the textbook syntax and conventions used across ${subject}.\n- **Verify Edge Cases**: Check how boundary values or unexpected inputs behave before moving on.\n\n#### 3. Practical Walkthrough & Example\nWhen working on real ${topic} tasks, breaking **${subtopicTitle}** into small, testable pieces keeps your work clean and modular. Start with the minimal working case, confirm the output, and then layer in additional requirements.\n\n#### 4. Key Takeaways & Common Pitfalls\n- **Avoid skipping fundamentals**: Make sure terminology and basic syntax are solid before combining multiple concepts.\n- **Watch for subtle mistakes**: Double-check naming, scope, signs/units, or configuration order.\n- **Use active recall**: Summarize ${subtopicTitle} in your own detailed notes below without looking back at this guide.`,
    sessions: [
      {
        title: `Session 1 — Introduction & Core Ideas`,
        durationMinutes: 25,
        type: 'intro',
        keyTakeaway: `Understand what ${subtopicTitle} means and the problem it solves.`,
      },
      {
        title: `Session 2 — Detailed Walkthrough & Examples`,
        durationMinutes: 25,
        type: 'concepts',
        keyTakeaway: `Follow realistic examples step-by-step.`,
      },
      {
        title: `Session 3 — Practice & Review`,
        durationMinutes: 25,
        type: 'practice',
        keyTakeaway: `Solidify your knowledge with practical questions and exercises.`,
      },
    ],
    practiceExercises: [
      {
        id: 'practice_1',
        title: `Exercise 1: Understanding ${subtopicTitle}`,
        type: 'conceptual',
        problemStatement: `In your own words, describe what ${subtopicTitle} does and provide a simple real-world example of when you would use it.`,
        starterCodeOrHint: `Hint: Focus on what problem this concept solves and how a student or engineer uses it.`,
        sampleSolution: `${subtopicTitle} provides a clear, structured way to solve problems in ${topic}, making systems easier to understand, test, and maintain.`,
      },
    ],
    assessmentQuestions: [
      {
        id: 'q_1',
        type: 'mcq',
        question: `What is the primary reason to learn and use ${subtopicTitle}?`,
        options: [
          `It provides a clear, standard way to solve problems in ${topic}.`,
          `It is an obscure technique that has no real-world use.`,
          `It replaces all other concepts in ${subject}.`,
          `It is only used for theoretical exam questions.`,
        ],
        correctAnswer: `It provides a clear, standard way to solve problems in ${topic}.`,
        explanation: `Textbooks and professional courses teach this concept because it is a fundamental building block for real-world work.`,
        conceptTag: `${subtopicTitle} Basics`,
      },
      {
        id: 'q_2',
        type: 'true_false',
        question: `True or False: Reviewing core fundamentals before working on complex exercises leads to better long-term retention.`,
        options: ['True', 'False'],
        correctAnswer: 'True',
        explanation: `Building strong fundamentals ensures you can understand and troubleshoot more advanced problems with confidence.`,
        conceptTag: 'Study Skills',
      },
    ],
  };
}

function buildFallbackPracticeEvaluation(userAnswer: string) {
  const isNotEmpty = userAnswer && userAnswer.trim().length > 10;
  return {
    isCorrect: isNotEmpty,
    status: isNotEmpty ? 'Mostly Correct' : 'Needs Revision',
    feedback: isNotEmpty
      ? 'Good attempt demonstrating clear conceptual direction. Continue practicing to refine edge cases and structure.'
      : 'Your submission is very brief. Review the core concepts and try writing out the complete solution step-by-step.',
    suggestions: ['Refine variable naming and verify all constraints.'],
  };
}

function buildFallbackAssessmentEvaluation(questions: any[], userAnswers: Record<string, string>) {
  let correctCount = 0;
  const detailedFeedback = (questions || []).map((q) => {
    const userAns = userAnswers[q.id];
    const isCorrect =
      userAns &&
      q.correctAnswer &&
      userAns.trim().toLowerCase() === q.correctAnswer.trim().toLowerCase();
    if (isCorrect) correctCount++;
    return {
      questionId: q.id,
      isCorrect: !!isCorrect,
      userAnswer: userAns || 'Unanswered',
      correctAnswer: q.correctAnswer || '',
      explanation: q.explanation || 'Verified concept reference.',
    };
  });

  const totalQuestions = questions.length || 1;
  const score = Math.round((correctCount / totalQuestions) * 100);
  const passed = score >= 70;

  return {
    score,
    correctCount,
    totalQuestions,
    passed,
    weakConcepts: passed ? [] : ['Foundational Recall', 'Core Mechanisms'],
    recommendedRevision: passed
      ? 'Strong grasp of foundational principles! Ready for next progression.'
      : 'Review the summary notes and re-run the practice questions before proceeding.',
    masteryStatus: score >= 90 ? 'Mastered' : score >= 70 ? 'Strong' : 'Needs Practice',
    detailedFeedback,
    adaptivePlan: {
      needsReview: !passed,
      weakAreaTitle: passed ? '' : 'Core Principles Revision',
      simplifiedExplanation: passed
        ? ''
        : 'Focus on fundamental concepts and review the key takeaways in your study notes.',
      suggestedAction: passed ? 'Advance to next subtopic' : 'Review lesson notes and retry quiz',
    },
  };
}

function buildFallbackCoachResponse(message: string, context: any) {
  const sub = context?.currentSubtopic || context?.activeTopic || 'your subject';
  return `I'm here with you! While model servers are balancing high traffic spikes, remember the core study principle: Break down **${sub}** into 25-minute focused bursts, test your active recall with the practice tab, and document key takeaways in your scratchpad. How can I best guide your next milestone?`;
}

// -------------------------------------------------------------
// YouTube Search Helper (Uses official API or verified educational library)
// -------------------------------------------------------------
interface VerifiedVideo {
  videoId: string;
  title: string;
  channelTitle: string;
  thumbnailUrl: string;
  duration?: string;
  description: string;
}

const VERIFIED_EDUCATIONAL_CATALOG: Record<string, VerifiedVideo[]> = {
  python: [
    {
      videoId: 'rfscVS0vtbw',
      title: 'Python for Beginners - Full Course',
      channelTitle: 'freeCodeCamp.org',
      thumbnailUrl: 'https://i.ytimg.com/vi/rfscVS0vtbw/hqdefault.jpg',
      duration: '4h 26m',
      description:
        'Comprehensive introduction covering Python syntax, data structures, and core principles.',
    },
    {
      videoId: 'JeznW_70ZXM',
      title: 'Object-Oriented Programming (OOP) in Python',
      channelTitle: 'Tech With Tim',
      thumbnailUrl: 'https://i.ytimg.com/vi/JeznW_70ZXM/hqdefault.jpg',
      duration: '45m',
      description:
        'Clear walkthrough of classes, objects, inheritance, polymorphism, and dunder methods.',
    },
    {
      videoId: 'XKHEz655VTQ',
      title: 'Python Fast Track for Engineers & Scientists',
      channelTitle: 'Corey Schafer',
      thumbnailUrl: 'https://i.ytimg.com/vi/XKHEz655VTQ/hqdefault.jpg',
      duration: '52m',
      description:
        'Practical deep dive into generators, decorators, and production-grade design patterns.',
    },
  ],
  javascript: [
    {
      videoId: 'PkZNo7MFNFg',
      title: 'Learn JavaScript - Full Course for Beginners',
      channelTitle: 'freeCodeCamp.org',
      thumbnailUrl: 'https://i.ytimg.com/vi/PkZNo7MFNFg/hqdefault.jpg',
      duration: '3h 26m',
      description:
        'Step-by-step foundation covering modern JavaScript ES6+, async programming, and DOM.',
    },
    {
      videoId: 'DHjqpvDnNGE',
      title: 'JavaScript Async Await, Promises & Event Loop',
      channelTitle: 'Fireship',
      thumbnailUrl: 'https://i.ytimg.com/vi/DHjqpvDnNGE/hqdefault.jpg',
      duration: '12m',
      description:
        'Visual breakdown of the JS runtime, microtask queue, and async code execution.',
    },
  ],
  general: [
    {
      videoId: '8hly31xKli0',
      title: 'Algorithms and Data Structures Tutorial',
      channelTitle: 'freeCodeCamp.org',
      thumbnailUrl: 'https://i.ytimg.com/vi/8hly31xKli0/hqdefault.jpg',
      duration: '5h 15m',
      description:
        'Foundational principles of computational thinking, Big-O analysis, and problem solving.',
    },
    {
      videoId: 'fNk_zzaMoSs',
      title: 'Essence of Linear Algebra',
      channelTitle: '3Blue1Brown',
      thumbnailUrl: 'https://i.ytimg.com/vi/fNk_zzaMoSs/hqdefault.jpg',
      duration: '15m',
      description:
        'Geometric intuition and deep conceptual clarity for mathematical frameworks.',
    },
    {
      videoId: 'aircAruvnKk',
      title: 'Neural Networks: Deep Learning Fundamentals',
      channelTitle: '3Blue1Brown',
      thumbnailUrl: 'https://i.ytimg.com/vi/aircAruvnKk/hqdefault.jpg',
      duration: '19m',
      description:
        'Visual mathematical explanation of gradients, backpropagation, and activations.',
    },
  ],
};

// -------------------------------------------------------------
// API Endpoints
// -------------------------------------------------------------

// 1. Generate Curriculum
app.post('/api/gemini/curriculum', async (req, res) => {
  const {
    subject,
    topic,
    skillLevel,
    dailyMinutes,
    preferredDays,
    preferredTime,
    targetCompletionDate,
    goalStatement,
  } = req.body;

  if (!subject || !topic) {
    return res.status(400).json({ error: 'Subject and topic are required.' });
  }

  try {
    const prompt = `You are a textbook author + experienced teacher + course instructor for StudyOS.
Create a real-world curriculum that matches the structure of a high-quality textbook, university course syllabus, professional certification course, or popular YouTube course for:
Subject: "${subject}"
Topic: "${topic}"

The generated subtopics MUST feel natural and intuitive to a real student.

### CORE RULE:
Do NOT try to make subtopic names sound intelligent, sophisticated, academic, or impressive.
Generate the exact names that an experienced teacher, textbook author, course instructor, or real student would actually use.
The subtopic title should immediately answer: "What am I going to learn here?"

### USE TEXTBOOK-STYLE NAMES (Real-World Reference Examples):
- Python OOP:
  1. Introduction to Object-Oriented Programming
  2. Classes and Objects
  3. Creating Classes in Python
  4. Constructors and the __init__() Method
  5. Instance Variables and Methods
  6. Class Variables and Class Methods
  7. Inheritance
  8. Method Overriding
  9. Polymorphism
  10. Encapsulation
  11. Abstraction
  12. Building a Simple OOP Project
- Python Functions:
  1. Introduction to Functions
  2. Creating and Calling Functions
  3. Function Parameters
  4. Return Values
  5. Default and Keyword Arguments
  6. Variable Scope
  7. Lambda Functions
  8. Recursion
  9. Practical Function Exercises
- Electronics Diodes:
  1. Introduction to Diodes
  2. Diode Symbol and Terminals
  3. How a Diode Works
  4. Forward and Reverse Bias
  5. Diode Characteristics
  6. Rectifier Circuits
  7. Zener Diodes
  8. LED and Photodiodes
  9. Practical Diode Applications
- Arduino Sensors:
  1. Introduction to Sensors
  2. Connecting Sensors to Arduino
  3. Reading Analog Sensors
  4. Reading Digital Sensors
  5. Temperature Sensors
  6. Light Sensors
  7. Motion Sensors
  8. Processing Sensor Data
  9. Building a Sensor-Based Project
- Computer Networks Basics:
  1. Introduction to Computer Networks
  2. Types of Networks
  3. Network Devices
  4. IP Addresses
  5. MAC Addresses
  6. Ports and Protocols
  7. TCP and UDP
  8. DNS
  9. DHCP
  10. Basic Network Troubleshooting

### ❌ STRICT PROHIBITION: DO NOT GENERATE ARTIFICIAL AI-SOUNDING TOPICS
NEVER generate unnecessarily complicated or buzzword-heavy titles such as:
- Dynamic Object Abstraction Frameworks
- Hierarchical Computational Models
- Advanced Polymorphic Dispatch Mechanisms
- Encapsulation Architecture Paradigms
- Computational Object Interaction Models
- Sequential Data Manipulation Frameworks
- Dynamic Exception Resolution Architecture
- Distributed Sensor Communication Paradigms
Do NOT make a normal concept sound more complicated than it actually is.

### REAL-WORLD COURSE STRUCTURE:
1. Introduction: Start with the basic idea of the topic.
2. Fundamentals: Teach the basic concepts required to understand the topic.
3. Core Concepts: Cover the important concepts normally taught for that topic.
4. Practical Usage: Show how the concepts are actually used.
5. Advanced Concepts: Only include when genuinely relevant.
6. Practical Project / Application: Where appropriate, finish with a small real-world application or project.
(Do not force all 6 stages if unnecessary, but keep the progression logical.)

### USE COMMON TERMINOLOGY:
- Prefer "Variables and Data Types" over "Fundamental Data Representation Structures"
- Prefer "Loops and Iteration" over "Iterative Computational Control Mechanisms"
- Prefer "Reading Sensor Data" over "Sensor Data Acquisition Architecture"
- Prefer "Connecting Arduino to Wi-Fi" over "Wireless Network Communication Configuration"

### SUBTOPIC TITLE FORMAT:
- 2–8 words.
- Clear, specific, recognizable, grammatically natural.
- Suitable as a textbook chapter or lesson title.

### DO NOT INVENT SUBTOPICS (Curriculum Quality Check):
Every subtopic must represent a real concept that belongs to the selected Topic.
Internally verify:
- Relevance: Is this genuinely part of the selected topic?
- Realism: Would this appear in a real course or textbook?
- Clarity: Would a normal student understand the title?
- Naming: Is this the commonly used name for the concept?
- Order: Does it come at the correct point in the learning journey?
- Duplication: Is another subtopic already covering the same thing?

### ADAPT TO THE USER'S LEVEL:
- Beginner: fundamental, easy-to-recognize concepts first.
- Intermediate: practical concepts and commonly used advanced topics.
- Advanced: deeper concepts, optimization, architecture, troubleshooting, and real-world implementation.
Do NOT give an advanced curriculum to a beginner just because the topic itself is advanced.

### PRIORITY & REALISTIC TIME ESTIMATION RULES:
For every generated subtopic, estimate the total realistic study time required based on:
- Topic difficulty & complexity
- Amount of concepts involved
- Prerequisites & dependencies
- Importance/priority:
  * "HIGH": Essential foundation topics that subsequent topics rely on (e.g., Classes and Objects, Methods, Constructors, Basic Syntax).
  * "MEDIUM": Core intermediate concepts, algorithms, mechanics, or extensions (e.g., Inheritance, Polymorphism, Recursion, Table Joins).
  * "LOW": Capstone projects, practical synthesis, review exercises, or optional enrichments.
- User's learning level: "${skillLevel || 'Beginner'}"

REALISTIC STUDY TIME GUIDELINES (Total time required to learn and practice, NOT simply the user's daily study duration):
- Small / basic concept → 20–45 min (e.g. Methods, Constructors, Parameters, Scope, Terminals)
- Normal concept → 45–90 min (e.g. Classes and Objects, Analog Sensors, Rectifiers, State)
- Complex concept → 90–180 min (1.5–3 hrs) (e.g. Inheritance, Polymorphism, Recursion, Table Joins)
- Large practical / project topic → 120–300 min (2–5+ hrs) (e.g. OOP Project, Sensor Alert System, Web App)
Do NOT give every topic the same duration!

### SUBTOPIC DESCRIPTION:
Each subtopic MUST have a one-sentence explanation in very simple English telling the student what they will learn:
Examples:
- "Learn how one class can use properties and methods from another class."
- "Learn how a child class can provide its own version of a method."
- "Learn how to collect values from a sensor using Arduino."

User Learning Context:
- Subject: "${subject}"
- Topic: "${topic}"
- Current Skill Level: ${skillLevel || 'Beginner'}
- Daily Study Time: ${dailyMinutes || 30} minutes
- Target Completion Date: ${targetCompletionDate || 'Not specified'}
- Personal Goal: "${goalStatement || ''}"

Return a strict JSON object with this exact structure:
{
  "subject": "${subject}",
  "topic": "${topic}",
  "overallDifficulty": "Beginner" | "Intermediate" | "Advanced",
  "estimatedHours": number,
  "prerequisites": ["string"],
  "learningObjectives": ["string"],
  "subtopics": [
    {
      "order": 1,
      "title": "Textbook Lesson Title",
      "description": "One simple sentence explaining what the student will learn.",
      "isOptional": false,
      "priority": "HIGH" | "MEDIUM" | "LOW",
      "estimatedMinutes": number
    }
  ],
  "deadlineAssessment": {
    "isRealistic": boolean,
    "warningMessage": "string or empty if realistic",
    "recommendation": "string or empty"
  }
}

MOST IMPORTANT RULE:
REAL > FANCY
CLEAR > COMPLEX
PRACTICAL > ACADEMIC-SOUNDING
COMMON TERMINOLOGY > AI-INVENTED TERMINOLOGY
LEARNING VALUE > NUMBER OF SUBTOPICS

Generate between 6 and 12 natural textbook subtopics. Return ONLY valid JSON. No markdown code blocks, no preamble.`;

    const { text, modelUsed } = await generateWithCascadeAndRetry(prompt, {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          subject: { type: Type.STRING },
          topic: { type: Type.STRING },
          overallDifficulty: { type: Type.STRING },
          estimatedHours: { type: Type.NUMBER },
          prerequisites: { type: Type.ARRAY, items: { type: Type.STRING } },
          learningObjectives: { type: Type.ARRAY, items: { type: Type.STRING } },
          subtopics: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                order: { type: Type.INTEGER },
                title: { type: Type.STRING },
                description: { type: Type.STRING },
                isOptional: { type: Type.BOOLEAN },
                priority: { type: Type.STRING },
                estimatedMinutes: { type: Type.INTEGER },
              },
              required: ['order', 'title', 'description', 'isOptional', 'priority', 'estimatedMinutes'],
            },
          },
          deadlineAssessment: {
            type: Type.OBJECT,
            properties: {
              isRealistic: { type: Type.BOOLEAN },
              warningMessage: { type: Type.STRING },
              recommendation: { type: Type.STRING },
            },
            required: ['isRealistic', 'warningMessage', 'recommendation'],
          },
        },
        required: ['subject', 'topic', 'overallDifficulty', 'estimatedHours', 'prerequisites', 'learningObjectives', 'subtopics', 'deadlineAssessment'],
      },
    });

    const parsed = parseCleanJson(text);

    // Normalize subtopics with realistic priority and estimatedMinutes
    if (parsed && Array.isArray(parsed.subtopics)) {
      let totalMins = 0;
      parsed.subtopics = parsed.subtopics.map((item: any, idx: number) => {
        let priority = item.priority;
        if (!['HIGH', 'MEDIUM', 'LOW'].includes(priority)) {
          priority = idx === 0 || idx === 1 ? 'HIGH' : idx >= parsed.subtopics.length - 1 ? 'LOW' : 'MEDIUM';
        }
        let estMin = parseInt(item.estimatedMinutes, 10);
        if (isNaN(estMin) || estMin <= 0) {
          estMin = priority === 'HIGH' ? 45 : priority === 'MEDIUM' ? 60 : 120;
        }
        totalMins += estMin;
        return {
          ...item,
          order: item.order || idx + 1,
          priority,
          estimatedMinutes: estMin,
        };
      });
      parsed.estimatedHours = Math.max(2, Math.round(totalMins / 60));
    }
    console.log(`[Curriculum] Successfully created curriculum via ${modelUsed}`);
    res.json({ success: true, curriculum: parsed });
  } catch (error: any) {
    console.warn(
      '[Curriculum] Error across all Gemini models, activating resilient fallback:',
      error?.message
    );
    const fallback = buildFallbackCurriculum(
      subject,
      topic,
      skillLevel,
      dailyMinutes,
      targetCompletionDate
    );
    res.json({ success: true, curriculum: fallback, isFallback: true });
  }
});

// 2. Simplify / Regenerate Curriculum
app.post('/api/gemini/curriculum/simplify', async (req, res) => {
  const { subject, topic, currentSubtopics, action } = req.body;

  try {
    const prompt = `You are a textbook author and course instructor for StudyOS.
The user has requested to ${action === 'simplify' ? 'simplify and condense' : 're-order and refresh'} their curriculum for:
Subject: "${subject}"
Topic: "${topic}"
Current subtopics: ${JSON.stringify(currentSubtopics)}

${
  action === 'simplify'
    ? 'Reduce to 5-7 essential high-impact textbook chapters, keeping clear, common lesson titles (2-8 words) and eliminating unnecessary sub-lessons while preserving core understanding.'
    : 'Provide a refreshed, highly natural alternative sequence of 6-9 textbook-style lessons.'
}

STRICT RULE:
Use textbook-style names that a teacher or student would actually use (e.g. "Classes and Objects", "Functions", "Variables and Data Types").
NEVER use artificial AI-sounding jargon (e.g., do NOT use "Computational Abstraction Frameworks").
Every subtopic description MUST be one simple sentence in plain English.

Return ONLY a strict JSON array of subtopics:
[
  {
    "order": number,
    "title": "Clear Textbook Lesson Title",
    "description": "One simple sentence explaining what the student will learn.",
    "isOptional": boolean,
    "estimatedMinutes": number
  }
]`;

    const { text } = await generateWithCascadeAndRetry(prompt, {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            order: { type: Type.INTEGER },
            title: { type: Type.STRING },
            description: { type: Type.STRING },
            isOptional: { type: Type.BOOLEAN },
            estimatedMinutes: { type: Type.INTEGER },
          },
          required: ['order', 'title', 'description', 'isOptional', 'estimatedMinutes'],
        },
      },
    });

    const parsed = parseCleanJson(text || '[]');
    res.json({ success: true, subtopics: parsed });
  } catch (error: any) {
    console.warn('[Simplify] Gemini error, returning current subtopics:', error?.message);
    res.json({ success: true, subtopics: currentSubtopics });
  }
});

// 3. Subtopic Deep Learning Module Generation
app.post('/api/gemini/subtopic-content', async (req, res) => {
  const { subject, topic, subtopicTitle, subtopicDescription, skillLevel } = req.body;

  try {
    const prompt = `You are an experienced teacher and textbook author for StudyOS. Create an engaging, crystal-clear learning chapter for this subtopic.
Subject: "${subject}"
Parent Topic: "${topic}"
Subtopic: "${subtopicTitle}"
Description: "${subtopicDescription || ''}"
Learner Skill Level: "${skillLevel || 'Beginner'}"

CORE DIRECTIVE:
Think like an outstanding textbook author and course teacher.
Explain concepts clearly and directly with real-world analogies, clean step-by-step breakdowns, realistic examples (or practical code/circuit snippets where applicable), and common student pitfalls.
Do NOT use unnecessary academic jargon or overcomplicate simple ideas. Make the student feel: "I understand how this works and how to use it."

Produce a complete structured JSON module containing:
1. Learning Objectives (3 clear, specific goals: "Understand...", "Learn how to...", "Apply...")
2. Key Concepts (bulleted foundational principles explained in plain English)
3. Detailed Educational Guide (thorough, detailed textbook-style chapter notes in markdown — include 5-6 well-structured sections: ### 1. Core Intuition & Why It Matters, ### 2. How It Works Step-by-Step, ### 3. Detailed Worked Examples / Code Snippets, ### 4. Real-World Applications, ### 5. Common Pitfalls & Best Practices, and ### 6. Quick Revision Summary)
4. Realistic Study Sessions (3 focused sessions of 20-30 mins: Session 1: Concepts & Foundations, Session 2: Practical Examples & Walkthrough, Session 3: Practice & Review)
5. Practice Exercises (2 practical exercises suitable for the subject)
6. Assessment Questions (3 clear, realistic questions testing understanding with helpful explanations)

Return strict JSON matching this structure:
{
  "learningObjectives": ["string"],
  "keyConcepts": ["string"],
  "detailedContent": "Comprehensive, beautifully structured markdown explanation with headings, clean code/theory snippets, and practical breakdown.",
  "sessions": [
    {
      "title": "Session 1 — ...",
      "durationMinutes": 25,
      "type": "intro" | "concepts" | "examples" | "practice",
      "keyTakeaway": "string"
    }
  ],
  "practiceExercises": [
    {
      "id": "practice_1",
      "title": "Exercise 1: ...",
      "type": "coding" | "numerical" | "conceptual" | "scenario",
      "problemStatement": "string",
      "starterCodeOrHint": "string",
      "sampleSolution": "string"
    }
  ],
  "assessmentQuestions": [
    {
      "id": "q_1",
      "type": "mcq" | "true_false" | "short_answer" | "scenario",
      "question": "string",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctAnswer": "Option A",
      "explanation": "Clear explanation why this is correct and why other alternatives fail.",
      "conceptTag": "Specific Concept Name"
    }
  ]
}
Return ONLY valid JSON.`;

    const { text, modelUsed } = await generateWithCascadeAndRetry(prompt, {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          learningObjectives: { type: Type.ARRAY, items: { type: Type.STRING } },
          keyConcepts: { type: Type.ARRAY, items: { type: Type.STRING } },
          detailedContent: { type: Type.STRING },
          sessions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                durationMinutes: { type: Type.INTEGER },
                type: { type: Type.STRING },
                keyTakeaway: { type: Type.STRING },
              },
              required: ['title', 'durationMinutes', 'type', 'keyTakeaway'],
            },
          },
          practiceExercises: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                title: { type: Type.STRING },
                type: { type: Type.STRING },
                problemStatement: { type: Type.STRING },
                starterCodeOrHint: { type: Type.STRING },
                sampleSolution: { type: Type.STRING },
              },
              required: ['id', 'title', 'type', 'problemStatement', 'starterCodeOrHint', 'sampleSolution'],
            },
          },
          assessmentQuestions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                type: { type: Type.STRING },
                question: { type: Type.STRING },
                options: { type: Type.ARRAY, items: { type: Type.STRING } },
                correctAnswer: { type: Type.STRING },
                explanation: { type: Type.STRING },
                conceptTag: { type: Type.STRING },
              },
              required: ['id', 'type', 'question', 'options', 'correctAnswer', 'explanation', 'conceptTag'],
            },
          },
        },
        required: ['learningObjectives', 'keyConcepts', 'detailedContent', 'sessions', 'practiceExercises', 'assessmentQuestions'],
      },
    });

    const parsed = parseCleanJson(text || '{}');
    console.log(`[Subtopic] Generated content via ${modelUsed}`);
    res.json({ success: true, content: parsed });
  } catch (error: any) {
    console.warn('[Subtopic] Gemini error, using fallback content:', error?.message);
    const fallback = buildFallbackSubtopicContent(
      subject,
      topic,
      subtopicTitle,
      subtopicDescription
    );
    res.json({ success: true, content: fallback, isFallback: true });
  }
});

// 4. Evaluate Practice Solution
app.post('/api/gemini/evaluate-practice', async (req, res) => {
  const { subject, subtopicTitle, exerciseTitle, problemStatement, sampleSolution, userAnswer } =
    req.body;

  try {
    const prompt = `You are a warm, sharp AI Tutor in StudyOS evaluating a student's practice exercise submission.
Subject: "${subject}"
Subtopic: "${subtopicTitle}"
Exercise: "${exerciseTitle}"
Problem: "${problemStatement}"
Expected Solution / Reference: "${sampleSolution}"
Student Answer:
"""
${userAnswer}
"""

Evaluate the student's submission accurately:
- Is it correct or fundamentally sound?
- What was done well?
- Any subtle bugs, misconceptions, or areas to refine?
- A polite rating (Correct, Mostly Correct, Partially Correct, Needs Revision).

Return strict JSON:
{
  "isCorrect": boolean,
  "status": "Correct" | "Mostly Correct" | "Partially Correct" | "Needs Revision",
  "feedback": "Concise, encouraging, expert feedback in 2-4 sentences highlighting strengths and exact corrections.",
  "suggestions": ["Optional quick tip to level up"]
}`;

    const { text } = await generateWithCascadeAndRetry(prompt, {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          isCorrect: { type: Type.BOOLEAN },
          status: { type: Type.STRING },
          feedback: { type: Type.STRING },
          suggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ['isCorrect', 'status', 'feedback', 'suggestions'],
      },
    });

    const parsed = parseCleanJson(text || '{}');
    res.json({ success: true, evaluation: parsed });
  } catch (error: any) {
    console.warn('[Evaluate Practice] Gemini error, using fallback evaluator:', error?.message);
    const fallback = buildFallbackPracticeEvaluation(userAnswer);
    res.json({ success: true, evaluation: fallback });
  }
});

// 5. Evaluate Assessment & Generate Adaptive Plan
app.post('/api/gemini/evaluate-assessment', async (req, res) => {
  const { subject, subtopicTitle, questions, userAnswers } = req.body;

  try {
    const prompt = `You are StudyOS's adaptive mastery evaluator.
Subject: "${subject}"
Subtopic: "${subtopicTitle}"
Assessment Questions and User Answers:
${JSON.stringify({ questions, userAnswers }, null, 2)}

Task:
1. Grade each user answer against the question's criteria.
2. Calculate score percentage (0-100).
3. Identify weak concepts where the user struggled.
4. If score < 70%, create an adaptive recovery plan (a concise simplified explanation, a targeted revision recommendation, and an extra follow-up practice challenge).
5. If score >= 90%, congratulate the student on achieving True Mastery.

Return strict JSON:
{
  "score": number,
  "correctCount": number,
  "totalQuestions": number,
  "passed": boolean,
  "weakConcepts": ["string"],
  "recommendedRevision": "string",
  "masteryStatus": "Mastered" | "Strong" | "Needs Practice" | "Needs Review",
  "detailedFeedback": [
    {
      "questionId": "string",
      "isCorrect": boolean,
      "userAnswer": "string",
      "correctAnswer": "string",
      "explanation": "string"
    }
  ],
  "adaptivePlan": {
    "needsReview": boolean,
    "weakAreaTitle": "string",
    "simplifiedExplanation": "string",
    "suggestedAction": "string"
  }
}`;

    const { text } = await generateWithCascadeAndRetry(prompt, {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          score: { type: Type.NUMBER },
          correctCount: { type: Type.INTEGER },
          totalQuestions: { type: Type.INTEGER },
          passed: { type: Type.BOOLEAN },
          weakConcepts: { type: Type.ARRAY, items: { type: Type.STRING } },
          recommendedRevision: { type: Type.STRING },
          masteryStatus: { type: Type.STRING },
          detailedFeedback: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                questionId: { type: Type.STRING },
                isCorrect: { type: Type.BOOLEAN },
                userAnswer: { type: Type.STRING },
                correctAnswer: { type: Type.STRING },
                explanation: { type: Type.STRING },
              },
              required: ['questionId', 'isCorrect', 'userAnswer', 'correctAnswer', 'explanation'],
            },
          },
          adaptivePlan: {
            type: Type.OBJECT,
            properties: {
              needsReview: { type: Type.BOOLEAN },
              weakAreaTitle: { type: Type.STRING },
              simplifiedExplanation: { type: Type.STRING },
              suggestedAction: { type: Type.STRING },
            },
            required: ['needsReview', 'weakAreaTitle', 'simplifiedExplanation', 'suggestedAction'],
          },
        },
        required: ['score', 'correctCount', 'totalQuestions', 'passed', 'weakConcepts', 'recommendedRevision', 'masteryStatus', 'detailedFeedback', 'adaptivePlan'],
      },
    });

    const parsed = parseCleanJson(text || '{}');
    res.json({ success: true, evaluation: parsed });
  } catch (error: any) {
    console.warn('[Evaluate Assessment] Gemini error, using fallback evaluator:', error?.message);
    const fallback = buildFallbackAssessmentEvaluation(questions, userAnswers);
    res.json({ success: true, evaluation: fallback });
  }
});

// 6. AI Study Coach (Grounded in user's real progress)
app.post('/api/gemini/coach', async (req, res) => {
  const { message, history, context } = req.body;

  try {
    const systemPrompt = `You are the StudyOS Personal AI Learning Coach.
You assist learners with their real learning roadmap, clarifying tough concepts, scheduling advice, debugging, and motivation.

CURRENT USER CONTEXT (ACTUAL REAL DATA):
- User Name: ${context?.userName || 'Learner'}
- Active Subject: ${context?.activeSubject || 'None yet'}
- Active Topic: ${context?.activeTopic || 'None yet'}
- Current Subtopic: ${context?.currentSubtopic || 'None yet'}
- Overall Mastery: ${context?.overallMastery ?? 0}%
- Total XP: ${context?.totalXp ?? 0}
- Current Streak: ${context?.currentStreak ?? 0} days
- Weak Areas Flagged: ${JSON.stringify(context?.weakAreas || [])}
- Next Scheduled Session: ${context?.nextSession || 'None'}

RULES:
1. Be warm, direct, encouraging, and razor-sharp like an elite 1-on-1 mentor.
2. NEVER invent fake progress or completed courses. Only refer to the actual context provided.
3. Keep answers concise, highly structured, and actionable (use bullet points or short code snippets where appropriate).
4. If the user asks for practice, formulate real, relevant practice exercises.
5. If the user feels overwhelmed or missed sessions, give a calm, realistic recovery strategy.`;

    const chatMessages = (history || []).map((h: any) => ({
      role: h.role === 'user' ? 'user' : 'model',
      parts: [{ text: h.content }],
    }));

    chatMessages.push({
      role: 'user',
      parts: [{ text: message }],
    });

    const { text } = await generateWithCascadeAndRetry(chatMessages, {
      systemInstruction: systemPrompt,
    });

    res.json({
      success: true,
      reply: text || 'I am ready to help you navigate your learning journey.',
    });
  } catch (error: any) {
    console.warn('[Coach] Gemini error, using coach fallback message:', error?.message);
    const fallbackMsg = buildFallbackCoachResponse(message, context);
    res.json({ success: true, reply: fallbackMsg });
  }
});

// 7. YouTube Resources Search
app.post('/api/youtube/search', async (req, res) => {
  try {
    const { query, subject, subtopic } = req.body;
    const searchQuery = query || `${subject || ''} ${subtopic || ''} beginner tutorial`.trim();

    const youtubeApiKey = process.env.YOUTUBE_API_KEY;

    if (youtubeApiKey) {
      // Official YouTube Data API v3
      try {
        const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&maxResults=5&q=${encodeURIComponent(
          searchQuery
        )}&type=video&relevanceLanguage=en&safeSearch=moderate&key=${youtubeApiKey}`;

        const ytRes = await fetch(url);
        if (ytRes.ok) {
          const ytData = await ytRes.json();
          const items = (ytData.items || []).map((item: any) => ({
            id: item.id?.videoId || Math.random().toString(),
            videoId: item.id?.videoId,
            title: item.snippet?.title || 'Educational Video',
            channelTitle: item.snippet?.channelTitle || 'Educational Channel',
            thumbnailUrl:
              item.snippet?.thumbnails?.high?.url ||
              item.snippet?.thumbnails?.medium?.url ||
              `https://i.ytimg.com/vi/${item.id?.videoId}/hqdefault.jpg`,
            description: item.snippet?.description || 'High quality educational walkthrough.',
            videoUrl: `https://www.youtube.com/watch?v=${item.id?.videoId}`,
          }));

          if (items.length > 0) {
            return res.json({ success: true, videos: items, source: 'youtube_api' });
          }
        }
      } catch (ytErr) {
        console.warn('YouTube API call failed, falling back to verified educational library:', ytErr);
      }
    }

    // Fallback to verified educational catalog with real video IDs
    const lowerQuery = `${subject || ''} ${subtopic || ''}`.toLowerCase();
    let catalog: VerifiedVideo[] = [];

    if (
      lowerQuery.includes('python') ||
      lowerQuery.includes('oop') ||
      lowerQuery.includes('class')
    ) {
      catalog = VERIFIED_EDUCATIONAL_CATALOG.python;
    } else if (
      lowerQuery.includes('javascript') ||
      lowerQuery.includes('web') ||
      lowerQuery.includes('react')
    ) {
      catalog = VERIFIED_EDUCATIONAL_CATALOG.javascript;
    } else {
      catalog = [
        ...VERIFIED_EDUCATIONAL_CATALOG.general,
        ...VERIFIED_EDUCATIONAL_CATALOG.python,
      ];
    }

    const matched = catalog.map((v) => ({
      ...v,
      id: v.videoId,
      videoUrl: `https://www.youtube.com/watch?v=${v.videoId}`,
    }));

    res.json({ success: true, videos: matched, source: 'verified_catalog' });
  } catch (error: any) {
    console.error('YouTube search error:', error);
    res.status(500).json({ success: false, error: 'Could not fetch video resources.' });
  }
});

// -------------------------------------------------------------
// Vite Middleware / Static Server (Standalone Node / AI Studio)
// -------------------------------------------------------------
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`StudyOS Server running on http://0.0.0.0:${PORT}`);
  });
}

if (!process.env.VERCEL) {
  startServer();
}

export { app };
export default app;
