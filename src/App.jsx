import React, { useState, useRef, useEffect } from 'react'
import jsPDF from 'jspdf'

const LANGUAGES = [
  { label: 'English', code: 'en-IN' },
  { label: 'Hindi', code: 'hi-IN' },
  { label: 'Bengali', code: 'bn-IN' },
  { label: 'Tamil', code: 'ta-IN' },
  { label: 'Telugu', code: 'te-IN' },
  { label: 'Marathi', code: 'mr-IN' },
  { label: 'Gujarati', code: 'gu-IN' },
  { label: 'Kannada', code: 'kn-IN' },
]

// PRD Section 8.2 — Q2–Q6 (Q1 is the idea textarea in Step 0)
const COACHING_QS = [
  { key: 'customers', label: 'Customers & Market',  q: 'Who are your customers? Where do you sell?' },
  { key: 'products',  label: 'Products & Pricing',  q: 'What do you sell? What is your price?' },
  { key: 'costs',     label: 'Monthly Costs',        q: 'What are your monthly costs? Think about materials, rent, and staff.' },
  { key: 'revenue',   label: 'Expected Revenue',     q: 'How much money do you expect to earn per month?' },
  { key: 'funding',   label: 'Funding Need',         q: 'How much funding are you looking for, and what will you use it for?' },
]

const SCHEMES = [
  {
    id: 'PMEGP', name: 'PMEGP',
    full: 'Prime Minister Employment Generation Programme',
    amount: 'Up to Rs. 50 Lakhs', subsidy: '15–35% of project cost',
    docs: ['Aadhaar card', 'PAN card', 'Project report', 'Caste certificate (if applicable)', 'Educational qualification certificate'],
    nextSteps: 'Apply online at kviconline.gov.in. Select your implementing agency (KVIC, KVIB, or DIC). Submit project report with your application.',
  },
  {
    id: 'PMMY Mudra', name: 'PMMY Mudra',
    full: 'Pradhan Mantri Mudra Yojana',
    amount: 'Up to Rs. 10 Lakhs', subsidy: 'No subsidy — collateral-free loan',
    docs: ['Aadhaar card', 'PAN card', 'Business plan or project report', 'Bank statements (6 months)', 'Passport-size photos'],
    nextSteps: 'Visit your nearest bank, NBFC, or MFI. Ask for a Mudra loan under Shishu (up to Rs. 50K), Kishore (up to Rs. 5L), or Tarun (up to Rs. 10L) category.',
  },
  {
    id: 'PMFME', name: 'PMFME',
    full: 'PM Formalisation of Micro Food Enterprises',
    amount: 'Up to Rs. 10 Lakhs', subsidy: '35% credit-linked subsidy',
    docs: ['Aadhaar card', 'Business registration proof', 'Bank account details', 'Land/premises proof', 'FSSAI registration'],
    nextSteps: 'Apply through your State Nodal Agency. Existing micro food enterprises operating before March 2021 are eligible. Register at pmfme.mofpi.gov.in.',
  },
  {
    id: 'PM SVANidhi', name: 'PM SVANidhi',
    full: 'PM Street Vendor AtmaNirbhar Nidhi',
    amount: 'Up to Rs. 50,000', subsidy: '7% interest subsidy',
    docs: ['Aadhaar card', 'Vendor certificate or letter of recommendation', 'Bank account details'],
    nextSteps: 'Apply via the PM SVANidhi app or at pmsvanidhi.mohua.gov.in. Start with Rs. 10,000 working capital loan; repay on time to unlock higher amounts.',
  },
  {
    id: 'Stand-Up India', name: 'Stand-Up India',
    full: 'Stand-Up India Scheme',
    amount: 'Rs. 10 Lakhs to 1 Crore', subsidy: 'Composite loan (75% of project cost)',
    docs: ['Aadhaar card', 'PAN card', 'Detailed project report', 'Bank statements (6 months)', 'SC/ST or woman entrepreneur certificate'],
    nextSteps: 'Apply at your nearest scheduled commercial bank branch or at standupmitra.in. Eligible if you are SC/ST or a woman entrepreneur setting up a greenfield enterprise.',
  },
]

