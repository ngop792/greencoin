import { NextResponse } from 'next/server'
import { promises as fs } from 'fs'
import path from 'path'

export async function POST(request: Request) {
  try {
    const formData = await request.formData()
    const avatar = formData.get('avatar')

    if (!avatar || !(avatar instanceof File)) {
      return NextResponse.json({ error: 'Không tìm thấy file avatar' }, { status: 400 })
    }

    if (!avatar.type.startsWith('image/')) {
      return NextResponse.json({ error: 'Vui lòng tải lên một file ảnh' }, { status: 400 })
    }

    const maxSizeInBytes = 2 * 1024 * 1024
    if (avatar.size > maxSizeInBytes) {
      return NextResponse.json({ error: 'Kích thước ảnh tối đa 2MB' }, { status: 400 })
    }

    const avatarsDir = path.join(process.cwd(), 'public', 'avatars')
    await fs.mkdir(avatarsDir, { recursive: true })

    const sanitizedFileName = avatar.name.replace(/[^a-zA-Z0-9.\-_]/g, '_')
    const timestamp = Date.now()
    const fileName = `${timestamp}-${sanitizedFileName}`
    const filePath = path.join(avatarsDir, fileName)

    const buffer = Buffer.from(await avatar.arrayBuffer())

    const cloudName = process.env.CLOUDINARY_CLOUD_NAME
    const uploadPreset = process.env.CLOUDINARY_UPLOAD_PRESET

    if (cloudName && uploadPreset) {
      const cloudUrl = `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`
      const uploadData = new FormData()
      uploadData.append('file', new Blob([buffer], { type: avatar.type }), avatar.name)
      uploadData.append('upload_preset', uploadPreset)
      uploadData.append('folder', 'greencoin_avatars')

      const cloudRes = await fetch(cloudUrl, {
        method: 'POST',
        body: uploadData,
      })

      const cloudJson = await cloudRes.json()
      if (!cloudRes.ok) {
        console.error('Cloudinary upload failed:', cloudJson)
        throw new Error(cloudJson.error?.message || 'Cloudinary upload failed')
      }

      return NextResponse.json({ url: cloudJson.secure_url })
    }

    await fs.writeFile(filePath, buffer)
    return NextResponse.json({ url: `/avatars/${fileName}` })
  } catch (error) {
    console.error('POST /api/avatar error:', error)
    return NextResponse.json({ error: 'Không thể tải lên avatar' }, { status: 500 })
  }
}
