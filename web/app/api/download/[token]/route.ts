import { verifyDownloadToken } from "@/lib/license";

const PLATFORM_URLS: Record<string, string | undefined> = {
  "windows-x64-setup": process.env.DOWNLOAD_URL_WINDOWS_SETUP,
  "windows-x64-msi": process.env.DOWNLOAD_URL_WINDOWS_MSI,
};

interface Props {
  params: Promise<{ token: string }>;
}

export async function GET(req: Request, { params }: Props) {
  const { token } = await params;
  const payload = verifyDownloadToken(token);
  if (!payload) {
    return new Response("Invalid or expired download token", { status: 401 });
  }

  const platform = new URL(req.url).searchParams.get("platform") ?? "windows-x64-setup";
  const url = PLATFORM_URLS[platform];

  if (!url) {
    return new Response(
      "The Windows installer is not published yet. Check back soon or contact hello@chronosity.com.",
      { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } }
    );
  }

  return Response.redirect(url, 302);
}