const PLAN_SECTIONS = [
  { key: 'executiveSummary',     title: 'Executive Summary' },
  { key: 'problemStatement',     title: 'Problem Statement' },
  { key: 'solution',             title: 'Solution' },
  { key: 'marketAnalysis',       title: 'Market Analysis' },
  { key: 'competitiveAdvantage', title: 'Competitive Advantage' },
  { key: 'operationalPlan',      title: 'Operational Plan' },
  { key: 'financialProjections', title: 'Financial Projections' },
  { key: 'fundingRequirement',   title: 'Funding Requirement' },
  { key: 'teamOverview',         title: 'Team Overview' },
  { key: 'impactStatement',      title: 'Impact Statement' },
]

const inputStyle = {
  padding: '11px 14px',
  border: '1px solid var(--border)',
  borderRadius: 10,
  fontSize: 15,
  background: 'white',
  color: 'var(--text-dark)',
  outline: 'none',
  width: '100%',
}

const labelStyle     = { display: 'flex', flexDirection: 'column', gap: 6 }
const labelTextStyle = { fontSize: 13, fontWeight: 500, color: 'var(--text-mid)' }

export default function App() {
  const [step, setStep]                     = useState(0)
  const [lang, setLang]                     = useState('en-IN')
  // --- locked voice state ---
  const [listening, setListening]           = useState(false)
  const [idea, setIdea]                     = useState('')
  // --- Q&A coaching state ---
  const [businessName, setBusinessName]     = useState('')
  const [qaAnswers, setQaAnswers]           = useState({})
  const [qaStep, setQaStep]                 = useState(0)
  const [qaInput, setQaInput]               = useState('')
  const [qaListening, setQaListening]       = useState(false)
  // --- output state ---
  const [loading, setLoading]               = useState(false)
  const [error, setError]                   = useState('')
  const [plan, setPlan]                     = useState(null)
  const [openSections, setOpenSections]     = useState({})
  const [narrationOn, setNarrationOn]       = useState(false)
  const [editingSection, setEditingSection] = useState(null)
  const [editValue, setEditValue]           = useState('')

  const recognitionRef   = useRef(null)  // locked — idea input
  const qaRecognitionRef = useRef(null)  // new — Q&A input

  useEffect(() => {
    if (!narrationOn || !window.speechSynthesis) return
    const messages = [
      'What is your business idea? Describe your idea in your own words. You can type it out or speak it using your voice.',
      'Let us learn more about your business. I will ask you five questions, one at a time. Answer each one in your own words.',
      'Almost there. Review your answers before we generate your plan.',
      'Your business plan is ready. You can download it or share it via WhatsApp.',
    ]
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(messages[step])
    utterance.lang = lang
    utterance.rate = 0.9
    window.speechSynthesis.speak(utterance)
    return () => window.speechSynthesis.cancel()
  }, [step, narrationOn, lang])

  // ── LOCKED: idea voice input ──────────────────────────────────────────────
  function startListening() {
    window.speechSynthesis?.cancel()
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) {
      alert('Voice input is not supported in your browser. Please type your idea instead.')
      return
    }
    const recognition = new SpeechRecognition()
    recognition.lang = lang
    recognition.continuous = true
    recognition.interimResults = false
    recognition.onresult = (e) => {
      const transcript = Array.from(e.results).map(r => r[0].transcript).join(' ')
      setIdea(prev => prev + (prev ? ' ' : '') + transcript)
    }
    recognition.onend = () => setListening(false)
    recognition.onerror = () => setListening(false)
    recognition.start()
    recognitionRef.current = recognition
    setListening(true)
  }

  function stopListening() {
    if (recognitionRef.current) {
      recognitionRef.current.stop()
      recognitionRef.current = null
    }
    setListening(false)
  }
  // ── END LOCKED ────────────────────────────────────────────────────────────

  // Q&A voice input — new, separate implementation
  function startQaListening() {
    window.speechSynthesis?.cancel()
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) {
      alert('Voice input is not supported in your browser. Please type your answer instead.')
      return
    }
    const recognition = new SpeechRecognition()
    recognition.lang = lang
    recognition.continuous = true
    recognition.interimResults = false
    recognition.onresult = (e) => {
      const transcript = Array.from(e.results).map(r => r[0].transcript).join(' ')
      setQaInput(prev => prev + (prev ? ' ' : '') + transcript)
    }
    recognition.onend = () => setQaListening(false)
    recognition.onerror = () => setQaListening(false)
    recognition.start()
    qaRecognitionRef.current = recognition
    setQaListening(true)
  }

  function stopQaListening() {
    if (qaRecognitionRef.current) {
      qaRecognitionRef.current.stop()
      qaRecognitionRef.current = null
    }
    setQaListening(false)
  }

  function handleQaNext() {
    if (qaListening) stopQaListening()
    const currentKey = COACHING_QS[qaStep].key
    const updatedAnswers = { ...qaAnswers, [currentKey]: qaInput }
    setQaAnswers(updatedAnswers)
    if (qaStep < COACHING_QS.length - 1) {
      const nextKey = COACHING_QS[qaStep + 1].key
      setQaStep(s => s + 1)
      setQaInput(updatedAnswers[nextKey] || '')
    } else {
      setQaInput('')
      setStep(2)
    }
  }

  function handleQaBack() {
    if (qaListening) stopQaListening()
    if (qaStep === 0) {
      setStep(0)
    } else {
      const prevKey = COACHING_QS[qaStep - 1].key
      setQaStep(s => s - 1)
      setQaInput(qaAnswers[prevKey] || '')
    }
  }

  async function generate() {
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idea, businessName, qaAnswers }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Generation failed')
      setPlan(data.plan)
      setStep(3)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  function sharePlan() {
    if (!plan) return
    const lines = PLAN_SECTIONS.map(s => `*${s.title}*\n${plan[s.key]}`).join('\n\n')
    const text = `*${businessName || 'Business Plan'}*\nGenerated by Business Plan Genie\n\n${lines}`
    const encoded = encodeURIComponent(text)
    window.open(`https://wa.me/?text=${encoded}`, '_blank')
  }

  function downloadPlan() {
    if (!plan) return
    const doc = new jsPDF({ unit: 'mm', format: 'a4' })
    const pageW = doc.internal.pageSize.getWidth()
    const pageH = doc.internal.pageSize.getHeight()
    const margin = 20
    const maxW = pageW - margin * 2
    let y = margin

    function addText(text, size, isBold, color) {
      doc.setFontSize(size)
      doc.setFont('helvetica', isBold ? 'bold' : 'normal')
      doc.setTextColor(...color)
      const lines = doc.splitTextToSize(text, maxW)
      lines.forEach(line => {
        if (y + 7 > pageH - margin) { doc.addPage(); y = margin }
        doc.text(line, margin, y)
        y += size * 0.45
      })
    }

    addText(businessName || 'Business Plan', 22, true, [232, 116, 26])
    y += 4
    addText('Generated by Business Plan Genie', 10, false, [138, 112, 96])
    y += 8

    PLAN_SECTIONS.forEach(section => {
      if (y + 20 > pageH - margin) { doc.addPage(); y = margin }
      addText(section.title, 13, true, [13, 110, 110])
      y += 2
      addText(plan[section.key] || '', 10, false, [26, 18, 8])
      y += 8
    })

    doc.save(`${(businessName || 'business-plan').replace(/\s+/g, '-').toLowerCase()}.pdf`)
  }

  function resetApp() {
    setStep(0)
    setPlan(null)
    setIdea('')
    setBusinessName('')
    setQaAnswers({})
    setQaStep(0)
    setQaInput('')
    setQaListening(false)
    setOpenSections({})
    setEditingSection(null)
    setEditValue('')
    setError('')
  }

  function toggleSection(key) {
    setOpenSections(prev => ({ ...prev, [key]: !prev[key] }))
  }

  const canProceedStep0 = idea.trim().length > 20
  const canProceedQa    = qaInput.trim().length > 0

  return (
    <div style={{ maxWidth: 720, margin: '0 auto', padding: '0 20px 80px' }}>

      {/* Header */}
      <header style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        padding: '28px 0 36px',
        borderBottom: step < 3 ? '1px solid var(--border)' : 'none',
        marginBottom: 32,
      }}>
        <div>
          <h1 style={{ fontSize: 26, color: 'var(--saffron)', lineHeight: 1.2, marginBottom: 3 }}>
            Business Plan Genie
          </h1>
          <p style={{ color: 'var(--text-light)', fontSize: 14 }}>
            Turn your idea into a bankable business plan
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <button
            onClick={() => { window.speechSynthesis?.cancel(); setNarrationOn(n => !n) }}
            title={narrationOn ? 'Turn off audio narration' : 'Turn on audio narration'}
            style={{
              border: `1px solid ${narrationOn ? 'var(--saffron)' : 'var(--border)'}`,
              borderRadius: 8, padding: '7px 12px',
              background: narrationOn ? '#FFF5EC' : 'white',
              color: narrationOn ? 'var(--saffron)' : 'var(--text-light)',
              fontSize: 13, fontWeight: 500, cursor: 'pointer', outline: 'none',
            }}
          >
            {narrationOn ? 'Audio: On' : 'Audio: Off'}
          </button>
          <select
            value={lang}
            onChange={e => setLang(e.target.value)}
            style={{
              border: '1px solid var(--border)', borderRadius: 8, padding: '7px 12px',
              background: 'white', color: 'var(--text-mid)',
              fontSize: 13, cursor: 'pointer', outline: 'none',
            }}
          >
            {LANGUAGES.map(l => (
              <option key={l.code} value={l.code}>{l.label}</option>
            ))}
          </select>
        </div>
      </header>

      {/* Step indicator */}
      {step < 3 && (
        <div style={{ display: 'flex', gap: 8, marginBottom: 36 }}>
          {['Your Idea', 'Q&A Coaching', 'Review'].map((label, i) => (
            <div key={i} style={{ flex: 1 }}>
              <div style={{
                height: 4, borderRadius: 2, marginBottom: 7,
                background: i <= step ? 'var(--saffron)' : 'var(--border)',
                transition: 'background 0.3s',
              }} />
              <span style={{
                fontSize: 12,
                color: i <= step ? 'var(--saffron)' : 'var(--text-light)',
                fontWeight: i === step ? 500 : 400,
              }}>
                {label}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* STEP 0: Idea Input — LOCKED, unchanged */}
      {step === 0 && (
        <div className="fade-up">
          <h2 style={{ fontSize: 24, marginBottom: 10 }}>What is your business idea?</h2>
          <p style={{ color: 'var(--text-light)', fontSize: 15, marginBottom: 22, lineHeight: 1.6 }}>
            Describe your idea in your own words. You can type it out or speak it using your voice.
          </p>
          <textarea
            value={idea}
            onChange={e => setIdea(e.target.value)}
            placeholder="Example: I want to start a small bakery selling traditional sweets and snacks from my home kitchen in Pune. I make laddoos, chaklis, and seasonal items during festivals and want to grow it into a full-time business..."
            style={{
              ...inputStyle, minHeight: 170, resize: 'vertical',
              lineHeight: 1.65, padding: '14px 16px', borderRadius: 12, fontSize: 15,
            }}
          />
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 14, marginBottom: 28 }}>
            <button
              onClick={listening ? stopListening : startListening}
              style={{
                display: 'flex', alignItems: 'center', gap: 9,
                padding: '10px 20px', borderRadius: 10,
                border: `2px solid ${listening ? 'var(--saffron)' : 'var(--border)'}`,
                background: listening ? '#FFF5EC' : 'white',
                color: listening ? 'var(--saffron)' : 'var(--text-mid)',
                cursor: 'pointer', fontSize: 14, fontWeight: 500, transition: 'all 0.2s',
              }}
            >
              <span style={{
                width: 9, height: 9, borderRadius: '50%',
                background: listening ? 'var(--saffron)' : '#CCC',
                animation: listening ? 'pulse 1s infinite' : 'none', flexShrink: 0,
              }} />
              {listening ? 'Stop Recording' : 'Speak Your Idea'}
            </button>
            <span style={{ color: 'var(--text-light)', fontSize: 13 }}>
              {idea.length === 0 ? 'Minimum 20 characters' : `${idea.length} characters`}
            </span>
          </div>
          <button
            onClick={() => setStep(1)}
            disabled={!canProceedStep0}
            style={{
              width: '100%', padding: '14px', borderRadius: 12, border: 'none',
              background: canProceedStep0 ? 'var(--saffron)' : 'var(--border)',
              color: canProceedStep0 ? 'white' : 'var(--text-light)',
              fontSize: 16, fontWeight: 500,
              cursor: canProceedStep0 ? 'pointer' : 'not-allowed', transition: 'background 0.2s',
            }}
          >
            Continue to Q&A Coaching
          </button>
        </div>
      )}

      {/* STEP 1: Q&A Coaching */}
      {step === 1 && (
        <div className="fade-up">
          {/* Progress bar */}
          <div style={{ marginBottom: 28 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <span style={{ fontSize: 13, color: 'var(--text-light)' }}>
                Question {qaStep + 1} of {COACHING_QS.length}
              </span>
              <span style={{ fontSize: 13, color: 'var(--saffron)', fontWeight: 500 }}>
                {Math.round(((qaStep + 1) / COACHING_QS.length) * 100)}% complete
              </span>
            </div>
            <div style={{ height: 4, background: 'var(--border)', borderRadius: 2 }}>
              <div style={{
                height: '100%', background: 'var(--saffron)', borderRadius: 2,
                width: `${((qaStep + 1) / COACHING_QS.length) * 100}%`,
                transition: 'width 0.4s',
              }} />
            </div>
          </div>

          {/* Question card */}
          <div style={{
            background: 'white', borderRadius: 16, border: '1px solid var(--border)',
            padding: '20px 24px', marginBottom: 20, boxShadow: 'var(--shadow)',
          }}>
            <p style={{
              fontSize: 11, color: 'var(--text-light)', textTransform: 'uppercase',
              letterSpacing: '0.07em', fontWeight: 500, marginBottom: 8,
            }}>
              {COACHING_QS[qaStep].label}
            </p>
            <p style={{
              fontSize: 20, color: 'var(--text-dark)', lineHeight: 1.5,
              fontFamily: "'Playfair Display', serif",
            }}>
              {COACHING_QS[qaStep].q}
            </p>
          </div>

          {/* Answer input */}
          <textarea
            value={qaInput}
            onChange={e => setQaInput(e.target.value)}
            placeholder="Type your answer here, or use the voice button below..."
            style={{
              ...inputStyle, minHeight: 120, resize: 'vertical',
              lineHeight: 1.65, padding: '14px 16px', borderRadius: 12, fontSize: 15,
            }}
          />

          {/* Voice button */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 14, marginBottom: 28 }}>
            <button
              onClick={qaListening ? stopQaListening : startQaListening}
              style={{
                display: 'flex', alignItems: 'center', gap: 9,
                padding: '10px 20px', borderRadius: 10,
                border: `2px solid ${qaListening ? 'var(--saffron)' : 'var(--border)'}`,
                background: qaListening ? '#FFF5EC' : 'white',
                color: qaListening ? 'var(--saffron)' : 'var(--text-mid)',
                cursor: 'pointer', fontSize: 14, fontWeight: 500, transition: 'all 0.2s',
              }}
            >
              <span style={{
                width: 9, height: 9, borderRadius: '50%',
                background: qaListening ? 'var(--saffron)' : '#CCC',
                animation: qaListening ? 'pulse 1s infinite' : 'none', flexShrink: 0,
              }} />
              {qaListening ? 'Stop Recording' : 'Speak Your Answer'}
            </button>
            <span style={{ color: 'var(--text-light)', fontSize: 13 }}>
              {qaInput.length === 0 ? 'Speak or type your answer' : `${qaInput.length} characters`}
            </span>
          </div>

          {/* Navigation */}
          <div style={{ display: 'flex', gap: 12 }}>
            <button
              onClick={handleQaBack}
              style={{
                flex: 1, padding: '13px', borderRadius: 12,
                border: '1px solid var(--border)', background: 'white',
                color: 'var(--text-mid)', fontSize: 15, cursor: 'pointer',
              }}
            >
              Back
            </button>
            <button
              onClick={handleQaNext}
              disabled={!canProceedQa}
              style={{
                flex: 2, padding: '13px', borderRadius: 12, border: 'none',
                background: canProceedQa ? 'var(--saffron)' : 'var(--border)',
                color: canProceedQa ? 'white' : 'var(--text-light)',
                fontSize: 15, fontWeight: 500,
                cursor: canProceedQa ? 'pointer' : 'not-allowed', transition: 'background 0.2s',
              }}
            >
              {qaStep < COACHING_QS.length - 1 ? 'Next Question' : 'Review Answers'}
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: Review */}
      {step === 2 && (
        <div className="fade-up">
          <h2 style={{ fontSize: 24, marginBottom: 10 }}>Review your answers</h2>
          <p style={{ color: 'var(--text-light)', fontSize: 15, marginBottom: 24, lineHeight: 1.6 }}>
            Check everything looks right before we generate your plan.
          </p>

          <div style={{
            background: 'white', borderRadius: 16, border: '1px solid var(--border)',
            padding: 24, marginBottom: 20, boxShadow: 'var(--shadow)',
          }}>
            {/* Optional business name */}
            <div style={{ marginBottom: 20, paddingBottom: 20, borderBottom: '1px solid var(--border)' }}>
              <p style={{
                fontSize: 11, color: 'var(--text-light)', textTransform: 'uppercase',
                letterSpacing: '0.07em', marginBottom: 8, fontWeight: 500,
              }}>
                Business Name <span style={{ textTransform: 'none', fontWeight: 400 }}>(optional)</span>
              </p>
              <input
                value={businessName}
                onChange={e => setBusinessName(e.target.value)}
                placeholder="e.g. Priya's Sweet Shop"
                style={inputStyle}
              />
            </div>

            {/* Idea */}
            <div style={{ marginBottom: 20, paddingBottom: 20, borderBottom: '1px solid var(--border)' }}>
              <p style={{
                fontSize: 11, color: 'var(--text-light)', textTransform: 'uppercase',
                letterSpacing: '0.07em', marginBottom: 8, fontWeight: 500,
              }}>
                Your Business Idea
              </p>
              <p style={{ fontSize: 14, color: 'var(--text-dark)', lineHeight: 1.65 }}>{idea}</p>
            </div>

            {/* Q&A answers */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {COACHING_QS.map((q, i) => (
                <div
                  key={q.key}
                  style={i < COACHING_QS.length - 1
                    ? { paddingBottom: 16, borderBottom: '1px solid var(--border)' }
                    : {}}
                >
                  <p style={{
                    fontSize: 11, color: 'var(--text-light)', textTransform: 'uppercase',
                    letterSpacing: '0.07em', marginBottom: 4, fontWeight: 500,
                  }}>
                    {q.label}
                  </p>
                  <p style={{ fontSize: 14, color: 'var(--text-dark)', lineHeight: 1.6 }}>
                    {qaAnswers[q.key]}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {error && (
            <div style={{
              background: '#FFF0F0', border: '1px solid #FFCCCC', borderRadius: 10,
              padding: '12px 16px', marginBottom: 18, color: '#C00000',
              fontSize: 14, lineHeight: 1.5,
            }}>
              {error}
            </div>
          )}

          <div style={{ display: 'flex', gap: 12 }}>
            <button
              onClick={() => {
                setError('')
                setQaStep(COACHING_QS.length - 1)
                setQaInput(qaAnswers[COACHING_QS[COACHING_QS.length - 1].key] || '')
                setStep(1)
              }}
              style={{
                flex: 1, padding: '13px', borderRadius: 12,
                border: '1px solid var(--border)', background: 'white',
                color: 'var(--text-mid)', fontSize: 15, cursor: 'pointer',
              }}
            >
              Back
            </button>
            <button
              onClick={generate}
              disabled={loading}
              style={{
                flex: 2, padding: '13px', borderRadius: 12, border: 'none',
                background: loading ? '#CCC' : 'var(--teal)',
                color: 'white', fontSize: 15, fontWeight: 500,
                cursor: loading ? 'not-allowed' : 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                gap: 10, transition: 'background 0.2s',
              }}
            >
              {loading ? (
                <>
                  <span style={{
                    width: 16, height: 16,
                    border: '2.5px solid rgba(255,255,255,0.3)',
                    borderTopColor: 'white', borderRadius: '50%',
                    animation: 'spin 0.75s linear infinite',
                    display: 'inline-block', flexShrink: 0,
                  }} />
                  Generating Your Plan...
                </>
              ) : 'Generate My Business Plan'}
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: Plan Output */}
      {step === 3 && plan && (
        <div className="fade-up">
          <div style={{
            display: 'flex', justifyContent: 'space-between',
            alignItems: 'flex-start', marginBottom: 24, gap: 16,
          }}>
            <div>
              <h2 style={{ fontSize: 26, color: 'var(--teal)', lineHeight: 1.2, marginBottom: 5 }}>
                {businessName || 'Your Business Plan'}
              </h2>
              <p style={{ color: 'var(--text-light)', fontSize: 14 }}>
                Generated by Business Plan Genie
              </p>
            </div>
            <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
              <button
                onClick={downloadPlan}
                style={{
                  padding: '9px 18px', borderRadius: 10,
                  border: '1px solid var(--border)', background: 'white',
                  color: 'var(--text-mid)', fontSize: 13, cursor: 'pointer',
                  fontWeight: 500, whiteSpace: 'nowrap',
                }}
              >
                Download Plan
              </button>
              <button
                onClick={sharePlan}
                style={{
                  padding: '9px 18px', borderRadius: 10,
                  border: '1px solid #25D366', background: '#25D366',
                  color: 'white', fontSize: 13, cursor: 'pointer',
                  fontWeight: 500, whiteSpace: 'nowrap',
                }}
              >
                Share via WhatsApp
              </button>
            </div>
          </div>

          {/* Government Schemes */}
          <div style={{
            background: 'white', border: '1px solid var(--border)',
            borderRadius: 16, padding: 22, marginBottom: 24, boxShadow: 'var(--shadow)',
          }}>
            <h3 style={{ fontSize: 15, marginBottom: 16, color: 'var(--text-dark)' }}>
              Recommended Funding Schemes
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {SCHEMES.map(scheme => {
                const isMatch = plan.recommendedSchemes && plan.recommendedSchemes.some(
                  s => s.toLowerCase().includes(scheme.id.toLowerCase())
                )
                return (
                  <div
                    key={scheme.id}
                    style={{
                      padding: '14px 16px', borderRadius: 10,
                      background: isMatch ? '#F0FDF4' : '#FAFAF8',
                      border: `1px solid ${isMatch ? '#86EFAC' : 'var(--border)'}`,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                      <div style={{ minWidth: 0 }}>
                        <span style={{ fontWeight: 600, fontSize: 14, color: isMatch ? '#166534' : 'var(--text-mid)' }}>
                          {scheme.name}
                        </span>
                        {isMatch && (
                          <span style={{
                            fontSize: 11, background: '#DCFCE7', color: '#166534',
                            padding: '2px 7px', borderRadius: 20, marginLeft: 8, fontWeight: 500,
                          }}>
                            Recommended
                          </span>
                        )}
                        <p style={{ fontSize: 12, color: 'var(--text-light)', marginTop: 2 }}>{scheme.full}</p>
                      </div>
                      <span style={{
                        fontSize: 13, fontWeight: 500,
                        color: isMatch ? '#166534' : 'var(--text-light)',
                        whiteSpace: 'nowrap', flexShrink: 0,
                      }}>
                        {scheme.amount}
                      </span>
                    </div>
                    {isMatch && (
                      <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid #86EFAC' }}>
                        <p style={{ fontSize: 12, color: '#166534', marginBottom: 8 }}>
                          <strong>Subsidy:</strong> {scheme.subsidy}
                        </p>
                        <p style={{ fontSize: 12, color: '#166534', fontWeight: 600, marginBottom: 4 }}>Required Documents:</p>
                        <ul style={{ paddingLeft: 18, marginBottom: 10 }}>
                          {scheme.docs.map(doc => (
                            <li key={doc} style={{ fontSize: 12, color: '#166534', marginBottom: 2 }}>{doc}</li>
                          ))}
                        </ul>
                        <p style={{ fontSize: 12, color: '#166534' }}>
                          <strong>Next steps:</strong> {scheme.nextSteps}
                        </p>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>

          {/* Plan Sections */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 28 }}>
            {PLAN_SECTIONS.map(section => {
              const isOpen = openSections[section.key]
              return (
                <div
                  key={section.key}
                  style={{
                    background: 'white', border: '1px solid var(--border)',
                    borderRadius: 14, overflow: 'hidden',
                    boxShadow: isOpen ? 'var(--shadow)' : 'none', transition: 'box-shadow 0.2s',
                  }}
                >
                  <button
                    onClick={() => toggleSection(section.key)}
                    style={{
                      width: '100%', padding: '15px 20px',
                      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                      background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', gap: 12,
                    }}
                  >
                    <span style={{
                      fontWeight: 600, fontSize: 15, color: 'var(--text-dark)',
                      fontFamily: "'Playfair Display', serif",
                    }}>
                      {section.title}
                    </span>
                    <span style={{
                      color: 'var(--text-light)', fontSize: 20, lineHeight: 1,
                      transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                      transition: 'transform 0.2s', flexShrink: 0,
                    }}>
                      {'\u2304'}
                    </span>
                  </button>
                  {isOpen && (
                    <div style={{ padding: '4px 20px 18px', borderTop: '1px solid var(--border)' }}>
                      {editingSection === section.key ? (
                        <>
                          <textarea
                            value={editValue}
                            onChange={e => setEditValue(e.target.value)}
                            style={{
                              ...inputStyle, marginTop: 14, minHeight: 140,
                              resize: 'vertical', lineHeight: 1.65, fontSize: 14,
                            }}
                          />
                          <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                            <button
                              onClick={() => {
                                setPlan(prev => ({ ...prev, [section.key]: editValue }))
                                setEditingSection(null)
                              }}
                              style={{
                                padding: '8px 18px', borderRadius: 8, border: 'none',
                                background: 'var(--teal)', color: 'white',
                                fontSize: 13, fontWeight: 500, cursor: 'pointer',
                              }}
                            >
                              Save
                            </button>
                            <button
                              onClick={() => setEditingSection(null)}
                              style={{
                                padding: '8px 18px', borderRadius: 8,
                                border: '1px solid var(--border)', background: 'white',
                                color: 'var(--text-mid)', fontSize: 13, cursor: 'pointer',
                              }}
                            >
                              Cancel
                            </button>
                          </div>
                        </>
                      ) : (
                        <>
                          <p style={{ fontSize: 14, color: 'var(--text-mid)', lineHeight: 1.75, paddingTop: 14 }}>
                            {plan[section.key]}
                          </p>
                          <button
                            onClick={() => { setEditingSection(section.key); setEditValue(plan[section.key]) }}
                            style={{
                              marginTop: 10, padding: '6px 14px', borderRadius: 7,
                              border: '1px solid var(--border)', background: 'white',
                              color: 'var(--text-light)', fontSize: 12, cursor: 'pointer',
                            }}
                          >
                            Edit
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          <button
            onClick={resetApp}
            style={{
              width: '100%', padding: '14px', borderRadius: 12,
              border: '1px solid var(--border)', background: 'white',
              color: 'var(--text-mid)', fontSize: 15, cursor: 'pointer', fontWeight: 500,
            }}
          >
            Start a New Plan
          </button>
        </div>
      )}
    </div>
  )
}
