import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
    title: 'Keletch | Full Stack Developer',
    description: 'Portafolio interactivo de Keletch: aplicaciones web de principio a fin con Next.js, Astro, Supabase y Cloudflare, arquitectura, seguridad y DevOps.',
};

export default function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <html lang="es">
            <body>{children}</body>
        </html>
    );
}
