import { NextResponse } from 'next/server'
import { createUser, getUserByEmail, updateUser } from '@/utils/db/actions'

export async function GET(request: Request) {
  const url = new URL(request.url)
  const rawEmail = url.searchParams.get('email')
  const email = rawEmail?.trim().toLowerCase() || ''

  if (!email) {
    return NextResponse.json({ error: 'Missing email query parameter' }, { status: 400 })
  }

  try {
    const user = await getUserByEmail(email)
    if (!user) {
      return NextResponse.json({ error: 'Email chưa đăng ký' }, { status: 404 })
    }
    return NextResponse.json({ user })
  } catch (error) {
    console.error('GET /api/users error:', error)
    return NextResponse.json({ error: 'Unable to fetch user' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { email, name, avatarUrl } = body

    if (!email) {
      return NextResponse.json({ error: 'Missing email in request body' }, { status: 400 })
    }

    const existingUser = await getUserByEmail(email)
    if (existingUser) {
      return NextResponse.json({ error: 'Email already registered. Vui lòng đăng nhập.', user: existingUser }, { status: 409 })
    }

    const user = await createUser(email, name || 'Anonymous', avatarUrl)
    if (!user) {
      return NextResponse.json({ error: 'Unable to create user' }, { status: 500 })
    }
    return NextResponse.json({ user })
  } catch (error) {
    console.error('POST /api/users error:', error)
    return NextResponse.json({ error: 'Unable to create user' }, { status: 500 })
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json()
    const { email: rawEmail, name, avatarUrl } = body
    const email = rawEmail?.trim().toLowerCase() || ''

    if (!email) {
      return NextResponse.json({ error: 'Missing email in request body' }, { status: 400 })
    }

    const existingUser = await getUserByEmail(email)
    if (!existingUser) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    const updatedUser = await updateUser(email, name, avatarUrl)
    if (!updatedUser) {
      return NextResponse.json({ error: 'Unable to update user' }, { status: 500 })
    }

    return NextResponse.json({ user: updatedUser })
  } catch (error) {
    console.error('PATCH /api/users error:', error)
    return NextResponse.json({ error: 'Unable to update user' }, { status: 500 })
  }
}
