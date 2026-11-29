import { handleUpload } from '@vercel/blob/client';
export default async function handler(req, res) {
  try {
    const r = await handleUpload({
      body: req.body, request: req,
      onBeforeGenerateToken: async (path, payload) => {
        if (process.env.SITE_CODE && payload !== process.env.SITE_CODE) throw new Error('Неверный код доступа');
        return {
          allowedContentTypes: ['image/jpeg','image/png','image/gif','image/webp','video/mp4','video/webm','application/pdf'],
          maximumSizeInBytes: 500 * 1024 * 1024, addRandomSuffix: true,
        };
      },
      onUploadCompleted: async () => {},
    });
    res.json(r);
  } catch (e) { res.status(400).json({ error: e.message }); }
}
