/** @type {import('next').NextConfig} */
const nextConfig = {
  // Smaller copies of the photos in Supabase storage, made by Vercel at /_next/image.
  // supabaseImgUrl() (lib/supabase/imageUrl.ts) builds those addresses, so an <Image> that shows one, or a
  // photo from any other site, needs the `unoptimized` prop.
  images: {
    remotePatterns: [{
      protocol: 'https',
      hostname: new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname,
      pathname: '/storage/v1/object/public/**',
    }],
    // The only widths allowed: keep the same as WIDTHS in lib/supabase/imageUrl.ts
    imageSizes: [96],
    deviceSizes: [400, 640, 1200, 1600],
    minimumCacheTTL: 60 * 60 * 24 * 31,   // keep each copy 31 days
  },
  // Homestays whose address was renamed: Google and old shared links go to the current page (301, permanent)
  async redirects() {
    return [
      { source: '/homestays/aranya-home-stay',         destination: '/homestays/aranya-homestay',         statusCode: 301 },
      { source: '/homestays/nisarga-mani-jungle-camp', destination: '/homestays/nisargs-mani-jungle-camp', statusCode: 301 },
    ]
  },
}

export default nextConfig