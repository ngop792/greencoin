import { NextResponse } from 'next/server'
import { GoogleGenerativeAI } from '@google/generative-ai'

const MODEL_NAME = 'gemini-1.5-flash'

const prompt = `You are an expert in waste management and recycling. Analyze this image and return only valid JSON with exactly these fields:
{
  "wasteType": "...",
  "quantity": "...",
  "confidence": ...
}
- "wasteType" should describe the main waste category.
- "quantity" should estimate the amount and include a unit (e.g. "2 kg", "1.5 liters").
- "confidence" should be a number between 0 and 1.
Do not include any extra explanation or text outside the JSON object.`

export async function POST(request: Request) {
  const apiKey = process.env.GOOGLE_API_KEY || process.env.NEXT_PUBLIC_GEMINI_API_KEY || process.env.NEXT_PUBLIC_GOOGLE_AI_API_KEY
  if (!apiKey) {
    return NextResponse.json({ error: 'Gemini API key is not configured. Please set GOOGLE_API_KEY or NEXT_PUBLIC_GEMINI_API_KEY in .env.local.' }, { status: 500 })
  }

  const body = await request.json()
  const { imageBase64, mimeType } = body
  if (!imageBase64) {
    return NextResponse.json({ error: 'Missing imageBase64' }, { status: 400 })
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey)
    const model = genAI.getGenerativeModel({ model: MODEL_NAME })

    const imagePart = {
      inlineData: {
        data: imageBase64,
        mimeType: mimeType || 'image/jpeg',
      },
    }

    const result = await model.generateContent([prompt, imagePart])
    const response = await result.response
    const text = await response.text()
    const parsed = JSON.parse(text)

    const { wasteType, quantity, confidence } = parsed
    if (!wasteType || !quantity || typeof confidence !== 'number') {
      return NextResponse.json({ error: 'Invalid AI response format', raw: parsed }, { status: 500 })
    }

    return NextResponse.json({ wasteType, quantity, confidence })
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    console.error('POST /api/gemini error:', message, error)
    return NextResponse.json({ error: 'Gemini processing failed', details: message }, { status: 500 })
  }
}
