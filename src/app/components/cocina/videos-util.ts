// Videos de cómo se prepara cada plato de la casa (YouTube, se ven dentro de la app).
// Los links cortos de TikTok de la lista original (vm.tiktok.com) ya no abren el video:
// TikTok los manda a su portada. Por eso cada plato tiene un video de YouTube elegido y revisado
// (que exista, que sea de ese plato y que se pueda ver dentro de otras páginas).
// Viven solo en el front: el backend no tiene columna de video y no se modifica.
// Para cambiar el video de un plato: reemplaza su código (lo que va después de "watch?v=" en YouTube).
const VIDEOS: [plato: string, idYoutube: string, canal: string][] = [
  ["Adobo arequipeño", "5MYTXdeckAQ", "El sabor de Verónica"],
  ["Adobo de cerdo", "gDn4_8A92z4", "Sazón y Corazón"],
  ["Aguadito de pollo", "cB2b99dh5CY", "Sazón y Corazón"],
  ["Ají de gallina", "jAglpVTpZi8", "Sazón y Corazón"],
  ["Arroz a lo pobre", "cS640CnllUI", "Buenazo"],
  ["Arroz con chancho", "GYIJPUF2udE", "Sazón y Corazón"],
  ["Arroz con pollo", "H6lgxgEWIs8", "Sazón y Corazón"],
  ["Arroz tapado", "eM5S9snAhu0", "Abelca"],
  ["Carapulcra", "no5l20i8WnM", "Sazón y Corazón"],
  ["Cau cau", "QNCIDtoNmZ8", "Sazón y Corazón"],
  ["Cau cau de carne", "Vr0h9_w-ias", "Cocina con JM´S"],
  ["Causa acevichada", "IcsVOMdeFDA", "A comer"],
  ["Causa de atún", "VEZXdQCS9FU", "Sazón y Corazón"],
  ["Causa de pollo", "gtCIqYUCekU", "Sazón y Corazón"],
  ["Causa limeña", "gtCIqYUCekU", "Sazón y Corazón"],
  ["Ceviche y chicharrón de pota", "lhuLXKUWaBQ", "Abelca"],
  ["Chaufa a lo pobre", "8qSxSvcquAQ", "Josue Camargo TV"],
  ["Chuleta frita", "ZmI8r-YeTms", "Aprendiendo a Cocinar como Mama"],
  ["Encebollado de atún", "H9etHwLkEdM", "Y hoy qué comemos "],
  ["Ensalada rusa con carne frita", "Ax3KvW8nUAc", "SONQU"],
  ["Ensalada rusa con chuleta ahumada", "Hk25cLwxlHg", "Sazón y Corazón"],
  ["Ensalada rusa con pollo apanado", "Ax3KvW8nUAc", "SONQU"],
  ["Escabeche de pescado", "SPsLe5ac4Hg", "Sabor Peruano"],
  ["Escabeche de pollo", "g8AcNpwF-HY", "MIKUYMAN COCINA"],
  ["Estofado de pollo", "eUdE-C9Oizg", "Sazón y Corazón"],
  ["Estofado de res", "39d9fGWD6V4", "Sazón y Corazón"],
  ["Fetuccini al estofado de res", "26o8nBNyQCg", "Sabroso"],
  ["Frejol castilla con cerdo", "a4uV1OmW4hA", "Qué cocino? con Rossy"],
  ["Frejol panamito con pechuga salteada", "XvTC_PCfBKk", "Cocina Práctica con Claudia"],
  ["Garbanzo a la española", "p7SeaTL9grs", "Abelca"],
  ["Guiso de frejoles", "hfvlzOIj6bo", "Cecilia Tupac"],
  ["Guiso de lentejas con carne", "XvCIaMwLZcM", "Sazón y Corazón"],
  ["Guiso de lentejas con cerdo", "XvCIaMwLZcM", "Sazón y Corazón"],
  ["Guiso de lentejas con chuleta", "AVfZtIH6wt0", "Abelca"],
  ["Guiso de lentejas con pollo", "rMequ-QOHQs", "La Receta del buen sabor"],
  ["Guiso de lentejas con pollo frito", "wCfKfPFj8SQ", "Cecilia Tupac"],
  ["Guiso de menestras con carne", "A7WDVry5Fjw", "Recetas Chavely - Comida Peruana"],
  ["Lentejas con huevo frito", "z-4vcCM3qig", "Ruben Tupiño"],
  ["Locro de zapallo", "io0oeAMRxMc", "Abelca"],
  ["Lomo saltado", "sWXRJbGi6yQ", "Sazón y Corazón"],
  ["Mac & cheese", "Xxu3hP-YKuw", "Cocina Guru"],
  ["Menestrón", "oguEV4rvYLk", "Sazón y Corazón"],
  ["Milanesa de pescado con arvejitas", "yCgX2wTe4gM", "Delicias Cusqueñas Perú"],
  ["Milanesa de pescado con lentejitas", "pTPlFlm_rZo", "Abelca"],
  ["Milanesa de pescado con pallares", "yCgX2wTe4gM", "Delicias Cusqueñas Perú"],
  ["Mondonguito a la italiana", "0K3SVByhoDc", "Sazón y Corazón"],
  ["Ocopa", "IIfkUnKHmBk", "Sazón y Corazón"],
  ["Olluquito con carne", "FYK94g0HIK8", "Sazón y Corazón"],
  ["Pescado a la plancha", "IKvMxQYAb-o", "DAP"],
  ["Picante de carne", "uq02BD38mVs", "Sazón y Corazón"],
  ["Pollada", "kpBylsOD5mY", "A comer"],
  ["Pollo a la chiclayana", "HTGQ__W5UDo", "Abelca"],
  ["Pollo a la Coca Cola con puré", "L72vBP1IUVw", "Abelca"],
  ["Pollo a la crema", "2kP28dY_w7w", "KWA"],
  ["Pollo a la mostaza", "OLNJU1RgQ_I", "Buenazo"],
  ["Pollo a la olla", "MxX0vK1cuHM", "Cecilia Tupac"],
  ["Pollo a la plancha", "qCfq43nfVt0", "Cecilia Tupac"],
  ["Pollo al ajo", "knePOLRdYhM", "La Peruanita Express"],
  ["Pollo al ají", "CAdLmZMPbCk", "Sazón y Corazón"],
  ["Pollo al horno", "8i57L8PSv9Q", "Cecilia Tupac"],
  ["Pollo al maní", "5HcOyyTpHx0", "Sazón y Corazón"],
  ["Pollo al sillao", "4Lbb9-nPr2g", "Giacomo Bocchio"],
  ["Pollo guisado", "WUvWs0YABDc", "Recetas y Más TV"],
  ["Salpicón de atún", "wAgmGE_1KaA", "Entre Sazones"],
  ["Seco a la norteña", "eg_ArSp1mvA", "Gustitos Caseros"],
  ["Seco de cordero", "5Yp40OnHiSM", "La Sazón de Mamá"],
  ["Seco de res con yuca", "rMsbGQ2xw-M", "Sazón y Corazón"],
  ["Sopa criolla", "2b8Sr18SZkg", "A comer"],
  ["Sopa de pollo", "sKs_6lZAiHo", "SONQU"],
  ["Sudado de pescado", "QRp8563Mytc", "Sazón y Corazón"],
  ["Tallarines a la huancaína con lomo saltado", "yakClB540WQ", "SONQU"],
  ["Tallarines a la ocopa con asado", "OjgkLJzTZAs", "Pedrito Quispe Oficial"],
  ["Tallarines a lo Alfredo", "3yHK-vwIuTA", "A comer"],
  ["Tallarines rojos con pollo", "9Vg4LIB3-KA", "Sazón y Corazón"],
  ["Tallarines saltados de pollo", "U68guUA4P9Q", "Comer La Vanguardia"],
  ["Tallarines verdes con bistec apanado", "10hjaIq5JK8", "Nelly Rossinelli"],
  ["Tallarines verdes con chancho frito", "AJ0byCzKjwQ", "Ají Causa"],
  ["Tallarines verdes con huancaína", "g-lQnMhnOpw", "Tragaldabas Profesionales"],
  ["Tortilla de atún", "46ptJc8QbbM", "Cecilia Tupac"],
];

// Compara sin tildes ni mayúsculas: "Ají de gallina" = "aji de gallina"
const clave = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const MAPA = new Map(VIDEOS.map(([p, id, canal]) => [clave(p), { id, canal }]));

export interface VideoPlato {
  plato: string;
  id: string;
  canal: string;
  /** Para verlo dentro de la app (modo sin cookies de YouTube) */
  embed: string;
  /** Para abrirlo en YouTube */
  link: string;
}

/** Video de cómo se prepara el plato, o null si no tiene. */
export function videoDe(nombrePlato: string | null | undefined): VideoPlato | null {
  if (!nombrePlato?.trim()) return null;
  const v = MAPA.get(clave(nombrePlato));
  if (!v) return null;
  return {
    plato: nombrePlato.trim(),
    id: v.id,
    canal: v.canal,
    embed: `https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1&rel=0&modestbranding=1&playsinline=1`,
    link: `https://www.youtube.com/watch?v=${v.id}`,
  };
}
