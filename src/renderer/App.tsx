import {
  AlertTriangle,
  CheckCircle2,
  Clock3,
  Copy,
  FileDown,
  FileText,
  FolderOpen,
  Languages,
  RotateCcw,
  Save,
  Sparkles,
  Trash2
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { createOutputFileName, extractDialogues } from "../shared/dialogue.mjs";

type Language = "ja" | "zh";

type WarningItem = {
  type: "unmatchedClose" | "unclosedOpen";
  line: number;
  column: number;
  snippet: string;
};

type HistoryItem = {
  id: string;
  createdAt: string;
  source: string;
  input: string;
  output: string;
  warnings: WarningItem[];
};

const HISTORY_KEY = "dialogue_formatter_history_v1";
const LANGUAGE_KEY = "dialogue_formatter_language_v1";

const labels = {
  ja: {
    title: "台詞フォーマッター",
    subtitle: "「」抽出",
    language: "言語",
    input: "入力",
    output: "出力",
    history: "履歴",
    import: "読み込み",
    format: "整形",
    copy: "コピー",
    save: "保存",
    export: "書き出し",
    clear: "クリア",
    restore: "復元",
    manualSource: "直接入力",
    emptyInput: "入力が空です",
    noDialogue: "未检测到台词",
    copied: "コピーしました",
    saved: "保存しました",
    imported: "読み込みました",
    restored: "復元しました",
    formatted: "抽出しました",
    needFix: "修正が必要です",
    outputPlaceholder: " ",
    inputPlaceholder: "「セリフ」を含むテキスト",
    noHistory: "履歴なし",
    loadFailed: "読み込みに失敗しました",
    saveFailed: "保存に失敗しました",
    copyFailed: "コピーに失敗しました",
    warningUnclosedOpen: "閉じていない開始引用符",
    warningUnmatchedClose: "対応しない終了引用符"
  },
  zh: {
    title: "台词格式化工具",
    subtitle: "「」提取",
    language: "语言",
    input: "输入",
    output: "输出",
    history: "历史记录",
    import: "导入",
    format: "格式化",
    copy: "复制",
    save: "保存",
    export: "导出",
    clear: "清空",
    restore: "恢复",
    manualSource: "直接输入",
    emptyInput: "输入为空",
    noDialogue: "未检测到台词",
    copied: "已复制",
    saved: "已保存",
    imported: "已导入",
    restored: "已恢复",
    formatted: "已提取",
    needFix: "需要修改文本",
    outputPlaceholder: " ",
    inputPlaceholder: "包含「台词」的文本",
    noHistory: "暂无历史记录",
    loadFailed: "导入失败",
    saveFailed: "保存失败",
    copyFailed: "复制失败",
    warningUnclosedOpen: "未闭合的开始引号",
    warningUnmatchedClose: "未匹配的结束引号"
  }
} satisfies Record<Language, Record<string, string>>;

function loadHistory(): HistoryItem[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 10) : [];
  } catch {
    return [];
  }
}

function saveHistory(history: HistoryItem[]) {
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, 10)));
}

function getSavedLanguage(): Language {
  const saved = localStorage.getItem(LANGUAGE_KEY);
  return saved === "zh" ? "zh" : "ja";
}

