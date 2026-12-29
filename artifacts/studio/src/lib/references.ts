import { samplePath } from './samples';

export const references = [
  { name: 'Curly taper', src: samplePath(1, 'after') },
  { name: 'Textured crop', src: samplePath(2, 'after') },
  { name: 'Waves fade', src: samplePath(3, 'after') },
];

export async function sampleData(path: string) {
  const response = await fetch(path);
  if (!response.ok) throw Error('The sample could not be loaded. Check your connection.');
  const blob = await response.blob();
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}
