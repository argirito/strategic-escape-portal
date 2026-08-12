// Temporary, one-off verification script for the Vercel Blob setup task.
// Not part of any feature. Run with:
//   npx tsx --env-file=.env.local scripts/verify-blob.ts
// Confirms put()/del() work against the real store, the returned URL is
// publicly fetchable, and del() actually removes it (URL 404s afterward).

import { put, del } from '@vercel/blob'

const run = async () => {
  const content = `verify-blob ${new Date().toISOString()}`

  console.log('Uploading test blob...')
  const blob = await put('verify-blob-test.txt', content, {
    access: 'public',
    addRandomSuffix: true
  })
  console.log('Uploaded:', blob.url)

  const fetched = await fetch(blob.url)
  if (!fetched.ok) {
    throw new Error(`Expected 200 fetching the blob, got ${fetched.status}`)
  }
  const fetchedText = await fetched.text()
  if (fetchedText !== content) {
    throw new Error('Fetched content does not match what was uploaded.')
  }
  console.log('Fetched content matches what was uploaded.')

  console.log('Deleting test blob...')
  await del(blob.url)

  const afterDelete = await fetch(blob.url)
  if (afterDelete.status !== 404) {
    throw new Error(
      `Expected 404 after deletion, got ${afterDelete.status}. The blob may still exist.`
    )
  }
  console.log('Confirmed the blob is gone after del() (404).')

  console.log('\nAll checks passed.')
}

run().catch((error) => {
  console.error('Verification failed:', error)
  process.exit(1)
})
