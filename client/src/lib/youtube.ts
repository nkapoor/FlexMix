export function extractYouTubeId(url: string): string | null {
  // Support regular YouTube videos, YouTube Shorts, and mobile URLs
  const patterns = [
    // Regular YouTube URLs
    /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/,
    // YouTube Shorts URLs
    /youtube\.com\/shorts\/([^"&?\/\s]{11})/,
    // Mobile YouTube URLs
    /m\.youtube\.com\/watch\?v=([^"&?\/\s]{11})/,
    // YouTube Music URLs
    /music\.youtube\.com\/watch\?v=([^"&?\/\s]{11})/
  ];
  
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) {
      return match[1];
    }
  }
  
  return null;
}

export function isValidYouTubeUrl(url: string): boolean {
  return extractYouTubeId(url) !== null;
}

export function isYouTubeShorts(url: string): boolean {
  return url.includes('/shorts/');
}

export function normalizeYouTubeUrl(url: string): string {
  const videoId = extractYouTubeId(url);
  if (!videoId) return url;
  
  // Always return the standard YouTube watch URL for consistency
  return `https://www.youtube.com/watch?v=${videoId}`;
}

export function getYouTubeThumbnail(youtubeId: string): string {
  return `https://img.youtube.com/vi/${youtubeId}/maxresdefault.jpg`;
}
