/**
 * Web build (used for the Playwright tests): the picker returns a data: URI,
 * which is already self-contained, so there is no cache file to copy.
 */
export async function keepPhoto(tempUri: string, _visitId: string): Promise<string> {
  return tempUri;
}
