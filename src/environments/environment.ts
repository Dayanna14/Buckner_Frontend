export const environment = {
    production: true,
    base: 'https://buckner-backend.onrender.com',
    // Fotos de evidencia (Supabase Storage). La publishable key es pública por diseño; NUNCA poner aquí la secret key.
    supabase: {
        url: 'https://wvekqsaveoifmrlqinpx.supabase.co',
        anonKey: 'sb_publishable_AGEQbhmY6idRqdkuQHwuJg_MHZMv4DG',
        bucket: 'evidencias',
    },
    // Cloudinary (subir fotos). Solo van el nombre de la nube y el "upload preset" sin firma:
    // no son secretos. La API secret de Cloudinary NUNCA va aquí.
    cloudinary: {
        cloudName: 'uv3sfpjk',
        uploadPreset: 'redbeca'
    }
};
