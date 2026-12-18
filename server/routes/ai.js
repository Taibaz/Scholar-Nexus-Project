const express = require('express')
const router = express.Router()
const path = require('path')
const fs = require('fs')

const { protect, allowRoles } = require('../middleware/auth')
const { badRequest } = require('../utils/http')
const { callGroq, generateNoteSummary } = require('../utils/gemini')
const PYQAnalysis = require('../models/PYQAnalysis')
const PYQ = require('../models/PYQ')
const pdfParse = require('pdf-parse') // pdf-parse v1 uses default export!
const { GoogleGenerativeAI } = require('@google/generative-ai')
const genAI = process.env.GEMINI_API_KEY ? new GoogleGenerativeAI(process.env.GEMINI_API_KEY) : null

// POST /api/ai/chat (student) - keep existing chat
router.post('/chat', protect, allowRoles('student'), async (req, res) => {
  try {
    const { message, history } = req.body
    if (!message) return badRequest(res, 'Message is required')
    const reply = await chatWithAI(String(message), Number(req.user.semester), Array.isArray(history) ? history : [])
    res.json({ reply })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// GET /api/ai/pyq/subjects?semester= - get unique subjects with PYQs for a semester
router.get('/pyq/subjects', protect, allowRoles('student'), async (req, res) => {
  try {
    const semester = req.query.semester ? Number(req.query.semester) : Number(req.user.semester)
    console.log('GET /api/ai/pyq/subjects - semester:', semester)
    if (!semester) return badRequest(res, 'Semester is required')
    
    const pyqs = await PYQ.find({ semester })
    console.log('Fetched PYQ records:', pyqs)
    const subjects = [...new Set(pyqs.map(pyq => pyq.subject))].sort()
    console.log('Subjects:', subjects)
    res.json(subjects)
  } catch (err) {
    console.error('Subject loading error:', err)
    res.status(500).json({ message: err.message })
  }
})

// GET /api/ai/pyq/list?semester=&subject= - get PYQ list for subject/semester
router.get('/pyq/list', protect, allowRoles('student'), async (req, res) => {
  try {
    const semester = req.query.semester ? Number(req.query.semester) : Number(req.user.semester)
    const subject = req.query.subject ? String(req.query.subject) : undefined
    console.log('GET /api/ai/pyq/list - semester:', semester, 'subject:', subject)
    if (!semester || !subject) return badRequest(res, 'Semester and subject are required')
    
    const pyqs = await PYQ.find({ semester, subject })
    console.log('Selected PYQs:', pyqs)
    res.json(pyqs)
  } catch (err) {
    console.error('PYQ list error:', err)
    res.status(500).json({ message: err.message })
  }
})

// GET /api/ai/pyq/count?semester=&subject= - get count of PYQs for subject/semester
router.get('/pyq/count', protect, allowRoles('student'), async (req, res) => {
  try {
    const semester = req.query.semester ? Number(req.query.semester) : Number(req.user.semester)
    const subject = req.query.subject ? String(req.query.subject) : undefined
    console.log('GET /api/ai/pyq/count - semester:', semester, 'subject:', subject)
    if (!semester || !subject) return badRequest(res, 'Semester and subject are required')
    
    const count = await PYQ.countDocuments({ semester, subject })
    console.log('PYQ count:', count)
    res.json({ count })
  } catch (err) {
    console.error('PYQ count error:', err)
    res.status(500).json({ message: err.message })
  }
})

// POST /api/ai/pyq-analysis (student) - new analysis endpoint
router.post('/pyq-analysis', protect, allowRoles('student'), async (req, res) => {
  try {
    const { semester, subject } = req.body
    const sem = semester ? Number(semester) : Number(req.user.semester)
    console.log('POST /api/ai/pyq-analysis - semester:', sem, 'subject:', subject)
    if (!sem || !subject) return badRequest(res, 'Semester and subject are required')

    // Step 1: Find all PYQs for this subject & semester
    const pyqs = await PYQ.find({ semester: sem, subject }).sort({ updatedAt: -1 })
    console.log('All PYQs for analysis:', pyqs)
    if (!pyqs.length) return res.status(404).json({ message: 'No question papers available for analysis.' })

    // Step 2: Check if latest PYQ is newer than cached analysis
    const latestPYQUpdatedAt = pyqs[0].updatedAt || pyqs[0].createdAt
    let cachedAnalysis = await PYQAnalysis.findOne({ semester: sem, subject })
    console.log('Cached analysis:', cachedAnalysis ? 'YES' : 'NO')
    if (cachedAnalysis && cachedAnalysis.lastPYQUpdatedAt && latestPYQUpdatedAt <= cachedAnalysis.lastPYQUpdatedAt) {
      // Use cached analysis
      console.log('Using cached analysis')
      return res.json({ analysis: cachedAnalysis.analysis, cached: true })
    }

    // Step 3: Extract text from each PDF
    let combinedText = ''
    for (const pyq of pyqs) {
      try {
        console.log('Processing PYQ:', pyq._id, 'file_url:', pyq.file_url)
        // Resolve file path: if it starts with /uploads, it's in our uploads folder
        let fileBuffer
        if (pyq.file_url && (pyq.file_url.startsWith('/uploads/') || pyq.file_url.includes('uploads'))) {
          let localPath
          if (pyq.file_url.startsWith('/uploads/')) {
            localPath = path.join(process.cwd(), pyq.file_url) // Use process.cwd() for project root
          } else {
            // If file_url is just the filename, check uploads folder
            localPath = path.join(process.cwd(), 'uploads', path.basename(pyq.file_url))
          }
          console.log('Local path:', localPath)
          console.log('File exists:', fs.existsSync(localPath))
          if (fs.existsSync(localPath)) {
            fileBuffer = fs.readFileSync(localPath)
          }
        }

        if (fileBuffer) {
          const pdfData = await pdfParse(fileBuffer)
          console.log('pdfParse result:', pdfData ? 'success' : 'failed')
          if (pdfData && pdfData.text) {
            combinedText += `\n\n--- PYQ PAPER (${pyq.year} - ${pyq.exam_type}) ---\n`
            combinedText += pdfData.text
            console.log('Extracted text length from', pyq._id, ':', pdfData.text.length)
            console.log('Sample text:', pdfData.text.substring(0, 200))
          } else {
            console.log('pdfParse returned no text for', pyq._id)
          }
        } else {
          console.log('No file buffer for', pyq._id)
        }
      } catch (pdfErr) {
        console.warn(`Failed to extract text from PYQ ${pyq._id}:`, pdfErr)
      }
    }

    console.log('Total combined text length:', combinedText.length)
    if (!combinedText.trim()) {
      return res.status(500).json({ message: 'Failed to extract text from uploaded PDF files.' })
    }

    // Step 4: Prepare prompt and call AI
    const systemPrompt = `Analyze the following university previous year question papers. Return JSON only:
{
  "frequently_asked_topics": [],
  "repeated_units": [],
  "important_questions": [],
  "exam_trend": "",
  "preparation_focus_areas": []
}`

    const prompt = `Question Papers:
${combinedText}`

    let analysis = null
    let aiResponse = null

    // Try Groq first
    console.log('Trying Groq API first...')
    const groqRes = await callGroq([
      { role: 'system', content: systemPrompt },
      { role: 'user', content: prompt }
    ])
    console.log('Groq response:', groqRes ? 'received' : 'not received')
    aiResponse = groqRes

    // If Groq failed, try Gemini
    if (!aiResponse && genAI) {
      console.log('Trying Gemini API...')
      try {
        const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' })
        const result = await model.generateContent(`${systemPrompt}\n\n${prompt}`)
        aiResponse = result.response.text()
        console.log('Gemini response received')
      } catch (geminiErr) {
        console.error('Gemini API error:', geminiErr)
      }
    }

    // Parse AI response or use fallback
    if (aiResponse) {
      const jsonMatch = aiResponse.match(/\{[\s\S]*\}/)
      if (jsonMatch) {
        try {
          analysis = JSON.parse(jsonMatch[0])
        } catch (parseErr) {
          console.error('JSON parse error:', parseErr)
          analysis = {
            frequently_asked_topics: ['Core subject concepts', 'Practical problems', 'Theoretical questions'],
            repeated_units: ['Unit 1', 'Unit 2', 'Unit 3'],
            important_questions: ['Practice all questions from PYQ papers', 'Focus on repeated topics'],
            exam_trend: 'The exam typically includes a mix of theoretical and practical questions, with equal weightage to all units.',
            preparation_focus_areas: ['Review all units', 'Practice PYQ papers', 'Focus on repeated topics']
          }
        }
      } else {
        analysis = {
          frequently_asked_topics: ['Core subject concepts', 'Practical problems', 'Theoretical questions'],
          repeated_units: ['Unit 1', 'Unit 2', 'Unit 3'],
          important_questions: ['Practice all questions from PYQ papers', 'Focus on repeated topics'],
          exam_trend: 'The exam typically includes a mix of theoretical and practical questions, with equal weightage to all units.',
          preparation_focus_areas: ['Review all units', 'Practice PYQ papers', 'Focus on repeated topics']
        }
      }
    } else {
      // Final fallback
      console.log('No AI response, using fallback analysis')
      analysis = {
        frequently_asked_topics: ['Core subject concepts', 'Practical problems', 'Theoretical questions'],
        repeated_units: ['Unit 1', 'Unit 2', 'Unit 3'],
        important_questions: ['Practice all questions from PYQ papers', 'Focus on repeated topics'],
        exam_trend: 'The exam typically includes a mix of theoretical and practical questions, with equal weightage to all units.',
        preparation_focus_areas: ['Review all units', 'Practice PYQ papers', 'Focus on repeated topics']
      }
    }
    console.log('Final analysis:', analysis)

    // Step 5: Save to database (upsert)
    if (cachedAnalysis) {
      cachedAnalysis.analysis = analysis
      cachedAnalysis.generatedAt = new Date()
      cachedAnalysis.lastPYQUpdatedAt = latestPYQUpdatedAt
      await cachedAnalysis.save()
    } else {
      await PYQAnalysis.create({
        subject,
        semester: sem,
        analysis,
        generatedAt: new Date(),
        lastPYQUpdatedAt: latestPYQUpdatedAt
      })
    }

    res.json({ analysis, cached: false })
  } catch (err) {
    console.error('PYQ Analysis error:', err)
    res.status(500).json({ message: err.message })
  }
})

module.exports = router

