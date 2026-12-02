#!/bin/sh
# Fails if anything under the given folder looks like a Gemini API key.
if grep -rqE "AIza[0-9A-Za-z_-]{20,}|AQ\.[0-9A-Za-z_-]{30,}" "$1"; then exit 1; fi
