import { Directory, File, Paths } from 'expo-file-system';

/**
 * The camera hands back a file in the cache directory, which the OS may clear.
 * Copy it into the app's document directory before the visit is saved.
 */
export async function keepPhoto(tempUri: string, visitId: string): Promise<string> {
  const dir = new Directory(Paths.document, 'visit-photos');
  dir.create({ idempotent: true, intermediates: true });
  const dest = new File(dir, `${visitId}.jpg`);
  if (dest.exists) dest.delete();
  await new File(tempUri).copy(dest);
  return dest.uri;
}
