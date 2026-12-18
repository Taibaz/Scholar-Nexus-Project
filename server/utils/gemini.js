const { GoogleGenerativeAI } = require('@google/generative-ai')

const apiKey = process.env.GEMINI_API_KEY
const genAI = apiKey ? new GoogleGenerativeAI(apiKey) : null

/**
 * Common system prompt helper to provide student-friendly BCA curriculum details
 */
function getSystemContext(semester) {
  return `You are ScholarNexus AI, an advanced, helpful academic assistant for BCA students at Sharanbasva University, Semester ${semester}.
Help students excel in BCA subjects such as: Database Management Systems (DBMS), Python Programming, Data Structures & Algorithms, Web Technology, Computer Networks, Operating Systems, Software Engineering, and Java.
Be highly encouraging, concise, student-friendly, and provide complete explanations or code snippets where requested. Make sure your tone is professional yet academic.`
}

/**
 * Call Groq Cloud API for chat completion
 */
async function callGroq(messages) {
  const groqKey = process.env.GROQ_API_KEY
  if (!groqKey) return null

  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${groqKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: messages,
        temperature: 0.7,
        max_tokens: 1024,
      }),
    })

    if (response.ok) {
      const data = await response.json()
      if (data.choices && data.choices[0] && data.choices[0].message) {
        return data.choices[0].message.content
      }
    } else {
      const errTxt = await response.text()
      console.error('Groq API Error Response:', errTxt)
    }
  } catch (e) {
    console.error('Error calling Groq API:', e)
  }
  return null
}

/**
 * Generate a concise summary for student notes
 */
async function generateNoteSummary(title, subject, module) {
  const prompt = `You are an educational assistant. Generate a concise 3-4 line summary for BCA students about: "${title}" from subject "${subject}", Module ${module}. Keep it simple and informative.`

  // Try Groq First
  const groqRes = await callGroq([
    { role: 'system', content: 'You are a helpful educational assistant for college students.' },
    { role: 'user', content: prompt }
  ])
  if (groqRes) return groqRes

  // Try Gemini Second
  if (genAI) {
    try {
      const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' })
      const result = await model.generateContent(prompt)
      return result.response.text()
    } catch (e) {
      console.error('Gemini generateNoteSummary failed:', e)
    }
  }

  // Final static fallback
  return `This note covers the crucial concepts of Module ${module} for the subject "${subject}", focused on "${title}". Ensure you read this resource fully to prepare for your Internal Assessments (IAs) and Semester Exams.`
}

/**
 * Academic Chat with ScholarNexus AI (supports chat history)
 */
async function chatWithAI(message, semester, history = []) {
  const systemContext = getSystemContext(semester)

  // 1. Try Groq (Llama 3.3 70B)
  const groqMessages = [{ role: 'system', content: systemContext }]
  
  // Format history: history is [{ role: 'user'|'assistant', text: '...' }]
  if (Array.isArray(history)) {
    history.forEach(h => {
      if (h.role && h.text) {
        groqMessages.push({
          role: h.role === 'user' ? 'user' : 'assistant',
          content: String(h.text)
        })
      }
    })
  }

  // Ensure current message is at the end
  if (groqMessages[groqMessages.length - 1]?.content !== message) {
    groqMessages.push({ role: 'user', content: String(message) })
  }

  const groqRes = await callGroq(groqMessages)
  if (groqRes) return groqRes

  // 2. Try Gemini
  if (genAI) {
    try {
      const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' })
      // For Gemini, we pass the compiled conversation history as custom prompt block
      let compiledPrompt = `${systemContext}\n\nConversation History:\n`
      if (Array.isArray(history)) {
        history.forEach(h => {
          compiledPrompt += `${h.role === 'user' ? 'Student' : 'AI'}: ${h.text}\n`
        })
      }
      compiledPrompt += `Student: ${message}\nAI:`
      const result = await model.generateContent(compiledPrompt)
      return result.response.text()
    } catch (e) {
      console.error('Gemini chatWithAI failed:', e)
    }
  }

  // 3. Simulated Curriculum AI response (Academic fallback in case keys are not configured yet)
  const lowercaseMsg = message.toLowerCase()
  if (lowercaseMsg.includes('dbms') || lowercaseMsg.includes('sql') || lowercaseMsg.includes('database')) {
    return `[ScholarNexus AI (Curriculum Mode)]
In Semester ${semester} BCA, DBMS is key. To answer your question about databases:
1. **Normalization** (1NF, 2NF, 3NF, BCNF) ensures data integrity by removing redundancy.
2. **ACID Properties** (Atomicity, Consistency, Isolation, Durability) guarantee reliable transaction execution.
3. Make sure to practice writing SQL queries (SELECT, JOIN, GROUP BY, subqueries) for your upcoming Internal Exams!
Is there a specific DBMS concept you'd like me to explain further?`
  }

  if (lowercaseMsg.includes('python') || lowercaseMsg.includes('code') || lowercaseMsg.includes('programming')) {
    return `[ScholarNexus AI (Curriculum Mode)]
For Python Programming in BCA:
1. Focus on core structures: Lists, Dictionaries, Tuples, and Sets.
2. Remember **Object-Oriented Programming (OOP)**: Classes, Objects, Inheritance, Polymorphism, and Encapsulation.
3. Practice exceptions handling (\`try-except\`) and file I/O operations.
Here is a fast example of Python list comprehension:
\`\`\`python
# Squares of even numbers
even_squares = [x**2 for x in range(10) if x % 2 == 0]
print(even_squares) # Output: [0, 4, 16, 36, 64]
\`\`\`
Let me know if you need help debugging or writing a specific script!`
  }

  if (lowercaseMsg.includes('exam') || lowercaseMsg.includes('study') || lowercaseMsg.includes('prepare')) {
    return `[ScholarNexus AI (Curriculum Mode)]
To prepare for your upcoming BCA Semester ${semester} exams:
1. **Attendance Check**: Make sure your attendance is >= 75% so you remain eligible for the Hall Ticket.
2. **Review PYQs**: Download past papers in the **PYQ Papers** section to understand the question structure.
3. **Module summaries**: Go to the **Notes** section and read the AI summaries for each module to revise quickly.
Let me know which subject you are preparing for, and I can give you a customized 5-day study plan!`
  }

  return `[ScholarNexus AI (Curriculum Mode)]
Hello! I am ScholarNexus AI, your specialized Semester ${semester} BCA academic assistant.
I am happy to assist you with topics in Data Structures, DBMS, Python, Networking, Operating Systems, Web Technologies, and Software Engineering.
Your question: "${message}" is very interesting. For BCA students, understanding the core theoretical foundation and code application is critical for both university exams and software careers.
Please feel free to ask me to write code, explain a computer science concept, or summarize a topic!`
}

module.exports = { generateNoteSummary, chatWithAI, callGroq }


