const { app, BrowserWindow, clipboard, dialog, ipcMain } = require("electron");
const fs = require("node:fs/promises");
const path = require("node:path");
const mammoth = require("mammoth");
const WordExtractor = require("word-extractor");

const supportedExtensions = new Set([".doc", ".docx", ".md", ".txt"]);

let mainWindow = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 980,
    minHeight: 680,
    title: "Dialogue Formatter",
    backgroundColor: "#f8fbff",
    webPreferences: {
      preload: path.join(__dirname, "../preload/preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });

  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(path.join(__dirname, "../../dist/index.html"));
  }
}

async function readTextFile(filePath) {
  const extension = path.extname(filePath).toLowerCase();

  if (!supportedExtensions.has(extension)) {
    throw new Error("Unsupported file type.");
  }

  if (extension === ".docx") {
    const result = await mammoth.extractRawText({ path: filePath });
    return result.value;
  }

  if (extension === ".doc") {
    const extractor = new WordExtractor();
    const document = await extractor.extract(filePath);
    return document.getBody();
  }

  return fs.readFile(filePath, "utf8");
}

ipcMain.handle("dialogue:open-file", async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ["openFile"],
    filters: [
      {
        name: "Text and Word documents",
        extensions: ["doc", "docx", "md", "txt"]
      }
    ]
  });

  if (result.canceled || result.filePaths.length === 0) {
    return { canceled: true };
  }

  const filePath = result.filePaths[0];
  const text = await readTextFile(filePath);

  return {
    canceled: false,
    fileName: path.basename(filePath),
    filePath,
    text
  };
});

ipcMain.handle("dialogue:save-file", async (_event, payload) => {
  const defaultFileName = payload?.defaultFileName || "dialogue_output.txt";
  const content = typeof payload?.content === "string" ? payload.content : "";

  const result = await dialog.showSaveDialog(mainWindow, {
    defaultPath: defaultFileName,
    filters: [
      {
        name: "Text File",
        extensions: ["txt"]
      }
    ]
  });

  if (result.canceled || !result.filePath) {
    return { canceled: true };
  }

  await fs.writeFile(result.filePath, content, "utf8");

  return {
    canceled: false,
    filePath: result.filePath
  };
});

ipcMain.handle("clipboard:write-text", async (_event, text) => {
  clipboard.writeText(typeof text === "string" ? text : "");
  return true;
});

app.whenReady().then(() => {
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
