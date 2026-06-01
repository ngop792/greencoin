import { NextResponse } from 'next/server'
import { createReport, getRecentReports, getReportsByUserId } from '@/utils/db/actions'

export async function GET(request: Request) {
  const url = new URL(request.url)
  const limit = Number(url.searchParams.get('limit') || '10')
  const userId = url.searchParams.get('userId')

  try {
    const reports = userId
      ? await getReportsByUserId(Number(userId))
      : await getRecentReports(limit)

    const formatted = reports.map((report) => ({
      ...report,
      createdAt: report.createdAt instanceof Date ? report.createdAt.toISOString() : report.createdAt,
    }))
    return NextResponse.json({ reports: formatted })
  } catch (error) {
    console.error('GET /api/reports error:', error)
    return NextResponse.json({ error: 'Unable to fetch reports' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { userId, location, wasteType, amount, imageUrl, verificationResult } = body

    if (!userId || !location || !wasteType || !amount) {
      return NextResponse.json({ error: 'Missing required report fields' }, { status: 400 })
    }

    const report = await createReport(
      Number(userId),
      location,
      wasteType,
      amount,
      imageUrl,
      undefined,
      verificationResult
    )

    if (!report) {
      return NextResponse.json({ error: 'Failed to create report' }, { status: 500 })
    }

    const formattedReport = {
      ...report,
      createdAt: report.createdAt instanceof Date ? report.createdAt.toISOString() : report.createdAt,
    }

    return NextResponse.json({ report: formattedReport }, { status: 201 })
  } catch (error) {
    console.error('POST /api/reports error:', error)
    return NextResponse.json({ error: 'Unable to create report' }, { status: 500 })
  }
}
