/// <reference types="vite/client" />

interface ImportedTextFile {
  canceled: true;
}

interface ImportedTextFileSuccess {
  canceled: false;
  fileName: string;
  filePath: string;
  text: string;
}

interface SavedTextFile {
  canceled: true;
}

interface SavedTextFileSuccess {
  canceled: false;
  filePath: string;
}

interface DialogueApi {
  openFile: () => Promise<ImportedTextFile | ImportedTextFileSuccess>;
  saveFile: (payload: {
    content: string;
    defaultFileName: string;
  }) => Promise<SavedTextFile | SavedTextFileSuccess>;
  writeClipboard: (text: string) => Promise<boolean>;
}

interface Window {
  dialogueApi?: DialogueApi;
}
