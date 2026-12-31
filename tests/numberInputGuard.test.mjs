import assert from "node:assert/strict";
import test from "node:test";
import { installNumberInputGuard } from "../src/utils/numberInputGuard.mjs";

function setup() {
  const document = new EventTarget();
  const cleanup = installNumberInputGuard(document);
  const input = { tagName: "INPUT", type: "number", value: "42" };
  const dispatch = (type, properties = {}, target = input) => {
    const event = new Event(type, { cancelable: true });
    Object.defineProperty(event, "target", { value: target });
    Object.assign(event, properties);
    document.dispatchEvent(event);
    return event.defaultPrevented;
  };
  return { input, dispatch, cleanup };
}

test("blocks both exponent keys while preserving numbers, editing and shortcuts", () => {
  const { dispatch } = setup();
  for (const key of ["e", "E"]) assert.equal(dispatch("keydown", { key }), true);
  for (const key of ["0", "9", ".", "-", "+", "Backspace", "Delete", "Tab", "ArrowUp", "ArrowLeft", "Home", "End", "Enter", "Escape"])
    assert.equal(dispatch("keydown", { key }), false, key);
  for (const modifier of ["ctrlKey", "metaKey", "altKey", "isComposing"])
    assert.equal(dispatch("keydown", { key: "e", [modifier]: true }), false);
});

test("rejects exponent paste, drop and beforeinput without altering the existing value", () => {
  const { input, dispatch } = setup();
  for (const text of ["e", "E", "1e3", "2E-4"]) {
    assert.equal(dispatch("paste", { clipboardData: { getData: () => text } }), true);
    assert.equal(dispatch("drop", { dataTransfer: { getData: () => text } }), true);
    assert.equal(dispatch("beforeinput", { data: text }), true);
    assert.equal(dispatch("beforeinput", { dataTransfer: { getData: () => text } }), true);
    assert.equal(input.value, "42");
  }
  for (const text of ["123", "-12.5", "0.25", "", null]) {
    assert.equal(dispatch("paste", { clipboardData: { getData: () => text } }), false);
    assert.equal(dispatch("drop", { dataTransfer: { getData: () => text } }), false);
    assert.equal(dispatch("beforeinput", { data: text }), false);
  }
  assert.equal(dispatch("beforeinput", { inputType: "historyUndo" }), false);
});

test("leaves other field types and non-editable fields alone", () => {
  const { dispatch } = setup();
  for (const type of ["text", "email", "password", "tel", "search", "range"])
    assert.equal(dispatch("keydown", { key: "e" }, { tagName: "INPUT", type }), false);
  for (const target of [null, { tagName: "TEXTAREA" }, { tagName: "INPUT", type: "number", disabled: true }, { tagName: "INPUT", type: "number", readOnly: true }])
    assert.equal(dispatch("beforeinput", { data: "e" }, target), false);
});

test("covers dynamically added inputs and removes listeners on cleanup", () => {
  const { dispatch, cleanup } = setup();
  const newInput = { tagName: "INPUT", type: "number" };
  assert.equal(dispatch("keydown", { key: "e" }, newInput), true);
  cleanup();
  assert.equal(dispatch("keydown", { key: "e" }, newInput), false);
  assert.equal(dispatch("paste", { clipboardData: { getData: () => "1e3" } }), false);
  assert.equal(dispatch("beforeinput", { data: "e" }), false);
  assert.equal(dispatch("drop", { dataTransfer: { getData: () => "1E3" } }), false);
});
