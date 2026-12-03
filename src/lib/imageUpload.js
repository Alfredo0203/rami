const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

function startsWith(bytes, signature, offset = 0) {
  return signature.every((byte, index) => bytes[offset + index] === byte);
}

/**
 * Verifica que el archivo sea realmente una imagen leyendo sus primeros bytes
 * (firma del formato), no solo la extensión o el tipo que declara el navegador.
 * Lanza un Error con un mensaje listo para mostrar al usuario.
 */
export async function assertImageFile(file) {
  if (!file) throw new Error('No se seleccionó ningún archivo');
  if (file.size > MAX_IMAGE_BYTES) throw new Error('La imagen no puede pesar más de 5 MB');

  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const isJpeg = startsWith(bytes, [0xff, 0xd8, 0xff]);
  const isPng = startsWith(bytes, [0x89, 0x50, 0x4e, 0x47]);
  const isGif = startsWith(bytes, [0x47, 0x49, 0x46, 0x38]);
  const isWebp = startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) && startsWith(bytes, [0x57, 0x45, 0x42, 0x50], 8);

  if (!isJpeg && !isPng && !isGif && !isWebp) {
    throw new Error('El archivo no es una imagen válida (usa JPG, PNG, WEBP o GIF)');
  }
}