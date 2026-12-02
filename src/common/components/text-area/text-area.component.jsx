"use client";

import { TextareaAutosize } from "@mui/material";
import PropTypes from "prop-types";
import { useLayoutEffect, useRef, useState } from "react";
import FieldError from "../field-error/field-error.component";
import FieldLabel from "../field-label/field-label.component";

function escapeEditorText(text) {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function toEditorHtml(text) {
  if (!text) return "";
  return escapeEditorText(text).replace(/\n/g, "<br>");
}

function readEditorText(node) {
  if (!node) return "";
  if (node.childNodes.length === 1 && node.childNodes[0].nodeName === "BR") return "";

  let text = "";
  node.childNodes.forEach((child) => {
    if (child.nodeType === Node.TEXT_NODE) {
      text += child.nodeValue || "";
      return;
    }
    if (child.nodeName === "BR") {
      text += "\n";
      return;
    }
    if (child.nodeName === "DIV" || child.nodeName === "P") {
      if (text && !text.endsWith("\n")) text += "\n";
      text += readEditorText(child);
      return;
    }
    text += readEditorText(child);
  });

  return text.replace(/\u00a0/g, " ");
}

function insertPlainText(text) {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) return;
  const range = selection.getRangeAt(0);
  range.deleteContents();
  const textNode = document.createTextNode(text);
  range.insertNode(textNode);
  range.setStartAfter(textNode);
  range.collapse(true);
  selection.removeAllRanges();
  selection.addRange(range);
}

export default function TextArea({
  placeholder = "",
  name,
  register = null,
  label = null,
  className = "",
  minRows = 2,
  maxRows = 10,
  value = null,
  disabled = false,
  defaultValue = null,
  onChange = null,
  onKeyDown = null,
  errors = null,
  isRequired = false,
  inlineLabel = false,
  labelClassName = "",
  readOnly = false,
  ref = null,
  onBlur = null,
  customRef = null,
  leadingContent = null,
}) {
  const editorRef = useRef(null);
  const [editorHtml, setEditorHtml] = useState(() => toEditorHtml(value || ""));
  const [editorFocused, setEditorFocused] = useState(false);
  const hasLeadingContent = Boolean(leadingContent);

  useLayoutEffect(() => {
    if (!hasLeadingContent) return;
    const node = editorRef.current;
    if (!node) return;
    const nextValue = value || "";
    if (readEditorText(node) === nextValue) return;
    node.textContent = nextValue;
    setEditorHtml(toEditorHtml(nextValue));
  }, [hasLeadingContent, value]);

  const emitEditorValue = () => {
    const nextValue = readEditorText(editorRef.current);
    onChange?.({ target: { name, value: nextValue } });
  };

  const handleEditorKeyDown = (event) => {
    if (event.key === "Enter" && !event.nativeEvent.isComposing) {
      event.preventDefault();
      insertPlainText("\n");
      emitEditorValue();
      return;
    }
    onKeyDown?.(event);
  };

  const handleEditorPaste = (event) => {
    event.preventDefault();
    insertPlainText(event.clipboardData.getData("text/plain"));
    emitEditorValue();
  };

  const textareaClassName = `input-field default-input min hover:border-text-dark-gray focus:border-[1px] focus:border-text-dark-gray ${
    errors && errors[name] && "error-field"
  } ${className} ${!disabled || "disabled-input"} `;

  return (
    <div
      className={`${
        inlineLabel
          ? "flex w-full flex-row items-center"
          : `flex flex-col gap-[8px] text-xs font-medium not-italic leading-6 text-text-black ${
              hasLeadingContent ? "normal-case" : "capitalize"
            }`
      }`}
    >
      {label && <FieldLabel label={label} isRequired={isRequired} className={labelClassName} />}

      <div
        className={`w-full ${
          hasLeadingContent
            ? `relative rounded-md border bg-white ${
                errors && errors[name] ? "border-red-500" : "border-[#7e7d7d]"
              } focus-within:border-text-dark-gray`
            : ""
        }`}
      >
        {hasLeadingContent ? (
          <div
            className="whitespace-pre-wrap break-words px-2.5 py-2 text-xs font-normal normal-case leading-6 text-text-black"
            style={{
              minHeight: `${minRows * 24 + 16}px`,
              maxHeight: `${maxRows * 24 + 16}px`,
              overflowY: "auto",
            }}
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                event.preventDefault();
                editorRef.current?.focus();
              }
            }}
          >
            <span className="pointer-events-none mr-1.5 inline-block align-top">{leadingContent}</span>
            {!editorFocused && !(value || "") ? (
              <span className="pointer-events-none text-gray-400">{placeholder}</span>
            ) : null}
            <span
              ref={editorRef}
              role="textbox"
              aria-multiline="true"
              aria-placeholder={placeholder}
              contentEditable={!disabled && !readOnly}
              suppressContentEditableWarning
              dangerouslySetInnerHTML={{ __html: editorHtml }}
              className="whitespace-pre-wrap break-words outline-none"
              onInput={emitEditorValue}
              onKeyDown={handleEditorKeyDown}
              onPaste={handleEditorPaste}
              onFocus={() => setEditorFocused(true)}
              onBlur={(event) => {
                setEditorFocused(false);
                onBlur?.(event);
              }}
            />
          </div>
        ) : (
          <TextareaAutosize
            {...(register && register(`${name}`))}
            name={name}
            {...(customRef && { ref: customRef })}
            minRows={minRows}
            maxRows={maxRows}
            placeholder={placeholder}
            className={textareaClassName}
            {...(!register && defaultValue != null && { defaultValue })}
            {...(!register && value != null && { value })}
            {...(!register && onChange && { onChange })}
            onKeyDown={onKeyDown}
            readOnly={readOnly}
            disabled={disabled}
            {...(onBlur && { onBlur })}
          />
        )}
        {errors && errors[name] && (
          <FieldError className="mt-1 normal-case" error={errors[name].message} />
        )}
      </div>
    </div>
  );
}

TextArea.propTypes = {
  placeholder: PropTypes.string,
  name: PropTypes.string,
  className: PropTypes.string,
  minRows: PropTypes.number,
  maxRows: PropTypes.number,
  value: PropTypes.string,
  disabled: PropTypes.bool,
  defaultValue: PropTypes.string,
  onChange: PropTypes.func,
  ref: PropTypes.func,
  onKeyDown: PropTypes.func,
  customRef: PropTypes.func,
  onBlur: PropTypes.func,
  register: PropTypes.func,
  // eslint-disable-next-line react/forbid-prop-types
  errors: PropTypes.object,
  label: PropTypes.string,
  isRequired: PropTypes.bool,
  inlineLabel: PropTypes.bool,
  labelClassName: PropTypes.string,
  readOnly: PropTypes.bool,
  leadingContent: PropTypes.node,
};
