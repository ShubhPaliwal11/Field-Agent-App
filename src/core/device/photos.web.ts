/**
 * Web build (used for the Playwright tests): the picker returns a blob: URL,
 * which dies on reload. Turn it into a self-contained data: URL instead.
 */
export async function keepPhoto(tempUri: string, _visitId: string): Promise<string> {
  if (tempUri.startsWith('data:')) return tempUri;
  const blob = await (await fetch(tempUri)).blob();
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error("Couldn't read the photo"));
    reader.readAsDataURL(blob);
  });
}