function formatHistoryTime(value: string, language: Language) {
  return new Intl.DateTimeFormat(language === "ja" ? "ja-JP" : "zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(value));
}

function compactPreview(text: string) {
  const compact = text.replace(/\s+/g, " ").trim();
  if (!compact) return "—";
  return compact.length > 88 ? `${compact.slice(0, 88)}...` : compact;
}

function App() {
  const [language, setLanguage] = useState<Language>(() => getSavedLanguage());
  const [inputText, setInputText] = useState("");
  const [outputText, setOutputText] = useState("");
  const [warnings, setWarnings] = useState<WarningItem[]>([]);
  const [history, setHistory] = useState<HistoryItem[]>(() => loadHistory());
  const [source, setSource] = useState(labels.ja.manualSource);
  const [status, setStatus] = useState("");

  const t = labels[language];

  useEffect(() => {
    localStorage.setItem(LANGUAGE_KEY, language);
    if (source === labels.ja.manualSource || source === labels.zh.manualSource) {
      setSource(labels[language].manualSource);
    }
  }, [language, source]);

  useEffect(() => {
    const result = extractDialogues(inputText);
    const nextWarnings = result.warnings as WarningItem[];

    setOutputText(result.output);
    setWarnings(nextWarnings);

    if (!inputText.trim()) {
      setStatus("");
    } else if (!result.hasAnyQuote) {
      setStatus(t.noDialogue);
    } else if (nextWarnings.length > 0) {
      setStatus(t.needFix);
    } else {
      setStatus(`${t.formatted} ${result.quoteCount}`);
    }
  }, [inputText, t.emptyInput, t.formatted, t.needFix, t.noDialogue]);

  const warningText = useMemo(() => {
    return warnings.map((warning) => {
      const typeLabel =
        warning.type === "unclosedOpen" ? t.warningUnclosedOpen : t.warningUnmatchedClose;
      return `${typeLabel} · ${warning.line}:${warning.column} · ${warning.snippet}`;
    });
  }, [t, warnings]);

  function pushHistory(item: HistoryItem) {
    const next = [item, ...history].slice(0, 10);
    setHistory(next);
    saveHistory(next);
  }

  function runFormat() {
    const result = extractDialogues(inputText);
    const nextWarnings = result.warnings as WarningItem[];

    setOutputText(result.output);
    setWarnings(nextWarnings);

    if (!inputText.trim()) {
      setStatus(t.emptyInput);
    } else if (!result.hasAnyQuote) {
      setStatus(t.noDialogue);
    } else if (nextWarnings.length > 0) {
      setStatus(t.needFix);
    } else {
      setStatus(`${t.formatted} ${result.quoteCount}`);
    }

    pushHistory({
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      source,
      input: inputText,
      output: result.output,
      warnings: nextWarnings
    });
  }

  async function importFile() {
    try {
      const result = await window.dialogueApi?.openFile();
      if (!result || result.canceled) return;

      setInputText(result.text);
      setOutputText("");
      setWarnings([]);
      setSource(result.fileName);
      setStatus(`${t.imported}: ${result.fileName}`);
    } catch (error) {
      setStatus(`${t.loadFailed}: ${(error as Error).message}`);
    }
  }

  async function copyOutput() {
    try {
      await window.dialogueApi?.writeClipboard(outputText);
      setStatus(t.copied);
    } catch {
      try {
        await navigator.clipboard.writeText(outputText);
        setStatus(t.copied);
      } catch {
        setStatus(t.copyFailed);
      }
    }
  }

  async function saveOutput() {
    try {
      const result = await window.dialogueApi?.saveFile({
        content: outputText,
        defaultFileName: createOutputFileName()
      });
      if (!result || result.canceled) return;
      setStatus(t.saved);
    } catch (error) {
      setStatus(`${t.saveFailed}: ${(error as Error).message}`);
    }
  }

  function clearAll() {
    setInputText("");
    setOutputText("");
    setWarnings([]);
    setSource(t.manualSource);
    setStatus("");
  }

  function restoreHistory(item: HistoryItem) {
    setInputText(item.input);
    setOutputText(item.output);
    setWarnings(item.warnings || []);
    setSource(item.source);
    setStatus(t.restored);
  }

  function clearHistory() {
    setHistory([]);
    saveHistory([]);
  }

  return (
    <main className="app-shell">
      <header className="app-header">
        <div className="brand-block">
          <div className="brand-mark" aria-hidden="true">
            「」
          </div>
          <div>
            <h1>{t.title}</h1>
            <p>{t.subtitle}</p>
          </div>
        </div>

        <div className="language-switch" aria-label={t.language}>
          <Languages size={18} />
          <button
            className={language === "ja" ? "is-active" : ""}
            type="button"
            onClick={() => setLanguage("ja")}
          >
            日本語
          </button>
          <button
            className={language === "zh" ? "is-active" : ""}
            type="button"
            onClick={() => setLanguage("zh")}
          >
            中文
          </button>
        </div>
      </header>

      <section className="workspace" aria-label="Dialogue formatter workspace">
        <article className="pane">
          <div className="pane-heading">
            <h2>{t.input}</h2>
            <span className="source-pill">
              <FileText size={16} />
              {source}
            </span>
          </div>
          <textarea
            className="text-area input-area"
            value={inputText}
            placeholder={t.inputPlaceholder}
            onChange={(event) => {
              setInputText(event.target.value);
              setSource(t.manualSource);
            }}
          />
          <div className="button-row">
            <button className="outline-button" type="button" onClick={importFile}>
              <FolderOpen size={18} />
              {t.import}
            </button>
            <button className="primary-button" type="button" onClick={runFormat}>
              <Sparkles size={18} />
              {t.format}
            </button>
            <button
              className="outline-button"
              type="button"
              onClick={copyOutput}
              disabled={!outputText}
            >
              <Copy size={18} />
              {t.copy}
            </button>
            <button
              className="outline-button"
              type="button"
              onClick={saveOutput}
              disabled={!outputText}
            >
              <Save size={18} />
              {t.save}
            </button>
            <button className="ghost-button" type="button" onClick={clearAll}>
              <Trash2 size={18} />
              {t.clear}
            </button>
          </div>
        </article>

        <article className="pane">
          <div className="pane-heading">
            <h2>{t.output}</h2>
            <span className={warnings.length > 0 ? "status-chip warning" : "status-chip"}>
              {warnings.length > 0 ? <AlertTriangle size={16} /> : <CheckCircle2 size={16} />}
              {status || t.output}
            </span>
          </div>
          <textarea
            className="text-area output-area"
            value={outputText}
            placeholder={t.outputPlaceholder}
            readOnly
          />
          {warningText.length > 0 && (
            <div className="warning-box" role="alert">
              {warningText.map((item) => (
                <div key={item}>{item}</div>
              ))}
            </div>
          )}
          <div className="button-row align-right">
            <button
              className="primary-button"
              type="button"
              onClick={saveOutput}
              disabled={!outputText}
            >
              <FileDown size={18} />
              {t.export}
            </button>
          </div>
        </article>
      </section>

      <section className="history-section">
        <div className="history-heading">
          <h2>
            <Clock3 size={18} />
            {t.history}
          </h2>
          <button className="ghost-button compact" type="button" onClick={clearHistory}>
            <Trash2 size={16} />
            {t.clear}
          </button>
        </div>

        {history.length === 0 ? (
          <div className="empty-history">{t.noHistory}</div>
        ) : (
          <div className="history-list">
            {history.map((item) => (
              <button
                className="history-item"
                key={item.id}
                type="button"
                onClick={() => restoreHistory(item)}
              >
                <span className="history-meta">
                  {formatHistoryTime(item.createdAt, language)} · {item.source}
                </span>
                <span className="history-preview">{compactPreview(item.output)}</span>
                <span className="restore-label">
                  <RotateCcw size={15} />
                  {t.restore}
                </span>
              </button>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export default App;
