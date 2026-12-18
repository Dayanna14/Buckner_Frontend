export const environment = {
    production: true,
    base: 'https://buckner-backend.onrender.com',
    // Cloudinary (subir fotos). Solo van el nombre de la nube y el "upload preset" sin firma:
    // no son secretos. La API secret de Cloudinary NUNCA va aquí.
    cloudinary: {
        cloudName: 'uv3sfpjk',
        uploadPreset: 'redbeca'
    }
};
