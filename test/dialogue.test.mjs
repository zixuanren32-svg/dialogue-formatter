import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createOutputFileName, extractDialogues } from "../src/shared/dialogue.mjs";

describe("extractDialogues", () => {
  it("extracts every complete dialogue in order", () => {
    const result = extractDialogues("A「第一句」B「第二句」C");
    assert.deepEqual(result.dialogues, ["第一句", "第二句"]);
    assert.equal(result.output, "第一句\n\n第二句");
    assert.equal(result.warnings.length, 0);
  });

  it("supports multiline dialogue", () => {
    const result = extractDialogues("前「第一行\n第二行」后");
    assert.deepEqual(result.dialogues, ["第一行\n第二行"]);
  });

  it("returns empty output when no quote is present", () => {
    const result = extractDialogues("没有台词");
    assert.equal(result.output, "");
    assert.equal(result.hasAnyQuote, false);
  });

  it("warns and ignores unclosed content", () => {
    const result = extractDialogues("旁白「完整」尾巴「未完成");
    assert.equal(result.output, "完整");
    assert.equal(result.warnings.length, 1);
    assert.equal(result.warnings[0].type, "unclosedOpen");
  });

  it("warns about unmatched closing brackets", () => {
    const result = extractDialogues("多余」然后「正常」");
    assert.equal(result.output, "正常");
    assert.equal(result.warnings.length, 1);
    assert.equal(result.warnings[0].type, "unmatchedClose");
  });

  it("creates the expected default file name", () => {
    const date = new Date("2026-06-30T15:04:05");
    assert.equal(createOutputFileName(date), "dialogue_output_20260630_150405.txt");
  });
});
