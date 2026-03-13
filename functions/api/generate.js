export async function onRequestPost(context) {
  const { request, env } = context

  let body
  try {
    body = await request.json()
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid request body' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    })
  }

  const { idea, businessName, qaAnswers } = body

  if (!idea || !qaAnswers) {
    return new Response(JSON.stringify({ error: 'Missing required fields' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    })
  }

  const prompt = `You are Business Plan Genie, a friendly AI business plan coach helping low-literacy micro-entrepreneurs in India create formal, bankable business plans. Use simple, encouraging language with short sentences.

Generate a complete, bankable business plan based on this entrepreneur's answers:

Business Idea: ${idea}
${businessName ? `Business Name: ${businessName}` : ''}
Customers & Market: ${qaAnswers.customers || 'Not specified'}
Products & Pricing: ${qaAnswers.products || 'Not specified'}
Monthly Costs: ${qaAnswers.costs || 'Not specified'}
Expected Monthly Revenue: ${qaAnswers.revenue || 'Not specified'}
Funding Need: ${qaAnswers.funding || 'Not specified'}

Government scheme eligibility rules:
- PMEGP: manufacturing/service/trading enterprises, up to Rs. 50L, 15-35% subsidy
- PMMY Mudra: any micro enterprise needing up to Rs. 10L, no collateral required
- PMFME: existing micro food processing enterprises, up to Rs. 10L, 35% subsidy
- PM SVANidhi: street vendors needing working capital up to Rs. 50,000
- Stand-Up India: SC/ST or women entrepreneurs, Rs. 10L to 1 Cr, greenfield enterprise

Return ONLY a valid JSON object with exactly these keys, no markdown, no extra text:
{
  "executiveSummary": "2-3 paragraph compelling summary",
  "problemStatement": "The specific problem this business solves",
  "solution": "How this business solves it and why it works",
  "marketAnalysis": "Target market, customer profile, and demand in India with realistic numbers",
  "competitiveAdvantage": "What makes this business unique from competitors",
  "operationalPlan": "How the business will run day to day, supply chain, staffing",
  "financialProjections": "Year 1-3 revenue projections with specific numbers in INR, key assumptions",
  "fundingRequirement": "Exact breakdown of how the requested funding will be used",
  "teamOverview": "Team structure, key roles, and relevant experience",
  "impactStatement": "Social and economic impact on the local community and alignment with government priorities",
  "recommendedSchemes": ["list", "of", "applicable", "scheme", "names", "from: PMEGP, PMMY Mudra, PMFME, PM SVANidhi, Stand-Up India"]
}`

  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${env.GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        max_tokens: 4096,
        temperature: 0.7,
        messages: [{ role: 'user', content: prompt }]
      })
    })

    const data = await response.json()

    if (!response.ok) {
      return new Response(JSON.stringify({ error: data.error?.message || 'Generation failed' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      })
    }

    const text = data.choices[0].message.content
    const clean = text.replace(/```json|```/g, '').trim()
    const plan = JSON.parse(clean)

    return new Response(JSON.stringify({ plan }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    })
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message || 'Something went wrong' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    })
  }
}
