"use client";

import { Visibility, VisibilityOff } from "@mui/icons-material";
import { IconButton } from "@mui/material";
import { useCallback, useEffect, useState } from "react";

export default function useCustomInput(onChange, type, endIcon, customRef) {
  const [showPassword, setShowPassword] = useState(false);
  const [inputNode, setInputNode] = useState(null);

  const borderErrorStyle = {
    border: "1px solid red",
  };

  const borderSuccessStyle = {
    border: "1px solid gray",
  };

  const passwordMouseDownHandler = (event) => {
    event.preventDefault();
  };

  const inputChangeHandler = (e) => {
    if (onChange) {
      onChange(e);
    }
  };

  const assignInputRef = useCallback(
    (node) => {
      setInputNode(node);
      if (!customRef) return;
      if (typeof customRef === "function") {
        customRef(node);
        return;
      }
      customRef.current = node;
    },
    [customRef]
  );

  useEffect(() => {
    if (!inputNode || type !== "number") return undefined;
    const stopNumberScroll = (event) => {
      event.preventDefault();
      inputNode.blur();
    };
    inputNode.addEventListener("wheel", stopNumberScroll, { passive: false });
    return () => inputNode.removeEventListener("wheel", stopNumberScroll);
  }, [inputNode, type]);

  const blockNumberKeyStep = useCallback((event) => {
    if (type !== "number") return;
    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
    }
  }, [type]);

  const getInputEndAdornment = useCallback(() => {
    if (type === "password") {
      return (
        <IconButton
          aria-label="toggle password visibility"
          onClick={() => setShowPassword(!showPassword)}
          onMouseDown={passwordMouseDownHandler}
          onMouseUp={passwordMouseDownHandler}
          edge="end"
        >
          {showPassword ? (
            <VisibilityOff style={{ fontSize: "20px" }} />
          ) : (
            <Visibility style={{ fontSize: "20px" }} />
          )}
        </IconButton>
      );
    }
    return endIcon;
  }, [type, showPassword, endIcon, passwordMouseDownHandler]);

  return {
    showPassword,
    inputChangeHandler,
    assignInputRef,
    blockNumberKeyStep,
    getInputEndAdornment,
    borderErrorStyle,
    borderSuccessStyle,
  };
}
