import { NextResponse } from 'next/server'
import { getTokenBalanceByEmail, transferTokens, getTokenTransferHistory } from '@/utils/db/actions'

export async function GET(request: Request) {
  const url = new URL(request.url)
  const email = url.searchParams.get('email')
  const history = url.searchParams.get('history') === 'true'

  if (!email) {
    return NextResponse.json({ error: 'Missing email query parameter' }, { status: 400 })
  }

  try {
    if (history) {
      const transfers = await getTokenTransferHistory(email)
      return NextResponse.json({ transfers })
    }

    const balance = await getTokenBalanceByEmail(email)
    return NextResponse.json({ balance })
  } catch (error: any) {
    console.error('GET /api/transfer error:', error)
    const message = error?.message || 'Unable to fetch token balance'
    const status = /not found/i.test(message) ? 404 : 500
    return NextResponse.json({ error: message }, { status })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { senderEmail, recipientEmail, amount } = body

    if (!senderEmail || !recipientEmail || !amount) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    const result = await transferTokens(senderEmail, recipientEmail, amount.toString())
    return NextResponse.json(result)
  } catch (error: any) {
    console.error('POST /api/transfer error:', error)
    return NextResponse.json({ error: error?.message || 'Unable to transfer tokens' }, { status: 500 })
  }
}
