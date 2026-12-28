import { S3Client, PutObjectCommand, HeadObjectCommand } from "@aws-sdk/client-s3"
import crypto from "crypto"

const endpoint = process.env.S3_ENDPOINT
const region = process.env.S3_REGION
const accessKeyId = process.env.S3_ACCESS_KEY_ID
const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY

if (!endpoint || !region || !accessKeyId || !secretAccessKey) {
  throw new Error("Не настроены переменные S3 в .env.local")
}

const client = new S3Client({
  region,
  endpoint,
  forcePathStyle: true,
  credentials: {
    accessKeyId,
    secretAccessKey,
  },
})

const MIME_TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
}

export type S3ObjectLocation = {
  bucket: string
  key: string
}

export function parseS3ObjectUrl(value: string): S3ObjectLocation | null {
  try {
    const url = new URL(value)
    const endpointUrl = new URL(endpoint!)

    if (url.origin !== endpointUrl.origin) return null

    const basePath = endpointUrl.pathname.replace(/\/+$/, "")
    if (basePath && !url.pathname.startsWith(`${basePath}/`)) return null

    const relativePath = url.pathname.slice(basePath.length).replace(/^\/+/, "")
    const separator = relativePath.indexOf("/")

    if (separator <= 0 || separator === relativePath.length - 1) return null

    const bucket = decodeURIComponent(relativePath.slice(0, separator))
    const key = decodeURIComponent(relativePath.slice(separator + 1))

    const allowedBuckets = [
      process.env.S3_BUCKET_GAMES,
      process.env.S3_BUCKET_USERCONTENT,
    ].filter(Boolean)

    if (!allowedBuckets.includes(bucket)) return null

    return { bucket, key }
  } catch {
    return null
  }
}

export async function getS3ObjectSize(bucket: string, key: string): Promise<number | null> {
  try {
    const result = await client.send(
      new HeadObjectCommand({
        Bucket: bucket,
        Key: key,
      })
    )

    return Number(result.ContentLength ?? 0)
  } catch {
    return null
  }
}

export async function uploadImageToS3(
  file: File,
  bucket: string,
  prefix: string
): Promise<string> {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? ""
  const contentType = MIME_TYPES[ext]

  if (!contentType) {
    throw new Error("Поддерживаются только jpg, png, webp и gif")
  }

  const key = `${prefix.replace(/^\/+|\/+$/g, "")}/${crypto.randomUUID()}.${ext}`
  const buffer = Buffer.from(await file.arrayBuffer())

  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: buffer,
      ContentType: contentType,
      ACL: "public-read",
      CacheControl: "public, max-age=31536000, immutable",
    })
  )

  return `${process.env.S3_ENDPOINT!.replace(/\/+$/, "")}/${bucket}/${key}`
}

export function getS3Bucket(name: "games" | "usercontent"): string {
  const bucket =
    name === "games"
      ? process.env.S3_BUCKET_GAMES
      : process.env.S3_BUCKET_USERCONTENT

  if (!bucket) {
    throw new Error(`Не задан S3_BUCKET_${name.toUpperCase()}`)
  }

  return bucket
}
