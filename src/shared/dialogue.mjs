const OPEN_QUOTE = "「";
const CLOSE_QUOTE = "」";

function getPosition(text, index) {
  let line = 1;
  let column = 1;

  for (let i = 0; i < index; i += 1) {
    if (text[i] === "\n") {
      line += 1;
      column = 1;
    } else {
      column += 1;
    }
  }

  return { line, column };
}

function makeSnippet(value, maxLength = 48) {
  const compact = value.replace(/\s+/g, " ").trim();
  if (compact.length <= maxLength) return compact;
  return `${compact.slice(0, maxLength)}...`;
}

export function createOutputFileName(date = new Date()) {
  const pad = (value) => String(value).padStart(2, "0");
  const stamp = [
    date.getFullYear(),
    pad(date.getMonth() + 1),
    pad(date.getDate()),
    "_",
    pad(date.getHours()),
    pad(date.getMinutes()),
    pad(date.getSeconds())
  ].join("");

  return `dialogue_output_${stamp}.txt`;
}

export function extractDialogues(text) {
  const input = typeof text === "string" ? text : "";
  const dialogues = [];
  const warnings = [];

  let active = false;
  let buffer = "";
  let startIndex = -1;
  let startPosition = null;

  for (let index = 0; index < input.length; index += 1) {
    const character = input[index];

    if (!active) {
      if (character === OPEN_QUOTE) {
        active = true;
        buffer = "";
        startIndex = index;
        startPosition = getPosition(input, index);
      } else if (character === CLOSE_QUOTE) {
        const position = getPosition(input, index);
        warnings.push({
          type: "unmatchedClose",
          line: position.line,
          column: position.column,
          snippet: CLOSE_QUOTE
        });
      }
      continue;
    }

    if (character === CLOSE_QUOTE) {
      dialogues.push(buffer);
      active = false;
      buffer = "";
      startIndex = -1;
      startPosition = null;
    } else {
      buffer += character;
    }
  }

  if (active && startPosition) {
    warnings.push({
      type: "unclosedOpen",
      line: startPosition.line,
      column: startPosition.column,
      snippet: `${OPEN_QUOTE}${makeSnippet(input.slice(startIndex + 1))}`
    });
  }

  return {
    dialogues,
    output: dialogues.join("\n\n"),
    warnings,
    quoteCount: dialogues.length,
    hasAnyQuote: input.includes(OPEN_QUOTE) || input.includes(CLOSE_QUOTE)
  };
}
